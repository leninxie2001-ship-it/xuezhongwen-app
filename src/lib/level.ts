import type { Lang } from './i18n';

// The level of the bear: one number for everything learned, in all courses. It only depends on the XP, which never go down, so nobody loses a level.
// Not to be mixed up with the levels of a course (A1, HSK 1) and the PK points, which belong to them.

/** XP from one level to the next: one lesson at first, about five from level 9 on. */
const step = (lv: number) => Math.min(300, 30 + 30 * lv);
/** XP where a level starts. */
export const xpAt = (lv: number) => { let n = 0; for (let i = 1; i < lv; i++) n += step(i); return n; };
export const levelOf = (xp: number) => { let lv = 1; while (xp >= xpAt(lv + 1)) lv++; return lv; };
const LESSON = 60; // XP of a lesson, a careful guess
export function levelNow(xp: number) {
  const lv = levelOf(xp), from = xpAt(lv), to = xpAt(lv + 1);
  return { lv, left: to - xp, part: (xp - from) / (to - from), lessons: Math.ceil((to - xp) / LESSON) };
}

// ---- the week: days with a lesson, whichever they are ----

export const WEEK_DAYS = 5;
/** XP on top after so many days. They do not count for the ranking of the week or for the limit of a day. */
export const WEEK_GIFTS: Record<number, number> = { 3: 50, 5: 100 };
const pad = (n: number) => String(n).padStart(2, '0');
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
type Studied = { streak: number; last: string; week: { k: string; days?: string[] }; shield: { used: string[] } };
/** The days of this week with a lesson. Those of a streak are known without being written down, which is how older versions of the app kept them. */
export function weekDays({ streak, last, week, shield }: Studied, now = new Date()): string[] {
  const mon = new Date(now);
  mon.setHours(12, 0, 0, 0);
  mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const first = key(mon), days = new Set(week.k === first ? week.days : []);
  if (last) for (let n = 0, d = new Date(`${last}T12:00`); n < streak && key(d) >= first; d.setDate(d.getDate() - 1)) {
    if (shield.used.includes(key(d))) continue; // a card saved it, and it is not one of the days of the streak
    days.add(key(d)); n++;
  }
  return [...days].filter((d) => d <= key(now)).sort();
}
/** Days of this week that are left, today included unless it is done. */
export const daysLeft = (done: string[], now = new Date()) => 7 - ((now.getDay() + 6) % 7) - (done.includes(key(now)) ? 1 : 0);

// ---- texts ----

type Texts = {
  name: string; lv: (n: number) => string; to: (left: number, lv: number, lessons: number) => string; up: (n: number) => string; at: (lv: number, piece: string) => string; got: (piece: string) => string;
  road: string; how: string; why: string; rules: [string, string][]; cap: string; ok: string; more: string;
  week: (n: number) => string; weekTo: (days: number, xp: number) => string; weekDone: string; weekOver: string; weekHow: string;
};
const en: Texts = {
  name: 'Bear level', lv: (n) => `Level ${n}`, to: (x, lv, n) => `${x} XP to level ${lv}, about ${n === 1 ? '1 lesson' : `${n} lessons`}`, up: (n) => `You reached level ${n}!`, at: (lv, p) => `At level ${lv}: “${p}”`, got: (p) => `New: “${p}”`,
  road: 'What you get', how: 'How to earn XP', why: 'Everything you learn, in all courses, lifts your bear. Levels never go down.', rules: [['Right answer in a lesson', '+10'], ['First lesson of the day', '+20'], ['Task of the day', '+20'], ['Right answer in review or a game', '+5']], cap: 'Up to 300 XP a day, so that there is something left for tomorrow.', ok: 'Got it', more: 'Levels and XP',
  week: (n) => `This week: ${n === 1 ? '1 day' : `${n} days`}`, weekTo: (d, x) => `${d === 1 ? '1 more day' : `${d} more days`} for +${x} XP`, weekDone: 'Weekly goal reached!', weekOver: 'A new week starts on Monday.', weekHow: 'One finished lesson makes a day.',
};
const es: Texts = {
  name: 'Nivel del oso', lv: (n) => `Nivel ${n}`, to: (x, lv, n) => `Te faltan ${x} XP para el nivel ${lv}, más o menos ${n === 1 ? '1 lección' : `${n} lecciones`}`, up: (n) => `¡Llegaste al nivel ${n}!`, at: (lv, p) => `En el nivel ${lv}: “${p}”`, got: (p) => `Nuevo: “${p}”`,
  road: 'Lo que vas a ganar', how: 'Cómo ganar XP', why: 'Todo lo que aprendes, en todos los cursos, hace subir a tu oso. El nivel nunca baja.', rules: [['Acierto en una lección', '+10'], ['Primera lección del día', '+20'], ['Tarea del día', '+20'], ['Acierto en repaso o en un juego', '+5']], cap: 'Máximo 300 XP al día, para que quede algo para mañana.', ok: 'Entendido', more: 'Niveles y XP',
  week: (n) => `Esta semana: ${n === 1 ? '1 día' : `${n} días`}`, weekTo: (d, x) => `${d === 1 ? '1 día más' : `${d} días más`} y ganas +${x} XP`, weekDone: '¡Meta de la semana cumplida!', weekOver: 'El lunes empieza otra semana.', weekHow: 'Una lección terminada cuenta como un día.',
};
const zh: Texts = {
  name: '小熊等级', lv: (n) => `${n} 级`, to: (x, lv, n) => `再得 ${x} XP 升到 ${lv} 级，大约 ${n} 课`, up: (n) => `升到 ${n} 级了！`, at: (lv, p) => `到 ${lv} 级得到“${p}”`, got: (p) => `得到“${p}”`,
  road: '升级能得到什么', how: '怎样得 XP', why: '不管学哪门课，学到的都会让小熊升级。等级不会下降。', rules: [['课里答对一题', '+10'], ['每天学完第一课', '+20'], ['做完当天的任务', '+20'], ['复习或游戏答对一题', '+5']], cap: '每天最多 300 XP，留一点明天再学。', ok: '知道了', more: '等级和 XP',
  week: (n) => `这周学了 ${n} 天`, weekTo: (d, x) => `再学 ${d} 天，得 +${x} XP`, weekDone: '这周的目标完成了！', weekOver: '星期一开始新的一周。', weekHow: '学完一课，就算学了一天。',
};
export const LEVEL_TEXT: Record<Lang, Texts> = { en, es, zh };
