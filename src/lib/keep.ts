import { Course, levelsOf, UNITS } from './data';
import type { Lang } from './i18n';
import { GOALS, LOOK_TEXT, Look, PARTS, pieceId, tally } from './look';
import { levelTestId, PASS, stagesOf, stepId, STEPS } from './teach';

// What helps learners to come back: cards that save a streak, a weekly goal for two friends, and how near the next piece is.

const pad = (n: number) => String(n).padStart(2, '0');
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const back = (n: number, from = new Date()) => { const d = new Date(from); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return key(d); };

// ---- cards that save a streak ----

export const CARD_WINS = 10;
export const CARD_RUN = 5;
/** w: PKs won since there are cards. run: won in a row now. hold: `run` before the game that is being played. runs: cards for wins in a row. used: the days that were saved. */
export type Shield = { w: number; run: number; hold: number; runs: number; used: string[] };
export const NO_SHIELD: Shield = { w: 0, run: 0, hold: 0, runs: 0, used: [] };
export const cardsLeft = (c: Shield) => Math.max(0, Math.floor(c.w / CARD_WINS) + c.runs - c.used.length);
/** A game counts as not won until it is, so leaving in the middle ends the row. Never for games with the computer. */
export const pkBegan = (c: Shield): Shield => ({ ...c, hold: c.run, run: 0 });
export function pkEnded(c: Shield, won: boolean): Shield {
  if (!won) return { ...c, run: 0, hold: 0 };
  const run = c.hold + 1, full = run >= CARD_RUN;
  return { ...c, w: c.w + 1, run: full ? 0 : run, hold: 0, runs: c.runs + (full ? 1 : 0) };
}
/** `days`: when both devices last had a lesson. A day saved on one of them was not missed if there was a lesson on the other. */
export const mergeShield = (a: Shield, b: Shield, days: string[]): Shield => ({
  ...(b.w > a.w ? b : a), runs: Math.max(a.runs, b.runs), used: [...new Set([...a.used, ...b.used])].filter((d) => !days.includes(d)).sort(),
});
/** The days without a lesson since the last one, today not included. */
export function missedDays(last: string): string[] {
  const out: string[] = [];
  if (!last) return out;
  for (let n = 1; n < 400; n++) { const d = back(n); if (d <= last) break; out.unshift(d); }
  return out;
}
type Streak = { streak: number; last: string; shield: Shield };
/** The days that cards can save. None when there are not enough for all of them: then the cards are kept. */
export function savable({ streak, last, shield }: Streak): string[] {
  const days = missedDays(last);
  return streak > 0 && days.length <= cardsLeft(shield) ? days : [];
}

// ---- a goal for two friends ----

export const DUO_XP = 300; // each, in one week: about five lessons
export const DUO_GIFT = 50; // XP for both; not part of the weekly ranking
export type Week = { k: string; xp: number };
/** The weeks in which both reached the goal. The week before is looked at too, for whoever opens the app only after Sunday. */
export const duoWeeks = (mine: (Week | undefined)[], theirs: (Week | undefined)[]) =>
  mine.flatMap((a) => (a?.k && a.xp >= DUO_XP && theirs.some((b) => b?.k === a.k && b.xp >= DUO_XP) ? [a.k] : []));

// ---- the next piece ----

