import { ALL, Word } from './data';
import { shuffle } from './quiz';

// Practice of tones and of sounds that are easy to mix up. Only words of HSK 1 to 3, which nearly all have recordings of real people.

export const TONES_ID = '1-tones'; // in saved progress
const MARK: Record<string, number> = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };
const tonesIn = (p: string) => [...p.normalize('NFD')].flatMap((x) => MARK[x] ?? []);
const bare = (p: string) => p.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC');

export type ToneAsk = { w: Word; /** Tones, or syllables as they are written. */ opts: (number[] | string)[]; ok: number };
type Kind = 'one' | 'two' | 'sound';

const words = ALL.filter((w) => w.c === 'zh' && w.lv <= 3);
const ones = words.filter((w) => w.h.length === 1 && tonesIn(w.p).length === 1);
// Not two third tones, nor 不 and 一: they are not said the way they are written.
const twos = words.filter((w) => { const t = tonesIn(w.p); return w.h.length === 2 && t.length === 2 && !(t[0] === 3 && t[1] === 3) && !/[不一]/.test(w.h); });
const real = new Set(ALL.filter((w) => w.c === 'zh' && w.h.length === 1).map((w) => bare(w.p)));
const HEADS = [['zh', 'z', 'j'], ['ch', 'c', 'q'], ['sh', 's', 'x'], ['b', 'p'], ['d', 't'], ['g', 'k'], ['l', 'r', 'n']];
const TAILS = [['ang', 'an'], ['eng', 'en'], ['ing', 'in']];

/** The same syllable with a sound that learners mix up with it, with its tone mark. */
function near(p: string): string[] {
  const x = p.normalize('NFC'), out: string[] = [];
  const head = /^(zh|ch|sh|[bpdtgklrnzcsjqx])/.exec(x)?.[0];
  if (head) for (const h of HEADS.find((g) => g.includes(head)) ?? []) if (h !== head) out.push(h + x.slice(head.length));
  const flat = bare(x);
  for (const [a, b] of TAILS) {
    if (flat.endsWith(a)) out.push(x.slice(0, -1));
    else if (flat.endsWith(b)) out.push(`${x}g`);
  }
  return out.filter((s) => real.has(bare(s)));
}
const sounds = ones.filter((w) => near(w.p).length);

/** n words, as many of each tone as possible. */
function mixed(pool: Word[], n: number): Word[] {
  const by = shuffle([1, 2, 3, 4]).map((k) => shuffle(pool.filter((w) => tonesIn(w.p)[0] === k)));
  return Array.from({ length: n }, (_, i) => by[i % 4][Math.floor(i / 4)]).filter(Boolean);
}
export function toneAsks(kind: Kind, n: number): ToneAsk[] {
  if (kind === 'one') return shuffle(mixed(ones, n)).map((w) => ({ w, opts: [[1], [2], [3], [4]], ok: tonesIn(w.p)[0] - 1 }));
  if (kind === 'two') return shuffle(mixed(twos, n)).map((w) => {
    const [a, b] = tonesIn(w.p), no: number[][] = [];
    // Wrong ones differ in one tone, so both have to be heard.
    for (const k of [1, 2, 3, 4]) { if (k !== a && !(k === 3 && b === 3)) no.push([k, b]); if (k !== b && !(a === 3 && k === 3)) no.push([a, k]); }
    const opts = shuffle([[a, b], ...shuffle(no).slice(0, 3)]);
    return { w, opts, ok: opts.findIndex((o) => o[0] === a && o[1] === b) };
  });
  return shuffle(sounds).slice(0, n).map((w) => { const p = w.p.normalize('NFC'), opts = shuffle([p, ...near(p).slice(0, 3)]); return { w, opts, ok: opts.indexOf(p) }; });
}
