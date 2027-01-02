import { ALL, BY, Course, Unit, Word } from './data';
import { Lang } from './i18n';
import type { Pair } from './pairs';
import { canType } from './typed';

/** type: written from memory, without answers to pick from (lib/typed.ts). */
export type QType = 'mean' | 'hanzi' | 'listen' | 'py' | 'gap' | 'type';
export type Opt = { l: string; ok: boolean };
/** pair: which word goes with this one (lib/pairs.ts). */
export type Item = { w: Word; opts: Opt[] } & ({ type: QType; pair?: undefined } | { type: 'pair'; pair: Pair });

export const shuffle = <T,>(a: T[]): T[] => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

export const meaning = (w: Word, lang: Lang) => (w.c !== 'zh' ? w.zh : lang === 'es' ? w.es : w.en);
export const exMeaning = (w: Word, lang: Lang) => (w.c !== 'zh' ? w.xzh : lang === 'es' ? w.xes : w.xen);
export const unitTitle = (u: Unit, lang: Lang) => (u.c !== 'zh' ? u.zh : `${u.zh} · ${lang === 'es' ? u.es : u.en}`);

/** Question types of a test. Spelling shows how a word sounds in English and Spanish, so a gap replaces the pinyin. */
export const lessonTypes = (c: Course): QType[] => ['mean', 'hanzi', 'listen', c === 'zh' ? 'py' : 'gap'];
/** Right after the cards: recognise the word. At the end of the lesson: remember it, or use it in a sentence. */
export const CHECK: QType[] = ['mean', 'listen', 'hanzi'];
export const finalTypes = (c: Course): QType[] => ['type', 'gap', c === 'zh' ? 'py' : 'listen', 'gap', 'type'];
/** Review gets harder as a word gets known: first pick it, then write it or find it in a sentence. */
export const reviewTypes = (c: Course, strong: boolean): QType[] => (strong ? ['type', 'gap'] : ['mean', 'hanzi', c === 'zh' ? 'py' : 'gap']);

/** Without the article that Spanish nouns are taught with. */
export const bare = (w: Word) => (w.c === 'es' ? w.h.replace(/^(el|la|los|las) /, '') : w.h);
/** Chinese has no spaces: the word must be there once, and not as a part of a longer word (好 in 你好). */
function gappedZh({ h, ex }: Word): string | null {
  const at = ex.indexOf(h), end = at + h.length;
  if (at < 0 || ex.indexOf(h, at + 1) >= 0 || ex.replace(/[^\p{Script=Han}]/gu, '').length < h.length + 2) return null;
  for (let a = Math.max(0, at - 3); a <= at; a++) for (let b = end; b <= Math.min(ex.length, a + 5); b++) if (b - a > h.length && BY[ex.slice(a, b)]) return null;
  return `${ex.slice(0, at)}____${ex.slice(end)}`;
}
/** The example with the word left out, or null when the example has it in another form. */
export function gapped(w: Word): string | null {
  if (w.c === 'zh') return gappedZh(w);
  const at = w.ex.toLowerCase().search(new RegExp(`(?<![a-zà-ÿ'])${bare(w).toLowerCase()}(?![a-zà-ÿ'])`));
  return at < 0 ? null : `${w.ex.slice(0, at)}____${w.ex.slice(at + bare(w).length)}`;
}
/** The question type, or another one when the example cannot have a gap. */
export const usable = (w: Word, type: QType): QType => (type === 'gap' && !gapped(w) ? 'mean' : type === 'type' && !canType(w) ? 'hanzi' : type);

export function label(w: Word, type: QType, lang: Lang) {
  return type === 'mean' ? meaning(w, lang) : type === 'py' ? w.p : type === 'gap' ? bare(w) : w.h;
}

/** Two words of the English or Spanish course with a meaning in common would both be right answers. */
export const sameMeaning = (a: Word, b: Word) =>
  a.c === 'zh' ? a.en === b.en || a.es === b.es : a.zh.split('；').some((x) => b.zh.split('；').includes(x));

export function options(w: Word, type: QType, lang: Lang): Opt[] {
  if (type === 'type') return [];
  const pool = shuffle(ALL.filter((x) => x.c === w.c && x.key !== w.key && (type !== 'listen' || x.p !== w.p) && (w.c === 'zh' ? meaning(x, lang) !== meaning(w, lang) : !sameMeaning(x, w))
    && (x.u === w.u || (x.lv === w.lv && Math.random() < 0.3))));
  const seen = new Set([label(w, type, lang)]);
  const o: Opt[] = [{ l: label(w, type, lang), ok: true }];
  for (const x of pool) {
    if (o.length >= 4) break;
    const l = label(x, type, lang);
    if (!seen.has(l)) { seen.add(l); o.push({ l, ok: false }); }
  }
  return shuffle(o);
}

export function makeItems(words: Word[], types: QType[] | ((w: Word) => QType[]), lang: Lang): Item[] {
  return shuffle(words).map((w, k) => { const of = typeof types === 'function' ? types(w) : types, type = usable(w, of[k % of.length]); return { w, type, opts: options(w, type, lang) }; });
}

/** Font size for a word on one line: hanzi keep the full size, long words get smaller. */
export const fit = (w: Word, max: number, width = 300) => (w.c === 'zh' ? max : Math.round(Math.min(max * 0.7, width / (w.h.length * 0.62))));

export { hush, say } from './voice';
