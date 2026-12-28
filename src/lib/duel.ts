import { ALL, UNITS, Word } from './data';
import { DRAW } from './drawWords';

// Questions and scoring for PK. Both phones build the same questions from the room's seed.

export const ROUNDS = 10;
export const LIMIT = 10_000; // ms to answer
export const NAME_MAX = 12;
const RIGHT = 100;
const SPEED = 50;

export type DuelType = 'mean' | 'hanzi' | 'py';
const TYPES: DuelType[] = ['mean', 'hanzi', 'py'];
/** Options are words, not labels, so an English and a Spanish player still get the same question. */
export type Question = { w: Word; type: DuelType; opts: Word[] };

export const points = (right: boolean, msLeft: number) =>
  right ? RIGHT + Math.round(SPEED * Math.min(1, Math.max(0, msLeft / LIMIT))) : 0;
export const cleanName = (s: string) => [...s.replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('');

/** The same numbers on every phone from the same seed. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

export function shuffled<T>(a: T[], rand: () => number): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/** The lessons a player has finished, as one bit per lesson in hex, so it stays small in the room. */
export function packUnits(done: (id: string) => boolean) {
  let out = '';
  for (let i = 0; i < UNITS.length; i += 4) {
    let v = 0;
    for (let k = 0; k < 4; k++) if (UNITS[i + k] && done(UNITS[i + k].id)) v |= 1 << k;
    out += v.toString(16);
  }
  return out;
}
/** PK only asks about lessons both players have finished. */
export const sharedUnits = (a: string, b: string) =>
  UNITS.filter((_, i) => (parseInt(a[i >> 2] ?? '0', 16) & parseInt(b[i >> 2] ?? '0', 16)) & (1 << (i & 3)));
/** How many lessons a packed string marks as finished. */
export const unitCount = (packed: string) => UNITS.filter((_, i) => parseInt(packed[i >> 2] ?? '0', 16) & (1 << (i & 3))).length;
export const wordCount = (units: typeof UNITS) => units.reduce((n, u) => n + u.words.length, 0);

export const clash = (a: Word, b: Word) => a.h === b.h || a.p === b.p || a.en === b.en || a.es === b.es;

export function questions(units: typeof UNITS, seed: number, count = ROUNDS): Question[] {
  const rand = rng(seed);
  const pool = shuffled(units.flatMap((u) => u.words), rand);
  return pool.slice(0, count).map((w, i) => {
    const opts = [w];
    for (const x of shuffled(pool, rand)) {
      if (opts.length >= 4) break;
      if (!opts.some((o) => clash(o, x))) opts.push(x);
    }
    return { w, type: TYPES[i % TYPES.length], opts: shuffled(opts, rand) };
  });
}

/** Fingerprint of the word lists: different lists would give the players different questions. */
let print = 0;
export function contentPrint() {
  if (print) return print;
  let h = 0x811c9dc5;
  for (const w of ALL) for (const c of `${w.u}|${w.h}|${w.p}|${w.en}|${w.es}\n`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  for (const w of DRAW) for (const c of `${w}\n`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  return (print = h >>> 0);
}
