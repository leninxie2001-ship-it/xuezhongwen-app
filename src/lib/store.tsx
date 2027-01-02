import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { Platform } from 'react-native';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ALL, BY, Course, COURSES, UNITS, Word } from './data';
import { Lang, STRINGS, Strings } from './i18n';
import { moveProgress } from './migrate';
import { earned, gain, Games, mergeGames, NO_GAMES } from './look';
import { weekDays, WEEK_GIFTS } from './level';
import { mergeShield, NO_SHIELD, savable, Shield } from './keep';
import { addChecks } from './memory';
import { isMistakeKey } from './mistakes';
import { Cards, forgotten, mergeCards, plan, remembered } from './srs';
import { gramKey, isGramKey, levelsWithStages, stagesOf, stepId, unitOpen } from './teach';

export const KEY = 'xuezhongwen-v1';
const DAY_CAP = 300;
export const TASK_XP = 20; // as much as the first lesson of a day
const COURSE = 'hsk-2025'; // syllabus that the lesson ids in `best` belong to

const pad = (n: number) => String(n).padStart(2, '0');
export const dkey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dkey(new Date());
export const yday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dkey(d); };
export const monday = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dkey(d); };
const lastMonday = () => { const d = new Date(`${monday()}T12:00`); d.setDate(d.getDate() - 7); return dkey(d); };

export type State = {
  lang: 'en' | 'es'; // interface language of the Chinese course; the other courses are in Chinese
  learn: Course; // the course that is open
  xp: number; streak: number; last: string;
  best: Record<string, number>; // unit id -> best %, all courses
  levels: Record<Course, number>; course: string;
  cards: Cards; // what to review and when
  wrong: Record<string, number>; // mistakes by word key, from app versions before `cards`; always empty here, but those versions need it
  day: { d: string; xp: number; lessons: number; task?: string }; // task = which one of lib/daily.ts is done
  week: { k: string; xp: number; days?: string[] }; // days = those with a lesson, see lib/level.ts
  prev: { k: string; xp: number }; // the week before
  shield: Shield; // cards that save the streak, won in PK
  checks: string[]; // results of the memory check, see lib/memory.ts
  duo: string[]; // weeks in which the goal for two friends was reached
  look: string; // my bear, see lib/look.ts; empty until it is changed
  sign: string; // a few words about me for other players: own text, or #n for a ready sentence
  got: string[]; // pieces earned for it; they stay, also when a streak ends
  games: Games; // games won against others
  fresh: string[]; // earned and not looked at yet, on this phone
  alarm: { time: string; on: boolean; need: number; notifId?: string };
  quiet: boolean; // no sounds for answers on this phone
  begun: boolean; // left the start screen on this phone
  came: string; // friend code of whoever invited me, on this phone, until both have their present: see lib/invite.ts
};

// Spanish first: a phone set to Spanish opens in Spanish, everything else in English.
function deviceLang() {
  try { return getLocales()[0]?.languageCode ?? 'en'; } catch { return 'es'; }
}
const device = deviceLang();

const DEF: State = {
  lang: device === 'es' ? 'es' : 'en', learn: device === 'zh' ? 'es' : 'zh', xp: 0, streak: 0, last: '', best: {}, levels: { zh: 1, en: 1, es: 1 }, course: COURSE, cards: {}, wrong: {},
  day: { d: '', xp: 0, lessons: 0 }, week: { k: '', xp: 0 }, prev: { k: '', xp: 0 }, shield: NO_SHIELD, checks: [], duo: [], look: '', sign: '', games: NO_GAMES, got: [], fresh: [],
  alarm: { time: '07:00', on: false, need: 3 }, quiet: false, begun: false, came: '',
};

// Saves without `course` are from the old HSK 2.0 word list.
// Saves without `learn` are from before the English and Spanish courses, so they stay in the Chinese one.
function migrate({ level, ...v }: Partial<State> & { level?: number }): State {
  const s: State = { ...DEF, learn: 'zh', ...v, levels: { ...DEF.levels, ...(level && { zh: level }), ...v.levels } };
  const best = v.course === COURSE ? s.best : moveProgress(s.best);
  // Mistakes and finished lessons from versions without a review plan, also when such a version still runs on another phone.
  let cards = plan(s.cards, Object.keys(s.wrong).filter((k) => BY[k]), []);
  for (const c of COURSES) cards = plan(cards, [], UNITS.filter((u) => u.c === c && best[u.id] != null).flatMap((u) => u.words.map((w) => w.key)));
  // Grammar finished before it came back for review.
  for (const c of COURSES) cards = plan(cards, [], levelsWithStages(c).flatMap((lv) => stagesOf(c, lv).flatMap((x, k) => (best[stepId(c, lv, k, 'g')] != null ? x.grammar.map((g) => gramKey(c, g)) : []))));
  return { ...s, course: COURSE, best, cards, wrong: {} };
}

