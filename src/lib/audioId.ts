// The name of a recording. scripts/audio/list.mjs uses it too, so a change here means recording everything again.
import type { Course } from './data';

/** f = the woman who reads almost everything, m = the man in conversations and exams. */
export type Voice = 'f' | 'm';

/** cyrb53, a hash of 53 bits: two different texts practically never share one. */
function hash(s: string) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    a = Math.imul(a ^ ch, 2654435761);
    b = Math.imul(b ^ ch, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
export const audioId = (c: Course, v: Voice, text: string) => `${c}/${v}${hash(text)}`;
