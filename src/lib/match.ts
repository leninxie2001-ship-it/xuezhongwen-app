import { onDisconnect, onValue, ref, remove, runTransaction, serverTimestamp, set, update } from 'firebase/database';
import { Course, COURSES, levelTitle, Unit, UNITS } from './data';
import { contentPrint, ROUNDS, sharedUnits, unitCount, unpack, wordCount, wordsOf } from './duel';
import type { Strings } from './i18n';
import type { PkRecord } from './look';
import { connect, createRoom, guarded, joinRoom, Me, RoomError, roomError, Seat, serverNow, setReady } from './room';
import { stagesOf } from './teach';

// PK against someone who is not a friend. Everyone who is looking for an opponent opens a room and lists it:
//   match/{uid} = { room, units, score, print, at }
// Stages are read from `units`. The one who came later closes the own room and joins the other. Rules: server/database.rules.json.

export const MATCH_MS = 20_000; // then the computer plays, see lib/bot.ts
/** Same stage first, then the stage next to it, then anyone; `gap` in stages, `diff` in points, `ms` = how long the other one has been waiting. */
const fits = (ms: number, gap: number, diff: number) => (ms < 5_000 ? gap === 0 && diff <= 100 : ms < 10_000 ? gap === 0 : ms < 15_000 ? gap <= 1 : true);

// ---- stages of a course ----

const CHUNK = 6; // lessons in a stage of a level that is not divided into stages
type Part = { lv: number; k: number | null; units: Unit[] }; // k = number of the stage in the level, from 0
const parts: Partial<Record<Course, Part[]>> = {};
/** All stages of a course in order, through all levels. */
function partsOf(c: Course): Part[] {
  if (parts[c]) return parts[c];
  const out: Part[] = [], all = UNITS.filter((u) => u.c === c);
  for (const lv of new Set(all.map((u) => u.lv))) {
    const stages = stagesOf(c, lv);
    let rest = all.filter((u) => u.lv === lv);
    for (let k = 0; rest.length; k++) {
      const last = stages.length ? k >= stages.length - 1 : rest.length < 2 * CHUNK;
      const n = last ? rest.length : stages[k]?.units ?? CHUNK;
      out.push({ lv, k: stages.length ? k : null, units: rest.slice(0, n) });
      rest = rest.slice(n);
    }
  }
  return (parts[c] = out);
}
const courseOf = (units: string) => COURSES[Number(units[0])] ?? 'zh';
/** The stage a learner has reached: the last one with a finished lesson. -1 = none yet. */
export function stageAt(units: string) {
  const done = new Set(unpack(units));
  return partsOf(courseOf(units)).findLastIndex((p) => p.units.some((u) => done.has(u)));
}
export function stageName(units: string, t: Strings, at = stageAt(units)) {
  const c = courseOf(units), p = partsOf(c)[at];
  return p ? levelTitle(c, p.lv) + (p.k === null ? '' : ` · ${t.stageN(p.k + 1)}`) : '';
}
const ENOUGH = 30; // words to choose the questions from, so that a rematch is not the same again
/** Lessons for a matched game: those both have finished in the stage they share, and earlier ones only while there are too few words. */
export function rivalUnits(a: string, b: string): { units: Unit[]; at: number } {
  const both = new Set(sharedUnits(a, b)), all = partsOf(courseOf(a)), at = Math.min(stageAt(a), stageAt(b));
  let units: Unit[] = [];
  for (let i = at; i >= 0 && wordCount(units) < ENOUGH; i--) units = [...all[i].units.filter((u) => both.has(u)), ...units];
  return { units, at };
}

// Leaving a matched game in the middle costs more points than losing it.
export const QUIT_COST = 30;
const QUIT_MAX = 5;
const QUIT_SPAN = 30 * 60_000; // two or more within this time: a pause before the next match
/** ms until the learner may look for an opponent again. */
export function pauseLeft(r: PkRecord | undefined, now: number) {
  const last = (r?.out ?? []).filter((t) => t <= now && now - t < QUIT_SPAN);
  return last.length < 2 ? 0 : Math.max(0, last[last.length - 1] + (last.length === 2 ? 3 : 10) * 60_000 - now);
}

