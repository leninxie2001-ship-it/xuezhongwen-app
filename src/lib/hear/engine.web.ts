import type { Course } from '../data';
import type { Result } from './engine';
import { listen, Nets, Ort } from './model';
import { spell } from './pinyin';
import { readings } from './readings';
import { score } from './score';

// The recording never leaves the browser: model and program are files of our own site (public/hear/).

const MODEL = '/hear/zh-1', ORT = '/hear/ort'; // a changed model needs a new folder name, because browsers keep these files
type Web = Ort & { env: { wasm: { wasmPaths: string; numThreads: number } }; InferenceSession: { create(url: string, o: object): Promise<Nets['enc']> } };

function script(src: string) {
  return new Promise<void>((ok, no) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = () => ok();
    el.onerror = () => { el.remove(); no(new Error(src)); };
    document.head.appendChild(el);
  });
}

async function load(): Promise<Nets> {
  const w = window as unknown as { ort?: Web };
  if (!w.ort) await script(`${ORT}/ort.wasm.min.js`);
  const ort = w.ort!;
  ort.env.wasm.wasmPaths = `${ORT}/`;
  ort.env.wasm.numThreads = 1; // more need headers that would break the Google sign-in window
  const info = fetch(`${MODEL}/model.json`).then((r) => r.json()) as Promise<Pick<Nets, 'tokens' | 'states'>>;
  const open = (name: string) => ort.InferenceSession.create(`${MODEL}/${name}.onnx`, { executionProviders: ['wasm'] });
  const enc = await open('encoder'); // the first one starts the program, so not all at once
  const [dec, join, { tokens, states }] = await Promise.all([open('decoder'), open('joiner'), info]);
  return { ort, enc, dec, join, tokens, states };
}
let nets: Promise<Nets> | undefined;
const ready = () => (nets ??= load().catch((e) => { nets = undefined; throw e; }));

export const canHear = (c: Course) => c === 'zh' && typeof WebAssembly === 'object' && !!navigator.mediaDevices?.getUserMedia;
export const canJudge = (c: Course, text: string, pinyin?: string) => canHear(c) && !!readings(text, pinyin);
export const warmUp = async (c: Course) => { if (canHear(c)) await ready(); };

let busy: Promise<unknown> = Promise.resolve(); // one at a time
export function hear(_c: Course, pcm: Float32Array, text: string, pinyin?: string): Promise<Result> {
  const run = async (): Promise<Result> => {
    const want = readings(text, pinyin);
    if (!want) throw new Error('cannot read this text');
    const v = await score(await listen(await ready(), pcm), want.map((w) => w.wants));
    return { quiet: v.quiet, chars: v.said.map((s, i) => ({ ...s, ch: want[i].ch, want: spell(want[i].wants[0]) })) };
  };
  const mine = busy.then(run);
  busy = mine.catch(() => {});
  return mine;
}
