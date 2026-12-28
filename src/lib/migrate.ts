import { UNITS } from './data';
import { LEGACY_UNITS } from './legacy';

/**
 * Lesson results from the old HSK 2.0 course, moved to the lessons of the new syllabus.
 * A new lesson counts as done when at least half of its words were in old lessons the learner finished;
 * its score is the average score of those old lessons.
 */
export function moveProgress(old: Record<string, number>): Record<string, number> {
  const known = new Map<string, number>();
  for (const [k, pct] of Object.entries(old)) {
    // The first version stored HSK 1 progress by unit number ("0".."14") instead of "1-0".."1-14".
    const words = LEGACY_UNITS[k.includes('-') ? k : `1-${k}`];
    if (words) for (const h of words.split(' ')) known.set(h, pct);
  }
  const best: Record<string, number> = {};
  for (const u of UNITS.filter((x) => x.c === 'zh')) {
    const got = u.words.flatMap((w) => known.get(w.h) ?? []);
    if (got.length > 0 && got.length * 2 >= u.words.length) best[u.id] = Math.round(got.reduce((a, b) => a + b, 0) / got.length);
  }
  return best;
}