// ---- points ----

// Every level of a course has its own points: "Spanish A1 · 120". They start at 100 and go up and down with PKs against people.
// Whoever reaches the next level starts there at 100 again; the points of the level before are kept.
export const START = 100, WIN = 20, TIE = 5, LOSS = 10, STEP = 100;
const TOP = 999;
const clamp = (n: number) => Math.min(TOP, Math.max(0, Math.round(n)));
/** The level a learner plays in, such as "es1": the one of their stage. */
export function levelOf(units: string) {
  const c = courseOf(units);
  return `${c}${partsOf(c)[stageAt(units)]?.lv ?? 1}`;
}
/** Records from before there were points: the PKs won and lost until then count in the level open now. */
const old = (r: PkRecord) => START + WIN * r.w - LOSS * (r.n - r.w);
export const pkScore = (units: string, r?: PkRecord) => r?.pts?.[levelOf(units)] ?? (r && !r.pts ? clamp(old(r)) : START);
const withPts = (r: PkRecord, units: string, add: number): PkRecord => ({ ...r, pts: { ...r.pts, [levelOf(units)]: clamp(pkScore(units, r) + add) } });
/** A game begins. Its result follows with playedOut or leftGame. */
export const began = (r: PkRecord = { n: 0, w: 0 }, units: string): PkRecord => ({ ...withPts(r, units, 0), n: r.n + 1 });
export const leftGame = (r: PkRecord = { n: 0, w: 0 }, units: string): PkRecord => ({ ...withPts(r, units, -QUIT_COST), out: [...(r.out ?? []), Date.now()].slice(-QUIT_MAX) });
/** w: 1 won, 0.5 tie, 0 lost. */
export const playedOut = (r: PkRecord = { n: 0, w: 0 }, w: number, units: string): PkRecord => ({ ...withPts(r, units, w === 1 ? WIN : w ? TIE : -LOSS), w: r.w + w });

/** With too few finished words there is nothing to ask. */
export const canMatch = (units: string) => unitCount(units) > 0 && wordsOf(units) >= ROUNDS;

/** same = this account is looking on another device too. */
export type MatchEnd = 'nobody' | 'same' | RoomError;
type Entry = { room: string; units: string; score: number; print: number; at: number };

/** Why the people who are looking right now do not fit: other lessons, another version of the app, another course. '' = there is nobody. */
export type WhyNot = '' | 'lessons' | 'version' | 'course';

