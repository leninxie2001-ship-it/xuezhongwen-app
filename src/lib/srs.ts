// Spaced review: what was learned comes back after 1 day, then 3, 7, 14… days, and starts again after a mistake.
// Words and mistakes from mock exams are planned in the same way.

/** Days until the next review, after each right answer in a row. */
const STEPS = [1, 3, 7, 14, 30, 60, 120];
/** Words from lessons finished before there was a plan come back in portions, not all on the first day. */
const OLD_PER_DAY = 20;

/**
 * Plan by word key or exam question key (lib/mistakes.ts). One number each, because thousands are saved with the account:
 * day * 10 + step. day = when to review it, as days since 1970. step: 0 = learned before there was a plan,
 * 1 = missed, due the same day, 2 and up = right 1, 2, 3… times in a row.
 */
export type Cards = Record<string, number>;
const card = (day: number, step: number) => day * 10 + step;
const dayOf = (n: number) => Math.floor(n / 10);
export const stepOf = (n: number) => n % 10;

/** Today by the clock of the phone. */
export const dayNow = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
export const isDue = (n: number, day = dayNow()) => dayOf(n) <= day;
export const forgotten = () => card(dayNow(), 1);
/** The next plan after a right answer. Practising before the day it is due changes nothing. */
export function remembered(n?: number): number {
  const today = dayNow();
  if (n == null) return card(today + STEPS[0], 2);
  if (!isDue(n, today)) return n;
  const step = Math.min((stepOf(n) || 2) + 1, STEPS.length + 1);
  return card(today + STEPS[step - 2], step);
}

/** The keys to review today: mistakes first, then what has waited longest. */
export function dueKeys(cards: Cards, ok: (key: string) => boolean): string[] {
  const today = dayNow(), first = (n: number) => (stepOf(n) === 1 ? 0 : 1);
  return Object.keys(cards).filter((k) => isDue(cards[k], today) && ok(k))
    .sort((a, b) => first(cards[a]) - first(cards[b]) || cards[a] - cards[b]);
}
/** How many come up from tomorrow until `days` days from now. */
export const coming = (cards: Cards, days: number, ok: (key: string) => boolean) => {
  const today = dayNow();
  return Object.keys(cards).filter((k) => !isDue(cards[k], today) && isDue(cards[k], today + days) && ok(k)).length;
};

/** Adds words that have no plan yet. `missed` are due today, `learned` in portions from today on. */
export function plan(cards: Cards, missed: string[], learned: string[]): Cards {
  const out = { ...cards };
  for (const k of missed) out[k] = forgotten();
  learned.filter((k) => out[k] == null).forEach((k, i) => { out[k] = card(dayNow() + Math.floor(i / OLD_PER_DAY), 0); });
  return out;
}

/** Of two phones, the one that reviewed it last is right. */
/** The day of the last answer. */
export const answered = (n: number) => dayOf(n) - (stepOf(n) < 2 ? 0 : STEPS[stepOf(n) - 2]);
function newer(a: number, b: number) {
  if (!stepOf(a) || !stepOf(b)) return stepOf(a) === stepOf(b) ? Math.min(a, b) : stepOf(a) ? a : b;
  return answered(a) === answered(b) ? Math.min(a, b) : answered(a) > answered(b) ? a : b;
}
export function mergeCards(a: Cards, b: Cards): Cards {
  const out = { ...a };
  for (const [k, n] of Object.entries(b)) out[k] = out[k] == null ? n : newer(out[k], n);
  return out;
}
