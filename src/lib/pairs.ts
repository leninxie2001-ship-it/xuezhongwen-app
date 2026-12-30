import type { Course, Word } from './data';
import type { Lang } from './i18n';
import { PAIRS } from './pairData';
import { Item, shuffle } from './quiz';
import { pinyin, show, Tx, tx } from './teach';

// Words that are often used together: 喝 + 水, transfer + money. Texts are in content/pairs/.

/** s = the phrase, with the partner in [ ]. Chinese ones have spaces between the words. no = partners that do not fit. */
export type Pair = { s: string; m: Tx; no: string[] };

export const pairsOf = (w: Word): Pair[] => (Object.hasOwn(PAIRS, w.key) ? PAIRS[w.key] : []);
/** The phrase in three parts: before the partner, the partner, after it. */
export const pairParts = (c: Course, p: Pair) => p.s.split(/[[\]]/).map((x) => show(c, x));
export const pairText = (c: Course, p: Pair) => pairParts(c, p).join('');
export const pairPinyin = (p: Pair) => pinyin(p.s.replace(/[[\]]/g, '')).toLowerCase();
export const pairMeaning = (p: Pair, lang: Lang) => tx(p.m, lang);

const PER_LESSON = 3;
/** Questions about the partners of some words, for the end of a lesson. */
export function pairItems(words: Word[]): Item[] {
  const used = new Set<string>();
  const out: Item[] = [];
  for (const w of shuffle(words)) {
    if (out.length === PER_LESSON) break;
    // 喝水 belongs to both 喝 and 水: ask it once.
    const pair = shuffle(pairsOf(w)).find((p) => !used.has(pairText(w.c, p)));
    if (!pair) continue;
    used.add(pairText(w.c, pair));
    out.push({ w, type: 'pair', pair, opts: shuffle([{ l: pairParts(w.c, pair)[1], ok: true }, ...pair.no.map((l) => ({ l, ok: false }))]) });
  }
  return out;
}
