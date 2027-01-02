import type { Ort, Session } from './model';
import type { Mark } from './score';

// Judges Spanish word by word. A small recognizer (QuartzNet 15x5 by NVIDIA, see README) gives for every 20 ms how likely each letter is.
// Each word is compared with what was heard and with words that differ in one sound that learners mix up (pero, perro).

export type EsNets = { ort: Ort; net: Session; letters: string[] };
export type EsSaid = { mark: Mark; heard: string };
const ENOUGH = 0.03; // right when it is at least this likely next to the others
const LONG = 6; // in words of this many sounds one small slip that is not a usual mix-up is let pass
const PAD = 256;

/** Letters that the model knows, words separated by one space. */
export const plain = (s: string) => s.toLowerCase().normalize('NFC').replace(/[^a-záéíóúüñ]+/g, ' ').trim();

/** The sounds of a word, so that spelling does not count: b = v, ll = y, z = s, no h, no accents. */
export function sounds(word: string) {
  return word.replace(/ü/g, 'W').normalize('NFD').replace(/n\u0303/g, 'ñ').replace(/[\u0300-\u036f]/g, '')
    .replace(/ch/g, 'C').replace(/h/g, '').replace(/ll/g, 'y').replace(/([^r])\1+/g, '$1').replace(/y(?![aeiou])/g, 'i')
    .replace(/qu(?=[ei])/g, 'k').replace(/gu(?=[ei])/g, 'G').replace(/g(?=[ei])/g, 'j').replace(/c(?=[ei])/g, 's')
    .replace(/[cq]/g, 'k').replace(/G/g, 'g').replace(/z/g, 's').replace(/v/g, 'b').replace(/x/g, 'ks').replace(/W/g, 'u').replace(/w/g, 'u')
    .replace(/^r(?!r)|(?<=[nls])r/g, 'R').replace(/rr/g, 'R');
}

/** Words that differ in one sound that is easy to mix up. */
function near(word: string) {
  const out = new Set<string>();
  const swap = (re: RegExp, to: string | ((m: string) => string)) => { for (const m of word.matchAll(re)) out.add(word.slice(0, m.index) + (typeof to === 'string' ? to : to(m[0])) + word.slice(m.index + m[0].length)); };
  const V = 'aeiouáéíóú';
  swap(/rr/g, 'r');
  swap(new RegExp(`(?<=[${V}])r(?=[${V}])`, 'g'), 'rr');
  swap(/(?<!r)r(?!r)/g, 'l'); swap(/rr/g, 'l'); swap(/(?<!l)l(?!l)/g, 'r');
  swap(/[bv]/g, 'p'); swap(/p/g, 'b'); swap(/d/g, 't'); swap(/t/g, 'd');
  swap(/g(?=[aoulráóú])/g, 'c'); swap(/c(?=[aoulráóú])/g, 'g'); swap(/gu(?=[eiéí])/g, 'qu'); swap(/qu/g, 'gu');
  swap(/ñ/g, 'n'); swap(/n(?=[aeoáéó])/g, 'ñ'); swap(/(?<![cs])h?j/g, 'f'); swap(/f/g, 'j');
  swap(/e(?![aeiou])/g, 'i'); swap(/é/g, 'í'); swap(/o(?![aeiou])/g, 'u'); swap(/ó/g, 'ú');
  swap(/(?<![aeoqg])i(?![aeoáéó])/g, 'e'); swap(/í/g, 'é'); swap(/(?<![aeoqg])u(?![aeoáéíó])/g, 'o'); swap(/ú/g, 'ó');
  return [...out];
}

export type EsHeard = { nets: EsNets; T: number; V: number; x: Float32Array };

export async function listenEs(nets: EsNets, pcm: Float32Array): Promise<EsHeard> {
  const { ort, net } = nets, lead = 16000 * 0.2, n = pcm.length + 16000 * 0.5;
  let loud = 1e-4;
  for (const v of pcm) loud = Math.max(loud, Math.abs(v));
  const y = new Float32Array(n + 2 * PAD);
  const at = (i: number) => (pcm[i - lead] ?? 0) / Math.max(loud, 0.02);
  for (let i = 0; i < n; i++) y[PAD + i] = at(i) - (i ? 0.97 * at(i - 1) : 0);
  for (let i = 0; i < PAD; i++) { y[i] = y[2 * PAD - i]; y[PAD + n + i] = y[PAD + n - 2 - i]; }
  const out = (await net.run({ signal: new ort.Tensor('float32', y, [1, 1, y.length]) })).logprobs;
  return { nets, T: out.dims[1], V: out.dims[2], x: Float32Array.from(out.data as Float32Array) };
}

