import * as Speech from 'expo-speech';
import { ALL, Word } from './data';
import { Lang } from './i18n';

export type QType = 'mean' | 'hanzi' | 'listen' | 'py';
export type Opt = { l: string; ok: boolean };
export type Item = { w: Word; type: QType; opts: Opt[] };

export const shuffle = <T,>(a: T[]): T[] => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

export const meaning = (w: Word, lang: Lang) => (lang === 'en' ? w.en : w.es);

export function label(w: Word, type: QType, lang: Lang) {
  return type === 'mean' ? meaning(w, lang) : type === 'py' ? w.p : w.h;
}

export function options(w: Word, type: QType, lang: Lang): Opt[] {
  const pool = shuffle(ALL.filter((x) => x.h !== w.h && meaning(x, lang) !== meaning(w, lang) && (type !== 'listen' || x.p !== w.p) && (x.u === w.u || (x.lv === w.lv && Math.random() < 0.3))));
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
  return shuffle(words).map((w, k) => { const type = types[k % types.length]; return { w, type, opts: options(w, type, lang) }; });
}

export function say(text: string) {
  Speech.stop();
  Speech.speak(text, { language: 'zh-CN', rate: 0.85 });
}
