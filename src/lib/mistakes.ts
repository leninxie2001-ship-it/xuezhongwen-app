import type { Course } from './data';
import { Exam, examOf, MockQ } from './mock';

// Mistakes from mock exams, planned for review next to the words (lib/srs.ts).
// key = mock:{course}-{level}:{hash of the question}. Not its number, so that new questions in an exam do not mix them up.
// A question that was changed since then is not found any more and is left out.

const PRE = 'mock:';
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
export const isMistakeKey = (key: string) => key.startsWith(PRE);
export const mistakeKey = (c: Course, lv: number, q: MockQ) =>
  `${PRE}${c}-${lv}:${hash(JSON.stringify([q.part, q.lines, q.q, q.shape, q.typed, q.opts[q.ok]]))}`;

const books = new Map<Exam, Map<string, MockQ>>();
export type Mistake = { key: string; c: Course; q: MockQ };
/** The question of a key, or undefined when it is of another course or no longer exists. */
export function mistakeOf(key: string, course: Course): Mistake | undefined {
  if (!isMistakeKey(key) || !key.startsWith(`${PRE}${course}-`)) return undefined;
  const lv = Number(key.split(':')[1].split('-')[1]), exam = examOf(course, lv);
  if (!exam) return undefined;
  let book = books.get(exam);
  if (!book) books.set(exam, book = new Map(exam.qs.filter((q) => !q.open).map((q) => [mistakeKey(course, lv, q), q])));
  const q = book.get(key);
  return q && { key, c: course, q };
}