const add = (a: number, b: number) => (a === -Infinity ? b : b === -Infinity ? a : a > b ? a + Math.log1p(Math.exp(b - a)) : b + Math.log1p(Math.exp(a - b)));

/** Log probability that exactly this text was said (CTC). */
function likely({ T, V, x, nets }: EsHeard, text: string) {
  const blank = nets.letters.length - 1, ids = [...text].map((ch) => nets.letters.indexOf(ch === ' ' ? '▁' : ch)).filter((i) => i >= 0), S = 2 * ids.length + 1;
  let a = new Float64Array(S).fill(-Infinity);
  a[0] = x[blank];
  if (S > 1) a[1] = x[ids[0]];
  for (let t = 1; t < T; t++) {
    const b = new Float64Array(S);
    for (let s = 0; s < S; s++) {
      const id = s % 2 ? ids[(s - 1) / 2] : blank;
      let v = a[s];
      if (s > 0) v = add(v, a[s - 1]);
      if (s % 2 && s > 1 && ids[(s - 3) / 2] !== id) v = add(v, a[s - 2]);
      b[s] = v + x[t * V + id];
    }
    a = b;
  }
  return S > 1 ? add(a[S - 1], a[S - 2]) : a[0];
}

/** What it sounds like without knowing the answer. */
export function free({ T, V, x, nets }: EsHeard) {
  const blank = nets.letters.length - 1;
  let last = blank, out = '';
  for (let t = 0; t < T; t++) {
    let best = 0;
    for (let v = 1; v < V; v++) if (x[t * V + v] > x[t * V + best]) best = v;
    if (best !== last && best !== blank) out += best ? nets.letters[best] : ' ';
    last = best;
  }
  return out.replace(/ +/g, ' ').trim();
}

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))); row = next; }
  return row[b.length];
}

/** text: made plain. Gives one mark for every word; quiet when no speech was heard. */
export function scoreEs(h: EsHeard, text: string): { quiet: boolean; said: EsSaid[] } {
  const words = text.split(' '), heard = free(h).replace(/'/g, '').trim();
  const whole = likely(h, text);
  if (heard.replace(/ /g, '').length < 2 && likely(h, '') > whole) return { quiet: true, said: [] };

  // Which part of what was heard belongs to which word. Spaces are not heard, so it is cut letter by letter.
  const A = words.join(''), B = heard.replace(/ /g, ''), n = A.length, m = B.length;
  const cost = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  const no = (i: number, j: number) => (sounds(A[i]) === sounds(B[j]) ? 0 : 1);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) cost[i][j] = Math.min(cost[i - 1][j - 1] + no(i - 1, j - 1), cost[i - 1][j] + 1, cost[i][j - 1] + 1);
  const owner = new Array<number>(m).fill(0), ends = words.map((_, k) => words.slice(0, k + 1).join('').length);
  for (let i = n, j = m; j > 0;) {
    const k = Math.max(0, ends.findIndex((e) => i <= e));
    if (i && cost[i][j] === cost[i - 1][j - 1] + no(i - 1, j - 1)) { owner[--j] = k; i--; } else if (i && cost[i][j] === cost[i - 1][j] + 1) i--; else owner[--j] = k;
  }

  const said = words.map((w, k): EsSaid => {
    const got = [...B].filter((_, j) => owner[j] === k).join('');
    if (got && sounds(got) === sounds(w)) return { mark: 'ok', heard: '' };
    const rest = (x: string) => [...words.slice(0, k), x, ...words.slice(k + 1)].filter(Boolean).join(' ');
    const real = sounds(w), mixed = near(w).map(sounds);
    if (real.length >= LONG && got && !mixed.includes(sounds(got)) && distance(sounds(got), real) < 2) return { mark: 'ok', heard: '' };
    const list = [...new Set([got, '', ...near(w)])].filter((x) => sounds(x) !== sounds(w));
    const f = list.map((x) => likely(h, rest(x))), max = Math.max(whole, ...f), p = Math.exp(whole - max) / [whole, ...f].reduce((s, v) => s + Math.exp(v - max), 0);
    if (p >= ENOUGH) return { mark: 'ok', heard: '' };
    const top = list[f.indexOf(Math.max(...f))];
    return !top || (top.length < 2 && w.length > 2) ? { mark: 'none', heard: '' } : { mark: 'sound', heard: top };
  });
  return { quiet: false, said };
}
export { distance, near }; // for measuring
