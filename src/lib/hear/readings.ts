import { ALL } from '../data';
import { cut, Syl } from './pinyin';

// How a Chinese text is read aloud, from the word list. Every character may have more than one right reading.

const HAN = /\p{Script=Han}/u;
/** Said in two ways by everybody, whatever the word list writes. */
const ALSO: Record<string, Syl> = { 谁: { head: 'sh', tail: 'ui', tone: 2 }, 哪: { head: 'n', tail: 'ei', tone: 3 }, 那: { head: 'n', tail: 'ei', tone: 4 }, 这: { head: 'zh', tail: 'ei', tone: 4 } };
const words = new Map<string, Syl[]>(), single = new Map<string, Syl[]>();
function load() {
  for (const w of ALL) {
    if (w.c !== 'zh') continue;
    const chars = [...w.h].filter((x) => HAN.test(x));
    // "zhǒng|… (zhòng) to plant": a second reading stands in the meaning
    const also = chars.length === 1 ? [...w.en.matchAll(/\((\p{L}+)\)/gu)].map((m) => m[1]).filter((p) => /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(p)) : [];
    for (const p of [w.p, ...also]) {
      const row = cut(p, chars.length);
      if (!row) continue;
      if (p === w.p && !words.has(chars.join(''))) words.set(chars.join(''), row);
      row.forEach((s, i) => {
        const list = single.get(chars[i]) ?? single.set(chars[i], []).get(chars[i])!;
        if (!list.some((o) => o.head === s.head && o.tail === s.tail && o.tone === s.tone)) list.push(s);
      });
    }
  }
}

/** For every Chinese character of the text the readings that count as right. Null when something in it cannot be read. */
export function readings(text: string, pinyin?: string): { ch: string; wants: Syl[] }[] | null {
  if (!words.size) load();
  const chars = [...text].filter((x) => HAN.test(x));
  if (!chars.length || /[\p{Script=Latin}\d]/u.test(text)) return null;
  const given = pinyin ? cut(pinyin, chars.length) : null;
  const out: { ch: string; wants: Syl[] }[] = [];
  if (given) given.forEach((s, i) => out.push({ ch: chars[i], wants: [s] }));
  else for (let i = 0; i < chars.length;) {
    let len = Math.min(4, chars.length - i);
    while (len > 1 && !words.has(chars.slice(i, i + len).join(''))) len--;
    const row = len > 1 ? words.get(chars.slice(i, i + len).join('')) : null;
    if (row) row.forEach((s, k) => out.push({ ch: chars[i + k], wants: [s] }));
    else {
      const all = single.get(chars[i]);
      if (!all) return null;
      out.push({ ch: chars[i], wants: [...all] });
    }
    i += len;
  }
  out.forEach((o, i) => {
    const first = o.wants[0], more = (tones: number[]) => tones.forEach((tone) => { if (!o.wants.some((s) => s.tone === tone && s.tail === first.tail && s.head === first.head)) o.wants.push({ ...first, tone }); });
    if (ALSO[o.ch]) o.wants.push(ALSO[o.ch]);
    // Light syllables have no tone of their own, and 一 and 不 change theirs.
    if (o.wants.some((s) => !s.tone) || ((o.ch === '一' || o.ch === '不') && chars.length > 1)) more([0, 1, 2, 3, 4]);
    // The first of two third tones rises.
    if (o.wants.some((s) => s.tone === 3) && out[i + 1]?.wants.some((s) => s.tone === 3)) more([2]);
  });
  return out;
}
