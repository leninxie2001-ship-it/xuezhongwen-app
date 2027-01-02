import { Course, levelsOf } from './data';
import type { Lang, Strings } from './i18n';
import { shuffle } from './quiz';
import { Cards, dueKeys } from './srs';
import { Ask, gramKey, Grammar, grammarAsks, isGramKey, stagesOf } from './teach';

// Grammar points come back for review next to the words (lib/srs.ts). A point that was renamed is not found any more and is left out.

type Point = { key: string; c: Course; g: Grammar };
const books = new Map<Course, Map<string, Point>>();
function book(c: Course) {
  let b = books.get(c);
  if (!b) books.set(c, b = new Map(levelsOf(c).flatMap((lv) => stagesOf(c, lv).flatMap((s) => s.grammar.map((g) => { const key = gramKey(c, g); return [key, { key, c, g }] as const; })))));
  return b;
}
const of = (c: Course) => (k: string) => isGramKey(k) && book(c).has(k);
export const dueGrams = (cards: Cards, c: Course): Point[] => dueKeys(cards, of(c)).map((k) => book(c).get(k)!);
export const allGrams = (cards: Cards, c: Course) => Object.keys(cards).filter(of(c)).length;
/** One question about a point, another one each time. */
export const gramAsk = (p: Point, lang: Lang, t: Strings): Ask => shuffle(grammarAsks(p.c, p.g, lang, t))[0];
