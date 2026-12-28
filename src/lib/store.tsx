import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ALL, Course, UNITS, Word } from './data';
import { Lang, STRINGS, Strings } from './i18n';
import { moveProgress } from './migrate';
import { unitOpen } from './teach';

const KEY = 'xuezhongwen-v1';
const DAY_CAP = 300;
const COURSE = 'hsk-2025'; // syllabus that the lesson ids in `best` belong to

const pad = (n: number) => String(n).padStart(2, '0');
export const dkey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dkey(new Date());
export const yday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dkey(d); };
export const monday = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dkey(d); };

export type State = {
  lang: 'en' | 'es'; // interface language of the Chinese course; the other courses are in Chinese
  learn: Course; // the course that is open
  xp: number; streak: number; last: string;
  best: Record<string, number>; // unit id -> best %, all courses
  levels: Record<Course, number>; course: string;
  wrong: Record<string, number>; // word key -> right answers in a row since last mistake
  day: { d: string; xp: number; lessons: number };
  week: { k: string; xp: number };
  alarm: { time: string; on: boolean; need: number; notifId?: string };
};

// Spanish first: a phone set to Spanish opens in Spanish, everything else in English.
function deviceLang() {
  try { return getLocales()[0]?.languageCode ?? 'en'; } catch { return 'es'; }
}
const device = deviceLang();

const DEF: State = {
  lang: device === 'es' ? 'es' : 'en', learn: device === 'zh' ? 'en' : 'zh', xp: 0, streak: 0, last: '', best: {}, levels: { zh: 1, en: 1, es: 1 }, course: COURSE, wrong: {},
  day: { d: '', xp: 0, lessons: 0 }, week: { k: '', xp: 0 },
  alarm: { time: '07:00', on: false, need: 3 },
};

// Saves without `course` are from the old HSK 2.0 word list.
// Saves without `learn` are from before the English and Spanish courses, so they stay in the Chinese one.
function migrate({ level, ...v }: Partial<State> & { level?: number }): State {
  const s: State = { ...DEF, learn: 'zh', ...v, levels: { ...DEF.levels, ...(level && { zh: level }), ...v.levels } };
  return v.course === COURSE ? s : { ...s, course: COURSE, best: moveProgress(s.best) };
}

// ---- progress of an account (lib/account.tsx) ----

/** A new learner on this phone. The language and the alarm belong to the phone, not to the learner. */
export const blankState = (phone: State): State => roll({ ...DEF, lang: phone.lang, alarm: phone.alarm });
/** The part of the state that an account keeps online. */
export const packState = ({ lang, alarm, ...s }: State) => JSON.stringify(s);
/** Changes when there is something new to save. */
export const progressMark = (s: State) => JSON.stringify([s.xp, s.last, s.best, s.wrong]);
export const unpackState = (v: string, phone: State): State => roll({ ...migrate(JSON.parse(v)), lang: phone.lang, alarm: phone.alarm });
/** Joins the progress of this phone and of the account, when both have something new. Nothing learned is lost. */
export function mergeState(cloud: State, phone: State): State {
  const best = { ...cloud.best };
  for (const [id, pct] of Object.entries(phone.best)) best[id] = Math.max(best[id] ?? 0, pct);
  const later = phone.last === cloud.last ? (phone.streak > cloud.streak ? phone : cloud) : phone.last > cloud.last ? phone : cloud;
  const top = <T extends { xp: number }>(a: T, b: T) => (b.xp > a.xp ? b : a); // both are rolled to today and this week
  return {
    ...cloud, best, wrong: { ...phone.wrong, ...cloud.wrong }, xp: Math.max(cloud.xp, phone.xp),
    streak: later.streak, last: later.last, day: top(cloud.day, roll(phone).day), week: top(cloud.week, roll(phone).week),
  };
}

function roll(s: State): State {
  let n = s;
  if (n.day.d !== today()) n = { ...n, day: { d: today(), xp: 0, lessons: 0 } };
  if (n.week.k !== monday()) n = { ...n, week: { k: monday(), xp: 0 } };
  return n;
}
function withXP(s: State, amount: number): [State, number] {
  const r = roll(s);
  const g = Math.max(0, Math.min(amount, DAY_CAP - r.day.xp));
  return [{ ...r, xp: r.xp + g, day: { ...r.day, xp: r.day.xp + g }, week: { ...r.week, xp: r.week.xp + g } }, g];
}

type Ctx = {
  s: State; lang: Lang; t: Strings; ready: boolean;
  set: (f: (s: State) => State) => void;
  addXP: (n: number) => number;
  missed: (key: string) => void;
  reviewRight: (key: string) => boolean;
  /** Saves a result and counts it as today's lesson. Returns the bonus XP. */
  finish: (id: string, pct: number) => number;
  finishLesson: (unit: number, pct: number) => { gain: number; newUnlock: boolean };
  bestOf: (unit: number) => number | undefined;
  streakNow: () => number;
  unlocked: (i: number) => boolean;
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
      .then((v) => { if (v) setS(roll(migrate(JSON.parse(v)))); else setS(roll(DEF)); })
      .catch(() => setS(roll(DEF)))
      .finally(() => setReady(true));
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {}); }, [s, ready]);

  const set = useCallback((f: (s: State) => State) => { ref.current = f(ref.current); setS(ref.current); }, []);

  const addXP = useCallback((n: number) => { const [ns, g] = withXP(ref.current, n); set(() => ns); return g; }, [set]);
  const missed = useCallback((h: string) => set((x) => ({ ...x, wrong: { ...x.wrong, [h]: 0 } })), [set]);
  const reviewRight = useCallback((h: string) => {
    const c = (ref.current.wrong[h] ?? 0) + 1;
    const w = { ...ref.current.wrong };
    if (c >= 3) delete w[h]; else w[h] = c;
    set((x) => ({ ...x, wrong: w }));
    return c >= 3;
  }, [set]);
  const finish = useCallback((id: string, pct: number) => {
    let x = roll(ref.current);
    const prev = x.best[id];
    x = { ...x, best: { ...x.best, [id]: Math.max(prev ?? 0, pct) } };
    let gain = 0;
    if (x.day.lessons === 0) [x, gain] = withXP(x, 20);
    x = { ...x, day: { ...x.day, lessons: x.day.lessons + 1 } };
    if (x.last !== today()) x = { ...x, streak: x.last === yday() ? x.streak + 1 : 1, last: today() };
    set(() => x);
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

  const lang: Lang = s.learn === 'zh' ? s.lang : 'zh';
  const value = useMemo<Ctx>(() => ({
    s, lang, t: STRINGS[lang], ready, set, addXP, missed, reviewRight, finish, finishLesson,
    streakNow: () => (s.last === today() || s.last === yday() ? s.streak : 0),
    bestOf: (i) => s.best[UNITS[i].id],
    // The first lesson of every level is open, so learners can start at their own level. Finished lessons stay
    // open even when the one before is not done, which happens when progress came from the old word list.
    unlocked: (i) => unitOpen(s.best, i),
    learned: () => {
      const ws = ALL.filter((w) => w.c === s.learn && s.best[UNITS[w.u].id] != null);
      return ws.length >= 8 ? ws : UNITS.filter((u) => u.c === s.learn).slice(0, 3).flatMap((u) => u.words);
    },
  }), [s, lang, ready, set, addXP, missed, reviewRight, finish, finishLesson]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useStore() {
  const c = useContext(C);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
}
