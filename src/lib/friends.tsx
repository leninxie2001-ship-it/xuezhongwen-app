import AsyncStorage from '@react-native-async-storage/async-storage';
import { get, onDisconnect, onValue, ref, remove, serverTimestamp, set, update } from 'firebase/database';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { router, usePathname } from 'expo-router';
import { AppState } from 'react-native';
import { DUO_GIFT, duoWeeks } from './keep';
import { FIRST_LOOK, gain, GOALS } from './look';
import { packUnits, ROUNDS, sharedUnits, unitCount, wordCount } from './duel';
import { onIdTokenChanged } from 'firebase/auth';
import { clearWins, connect, createRoom, dropMyRooms, dropOpen, forgetUser, guarded, joinRoom, loadOpen, loadWins, Me, openAuth, pkConfigured, raiseWins, roomError, Seat, sendLook, serverNow, setReady, signIn, stateOf } from './room';
import { openBot } from './bot';
import { forgetInvites } from './invite';
import { canMatch, findRival, leftGame, levelOf, pauseLeft, pkScore, QUIT_COST, WhyNot } from './match';
import { leaveLastParty, PARTY_NAME_KEY } from './party';
import { mask, useBlocked } from './safety';
import { monday, useStore } from './store';

// PK friends: who is online, and invitations. Rules: server/database.rules.json.
//   codes/{friend code} = uid      users/{uid} = profile, presence and this week's XP
//   grants/{uid}/{title} = true    an exam title given by an admin, for example es4 (see lib/look.ts)
//   friends/{uid}/{friend} = true  invites/{to}/{from} = { room, at }, or { party, at } for a game room

/** common: words in lessons both finished. lessons: lessons the friend finished. xp: earned since Monday. */
export type Friend = Me & { uid: string; online: boolean; busy: boolean; common: number; lessons: number; xp: number };
/** room: a PK. party: a game room for a group. */
export type Invite = { from: string; name: string; wins: number; look?: string; room?: string; party?: string; at: number };
type Saved = { uid: string; name: string; code: string };
type Week = { k: string; xp: number }; // k = the Monday it started
type User = Me & { code: string; online: boolean; busy: boolean; week?: Week; prev?: Week }; // prev = the week before
/** to: the friend I invited, while I wait for the answer. */
/** rival: found by matching, so not somebody I know. */
export type PkSeat = Seat & { to?: { uid: string; name: string }; rival?: boolean; /** The computer: only practice, nothing counts for wins and score. */ bot?: boolean; /** The game that was running when the page closed. */ back?: number };

const KEY = 'xuezhongwen-pk-me';
export const INVITE_MS = 30_000;
const WEEK_MAX = 2100; // 300 XP a day; the rules refuse more
const WEEK_WAIT = 3000; // several right answers in a row are sent together

type Ctx = {
  me: Saved | null; friends: Friend[]; invite: Invite | null; seat: PkSeat | null;
  notice: string; busy: boolean; clearNotice: () => void;
  saveName: (name: string) => Promise<void>;
  addFriend: (code: string) => Promise<boolean>;
  removeFriend: (uid: string) => void;
  /** Deletes everything about me that is online. Lessons and XP stay on the phone. */
  deleteOnline: () => Promise<boolean>;
  /** Before signing out: friends see me offline, and nothing of me stays on this phone. */
  goAway: () => Promise<void>;
  /** From a guest to an account that exists already. The guest is deleted, its friends move along. */
  moveTo: (enter: () => Promise<unknown>) => Promise<boolean>;
  /** True when the invitation went out. */
  sendInvite: (f: Friend) => Promise<boolean>;
  inviteToParty: (f: Friend, pin: string) => Promise<boolean>;
  /** In a game room: friends see me as busy and no PK invitation pops up. */
  setInParty: (on: boolean) => void;
  accept: (i: Invite) => Promise<void>;
  decline: (i: Invite) => void;
  /** My score for matching. */
  score: number;
  /** The level these points are for, such as "es1". */
  rank: string;
  matching: boolean;
  /** Why the others who are looking do not fit. */
  whyNot: WhyNot;
  /** Looks for an opponent of about the same score, friend or not. False when there is no finished lesson yet. */
  startMatch: () => boolean;
  stopMatch: () => void;
  leave: (room: string) => void;
};
const C = createContext<Ctx | null>(null);

