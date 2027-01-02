import type { Course } from '../data';
import type { Result } from './engine';
import { listen, Nets, Ort, Session } from './model';
import { spell } from './pinyin';
import { readings } from './readings';
import { score } from './score';
import { EsNets, listenEs, plain, scoreEs } from './spanish';

// The recording never leaves the browser: model and program are files of our own site (public/hear/).

// A changed model needs a new folder name, because browsers keep these files.
const ZH = '/hear/zh-1', ES = '/hear/es-1', ORT = '/hear/ort';
type Web = Ort & { env: { wasm: { wasmPaths: string; numThreads: number } }; InferenceSession: { create(url: string, o: object): Promise<Session> } };

function script(src: string) {
  return new Promise<void>((ok, no) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = () => ok();
    el.onerror = () => { el.remove(); no(new Error(src)); };
    document.head.appendChild(el);
  });
}
/** Loads once; after a failure the next call tries again. */
function once<T>(load: () => Promise<T>) {
  let p: Promise<T> | undefined;
  return () => (p ??= load().catch((e) => { p = undefined; throw e; }));
}
const program = once(async () => {
  const w = window as unknown as { ort?: Web };
  if (!w.ort) await script(`${ORT}/ort.wasm.min.js`);
  const ort = w.ort!;
  ort.env.wasm.wasmPaths = `${ORT}/`;
  ort.env.wasm.numThreads = 1; // more need headers that would break the Google sign-in window
  return ort;
});
const json = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return r.json(); };
const open = (ort: Web, url: string) => ort.InferenceSession.create(url, { executionProviders: ['wasm'] });

const chinese = once(async (): Promise<Nets> => {
  const ort = await program();
  const info = json(`${ZH}/model.json`) as Promise<Pick<Nets, 'tokens' | 'states'>>;
  const enc = await open(ort, `${ZH}/encoder.onnx`); // the first one starts the program, so not all at once
  const [dec, join, { tokens, states }] = await Promise.all([open(ort, `${ZH}/decoder.onnx`), open(ort, `${ZH}/joiner.onnx`), info]);
  return { ort, enc, dec, join, tokens, states };
});
const spanish = once(async (): Promise<EsNets> => {
  const ort = await program();
  const [net, { letters }] = await Promise.all([open(ort, `${ES}/model.onnx`), json(`${ES}/model.json`) as Promise<Pick<EsNets, 'letters'>>]);
  return { ort, net, letters };
});

export const canHear = (c: Course) => c !== 'en' && typeof WebAssembly === 'object' && !!navigator.mediaDevices?.getUserMedia;
export const canJudge = (c: Course, text: string, pinyin?: string) => canHear(c) && (c === 'es' ? !!plain(text) && !/[\d/()+=]/.test(text) : !!readings(text, pinyin));
export const warmUp = async (c: Course) => { if (canHear(c)) await (c === 'es' ? spanish() : chinese()); };

async function judgeZh(pcm: Float32Array, text: string, pinyin?: string): Promise<Result> {
  const want = readings(text, pinyin);
  if (!want) throw new Error('cannot read this text');
  const v = await score(await listen(await chinese(), pcm), want.map((w) => w.wants));
  return { quiet: v.quiet, chars: v.said.map((s, i) => ({ ...s, ch: want[i].ch, want: spell(want[i].wants[0]) })) };
}
async function judgeEs(pcm: Float32Array, text: string): Promise<Result> {
  const want = plain(text), words = want.split(' '), v = scoreEs(await listenEs(await spanish(), pcm), want);
  return { quiet: v.quiet, chars: v.said.map((s, i) => ({ ...s, ch: words[i], want: words[i] })) };
}

let busy: Promise<unknown> = Promise.resolve(); // one at a time
export function hear(c: Course, pcm: Float32Array, text: string, pinyin?: string): Promise<Result> {
  const mine = busy.then(() => (c === 'es' ? judgeEs(pcm, text) : judgeZh(pcm, text, pinyin)));
  busy = mine.catch(() => {});
  return mine;
}
