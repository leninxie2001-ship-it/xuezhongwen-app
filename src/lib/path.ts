import { router } from 'expo-router';
import { Course, UNITS } from './data';
import type { Lang, Strings } from './i18n';
import { unitTitle } from './quiz';
import { storiesOf, storyId } from './story';
import { isText, levelTestId, levelTestOpen, stagesOf, stageUnits, stepId, stepOpen, STEPS, title, unitOpen } from './teach';

/** What the path of a level shows, from top to bottom: stage headings, word lessons, and what follows the words. */
export type Node = { id: string; head?: string; unit?: number; step?: 'g' | 'd' | 'r' | 't' | 'l'; k: number; open: boolean };

/** free: everything is open, for an admin. */
export function pathOf(c: Course, lv: number, best: Record<string, number>, lang: Lang, free: boolean): Node[] {
  const stages = stagesOf(c, lv), stories = storiesOf(c, lv);
  const lesson = (i: number, k = 0): Node => ({ id: UNITS[i].id, unit: i, k, open: free || unitOpen(best, i) });
  // The stories that come after lesson number n of the level. They are open from the start and hold nothing up.
  const storiesAfter = (n: number) => stories.flatMap((x, k): Node[] => (x.after === n ? [{ id: storyId(c, lv, k), step: 'r', k, open: true }] : []));
  if (!stages.length) return UNITS.flatMap((u, i) => (u.c === c && u.lv === lv ? [i] : [])).flatMap((i, n) => [lesson(i), ...storiesAfter(n + 1)]);
  return [
    ...stages.flatMap((x, k): Node[] => [
      { id: `head${k}`, head: title(x.title, lang), k, open: false },
      ...stageUnits(c, lv, k).map((i) => lesson(i, k)),
      ...STEPS.flatMap((step): Node[] => [
        ...(step === 't' ? storiesAfter(stages.slice(0, k + 1).reduce((n, y) => n + y.units, 0)) : []),
        { id: stepId(c, lv, k, step), step, k, open: free || stepOpen(best, c, lv, k, step) },
      ]),
    ]),
    { id: levelTestId(c, lv), step: 'l', k: stages.length, open: free || levelTestOpen(best, c, lv) },
  ];
}

export const openNode = (c: Course, lv: number, n: Node) => (n.unit != null ? router.push(`/lesson/${n.unit}`)
  : n.step === 'r' ? router.push({ pathname: '/story', params: { c, lv, k: n.k } })
  : router.push({ pathname: '/stage', params: { c, lv, k: n.k, step: n.step } }));

const texts = (c: Course, lv: number, n: Node) => !!stagesOf(c, lv)[n.k]?.talks.some(isText);
export const nodeName = (c: Course, lv: number, n: Node, lang: Lang, t: Strings) => (n.unit != null ? unitTitle(UNITS[n.unit], lang)
  : n.step === 'r' ? title(storiesOf(c, lv)[n.k].title, lang) : { g: t.gram, d: texts(c, lv, n) ? t.texts : t.talks, t: t.stTest, l: t.lvTest }[n.step!]);
export function nodeInfo(c: Course, lv: number, n: Node, t: Strings) {
  if (n.unit != null) return `${UNITS[n.unit].words.length} ${t.words}`;
  const stage = stagesOf(c, lv)[n.k];
  return n.step === 'g' ? t.nPoints(stage.grammar.length) : n.step === 'd' ? (texts(c, lv, n) ? t.nTexts : t.nTalks)(stage.talks.length) : n.step === 'r' ? t.stories : t.nAsks(n.step === 't' ? 12 : 20);
}