export function FriendsProvider({ children }: { children: React.ReactNode }) {
  const { s, t, ready, set: setState } = useStore();
  const [me, setMe] = useState<Saved | null>(null);
  const [allIds, setIds] = useState<string[]>([]);
  const blocked = useBlocked();
  const ids = useMemo(() => allIds.filter((id) => !blocked.has(id)), [allIds, blocked]);
  const [users, setUsers] = useState<Record<string, User>>({});
  const [invites, setInvites] = useState<Invite[]>([]);
  const [seat, setSeat] = useState<PkSeat | null>(null);
  const [inParty, setInParty] = useState(false);
  const [matching, setMatching] = useState(false);
  const [whyNot, setWhyNot] = useState<WhyNot>('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [, redraw] = useState(0);
  const units = useMemo(() => packUnits(s.learn, (id) => s.best[id] != null), [s.best, s.learn]);
  const week: Week = { k: s.week.k, xp: Math.min(WEEK_MAX, s.week.xp) };
  const away = !!seat || inParty || matching;
  const score = pkScore(units, s.games.rec), rank = levelOf(units);
  const look = s.look || FIRST_LOOK;
  const sign = s.sign;
  const path = usePathname();
  const live = useRef({ units, away, t, week, look, sign, score, blocked, path });
  live.current = { units, away, t, week, look, sign, score, blocked, path };
  const uid = me?.uid;

  const myself = async (name: string): Promise<Me> => ({ name, units: live.current.units, wins: await loadWins(), look: live.current.look, sign: live.current.sign });
  const failed = (e: unknown) => {
    const { t: x } = live.current;
    setNotice({ offline: x.pkNoNet, missing: x.pkGoneInvite, full: x.pkGoneInvite, version: x.pkVersion }[roomError(e)]);
  };

  // Someone who has set up PK before is online as soon as the app opens, and also after signing in on another phone.
  useEffect(() => {
    if (!pkConfigured) return;
    let now: string | null | undefined;
    return onIdTokenChanged(openAuth().auth, async (user) => {
      const id = user?.uid ?? null;
      if (id === now) return;
      const changed = now !== undefined;
      now = id;
      if (changed) { setMe(null); setSeat(null); setMatching(false); setIds([]); setUsers({}); setInvites([]); }
      if (!user || !id) return;
      try {
        const saved: Saved | null = JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null');
        if (saved?.uid === id) { if (now === id) setMe(saved); return; }
        if (user.isAnonymous) return;
        onValue(ref(connect().db, `users/${id}`), async (v) => {
          const u = v.val() as User | null;
          if (!u || now !== id) return;
          const mine: Saved = { uid: id, name: u.name, code: u.code };
          await raiseWins(u.wins); // before the profile goes online again with the wins of this phone
          await AsyncStorage.setItem(KEY, JSON.stringify(mine));
          if (now === id) setMe(mine);
        }, () => {}, { onlyOnce: true });
      } catch { /* the Friends tab asks for a name */ }
    });
  }, []);

  /** My friend code: the one from another phone, or a new one. */
  const codeOf = async (id: string) => {
    const { db } = connect();
    const old = (await get(ref(db, `users/${id}/code`))).val() as string | null;
    if (old) return old;
    for (;;) {
      const code = String(Math.floor(1e7 + Math.random() * 9e7));
      if ((await get(ref(db, `codes/${code}`))).exists()) continue;
      await set(ref(db, `codes/${code}`), id);
      return code;
    }
  };

  const saveName = async (typed: string) => {
    const name = mask(typed);
    setBusy(true); setNotice('');
    try {
      const next = await guarded((async (): Promise<Saved> => {
        const { db, uid: id } = await signIn();
        if (me?.uid === id) return { ...me, name };
        return { uid: id, name, code: await codeOf(id) };
      })());
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      setMe(next);
    } catch (e) { failed(e); }
    setBusy(false);
  };

  // Profile and presence: online only while the app is open in front.
  useEffect(() => {
    if (!me || !ready) return;
    const { db } = connect();
    const mine = ref(db, `users/${me.uid}`);
    let connected = false;
    const publish = async () => {
      if (!connected) return;
      const front = AppState.currentState !== 'background';
      try {
        const { look: bear, sign: _, ...who } = await myself(me.name); // the words about me only go into games
        await update(mine, { ...who, code: me.code, online: front, busy: live.current.away, ...(live.current.week.k && { week: live.current.week }) });
        sendLook(`users/${me.uid}`, bear);
        await onDisconnect(ref(db, `users/${me.uid}/online`)).set(false);
      } catch { /* sent again on the next connection */ }
    };
    const off = onValue(ref(db, '.info/connected'), (v) => { connected = !!v.val(); publish(); });
    const sub = AppState.addEventListener('change', (st) => { if (st !== 'inactive') publish(); });
    return () => { off(); sub.remove(); };
  }, [me, ready, units, away, look]);

  // PKs won count for the bear too, also those from before it existed.
  useEffect(() => {
    if (!uid || !ready) return;
    loadWins().then((pk) => setState((x) => (pk > x.games.pk ? { ...x, games: { ...x.games, pk } } : x)));
  }, [uid, ready]);

  // Titles somebody was given. Checked again when the progress of the account comes in, which may not have them yet.
  const [grants, setGrants] = useState<string[]>([]);
  useEffect(() => {
    setGrants([]);
    if (!uid) return;
    return onValue(ref(connect().db, `grants/${uid}`), (v) => setGrants(Object.keys(v.val() ?? {}).map((x) => `title:${x}`).filter((id) => GOALS[id])), () => {});
  }, [uid]);
  useEffect(() => { if (ready && grants.some((id) => !s.got.includes(id))) setState((x) => gain(x, grants)); }, [ready, grants, s.got]);

  // Weekly XP for the friends ranking.
  useEffect(() => {
    if (!uid || !ready || !week.k) return;
    const id = setTimeout(() => { set(ref(connect().db, `users/${uid}/week`), live.current.week).catch(() => {}); }, WEEK_WAIT);
    return () => clearTimeout(id);
  }, [uid, ready, week.k, week.xp]);

  // The week before, for a friend who sees our common goal only after it ended. Older rules refuse it, and nothing else.
  const prev: Week = { k: s.prev.k, xp: Math.min(WEEK_MAX, s.prev.xp) };
  useEffect(() => {
    if (uid && ready && prev.k) set(ref(connect().db, `users/${uid}/prev`), prev).catch(() => {});
  }, [uid, ready, prev.k, prev.xp, me]);
  // The goal for two: reached with any friend, once a week. Both phones see the same numbers, so both get the reward.
  const duo = useMemo(() => ids.flatMap((id) => duoWeeks([s.week, s.prev], [users[id]?.week, users[id]?.prev])), [ids, users, s.week, s.prev]);
  useEffect(() => {
    if (ready && duo.some((k) => !s.duo.includes(k))) setState((x) => {
      const add = [...new Set(duo)].filter((k) => !x.duo.includes(k));
      return add.length ? { ...x, duo: [...x.duo, ...add], xp: x.xp + DUO_GIFT * add.length } : x;
    });
  }, [ready, duo, s.duo]);

  useEffect(() => {
    if (!uid) return;
    const { db } = connect();
    return onValue(ref(db, `friends/${uid}`), (v) => setIds(Object.keys(v.val() ?? {})), () => setIds([]));
  }, [uid]);
  const idKey = ids.join();
  useEffect(() => {
    const { db } = ids.length ? connect() : { db: null };
    const offs = ids.map((id) => onValue(ref(db!, `users/${id}`), (v) => setUsers((u) => ({ ...u, [id]: v.val() })), () => {}));
    return () => offs.forEach((f) => f());
  }, [idKey]);

  const friends = useMemo(() => ids.filter((id) => users[id]).map((id): Friend => {
    const u = users[id];
    // Someone who has not opened the app since Monday still has last week's number there.
    const xp = u.week && u.week.k >= monday() ? u.week.xp : 0;
    return { ...u, name: mask(u.name), uid: id, common: wordCount(sharedUnits(units, u.units)), lessons: unitCount(u.units), xp };
  }).sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name)), [ids, users, units]);

  // Invitations to me.
  useEffect(() => {
    if (!uid) return;
    const { db } = connect();
    return onValue(ref(db, `invites/${uid}`), (v) => {
      const all = Object.entries((v.val() ?? {}) as Record<string, Pick<Invite, 'room' | 'party' | 'at'>>);
      setInvites(all.map(([from, i]) => ({ from, name: '', wins: 0, ...i })));
    }, () => setInvites([]));
  }, [uid]);
  const fresh = invites.filter((i) => users[i.from] && !blocked.has(i.from) && serverNow() - i.at < INVITE_MS).sort((a, b) => a.at - b.at)
    .map((i) => ({ ...i, name: mask(users[i.from].name), wins: users[i.from].wins, look: users[i.from].look }));
  useEffect(() => {
    if (!fresh.length) return;
    const id = setTimeout(() => redraw((n) => n + 1), Math.max(0, fresh[0].at + INVITE_MS - serverNow()) + 50);
    return () => clearTimeout(id);
  }, [fresh[0]?.at]);

  const dropInvite = (to: string, from: string) => remove(ref(connect().db, `invites/${to}/${from}`)).catch(() => {});

  const accept = async (i: Invite) => {
    if (!me || busy || !i.room) return;
    setBusy(true); setNotice('');
    try {
      const got = await joinRoom(i.room, await myself(me.name));
      await setReady(got, 1); // accepting starts the game
      setSeat(got);
    } catch (e) { failed(e); }
    dropInvite(me.uid, i.from);
    setBusy(false);
  };

  const sendInvite = async (f: Friend) => {
    if (!me || busy || seat) return false;
    setBusy(true); setNotice('');
    let ok = false;
    try {
      const got = await createRoom(await myself(me.name));
      await setReady(got, 1);
      const inv = ref(connect().db, `invites/${f.uid}/${me.uid}`);
      await guarded(onDisconnect(inv).remove().then(() => set(inv, { room: got.code, at: serverTimestamp() })));
      setSeat({ ...got, to: { uid: f.uid, name: f.name } });
      ok = true;
    } catch (e) { failed(e); }
    setBusy(false);
    return ok;
  };

  const inviteToParty = async (f: Friend, pin: string) => {
    if (!me) return false;
    try {
      const inv = ref(connect().db, `invites/${f.uid}/${me.uid}`);
      await guarded(onDisconnect(inv).remove().then(() => set(inv, { party: pin, at: serverTimestamp() })));
      setTimeout(() => dropInvite(f.uid, me.uid), INVITE_MS);
      return true;
    } catch { return false; }
  };

  // Waiting for an answer: the invitation disappears when it is accepted, declined or too old.
  useEffect(() => {
    if (!seat?.to || !uid) return;
    const { db } = connect();
    const { to, code } = seat;
    let late = false, over = false;
    const id = setTimeout(() => { late = true; dropInvite(to.uid, uid); }, INVITE_MS);
    const off = onValue(ref(db, `invites/${to.uid}/${uid}`), async (v) => {
      if (v.exists()) return;
      const joined = await get(ref(db, `rooms/${code}/guest`)).then((g) => g.exists(), () => false);
      if (joined || over) return;
      setNotice(late ? live.current.t.pkNoAnswer(to.name) : live.current.t.pkDeclined(to.name));
      setSeat((x) => (x?.code === code ? null : x));
    });
    return () => { over = true; clearTimeout(id); off(); dropInvite(to.uid, uid); };
  }, [seat, uid]);

  const startMatch = () => {
    if (!me || busy || (seat && !seat.bot)) return false;
    if (!canMatch(units)) { setNotice(t.mtFirst); return false; }
    const pause = pauseLeft(s.games.rec, Date.now());
    if (pause) { setNotice(t.mtPause(Math.ceil(pause / 60_000))); return false; }
    setNotice('');
    setSeat(null); // the game with the computer is over
    setMatching(true);
    return true;
  };
  useEffect(() => {
    if (!matching || !me) return;
    let stop = () => {}, over = false, why: WhyNot = '';
    setWhyNot('');
    myself(me.name).then((who) => {
      if (over) return;
      stop = findRival(who, me.uid, live.current.score, (id) => live.current.blocked.has(id), (w) => { why = w || why; setWhyNot(w); }, (r) => {
        if (typeof r === 'object') setSeat({ ...r, rival: true });
        else if (r === 'nobody') {
          setNotice(why ? live.current.t.mtWhy[why] : live.current.t.mtNobody); // read after the game
          setSeat({ code: openBot(who, me.uid, live.current.t.mtBot, serverNow()), uid: me.uid, bot: true });
        }
        else if (r === 'same') setNotice(live.current.t.mtSame);
        else failed(Object.assign(new Error(r), { room: r }));
        setMatching(false);
      });
    });
    // Nobody should be matched with a phone that was put away. A short look at another app is fine.
    let id: ReturnType<typeof setTimeout> | undefined;
    const sub = AppState.addEventListener('change', (st) => { clearTimeout(id); if (st === 'background') id = setTimeout(() => setMatching(false), 15_000); });
    return () => { over = true; stop(); clearTimeout(id); sub.remove(); };
  }, [matching, uid]);

  // The page was closed in the middle of a matched game: go on with it, or count it as left.
  useEffect(() => {
    if (!uid || !ready) return;
    let over = false;
    (async () => {
      const g = await loadOpen();
      if (!g || over) return;
      if (g.uid !== uid) { dropOpen(); return; }
      const how = await stateOf(g).catch(() => null);
      if (over || !how || how === 'elsewhere') return;
      if (how === 'on') { setSeat({ code: g.code, uid, rival: true, back: g.n }); if (live.current.path !== '/duel') router.push('/duel'); return; }
      dropOpen();
      if (how === 'fair') return;
      setState((x) => ({ ...x, games: { ...x.games, rec: leftGame(x.games.rec, live.current.units) } }));
      setNotice(live.current.t.mtLeft(QUIT_COST));
    })();
    return () => { over = true; };
  }, [uid, ready]);

  // Two friends inviting each other at the same moment: one of the phones simply accepts.
  const crossed = seat?.to && uid && uid > seat.to.uid ? fresh.find((i) => i.room && i.from === seat.to!.uid) : undefined;
  useEffect(() => { if (crossed && !busy) accept(crossed); }, [crossed?.room, busy]);

  const addFriend = async (code: string) => {
    if (!me) return false;
    setBusy(true); setNotice('');
    let ok = false;
    try {
      const { db } = connect();
      const id = (await guarded(get(ref(db, `codes/${code}`)))).val() as string | null;
      if (!id || id === me.uid) setNotice(live.current.t.pkNoFriend);
      else {
        await guarded(Promise.all([set(ref(db, `friends/${me.uid}/${id}`), true), set(ref(db, `friends/${id}/${me.uid}`), true)]));
        ok = true;
      }
    } catch (e) { failed(e); }
    setBusy(false);
    return ok;
  };
  const removeFriend = (id: string) => {
    if (!me) return;
    const { db } = connect();
    remove(ref(db, `friends/${id}/${me.uid}`)).catch(() => {});
    remove(ref(db, `friends/${me.uid}/${id}`)).catch(() => {});
  };

  const deleteOnline = async () => {
    setBusy(true); setNotice('');
    let ok = false;
    try {
      const mine = me;
      setMe(null); setSeat(null); setMatching(false); // stops publishing my profile
      if (mine) {
        const { db } = connect();
        await guarded((async () => {
          await onDisconnect(ref(db, `users/${mine.uid}/online`)).cancel();
          await Promise.all(allIds.flatMap((id) => [`friends/${id}/${mine.uid}`, `friends/${mine.uid}/${id}`, `invites/${id}/${mine.uid}`]).map((x) => remove(ref(db, x))));
          await forgetInvites(mine.uid);
          await remove(ref(db, `codes/${mine.code}`));
          await remove(ref(db, `users/${mine.uid}`));
        })()).catch((e) => { setMe(mine); throw e; });
        await AsyncStorage.removeItem(KEY);
      }
      await guarded(dropMyRooms().then(leaveLastParty).then(forgetUser));
      setIds([]); setUsers({}); setInvites([]);
      ok = true;
    } catch (e) { failed(e); }
    setBusy(false);
    return ok;
  };

  const goAway = async () => {
    const mine = me;
    setMe(null); setSeat(null); setMatching(false);
    if (mine) {
      const online = ref(connect().db, `users/${mine.uid}/online`);
      await guarded(onDisconnect(online).cancel().then(() => set(online, false))).catch(() => {});
    }
    await guarded(dropMyRooms().then(leaveLastParty)).catch(() => {});
    await Promise.all([AsyncStorage.removeItem(KEY), AsyncStorage.removeItem(PARTY_NAME_KEY), clearWins()]);
  };

  const moveTo = async (enter: () => Promise<unknown>) => {
    const old = me, was = allIds;
    if (!(await deleteOnline())) return false;
    await enter();
    if (!old) return true;
    await guarded((async () => {
      const { db, uid: id } = await signIn();
      const profile = ref(db, `users/${id}`);
      if (!(await get(profile)).exists()) {
        const mine: Saved = { uid: id, name: old.name, code: await codeOf(id) };
        const { look: _, sign: __, ...who } = await myself(old.name); // the bear follows with the next publish
        await set(profile, { ...who, code: mine.code, online: true, busy: false });
        await AsyncStorage.setItem(KEY, JSON.stringify(mine));
        setMe(mine);
      }
      await Promise.all(was.filter((f) => f !== id).flatMap((f) => [`friends/${id}/${f}`, `friends/${f}/${id}`]).map((x) => set(ref(db, x), true).catch(() => {})));
    })()).catch(() => {}); // signed in anyway; friends can be added again
    return true;
  };

  return (
    <C.Provider value={{
      me, friends, seat, notice, busy, invite: away ? null : fresh[0] ?? null,
      clearNotice: () => setNotice(''), saveName, addFriend, removeFriend, deleteOnline, goAway, moveTo, sendInvite, inviteToParty, setInParty, accept,
      score, rank, matching, whyNot, startMatch, stopMatch: () => setMatching(false),
      decline: (i) => { if (me) dropInvite(me.uid, i.from); },
      leave: (room) => setSeat((x) => (x?.code === room ? null : x)),
    }}>{children}</C.Provider>
  );
}

export function useFriends() {
  const c = useContext(C);
  if (!c) throw new Error('useFriends outside FriendsProvider');
  return c;
}
export const canPlay = (f: Friend) => f.common >= ROUNDS;