// ---- progress of an account (lib/account.tsx) ----

/** A new learner on this phone. The language and the alarm belong to the phone, not to the learner. */
export const blankState = (phone: State): State => roll({ ...DEF, lang: phone.lang, alarm: phone.alarm, quiet: phone.quiet });
/** The part of the state that an account keeps online. */
export const packState = ({ lang, alarm, quiet, fresh, begun, came, ...s }: State) => JSON.stringify(s);
/** Changes when there is something new to save. */
export const progressMark = (s: State) => JSON.stringify([s.xp, s.last, s.best, s.cards, s.look, s.got, s.games, s.sign, s.shield, s.duo, s.checks, s.day.task]);
/** Whoever has finished a lesson before is not new, so an invitation no longer counts. */
const hasLesson = (s: Partial<State>) => Object.keys(s.best ?? {}).length > 0;
export const unpackState = (v: string, phone: State): State => roll({ ...migrate(JSON.parse(v)), lang: phone.lang, alarm: phone.alarm, quiet: phone.quiet, fresh: phone.fresh, begun: phone.begun, came: hasLesson(JSON.parse(v)) ? '' : phone.came });
/** Joins the progress of this phone and of the account, when both have something new. Nothing learned is lost. */
export function mergeState(cloud: State, phone: State): State {
  const best = { ...cloud.best };
  for (const [id, pct] of Object.entries(phone.best)) best[id] = Math.max(best[id] ?? 0, pct);
  const later = phone.last === cloud.last ? (phone.streak > cloud.streak ? phone : cloud) : phone.last > cloud.last ? phone : cloud;
  const top = <T extends { xp: number }>(a: T, b: T) => (b.xp > a.xp ? b : a); // both are rolled to today and this week
  return {
    ...cloud, best, cards: mergeCards(cloud.cards, phone.cards), xp: Math.max(cloud.xp, phone.xp),
    look: cloud.look || phone.look, sign: cloud.sign || phone.sign, games: mergeGames(cloud.games, phone.games), got: [...new Set([...cloud.got, ...phone.got])],
    streak: later.streak, last: later.last, day: { ...top(cloud.day, roll(phone).day), task: cloud.day.task ?? roll(phone).day.task }, week: { ...top(cloud.week, roll(phone).week), days: [...new Set([...(cloud.week.days ?? []), ...(roll(phone).week.days ?? [])])] }, prev: top(cloud.prev, roll(phone).prev),
    shield: mergeShield(cloud.shield, phone.shield, [cloud.last, phone.last]), duo: [...new Set([...cloud.duo, ...phone.duo])], checks: addChecks(cloud.checks, phone.checks),
  };
}

/** Saved progress as the app uses it. */
export const readState = (v: string): State => roll(migrate(JSON.parse(v)));
export const hasProgress = (s: State) => s.xp > 0 || Object.keys(s.best).length > 0 || Object.keys(s.cards).length > 0;

function roll(s: State): State {
  let n = s;
  if (n.day.d !== today()) n = { ...n, day: { d: today(), xp: 0, lessons: 0 } };
  if (n.week.k !== monday()) n = { ...n, prev: n.week.k === lastMonday() ? n.week : { k: '', xp: 0 }, week: { k: monday(), xp: 0 } };
  return n;
}
function withXP(s: State, amount: number): [State, number] {
  const r = roll(s);
  const g = Math.max(0, Math.min(amount, DAY_CAP - r.day.xp));
  return [{ ...r, xp: r.xp + g, day: { ...r.day, xp: r.day.xp + g }, week: { ...r.week, xp: r.week.xp + g } }, g];
}

