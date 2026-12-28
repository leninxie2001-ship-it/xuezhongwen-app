import * as Speech from 'expo-speech';
import { ALL, Course, LOCALE, Unit, Word } from './data';
import { Lang } from './i18n';

export type QType = 'mean' | 'hanzi' | 'listen' | 'py' | 'gap';
export type Opt = { l: string; ok: boolean };
export type Item = { w: Word; type: QType; opts: Opt[] };

export const shuffle = <T,>(a: T[]): T[] => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

export const meaning = (w: Word, lang: Lang) => (w.c !== 'zh' ? w.zh : lang === 'es' ? w.es : w.en);
export const exMeaning = (w: Word, lang: Lang) => (w.c !== 'zh' ? w.xzh : lang === 'es' ? w.xes : w.xen);
export const unitTitle = (u: Unit, lang: Lang) => (u.c !== 'zh' ? u.zh : `${u.zh} · ${lang === 'es' ? u.es : u.en}`);

/** Question types of a lesson. Spelling shows how a word sounds in English and Spanish, so a gap replaces the pinyin. */
export const lessonTypes = (c: Course): QType[] => ['mean', 'hanzi', 'listen', c === 'zh' ? 'py' : 'gap'];
export const reviewTypes = (c: Course): QType[] => ['mean', 'hanzi', c === 'zh' ? 'py' : 'gap'];

/** Without the article that Spanish nouns are taught with. */
export const bare = (w: Word) => (w.c === 'es' ? w.h.replace(/^(el|la|los|las) /, '') : w.h);
/** The example with the word left out, or null when the example has it in another form. */
export function gapped(w: Word): string | null {
  if (w.c === 'zh') return null;
  const at = w.ex.toLowerCase().search(new RegExp(`(?<![a-zà-ÿ'])${bare(w).toLowerCase()}(?![a-zà-ÿ'])`));
  return at < 0 ? null : `${w.ex.slice(0, at)}____${w.ex.slice(at + bare(w).length)}`;
}
/** The question type, or another one when the example cannot have a gap. */
export const usable = (w: Word, type: QType): QType => (type === 'gap' && !gapped(w) ? 'mean' : type);

export function label(w: Word, type: QType, lang: Lang) {
  return type === 'mean' ? meaning(w, lang) : type === 'py' ? w.p : type === 'gap' ? bare(w) : w.h;
}

/** Two words of the English or Spanish course with a meaning in common would both be right answers. */
export const sameMeaning = (a: Word, b: Word) =>
  a.c === 'zh' ? a.en === b.en || a.es === b.es : a.zh.split('；').some((x) => b.zh.split('；').includes(x));

export function options(w: Word, type: QType, lang: Lang): Opt[] {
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

export function makeItems(words: Word[], types: QType[], lang: Lang): Item[] {
  return shuffle(words).map((w, k) => { const type = usable(w, types[k % types.length]); return { w, type, opts: options(w, type, lang) }; });
}

/** Font size for a word on one line: hanzi keep the full size, long words get smaller. */
export const fit = (w: Word, max: number, width = 300) => (w.c === 'zh' ? max : Math.round(Math.min(max * 0.7, width / (w.h.length * 0.62))));

export function say(text: string, c: Course, more: { pitch?: number; onDone?: () => void } = {}) {
  Speech.stop();
  Speech.speak(text, { language: LOCALE[c], rate: 0.85, ...more });
}
export const hush = () => { Speech.stop(); };
