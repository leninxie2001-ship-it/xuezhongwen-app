import { BY, Course, Word } from './data';
import { shuffle } from './quiz';
import { answered, Cards, dayNow, stepOf } from './srs';

// The memory check: words that nobody has seen for a week, half to recognise and half to type. It shows what has really stayed,
// which the score of a lesson does not. Results are kept as texts, so that two phones can be joined: day|course|recognised|of|typed|of.

export const AWAY = 7; // days without the word
const SIZE = 20;
export const LEAST = 8; // fewer words say little

export const restedWords = (cards: Cards, c: Course): Word[] => {
  const until = dayNow() - AWAY;
  return Object.keys(cards).filter((k) => BY[k]?.c === c && stepOf(cards[k]) >= 2 && answered(cards[k]) <= until).map((k) => BY[k]);
};
export const pickWords = (cards: Cards, c: Course) => shuffle(restedWords(cards, c)).slice(0, SIZE);

export type Check = { day: number; c: Course; saw: number; sawOf: number; wrote: number; wroteOf: number };
export const packCheck = (x: Check) => [x.day, x.c, x.saw, x.sawOf, x.wrote, x.wroteOf].join('|');
export function checksOf(list: string[], c: Course): Check[] {
  return list.map((v) => v.split('|')).filter((v) => v[1] === c).map(([d, , a, b, e, f]) => ({ day: +d, c, saw: +a, sawOf: +b, wrote: +e, wroteOf: +f })).sort((a, b) => a.day - b.day);
}
const KEEP = 60;
export const addChecks = (a: string[], b: string[]) => [...new Set([...a, ...b])].sort((x, y) => parseInt(x, 10) - parseInt(y, 10)).slice(-KEEP);
/** Time for a new one: enough words, and the last one was a week ago. */
export function checkReady(cards: Cards, list: string[], c: Course) {
  const last = checksOf(list, c).at(-1);
  return (!last || last.day <= dayNow() - AWAY) && restedWords(cards, c).length >= LEAST;
}
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
