import { LEVEL_RAW } from './content';

// Three courses: Chinese (new HSK syllabus, published November 2025, in use since July 2026), and English and Spanish
// for Chinese speakers. See content/.

export type Course = 'zh' | 'en' | 'es';
export const COURSES: Course[] = ['zh', 'en', 'es'];
/** Voice and pronunciation scoring: British English and Spanish from Spain, like the Cambridge and DELE exams. */
export const LOCALE: Record<Course, string> = { zh: 'zh-CN', en: 'en-GB', es: 'es-ES' };

const NAMES: Record<Course, string[]> = {
  zh: ['1', '2', '3', '4', '5', '6', '7–9'], // the syllabus has a joint band for HSK 7 to 9
  en: ['A1', 'A2', 'B1', 'B2', 'C1', 'IELTS'],
  es: ['A1', 'A2', 'B1', 'B2', 'C1'],
};
const EXAMS: Record<'en' | 'es', string[]> = {
  en: ['剑桥 A1', '剑桥 A2 Key（KET）', '剑桥 B1 Preliminary（PET）', '剑桥 B2 First（FCE）', '剑桥 C1 Advanced（CAE）', '雅思 IELTS'],
  es: ['DELE A1', 'DELE A2', 'DELE B1', 'DELE B2', 'DELE C1'],
};
export const levelName = (c: Course, lv: number) => NAMES[c][lv - 1];
export const levelTitle = (c: Course, lv: number) => (c === 'zh' ? `HSK ${levelName(c, lv)}` : EXAMS[c][lv - 1]);

/**
 * h = the word being learned, p = pinyin or phonetics, ex = example sentence.
 * The Chinese course has English and Spanish meanings, the others have Chinese ones.
 * key = id in saved progress, u = index into UNITS (all courses and levels), lv = level in the course.
 */
export type Word = { key: string; c: Course; h: string; p: string; en: string; es: string; zh: string; ex: string; xen: string; xes: string; xzh: string; u: number; lv: number };
/** id = stable unit id: "3-12" in the Chinese course, "en-3-12" in the others. */
export type Unit = { id: string; c: Course; lv: number; n: number; zh: string; en: string; es: string; words: Word[] };

export const UNITS: Unit[] = [];
const PER_UNIT = 10;
const MIN_UNIT = 4; // a shorter rest joins the lesson before it

for (const c of COURSES) for (const [lvS, raw] of Object.entries(LEVEL_RAW[c])) {
  const lv = Number(lvS);
  const lines = raw.split('\n');
  let named = false; // lessons after a '#' line are as long as they are written, the ones before are cut every 10 words
  const cut = lines.findIndex((l) => l[0] === '#');
  const plain = cut < 0 ? lines.length : cut;
  let n = 0;
  let unit: Unit | undefined;
  const start = (zh: string, en: string, es: string) => {
    unit = { id: `${c === 'zh' ? '' : `${c}-`}${lv}-${n}`, c, lv, n, zh, en, es, words: [] };
    n++;
    UNITS.push(unit);
    return unit;
  };
  const numbered = () => start(`第${n + 1}课`, `Lesson ${n + 1}`, `Lección ${n + 1}`);
  lines.forEach((l, i) => {
    if (l[0] === '#') {
      named = true;
      const [zh, en = zh, es = zh] = l.slice(1).split('|');
      if (zh) start(zh, en, es);
      else numbered(); // a '#' alone: a lesson without a name, as long as it is written
      return;
    }
    if (!unit || (!named && unit.words.length === PER_UNIT && plain - i >= MIN_UNIT)) unit = numbered();
    const base = { c, u: UNITS.length - 1, lv, en: '', es: '', zh: '', xen: '', xes: '', xzh: '' };
    if (c === 'zh') {
      const [h, p, en, es, ex, xen, xes] = l.split('|');
      unit.words.push({ ...base, key: h, h, p, en, es, ex, xen, xes });
    } else {
      const [h, p, zh, ex, xzh] = l.split('|');
      unit.words.push({ ...base, key: `${c}:${h}`, h, p, zh, ex, xzh });
    }
  });
}

export const levelsOf = (c: Course) => Object.keys(LEVEL_RAW[c]).map(Number);
export const ALL: Word[] = UNITS.flatMap((u) => u.words);
export const BY: Record<string, Word> = Object.fromEntries(ALL.map((w) => [w.key, w]));
