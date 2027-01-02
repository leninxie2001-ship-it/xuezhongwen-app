// Cuts pinyin into the units of the speech model: initial + final with its tone mark ("hǎo" = h, ǎo).

const HEADS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'];
const TAILS = 'a o e i u ü ai ei ui ao ou iu ie ue üe er an en in un ang eng ing ong ia ua uo uai iao ian uan iang uang iong'.split(' ');
const ONLY_WITH: Record<string, RegExp> = { ong: /^(?!y$|w$).|^y$/, ü: /^[nl]$/, üe: /^[nl]$/ };
const MARKS = ['', '\u0304', '\u0301', '\u030c', '\u0300'];
export type Syl = { head: string; tail: string; /** 0 = light */ tone: number };

const flat = (s: string) => s.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC');
const toneOf = (s: string) => { const n = s.normalize('NFD'); const k = MARKS.findIndex((m, i) => i > 0 && n.includes(m)); return Math.max(0, k); };

/** Puts the mark where pinyin writes it: on a or e, on the o of ou, otherwise on the last vowel. */
export function marked(tail: string, tone: number) {
  if (!tone) return tail;
  let at = tail.search(/[ae]/);
  if (at < 0) at = tail.indexOf('ou');
  if (at < 0) for (let i = tail.length - 1; i >= 0; i--) if ('iouü'.includes(tail[i])) { at = i; break; }
  if (at < 0) return tail;
  return (tail.slice(0, at + 1) + MARKS[tone] + tail.slice(at + 1)).normalize('NFC');
}
export const spell = (s: Syl) => s.head + marked(s.tail, s.tone);

/**
 * The syllables of a word, one for each character (n). Null if it cannot be cut so.
 * A final r (哪儿 nǎr) belongs to a 儿 of its own.
 */
export function cut(pinyin: string, n: number): Syl[] | null {
  const src = pinyin.normalize('NFC').toLowerCase().replace(/[^\p{L}]+/gu, '·').replace(/^·|·$/g, '');
  // A syllable starts with a vowel only after a space or apostrophe (zhǐnéng is zhǐ + néng), but not every list keeps to that.
  const go = (at: number, left: number, strict: boolean): Syl[] | null => {
    while (src[at] === '·') at++;
    if (at >= src.length) return left === 0 ? [] : null;
    if (!left) return null;
    if (src[at] === 'r' && (at + 1 === src.length || src[at + 1] === '·')) { const rest = go(at + 1, left - 1, strict); if (rest) return [{ head: '', tail: 'er', tone: 0 }, ...rest]; }
    for (const head of [...HEADS, '']) {
      if (!src.startsWith(head, at) || (!head && strict && at > 0 && src[at - 1] !== '·')) continue;
      for (let len = 4; len > 0; len--) {
        const part = src.slice(at + head.length, at + head.length + len);
        if (part.length < len || part.includes('·')) continue;
        const tail = flat(part);
        if (!TAILS.includes(tail) || (ONLY_WITH[tail] && !ONLY_WITH[tail].test(head)) || (!head && !/^[aoe]/.test(tail))) continue;
        const rest = go(at + head.length + len, left - 1, strict);
        if (rest) return [{ head, tail, tone: toneOf(part) }, ...rest];
      }
    }
    return null;
  };
  return go(0, n, true) ?? go(0, n, false);
}
