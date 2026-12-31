import { ALL, Course, COURSES, UNITS, Word } from './data';
import { gapped, sameMeaning } from './quiz';
import { gameActionOf } from './actions';
import { DRAW } from './drawWords';

// Questions and scoring for PK. Both phones build the same questions from the room's seed.

export const ROUNDS = 10;
export const LIMIT = 10_000; // ms to answer
export const NAME_MAX = 12;
const RIGHT = 100;
const SPEED = 50;

/** act: a moving picture, only in the game Guess the action. */
export type DuelType = 'mean' | 'hanzi' | 'py' | 'gap' | 'act';
const typeOf = (w: Word, i: number): DuelType => (['mean', 'hanzi', w.c === 'zh' ? 'py' : gapped(w) ? 'gap' : 'mean'] as const)[i % 3];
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

const inCourse = (c: Course) => UNITS.filter((u) => u.c === c);
const bit = (packed: string, i: number) => parseInt(packed[1 + (i >> 2)] ?? '0', 16) & (1 << (i & 3));
export const unpack = (packed: string) => inCourse(COURSES[Number(packed[0])] ?? 'zh').filter((_, i) => bit(packed, i));

/**
 * The lessons a player has finished in the open course: the course's number, then one bit per lesson in hex. Small
 * enough for the room, where the database rules allow 300 characters.
 */
export function packUnits(c: Course, done: (id: string) => boolean) {
  const units = inCourse(c);
  let out = String(COURSES.indexOf(c));
  for (let i = 0; i < units.length; i += 4) {
    let v = 0;
    for (let k = 0; k < 4; k++) if (units[i + k] && done(units[i + k].id)) v |= 1 << k;
    out += v.toString(16);
  }
  return out;
}
/** PK only asks about lessons both players have finished, so both need the same course open. */
export const sharedUnits = (a: string, b: string) => (a[0] === b[0] ? unpack(a).filter((u) => unpack(b).includes(u)) : []);
/** How many lessons a packed string marks as finished. */
export const unitCount = (packed: string) => unpack(packed).length;
export const wordCount = (units: typeof UNITS) => units.reduce((n, u) => n + u.words.length, 0);

/** How many words are in the finished lessons of a packed string. */
export const wordsOf = (packed: string) => wordCount(unpack(packed));

export const clash = (a: Word, b: Word) => a.h === b.h || a.p === b.p || sameMeaning(a, b);

export function questions(units: typeof UNITS, seed: number, count = ROUNDS): Question[] {
  const rand = rng(seed);
  const pool = shuffled(units.flatMap((u) => u.words), rand);
  return pool.slice(0, count).map((w, i) => {
    const opts = [w];
    for (const x of shuffled(pool, rand)) {
      if (opts.length >= 4) break;
      if (!opts.some((o) => clash(o, x))) opts.push(x);
    }
    return { w, type: typeOf(w, i), opts: shuffled(opts, rand) };
  });
}

/** Goes up when the way of choosing questions or the timing changes, so that old and new versions do not play each other. */
const RULES = 2;
/** Fingerprint of the word lists: different lists would give the players different questions. */
let print = 0;
export function contentPrint() {
  if (print) return print;
  let h = 0x811c9dc5 ^ RULES;
  for (const w of ALL) for (const c of `${w.u}|${w.h}|${w.p}|${w.en}|${w.es}|${w.zh}|${w.c === 'zh' ? '' : w.ex}\n`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  for (const w of COURSES.flatMap((c) => DRAW[c])) for (const c of `${w}\n`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  for (const w of ALL) if (gameActionOf(w)) for (const c of `${w.key}|${gameActionOf(w)}\n`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  return (print = h >>> 0);
}
