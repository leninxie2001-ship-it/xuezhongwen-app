import { ALL, Course, Word } from './data';
import type { Lang } from './i18n';
import { PAIRS } from './pairData';
import { Item, shuffle } from './quiz';
import { oneBefore, show, Tx, tx, wordPinyin } from './teach';

// Words that are often used together: 喝 + 水, transfer + money. Texts are in content/pairs/.

/** s = the phrase, with the partner in [ ]. Chinese ones have spaces between the words. r = readings that differ from the word list: 种 zhòng. */
export type Pair = { s: string; m: Tx; r?: Record<string, string> };

export const pairsOf = (w: Word): Pair[] => (Object.hasOwn(PAIRS, w.key) ? PAIRS[w.key] : []);
/** The phrase in three parts: before the partner, the partner, after it. */
export const pairParts = (c: Course, p: Pair) => p.s.split(/[[\]]/).map((x) => show(c, x));
export const pairText = (c: Course, p: Pair) => pairParts(c, p).join('');
export const pairPinyin = (p: Pair) => p.s.replace(/[[\]]/g, '').split(' ').map((w, i, all) => p.r?.[w] ?? (w === '一' && all[i + 1] && all[i - 1] !== '第' ? oneBefore(all[i + 1]) : wordPinyin(w, all[i + 1], all[i - 1]))).join(' ');
export const pairMeaning = (p: Pair, lang: Lang) => tx(p.m, lang);

const slot = (p: Pair) => (p.s[0] === '[' ? 'start' : p.s.endsWith(']') ? 'end' : 'middle');
const bare = (h: string) => h.replace(/^(el|la|los|las) /, '');
let glosses: Map<string, Set<string>> | undefined;
/** The separate meanings of a word: "illness, disease" is two. */
function glossOf(c: Course, h: string): Set<string> | undefined {
  if (!glosses) {
    glosses = new Map();
    for (const w of ALL) {
      const k = `${w.c} ${bare(w.h)}`, set = glosses.get(k) ?? new Set<string>();
      for (const g of (w.c === 'zh' ? w.en : w.zh).split(/[,;，；、]/)) set.add(g.trim().replace(/^(to|an?|the) /, ''));
      set.delete('');
      glosses.set(k, set);
    }
  }
  return glosses.get(`${c} ${h}`);
}
/** 疾病 and 病, 开 and 打开: too close to be right and wrong in one question. */
function alike(c: Course, a: string, b: string): boolean {
  if (c === 'zh' && (a.includes(b) || b.includes(a))) return true;
  const x = glossOf(c, a), y = glossOf(c, b);
  return !!x && !!y && [...x].some((g) => y.has(g));
}

/** Partners from other phrases of the level, from the same place in the phrase. The question shows the meaning, so they are wrong. */
function wrongOnes(w: Word, p: Pair, level: { w: Word; p: Pair }[]): string[] {
  const right = pairParts(w.c, p)[1];
  // Not what goes with the same word in another phrase (a big house, a large house), nor what means the same.
  const taken = new Set([right, ...pairsOf(w).map((x) => pairParts(w.c, x)[1])]);
  const means = new Set(p.m);
  const out: string[] = [];
  for (const near of [true, false]) for (const x of shuffle(level)) {
    if (out.length === 3) return out;
    const l = pairParts(w.c, x.p)[1];
    if ((near && slot(x.p) !== slot(p)) || taken.has(l) || alike(w.c, right, l) || x.p.m.some((m) => means.has(m))) continue;
    taken.add(l);
    out.push(l);
  }
  return out;
}

const PER_LESSON = 3;
/** Questions about the partners of some words, for the end of a lesson. */
export function pairItems(words: Word[]): Item[] {
  if (!words.some((w) => pairsOf(w).length)) return [];
  const level = ALL.filter((w) => w.c === words[0].c && w.lv === words[0].lv).flatMap((w) => pairsOf(w).map((p) => ({ w, p })));
  const used = new Set<string>();
  const out: Item[] = [];
  for (const w of shuffle(words)) {
    if (out.length === PER_LESSON) break;
    // 喝水 belongs to both 喝 and 水: ask it once.
    const pair = shuffle(pairsOf(w)).find((p) => !used.has(pairText(w.c, p)));
    if (!pair) continue;
    const no = wrongOnes(w, pair, level);
    if (no.length < 3) continue;
    used.add(pairText(w.c, pair));
    out.push({ w, type: 'pair', pair, opts: shuffle([{ l: pairParts(w.c, pair)[1], ok: true }, ...no.map((l) => ({ l, ok: false }))]) });
  }
  return out;
}