type Progress = Parameters<typeof tally>[0] & { learn: Course; levels: Record<Course, number> };
/** path: steps up to and including the level test, which gives a frame. */
type Way = 'lessons' | 'words' | 'streak' | 'xp' | 'stages' | 'kept' | 'pk' | 'quiz' | 'duo' | 'path';
export type Near = { id: string; way: Way; left: number; part: number };
/** About how many lessons one of it takes. */
const COST: Record<Way, number> = { lessons: 1, words: 0.1, streak: 1, xp: 1 / 60, stages: 6, kept: 0.2, pk: 1, quiz: 1.5, duo: 5, path: 1 };
const SOCIAL: Way[] = ['pk', 'quiz', 'duo'];
/** Pieces still to be earned, the nearest first. `days` = the streak that is still alive. */
export function nearest(s: Progress, days: number, social: boolean): Near[] {
  const n = tally({ ...s, streak: days }), out: Near[] = [];
  for (const [id, { kind, need }] of Object.entries(GOALS)) {
    if (!(kind in COST) || s.got.includes(id) || (!social && SOCIAL.includes(kind as Way))) continue;
    const left = need - n[kind];
    if (left > 0) out.push({ id, way: kind as Way, left, part: n[kind] / need });
  }
  const c = s.learn, lv = levelsOf(c).includes(s.levels[c]) ? s.levels[c] : 1, stages = stagesOf(c, lv);
  const frame = pieceId('frame', PARTS.frame[lv] as Look['frame']);
  if (stages.length && !s.got.includes(frame)) {
    const ids = [...UNITS.filter((u) => u.c === c && u.lv === lv).map((u) => u.id), ...stages.flatMap((_, k) => STEPS.map((x) => stepId(c, lv, k, x))), levelTestId(c, lv)];
    const left = ids.filter((id) => (s.best[id] ?? 0) < PASS).length;
    if (left) out.push({ id: frame, way: 'path', left, part: 1 - left / ids.length });
  }
  const far = (x: Near) => x.left * COST[x.way];
  return out.sort((a, b) => far(a) - far(b));
}
export const isSocial = (x: Near) => SOCIAL.includes(x.way);
export const isNear = (x: Near) => x.left * COST[x.way] <= 5;

// ---- texts ----

