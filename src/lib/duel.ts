import { ALL, Word } from './data';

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

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

function shuffled<T>(a: T[], rand: () => number): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

const wordsOf = (lv: number) => ALL.filter((w) => w.lv === lv);
const clash = (a: Word, b: Word) => a.h === b.h || a.p === b.p || a.en === b.en || a.es === b.es;

export function questions(lv: number, seed: number): Question[] {
  const rand = rng(seed);
  const pool = shuffled(wordsOf(lv), rand);
  return pool.slice(0, ROUNDS).map((w, i) => {
    const opts = [w];
    for (const x of shuffled(pool, rand)) {
      if (opts.length >= 4) break;
      if (!opts.some((o) => clash(o, x))) opts.push(x);
    }
    return { w, type: TYPES[i % TYPES.length], opts: shuffled(opts, rand) };
  });
}

/** Fingerprint of a level's word list: different lists would give the two players different questions. */
export function contentPrint(lv: number) {
  let h = 0x811c9dc5;
  for (const w of wordsOf(lv)) for (const c of `${w.h}|${w.p}|${w.en}|${w.es}\n`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  return h >>> 0;
}
