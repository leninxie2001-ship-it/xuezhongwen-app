import { BANDS, fbank } from './fbank';

// Runs the small speech model (a zipformer transducer from sherpa-onnx that knows pinyin with tones, see README).
// It is asked how likely a given row of sounds is, which shows wrong tones too; text recognition would guess the usual word.

type Tensor = { data: unknown; dims: readonly number[] };
export type Session = { inputNames: readonly string[]; outputNames: readonly string[]; inputMetadata?: unknown; run(feeds: Record<string, Tensor>): Promise<Record<string, Tensor>> };
/** The part of onnxruntime that is used, the same in browsers and in Node. */
export type Ort = { Tensor: new (type: 'float32' | 'int64', data: Float32Array | BigInt64Array, dims: number[]) => Tensor };
export type Nets = { ort: Ort; enc: Session; dec: Session; join: Session; tokens: string[]; /** Shape of each state of the encoder. */ states: [string, number[]][] };

const T_IN = 45, T_STEP = 32, CONTEXT = 2;
export const BLANK = 0;
const add = (a: number, b: number) => (a === -Infinity ? b : b === -Infinity ? a : a > b ? a + Math.log1p(Math.exp(b - a)) : b + Math.log1p(Math.exp(a - b)));

/** What was heard: for every 40 ms one row of numbers. */
export type Heard = { nets: Nets; T: number; D: number; x: Float32Array; cols: Map<string, Float32Array>; /** How usual each sound is after each pair, without listening. */ usual: Map<string, Float32Array> };

export async function listen(nets: Nets, pcm: Float32Array): Promise<Heard> {
  const { ort, enc } = nets;
  const pad = new Float32Array(pcm.length + 16000 * 0.8); // the model needs a little silence around the word
  pad.set(pcm, 16000 * 0.2);
  const f = fbank(pad), frames = f.length / BANDS;
  let state: Record<string, Tensor> = {};
  for (const [name, dims] of nets.states) {
    const n = dims.reduce((a, b) => a * b, 1);
    state[name] = name === 'processed_lens' ? new ort.Tensor('int64', new BigInt64Array(n), dims) : new ort.Tensor('float32', new Float32Array(n), dims);
  }
  const rows: Float32Array[] = [];
  let D = 0;
  for (let at = 0; at + T_IN <= frames; at += T_STEP) {
    const out = await enc.run({ x: new ort.Tensor('float32', f.slice(at * BANDS, (at + T_IN) * BANDS), [1, T_IN, BANDS]), ...state });
    const e = out.encoder_out;
    D = e.dims[2];
    rows.push(Float32Array.from(e.data as Float32Array));
    await new Promise((r) => setTimeout(r, 0)); // lets the screen move
    state = Object.fromEntries(nets.states.map(([name]) => [name, out[`new_${name}`]]));
  }
  const x = new Float32Array(rows.reduce((n, r) => n + r.length, 0));
  let at = 0;
  for (const r of rows) { x.set(r, at); at += r.length; }
  return { nets, T: D ? x.length / D : 0, D, x, cols: new Map(), usual: new Map() };
}

const ctxOf = (row: number[], u: number) => [row[u - 2] ?? BLANK, row[u - 1] ?? BLANK];
const MAX_ROWS = 4096;
function logSoftmax(x: Float32Array, from: number, V: number, first = 0) {
  let max = -Infinity, sum = 0;
  for (let v = first; v < V; v++) max = Math.max(max, x[from + v]);
  for (let v = first; v < V; v++) sum += Math.exp(x[from + v] - max);
  const z = max + Math.log(sum);
  for (let v = 0; v < V; v++) x[from + v] -= z;
}

/** Log probabilities of every sound at every moment, after each of these pairs of sounds. */
async function columns(h: Heard, want: number[][]) {
  const { ort, dec, join } = h.nets, todo = [...new Map(want.map((c) => [c.join(), c])).values()].filter((c) => !h.cols.has(c.join()));
  if (!todo.length) return;
  const y = new BigInt64Array(todo.length * CONTEXT);
  todo.forEach((c, i) => c.forEach((v, j) => { y[i * CONTEXT + j] = BigInt(v); }));
  const d = (await dec.run({ y: new ort.Tensor('int64', y, [todo.length, CONTEXT]) })).decoder_out.data as Float32Array;
  const quiet = (await join.run({ encoder_out: new ort.Tensor('float32', new Float32Array(todo.length * h.D), [todo.length, h.D]), decoder_out: new ort.Tensor('float32', Float32Array.from(d), [todo.length, h.D]) })).logit;
  const V0 = quiet.dims[1], usual = Float32Array.from(quiet.data as Float32Array);
  todo.forEach((c, i) => { logSoftmax(usual, i * V0, V0, 1); h.usual.set(c.join(), usual.slice(i * V0, (i + 1) * V0)); });
  const per = Math.max(1, Math.floor(MAX_ROWS / h.T)), { T, D } = h;
  for (let from = 0; from < todo.length; from += per) {
    const part = todo.slice(from, from + per), n = part.length * T;
    const a = new Float32Array(n * D), b = new Float32Array(n * D);
    part.forEach((_, i) => {
      a.set(h.x, i * T * D);
      const row = d.subarray((from + i) * D, (from + i + 1) * D);
      for (let t = 0; t < T; t++) b.set(row, (i * T + t) * D);
    });
    const out = (await join.run({ encoder_out: new ort.Tensor('float32', a, [n, D]), decoder_out: new ort.Tensor('float32', b, [n, D]) })).logit;
    const V = out.dims[1], logit = Float32Array.from(out.data as Float32Array);
    for (let r = 0; r < n; r++) logSoftmax(logit, r * V, V);
    part.forEach((c, i) => h.cols.set(c.join(), logit.slice(i * T * V, (i + 1) * T * V)));
  }
}

/**
 * How well each row of sounds fits what was heard, as a log probability. Only to be compared with other rows.
 * The model expects usual words, as people do; usual says how much of that is taken off (0 to 1), because a learner says unusual things.
 */
export async function likely(h: Heard, rows: number[][], usual = 0.5): Promise<number[]> {
  await columns(h, rows.flatMap((r) => Array.from({ length: r.length + 1 }, (_, u) => ctxOf(r, u))));
  const { T } = h;
  return rows.map((r) => {
    let a = new Float64Array(T + 1).fill(-Infinity);
    a[0] = 0;
    for (let u = 0; u <= r.length; u++) {
      const col = h.cols.get(ctxOf(r, u).join())!, V = col.length / T;
      const next = new Float64Array(T + 1).fill(-Infinity);
      for (let t = 0; t < T; t++) {
        a[t + 1] = add(a[t + 1], a[t] + col[t * V + BLANK]);
        if (u < r.length) next[t] = a[t] + col[t * V + r[u]];
      }
      if (u === r.length) return a[T] - usual * r.reduce((n, v, k) => n + h.usual.get(ctxOf(r, k).join())![v], 0);
      a = next;
    }
    return -Infinity;
  });
}

/** The sounds that fit best, without knowing what should be said. */
export async function free(h: Heard): Promise<number[]> {
  const row: number[] = [];
  let run = 0;
  for (let t = 0; t < h.T;) {
    const c = ctxOf(row, row.length);
    await columns(h, [c]);
    const col = h.cols.get(c.join())!, V = col.length / h.T;
    let best = 0;
    for (let v = 1; v < V; v++) if (col[t * V + v] > col[t * V + best]) best = v;
    if (best === BLANK || best === 2 || run >= 3) { t++; run = 0; } else { row.push(best); run++; }
  }
  return row;
}