/** Looks for an opponent until it finds one, gives up after MATCH_MS or is stopped. `onEnd` is called once, and never after stopping. */
export function findRival(who: Me, uid: string, score: number, isBlocked: (uid: string) => boolean, onWhy: (w: WhyNot) => void, onEnd: (r: Seat | MatchEnd) => void) {
  const { db } = connect();
  const mine = ref(db, `match/${uid}`);
  const tried = new Set<string>();
  const here = stageAt(who.units);
  const gap = (e: Entry) => Math.abs(stageAt(e.units) - here);
  let own: Seat | null = null, list: Record<string, Entry> = {};
  let over = false, working = true, offGuest = () => {};

  const finish = () => { over = true; clearTimeout(late); clearInterval(tick); offList(); offGuest(); };
  const end = (r: Seat | MatchEnd) => { if (!over) { finish(); onEnd(r); } };
  const roomRef = (code: string) => ref(db, `rooms/${code}`);

  /** Takes my room off the list. False when someone has just come in: then that is my opponent. */
  const close = async (room: Seat) => {
    await remove(mine).catch(() => {});
    const r = await guarded(runTransaction(roomRef(room.code), (x) => (x === null ? null : x.guest ? undefined : null), { applyLocally: false }));
    return r.committed;
  };
  const turnAway = (room: Seat) => update(ref(db, `rooms/${room.code}/players/${uid}`), { here: false, left: true }).catch(() => {});
  const clear = async (room: Seat) => { if (!(await close(room).catch(() => true))) await turnAway(room); };

  const open = async () => {
    let taken = false; // someone came in
    const room = await createRoom(who);
    if (over) { clear(room); return; }
    await setReady(room, 1); // the game starts as soon as someone comes in
    await guarded(Promise.all([onDisconnect(mine).remove(), onDisconnect(roomRef(room.code)).remove()]));
    offGuest = onValue(ref(db, `rooms/${room.code}/guest`), async (v) => {
      if (!v.exists() || over || taken) return;
      taken = true;
      offGuest(); own = null; working = true;
      await Promise.all([remove(mine), onDisconnect(mine).cancel(), onDisconnect(roomRef(room.code)).cancel()]).catch(() => {});
      if (over || isBlocked(v.val())) { await turnAway(room); if (!over) await again(); return; }
      end(room);
    }, () => {});
    await guarded(set(mine, { room: room.code, units: who.units, score, print: contentPrint(), at: serverTimestamp() }));
    if (taken) { remove(mine).catch(() => {}); return; }
    if (over) { clear(room); return; }
    own = room;
    working = false;
    step();
  };
  const again = () => open().catch((e) => end(roomError(e)));

  const step = async () => {
    const me = list[uid], room = own;
    if (over || working || !room || !me) return;
    if (me.room !== room.code) { // the entry belongs to the other device now, so only my room goes
      end('same');
      onDisconnect(mine).cancel().catch(() => {});
      remove(roomRef(room.code)).catch(() => {});
      return;
    }
    const now = serverNow();
    const others = Object.entries(list).filter(([id, e]) => id !== uid && !isBlocked(id) && now - e.at < MATCH_MS + 10_000).map(([, e]) => e);
    const near = others.filter((e) => e.units[0] === who.units[0]);
    onWhy(near.some((e) => e.print === me.print && wordCount(sharedUnits(e.units, who.units)) < ROUNDS) ? 'lessons'
      : near.some((e) => e.print !== me.print) ? 'version' : others.length > near.length ? 'course' : '');
    const first = Object.entries(list).filter(([id, e]) => id !== uid && !tried.has(e.room) && !isBlocked(id) && e.print === me.print
      && now - e.at < MATCH_MS + 10_000 && (e.at < me.at || (e.at === me.at && id < uid))
      && fits(now - e.at, gap(e), Math.abs(e.score - score)) && wordCount(sharedUnits(e.units, who.units)) >= ROUNDS)
      .map(([, e]) => e).sort((a, b) => gap(a) - gap(b) || Math.abs(a.score - score) - Math.abs(b.score - score) || a.at - b.at)[0];
    if (!first) return;
    working = true;
    tried.add(first.room);
    try {
      if (!(await close(room))) return; // the guest listener goes on
    } catch (e) { end(roomError(e)); return; }
    offGuest(); own = null;
    await onDisconnect(roomRef(room.code)).cancel().catch(() => {});
    if (over) return;
    try {
      const seat = await joinRoom(first.room, who);
      if (over) { update(ref(db, `rooms/${seat.code}/players/${uid}`), { here: false, left: true }).catch(() => {}); return; }
      await setReady(seat, 1);
      end(seat);
    } catch { if (!over) await again(); } // someone else was faster
  };

  const offList = onValue(ref(db, 'match'), (v) => { list = v.val() ?? {}; step(); }, () => end('offline'));
  const tick = setInterval(step, 2000); // the longer the wait, the wider the choice
  /** Time is up. Whoever comes in at the last moment is still my opponent. */
  const expire = async () => {
    const room = own;
    if (over) return;
    if (!working && room) {
      working = true;
      if (await close(room).catch(() => true)) { end('nobody'); return; }
    }
    late = setTimeout(expire, 500); // joining or being joined right now
  };
  let late = setTimeout(expire, MATCH_MS);
  again();
  return () => { if (over) return; const room = own; finish(); if (room) clear(room); };
}
