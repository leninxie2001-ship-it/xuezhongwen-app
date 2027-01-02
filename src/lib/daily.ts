import { ALL, Course, Word } from './data';
import { dueWords } from './due';
import type { Lang } from './i18n';
import { canJudge } from './hear/engine';
import { shuffle } from './quiz';
import { Cards, dayNow } from './srs';
import { isText, levelsWithStages, Line, pinyin, show, stagesOf, stepOpen, Talk } from './teach';

// The task of the day, next to the lesson: words at the start, whole sentences later, and a story for those who can tell one.

export type Kind = 'words' | 'say' | 'story';
export const KINDS: Kind[] = ['words', 'say', 'story'];
export const WORDS = 10, SAYS = 3;

/** HSK 1 and 2 are about A1. */
const FIRST: Record<Course, { say: number; story: number }> = { zh: { say: 3, story: 5 }, es: { say: 2, story: 4 }, en: { say: 2, story: 4 } };
/** What fits the level. */
export function kindOf(c: Course, lv: number): Kind {
  const from = FIRST[c];
  return lv >= from.story && textsOf(c, lv).length ? 'story' : lv >= from.say ? 'say' : 'words';
}

/** The short texts of a level; of the one below when it has none. Those of stages that are open come alone. */
function textsOf(c: Course, lv: number, best?: Record<string, number>): Talk[] {
  const has = levelsWithStages(c).filter((l) => l <= lv && stagesOf(c, l).some((x) => x.talks.some(isText))).sort((a, b) => b - a)[0];
  // Somebody below the first text gets the easiest ones.
  const l = has ?? levelsWithStages(c).sort((a, b) => a - b).find((n) => stagesOf(c, n).some((x) => x.talks.some(isText)));
  if (l == null) return [];
  const stages = stagesOf(c, l), open = best ? stages.filter((_, k) => stepOpen(best, c, l, k, 'd')) : [];
  const of = (a: typeof stages) => a.flatMap((x) => x.talks.filter(isText));
  return of(open).length ? of(open) : of(stages);
}
export const hasStory = (c: Course) => textsOf(c, 9).length > 0;
/** Another one each day. */
export function storyToday(c: Course, lv: number, best: Record<string, number>): Talk | undefined {
  const a = textsOf(c, lv, best);
  return a[dayNow() % a.length];
}
/** Short enough to say in one go: a recording ends after 15 seconds. */
export const sayable = (c: Course, l: Line) => { const s = show(c, l.s); return c === 'zh' ? s.length <= 34 : s.length <= 110; };
export const readingOf = (c: Course, l: Line) => (c === 'zh' ? pinyin(l.s) : undefined);

/** What is due first, then other words that were learned. */
export function wordsToday(cards: Cards, c: Course, learned: Word[]): Word[] {
  const due = dueWords(cards, c);
  return [...new Set([...due, ...shuffle(learned)])].slice(0, WORDS);
}
/** Sentences with learned words: of this level if possible, not too long, and such that the app can check. */
export function saysToday(c: Course, lv: number, learned: Word[]): Word[] {
  const fits = (w: Word) => (c === 'zh' ? w.ex.length >= 4 && w.ex.length <= 22 : w.ex.length <= 70);
  const mine = learned.filter((w) => w.lv === lv && fits(w)), pool = shuffle(mine.length >= SAYS ? mine : ALL.filter((w) => w.c === c && w.lv === lv && fits(w)).slice(0, 30));
  const good = pool.filter((w) => canJudge(c, w.ex));
  return [...new Map([...good, ...pool].map((w) => [w.ex, w])).values()].slice(0, SAYS);
}

// ---- texts ----

type Texts = {
  title: string; lesson: string; kinds: Record<Kind, string>; allDone: string; for: string; other: string; done: string;
  listen: string; toSay: string; line: (a: number, b: number) => string; long: string; next: string; skip: string; tell: string; tellS: string; peek: string; hide: string; told: string; lessonNext: string; finish: string;
};
const en: Texts = {
  title: 'Today', lesson: 'Finish 1 lesson', kinds: { words: `Practise ${WORDS} words`, say: `Say ${SAYS} sentences`, story: 'Tell a story' },
  allDone: 'Everything done for today!', for: 'Chosen for your level. You can take another one.', other: 'Do this', done: 'Task done!',
  listen: 'First listen to the whole story.', toSay: 'Now say it', line: (a, b) => `${a} of ${b}`, long: 'This one is long. Just listen and read along.', next: 'Next', skip: 'I cannot speak now',
  tell: 'Now tell it yourself', tellS: 'Say it out loud in your own words. The meaning helps you. Nothing is recorded or marked here.', peek: 'Show the story', hide: 'Hide the story', told: 'I told it', lessonNext: 'Now a lesson', finish: 'Done',
};
const es: Texts = {
  title: 'Hoy', lesson: 'Termina 1 lección', kinds: { words: `Practica ${WORDS} palabras`, say: `Di ${SAYS} frases`, story: 'Cuenta una historia' },
  allDone: '¡Ya hiciste todo lo de hoy!', for: 'Elegida para tu nivel. Puedes tomar otra.', other: 'Hacer esta', done: '¡Tarea hecha!',
  listen: 'Primero escucha toda la historia.', toSay: 'Ahora dila tú', line: (a, b) => `${a} de ${b}`, long: 'Esta es larga. Solo escucha y lee.', next: 'Siguiente', skip: 'Ahora no puedo hablar',
  tell: 'Ahora cuéntala tú', tellS: 'Cuéntala en voz alta con tus palabras. El significado te ayuda. Aquí no se graba ni se corrige nada.', peek: 'Ver la historia', hide: 'Ocultar la historia', told: 'Ya la conté', lessonNext: 'Ahora una lección', finish: 'Listo',
};
const zh: Texts = {
  title: '今天的任务', lesson: '学完 1 课', kinds: { words: `背 ${WORDS} 个单词`, say: `说 ${SAYS} 个句子`, story: '讲一个故事' },
  allDone: '今天的任务都完成了！', for: '按你的等级选好了，也可以换一个。', other: '开始', done: '这个任务完成了！',
  listen: '先听一遍整个故事。', toSay: '开始跟着说', line: (a, b) => `第 ${a} 句，共 ${b} 句`, long: '这一句比较长，听一听、跟着读就行。', next: '下一句', skip: '现在不方便说话',
  tell: '现在自己讲一遍', tellS: '用自己的话大声讲出来，可以看着中文意思讲。这一步不录音，也不打分。', peek: '看原文', hide: '收起原文', told: '我讲完了', lessonNext: '再学一课', finish: '完成',
};
export const DAILY: Record<Lang, Texts> = { en, es, zh };
