import { ALL, Word } from './data';
import { bare, sameMeaning } from './quiz';

// Answers that are typed from memory. The Chinese course asks for pinyin, because not every phone has a Chinese keyboard;
// whoever has one may type the characters.

/** Small letters without accents, spaces and signs. ü can be typed as v or u. */
const plain = (s: string, c: Word['c']) => {
  const x = s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}]/gu, '');
  return c === 'zh' ? x.replace(/v/g, 'u') : x;
};
const asked = (w: Word) => (w.c === 'zh' ? w.p : bare(w));

/** Words that are short enough and written only one way. */
export const canType = (w: Word) => (w.c === 'zh' ? w.h.length <= 3 : bare(w).length <= 14) && /^[\p{L}\u0300-\u036f '’-]+$/u.test(asked(w));
/** The first letter and how long it is, so that one meaning leads to one word. */
export const hint = (w: Word) => (w.c === 'zh' ? `${asked(w)[0].normalize('NFD')[0]}… · ${'□'.repeat(w.h.length)}` : [...bare(w)].map((x, i) => (i === 0 || !/\p{L}/u.test(x) ? x : '_')).join(' '));

export type Verdict = 'right' | /** Accents are missing, or the article is another one. */ 'near' | /** Another word with the same meaning. */ 'also' | 'wrong';
export function judge(w: Word, typed: string): Verdict {
  const given = typed.trim();
  if (w.c === 'zh' && given === w.h) return 'right';
  const x = plain(w.c === 'es' ? given.replace(/^(el|la|los|las) +/i, '') : given, w.c);
  if (!x) return 'wrong';
  if (x === plain(asked(w), w.c)) {
    // The article may be left out, but not be another one.
    const exact = given.toLowerCase().normalize('NFC');
    return w.c !== 'es' || [w.h, bare(w)].some((o) => o.toLowerCase() === exact) ? 'right' : 'near';
  }
  return ALL.some((o) => o.c === w.c && o.key !== w.key && sameMeaning(o, w) && (plain(asked(o), o.c) === x || (w.c === 'zh' && o.h === given))) ? 'also' : 'wrong';
}