type Ctx = {
  /** Goes up when more texts have arrived. */ texts: number;
  s: State; lang: Lang; t: Strings; ready: boolean;
  set: (f: (s: State) => State) => void;
  addXP: (n: number) => number;
  /** A wrong answer: the word or exam question is due for review today. */
  missed: (key: string) => void;
  /** A right answer: plans the next review. A word or grammar point without a plan gets one, an exam question does not. */
  known: (key: string) => void;
  /** Saves a result and counts it as today's lesson. Returns the bonus XP. */
  finish: (id: string, pct: number) => number;
  /** The task of the day is done. Returns the bonus XP, once a day. */
  finishTask: (kind: string) => number;
  finishLesson: (unit: number, pct: number) => { gain: number; newUnlock: boolean };
  bestOf: (unit: number) => number | undefined;
  streakNow: () => number;
  learned: () => Word[];
};
const C = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<State>(DEF);
  const [ready, setReady] = useState(false);
  const ref = useRef(s);
  ref.current = s;

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => { if (v) setS(readState(v)); else setS(roll(DEF)); })
      .catch(() => setS(roll(DEF)))
      .finally(() => setReady(true));
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {}); }, [s, ready]);

  const set = useCallback((f: (s: State) => State) => { ref.current = f(ref.current); setS(ref.current); }, []);

  useEffect(() => {
    if (!ready) return;
    const add = earned(s).filter((id) => !s.got.includes(id));
    if (add.length) set((x) => gain(x, add));
  }, [ready, s.best, s.xp, s.streak, s.cards, s.got, s.games, s.duo]);

  const addXP = useCallback((n: number) => { const [ns, g] = withXP(ref.current, n); set(() => ns); return g; }, [set]);
  const missed = useCallback((k: string) => {
    if (BY[k] || isMistakeKey(k) || isGramKey(k)) set((x) => ({ ...x, cards: { ...x.cards, [k]: forgotten() } }));
  }, [set]);
  const known = useCallback((k: string) => {
    const old = ref.current.cards[k], n = old != null || BY[k] || isGramKey(k) ? remembered(old) : undefined;
    if (n != null && n !== old) set((x) => ({ ...x, cards: { ...x.cards, [k]: n } }));
  }, [set]);
  const finish = useCallback((id: string, pct: number) => {
    let x = roll(ref.current);
    const prev = x.best[id];
    x = { ...x, best: { ...x.best, [id]: Math.max(prev ?? 0, pct) } };
    let gain = 0;
    if (x.day.lessons === 0) [x, gain] = withXP(x, 20);
    x = { ...x, day: { ...x.day, lessons: x.day.lessons + 1 } };
    const before = weekDays(x);
    if (x.last !== today()) {
      const days = savable(x); // missed, but there are cards for them
      x = { ...x, streak: x.last === yday() || days.length ? x.streak + 1 : 1, last: today(), shield: days.length ? { ...x.shield, used: [...x.shield.used, ...days] } : x.shield };
    }
    const now = [...new Set([...before, today()])], gift = now.length > before.length ? WEEK_GIFTS[now.length] ?? 0 : 0;
    x = { ...x, xp: x.xp + gift, week: { ...x.week, days: now } };
    gain += gift;
    set(() => x);
    return gain;
  }, [set]);
  const finishTask = useCallback((kind: string) => {
    const x = roll(ref.current);
    if (x.day.task) return 0;
    const [y, gain] = withXP(x, TASK_XP);
    set(() => ({ ...y, day: { ...y.day, task: kind } }));
    return gain;
  }, [set]);
  const finishLesson = useCallback((unit: number, pct: number) => {
    const before = ref.current.best;
    const opens = (best: Record<string, number>) => {
      const u = UNITS[unit], n = UNITS[unit + 1];
      return n?.c === u.c && n.lv === u.lv && unitOpen(best, unit + 1);
    };
    const gain = finish(UNITS[unit].id, pct);
    return { gain, newUnlock: !opens(before) && opens({ ...before, [UNITS[unit].id]: Math.max(before[UNITS[unit].id] ?? 0, pct) }) };
  }, [finish]);

  // In the browser the phrases and mock exams arrive after the start (scripts/split-texts.mjs): then everything is drawn again with them.
  const [texts, setTexts] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const came = () => setTexts((n) => n + 1);
    window.addEventListener('texts', came);
    came(); // they may have been quicker than the app
    return () => window.removeEventListener('texts', came);
  }, []);

  const lang: Lang = s.learn === 'zh' ? s.lang : 'zh';
  const value = useMemo<Ctx>(() => ({
    texts, s, lang, t: STRINGS[lang], ready, set, addXP, missed, known, finish, finishTask, finishLesson,
    streakNow: () => (s.last === today() || s.last === yday() || savable(s).length ? s.streak : 0),
    bestOf: (i) => s.best[UNITS[i].id],
    learned: () => {
      const ws = ALL.filter((w) => w.c === s.learn && s.best[UNITS[w.u].id] != null);
      return ws.length >= 8 ? ws : UNITS.filter((u) => u.c === s.learn).slice(0, 3).flatMap((u) => u.words);
    },
  }), [s, lang, ready, set, addXP, missed, known, finish, finishTask, finishLesson, texts]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useStore() {
  const c = useContext(C);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
}