type Texts = {
  card: string; cards: (n: number) => string; how: string; wins: string; row: string; got: string;
  /** days = missed, n = the streak */
  wait: (days: number, n: number) => string; saved: (days: number, n: number) => string;
  duo: string; duoS: string; none: string; both: string; meDone: (name: string) => string; theyDone: (name: string) => string; open: string; reward: string; gift: (piece: string, weeks: number) => string; paid: string;
  near: string; nears: string; to: (x: Near) => string;
};
const what = (x: Near, lang: Lang) => {
  const l = LOOK_TEXT[lang], part = x.id.split(':')[0] as 'frame', name = l.names[x.id];
  return ['frame', 'bg', 'fur'].includes(part) ? (lang === 'zh' ? `${l.parts[part]}“${name}”` : `“${name}” (${l.parts[part].toLowerCase()})`) : `“${name}”`;
};
const some = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const en: Texts = {
  card: 'Streak card', cards: (n) => some(n, 'streak card', 'streak cards'), how: 'If you miss a day, a card keeps your streak. Win 10 PKs, or 5 in a row, to get one. Games against the computer do not count.', wins: 'PKs won', row: 'Won in a row', got: 'You got a streak card!',
  wait: (d, n) => `You missed ${some(d, 'day', 'days')}. Finish a lesson today and ${some(d, 'card keeps', 'cards keep')} your streak of ${n}.`,
  saved: (d, n) => `${some(d, 'streak card', 'streak cards')} used. Your streak goes on: ${some(n, 'day', 'days')}.`,
  duo: 'Quest with a friend', duoS: `You and a friend each earn ${DUO_XP} XP by Sunday. Then both of you get the reward.`, none: 'Add a friend below to start.', both: 'Done together! See you in next week’s quest.', meDone: (f) => `Your part is done. ${f} is still on the way.`, theyDone: (f) => `${f} is done. Now it is your turn!`, open: 'You can do it together!', reward: 'Reward for both', gift: (p, w) => `${DUO_GIFT} XP${p && ` · “${p}” ${w === 1 ? 'after this one' : `after ${w} more weeks`}`}`, paid: 'Reward received',
  near: 'Almost there', nears: 'Next for your bear',
  to: (x) => `${{ lessons: some(x.left, 'more lesson', 'more lessons'), words: some(x.left, 'more word', 'more words'), streak: some(x.left, 'more day in a row', 'more days in a row'), xp: `${x.left} more XP`, stages: some(x.left, 'more stage test', 'more stage tests'), kept: `${some(x.left, 'more word', 'more words')} right 3 times in a row in Review`, pk: some(x.left, 'more PK win', 'more PK wins'), quiz: some(x.left, 'more win in quiz race or guess the action', 'more wins in quiz race or guess the action'), duo: some(x.left, 'more quest with a friend', 'more quests with a friend'), path: x.left === 1 ? 'Pass the level test' : `${x.left} more steps, with the level test,` }[x.way]} to unlock ${what(x, 'en')}`,
};
const es: Texts = {
  card: 'Carta de racha', cards: (n) => some(n, 'carta de racha', 'cartas de racha'), how: 'Si un día no estudias, una carta guarda tu racha. Gana 10 PK, o 5 seguidos, para conseguir una. Contra el ordenador no cuenta.', wins: 'PK ganados', row: 'Ganados seguidos', got: '¡Conseguiste una carta de racha!',
  wait: (d, n) => `No estudiaste ${some(d, 'día', 'días')}. Termina una lección hoy y ${some(d, 'carta guarda', 'cartas guardan')} tu racha de ${n}.`,
  saved: (d, n) => `Usaste ${some(d, 'carta de racha', 'cartas de racha')}. Tu racha sigue: ${some(n, 'día', 'días')}.`,
  duo: 'Misión con un amigo', duoS: `Tú y un amigo ganan ${DUO_XP} XP cada uno antes de que acabe el domingo. Así los dos reciben el premio.`, none: 'Agrega un amigo abajo para empezar.', both: '¡Lo lograron juntos! La semana que viene hay otra misión.', meDone: (f) => `Tu parte está lista. ${f} sigue en camino.`, theyDone: (f) => `${f} ya terminó. ¡Ahora te toca a ti!`, open: '¡Juntos pueden!', reward: 'Premio para los dos', gift: (p, w) => `${DUO_GIFT} XP${p && ` · “${p}” ${w === 1 ? 'con esta misión' : `en ${w} semanas más`}`}`, paid: 'Premio recibido',
  near: 'Ya casi', nears: 'Lo próximo para tu oso',
  to: (x) => `${{ lessons: some(x.left, 'lección más', 'lecciones más'), words: some(x.left, 'palabra más', 'palabras más'), streak: some(x.left, 'día seguido más', 'días seguidos más'), xp: `${x.left} XP más`, stages: some(x.left, 'prueba de etapa más', 'pruebas de etapa más'), kept: `${some(x.left, 'palabra más', 'palabras más')} con 3 aciertos seguidos en Repasar`, pk: some(x.left, 'PK ganado más', 'PK ganados más'), quiz: some(x.left, 'victoria más en carrera de preguntas o adivina la acción', 'victorias más en carrera de preguntas o adivina la acción'), duo: some(x.left, 'misión con un amigo más', 'misiones con un amigo más'), path: x.left === 1 ? 'Aprueba la prueba de nivel' : `${x.left} pasos más, con la prueba de nivel,` }[x.way]} para conseguir ${what(x, 'es')}`,
};
const zh: Texts = {
  card: '保护卡', cards: (n) => `保护卡 ${n} 张`, how: '有一天没学，保护卡会保住连续天数。PK 赢满 10 次，或连续赢 5 次，就得一张。赢电脑不算。', wins: 'PK 赢了', row: '连续赢了', got: '得到一张保护卡！',
  wait: (d, n) => `有 ${d} 天没学。今天学完一课，用 ${d} 张保护卡，就能保住连续 ${n} 天。`,
  saved: (d, n) => `用了 ${d} 张保护卡，连续天数还在：${n} 天。`,
  duo: '好友任务', duoS: `你和一位好友，星期日结束前每人得到 ${DUO_XP} XP，两个人都有奖励。`, none: '先在下面加一位好友，就可以开始。', both: '你们一起完成了！下周还有新的任务。', meDone: (f) => `你的部分完成了，${f} 还在努力。`, theyDone: (f) => `${f} 已经完成了，就等你了！`, open: '一起加油！', reward: '两个人都有的奖励', gift: (p, w) => `${DUO_GIFT} XP${p && ` · ${w === 1 ? `这次完成就得到“${p}”` : `再完成 ${w} 周得到“${p}”`}`}`, paid: '奖励已收到',
  near: '快完成了', nears: '快到手的装扮',
  to: (x) => `${{ lessons: `再学 ${x.left} 课`, words: `再学 ${x.left} 个词`, streak: `再连续学 ${x.left} 天`, xp: `再得 ${x.left} XP`, stages: `再通过 ${x.left} 次阶段测试`, kept: `复习时再有 ${x.left} 个词连续答对 3 次`, pk: `PK 再赢 ${x.left} 场`, quiz: `抢答或动作竞猜再赢 ${x.left} 场`, duo: `再完成 ${x.left} 次好友任务`, path: x.left === 1 ? '通过等级测试' : `再完成 ${x.left} 步（包括等级测试）` }[x.way]}，就解锁${what(x, 'zh')}`,
};
export const KEEP_TEXT: Record<Lang, Texts> = { en, es, zh };
