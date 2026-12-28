import { LEVEL_RAW } from './content';

// Words follow the new HSK syllabus (published November 2025, in use since July 2026). See content/.

/** Level 7 holds the syllabus's joint band for HSK 7 to 9. */
export const levelName = (lv: number) => (lv === 7 ? '7–9' : String(lv));

/** u = index into UNITS (all levels), lv = HSK level, id = stable unit id like "3-12" */
export type Word = { h: string; p: string; en: string; es: string; ex: string; xen: string; xes: string; u: number; lv: number };
export type Unit = { id: string; lv: number; n: number; zh: string; en: string; es: string; words: Word[] };

export const UNITS: Unit[] = [];
const PER_UNIT = 10;
const MIN_UNIT = 4; // a shorter rest joins the lesson before it

for (const [lvS, raw] of Object.entries(LEVEL_RAW)) {
  const lv = Number(lvS);
  const lines = raw.split('\n');
  const named = lines[0][0] === '#';
  let n = 0;
  let unit: Unit | undefined;
  const start = (zh: string, en: string, es: string) => {
    unit = { id: `${lv}-${n}`, lv, n, zh, en, es, words: [] };
    n++;
    UNITS.push(unit);
    return unit;
  };
  lines.forEach((l, i) => {
    if (l[0] === '#') {
      const [zh, en, es] = l.slice(1).split('|');
      start(zh, en, es);
      return;
    }
    if (!unit || (!named && unit.words.length === PER_UNIT && lines.length - i >= MIN_UNIT)) unit = start(`第${n + 1}课`, `Lesson ${n + 1}`, `Lección ${n + 1}`);
    const [h, p, en, es, ex, xen, xes] = l.split('|');
    unit.words.push({ h, p, en, es, ex, xen, xes, u: UNITS.length - 1, lv });
  });
}

export const LEVELS = [...new Set(UNITS.map((u) => u.lv))].sort((a, b) => a - b);
export const unitsOf = (lv: number) => UNITS.filter((u) => u.lv === lv);
export const ALL: Word[] = UNITS.flatMap((u) => u.words);
export const BY: Record<string, Word> = Object.fromEntries(ALL.map((w) => [w.h, w]));
