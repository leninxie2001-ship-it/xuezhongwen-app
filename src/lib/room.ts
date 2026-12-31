import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
// @ts-expect-error getReactNativePersistence is only in the React Native build, which the shared types leave out.
import { Auth, connectAuthEmulator, getAuth, getReactNativePersistence, initializeAuth, inMemoryPersistence, signInAnonymously, signOut } from 'firebase/auth';
import { connectDatabaseEmulator, Database, get, getDatabase, onDisconnect, onValue, ref, remove, runTransaction, serverTimestamp, set, update } from 'firebase/database';
import { Platform } from 'react-native';
import { isBot, leaveBot, nextBot, pointsBot, readyBot, startBot, watchBot } from './bot';
import { contentPrint, LIMIT, ROUNDS } from './duel';

// Live PK rooms in Firebase Realtime Database. Rules: server/database.rules.json.

export type Me = { name: string; units: string; wins: number; look?: string; sign?: string }; // look: see lib/look.ts, sign: a few words about me, see lib/safety.ts
/** units: finished lessons, see packUnits. wins: PKs won so far, on this phone. */
export type RoomPlayer = Me & { here: boolean; left?: boolean };
/** n = game number in this room, i = question number, at = server time when question i was called. */
export type Game = { n: number; seed: number; i: number; at: number };
export type Room = {
  print: number; created: number; host: string; guest?: string;
  players: Record<string, RoomPlayer>;
  ready?: Record<string, number>; // the game number each player is ready for
  game?: Game;
  pts?: Record<string, Record<string, Record<string, number>>>; // game -> player -> question -> points
};
export type RoomError = 'offline' | 'missing' | 'full' | 'version';

const cfg = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  authDomain: `${process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID}.firebaseapp.com`, // the Google sign-in window
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
const EMULATOR = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR; // host name, for local testing only
export const pkConfigured = !!(cfg.apiKey && cfg.databaseURL);

/** Before the first question: both players are introduced, then 3, 2, 1. */
export const INTRO = 5500;
/** Time between calling a question and starting its clock: the introduction first, later the previous answer. */
export const lead = (i: number) => (i === 0 ? INTRO : 2000);
const GRACE = 1000; // lets an answer from the last second arrive
const STALE = 3 * 3600_000;

let signedIn: { app: FirebaseApp; auth: Auth } | null = null;
let conn: { db: Database; auth: Auth } | null = null;
let offset = 0;
export const serverNow = () => Date.now() + offset;

/** Sign-in only. Guests who never go online do not open a database connection: the free plan allows 100 at a time. */
export function openAuth() {
  if (signedIn) return signedIn;
  const app = initializeApp(cfg);
  const auth: Auth = Platform.OS === 'web' ? getAuth(app) : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  if (EMULATOR) connectAuthEmulator(auth, `http://${EMULATOR}:9099`, { disableWarnings: true });
  signedIn = { app, auth };
  return signedIn;
}

/** A second sign-in that is not saved: checks a login before the current guest account is given up. */
export function sideAuth() {
  const name = 'side';
  const old = getApps().find((a) => a.name === name);
  if (old) return getAuth(old);
  const auth = initializeAuth(initializeApp(cfg, name), { persistence: inMemoryPersistence });
  if (EMULATOR) connectAuthEmulator(auth, `http://${EMULATOR}:9099`, { disableWarnings: true });
  return auth;
}

export function connect() {
  if (conn) return conn;
  const { app, auth } = openAuth();
  const db = getDatabase(app);
  if (EMULATOR) connectDatabaseEmulator(db, EMULATOR, 9000);
  onValue(ref(db, '.info/serverTimeOffset'), (v) => { offset = v.val() ?? 0; });
  conn = { db, auth };
  return conn;
}

export async function signIn() {
  const { auth, db } = connect();
  await auth.authStateReady();
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  return { db, uid: user.uid };
}

/** Deletes the account of this phone. The next sign-in starts a new one. */
export async function forgetUser() {
  const { auth } = openAuth();
  await auth.authStateReady();
  const user = auth.currentUser;
  // An old anonymous sign-in may not delete itself; its data is gone by now, and signing out drops the last link to it.
  // An account with an email must really go, so that error is shown.
  await user?.delete().catch((e) => { if (!user.isAnonymous) throw e; return signOut(auth); });
}

const fail = (e: RoomError) => Promise.reject(Object.assign(new Error(e), { room: e }));
/** Firebase waits forever without a connection, so give up after a while. */
export async function guarded<T>(work: Promise<T>): Promise<T> {
  let id: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([work, new Promise<never>((_, no) => { id = setTimeout(() => no(new Error('timeout')), 12_000); })]);
  } finally { clearTimeout(id); }
}
export const roomError = (e: unknown): RoomError => (e as { room?: RoomError })?.room ?? 'offline';

export type Seat = { code: string; uid: string };

// PK rooms I have been in. One can stay online when a page is closed in the middle, so deleting my data removes them too.
const ROOMS_KEY = 'xuezhongwen-pk-rooms';
const myRooms = async (): Promise<string[]> => { try { return JSON.parse((await AsyncStorage.getItem(ROOMS_KEY)) ?? '[]'); } catch { return []; } };
const remember = async (code: string) => AsyncStorage.setItem(ROOMS_KEY, JSON.stringify([...new Set([code, ...(await myRooms())])].slice(0, 50))).catch(() => {});
export async function dropMyRooms() {
  // A number used again by others is refused by the rules.
  await Promise.all((await myRooms()).map((code) => remove(ref(connect().db, `rooms/${code}`)).catch(() => {})));
  await AsyncStorage.removeItem(ROOMS_KEY);
}

/** On its own, so that a server whose rules do not know bears yet only refuses the bear. */
export const sendLook = (path: string, look?: string) => { 
  if (!look) return;
  const at = ref(connect().db, `${path}/look`);
  // Rules from before frames and titles take six characters: then the bear goes without them.
  set(at, look).catch(() => { if (look.length > 6) set(at, look.slice(0, 6)).catch(() => {}); });
};

export const sendSign = (path: string, sign?: string) => { if (sign) set(ref(connect().db, `${path}/sign`), sign).catch(() => {}); };

export const createRoom = ({ look, sign, ...me }: Me) => guarded((async (): Promise<Seat> => {
  const { db, uid } = await signIn();
  for (let tries = 0; tries < 8; tries++) {
    const code = String(Math.floor(Math.random() * 1e6)).padStart(6, '0');
    const old = (await get(ref(db, `rooms/${code}`))).val() as Room | null;
    if (old && old.created > serverNow() - STALE) continue;
    try {
      await set(ref(db, `rooms/${code}`), { print: contentPrint(), created: serverTimestamp(), host: uid, players: { [uid]: { ...me, here: true } } });
      sendLook(`rooms/${code}/players/${uid}`, look);
      sendSign(`rooms/${code}/players/${uid}`, sign);
      await remember(code);
      return { code, uid };
    } catch { /* someone took this code first: try another */ }
  }
  return fail('offline');
})());

export const joinRoom = (code: string, { look, sign, ...me }: Me) => guarded((async (): Promise<Seat> => {
  const { db, uid } = await signIn();
  const room = (await get(ref(db, `rooms/${code}`))).val() as Room | null;
  if (!room || room.created < serverNow() - STALE || Object.values(room.players ?? {}).some((p) => p.left)) return fail('missing');
  if (room.print !== contentPrint()) return fail('version');
  try { await set(ref(db, `rooms/${code}/guest`), uid); } catch { return fail('full'); }
  await set(ref(db, `rooms/${code}/players/${uid}`), { ...me, here: true });
  sendLook(`rooms/${code}/players/${uid}`, look);
  sendSign(`rooms/${code}/players/${uid}`, sign);
  await remember(code);
  return { code, uid };
})());

/** Follows the room and keeps my "here" flag right through lost connections. */
export function watchRoom({ code, uid }: Seat, onRoom: (r: Room | null) => void, onOnline: (on: boolean) => void) {
  if (isBot(code)) return watchBot(code, onRoom);
  const { db } = connect();
  const here = ref(db, `rooms/${code}/players/${uid}/here`);
  const off = [
    onValue(ref(db, `rooms/${code}`), (v) => onRoom(v.val()), () => onRoom(null)),
    onValue(ref(db, '.info/connected'), (v) => {
      onOnline(!!v.val());
      if (v.val()) onDisconnect(here).set(false).then(() => set(here, true)).catch(() => {});
    }),
  ];
  return () => { off.forEach((f) => f()); onDisconnect(here).cancel().catch(() => {}); };
}

export const setReady = async ({ code, uid }: Seat, n: number) => isBot(code) ? readyBot(code, uid, n) : set(ref(connect().db, `rooms/${code}/ready/${uid}`), n).catch(() => {});
export const sendPoints = async ({ code, uid }: Seat, g: Game, pts: number) =>
  isBot(code) ? pointsBot(code, uid, g, pts) : set(ref(connect().db, `rooms/${code}/pts/${g.n}/${uid}/${g.i}`), pts).catch(() => {}); // too late: counts as 0

// Either phone may move the game on; the transaction lets only the first one through.
const moveGame = (code: string, f: (g: Game | null) => object | undefined) =>
  runTransaction(ref(connect().db, `rooms/${code}/game`), f, { applyLocally: false }).then(() => {}, () => {});
export const startGame = async (code: string, n: number) => isBot(code) ? startBot(code, n, serverNow(), lead(0)) : moveGame(code, (g) =>
  (g?.n ?? 0) === n - 1 && (!g || g.i >= ROUNDS) ? { n, seed: Math.floor(Math.random() * 0x100000000), i: 0, at: serverTimestamp() } : undefined);
export const nextQuestion = async (code: string, from: Game) => isBot(code) ? nextBot(code, from, serverNow(), lead(from.i + 1)) : moveGame(code, (g) =>
  // null = not loaded yet; returning it makes Firebase fetch the real value and ask again
  g === null ? (null as never) : g.n === from.n && g.i === from.i ? { ...g, i: g.i + 1, at: serverTimestamp() } : undefined);
export const timeUp = (g: Game) => serverNow() > g.at + lead(g.i) + LIMIT + GRACE;

const WINS_KEY = 'xuezhongwen-pk-wins';
type Wins = { wins: number; last: string };
const readWins = async (): Promise<Wins> => {
  try { return { wins: 0, last: '', ...JSON.parse((await AsyncStorage.getItem(WINS_KEY)) ?? '{}') }; } catch { return { wins: 0, last: '' }; }
};
export const loadWins = async () => (await readWins()).wins;
/** After signing in on another phone: its wins count here too. */
export const raiseWins = async (wins: number) => {
  const w = await readWins();
  if (wins > w.wins) await AsyncStorage.setItem(WINS_KEY, JSON.stringify({ ...w, wins }));
};
export const clearWins = () => AsyncStorage.removeItem(WINS_KEY);
/** Counts a won game once, even if the result screen opens again. */
export async function addWin({ code, uid }: Seat, room: Room, n: number): Promise<number> {
  const w = await readWins();
  const id = `${code}-${room.created}-${n}`;
  if (w.last === id) return w.wins;
  await AsyncStorage.setItem(WINS_KEY, JSON.stringify({ wins: w.wins + 1, last: id })).catch(() => {});
  for (const at of [`rooms/${code}/players/${uid}`, `users/${uid}`]) await set(ref(connect().db, `${at}/wins`), w.wins + 1).catch(() => {});
  return w.wins + 1;
}

export async function leaveRoom({ code, uid }: Seat, room: Room | null) {
  if (isBot(code)) { leaveBot(code); return; }
  const { db } = connect();
  const opp = room && oppOf(room, uid);
  const alone = !opp || !room.players[opp] || room.players[opp].left;
  return (alone ? remove(ref(db, `rooms/${code}`)) : update(ref(db, `rooms/${code}/players/${uid}`), { here: false, left: true })).catch(() => {});
}

// The matched game that is running, so that it can go on after the page was closed or loaded again.
const OPEN_KEY = 'xuezhongwen-pk-open';
export type OpenGame = Seat & { n: number };
export const keepOpen = (g: OpenGame) => { AsyncStorage.setItem(OPEN_KEY, JSON.stringify(g)).catch(() => {}); };
export const dropOpen = () => { AsyncStorage.removeItem(OPEN_KEY).catch(() => {}); };
export const loadOpen = async (): Promise<OpenGame | null> => { try { return JSON.parse((await AsyncStorage.getItem(OPEN_KEY)) ?? 'null'); } catch { return null; } };
/** `on` = still running, `left` = it went on without me, `fair` = the other one had gone, `elsewhere` = open in another window. */
export const stateOf = (g: OpenGame) => guarded((async (): Promise<'on' | 'left' | 'fair' | 'elsewhere'> => {
  const { db } = connect();
  for (let tries = 0; ; tries++) {
    const r = (await get(ref(db, `rooms/${g.code}`))).val() as Room | null;
    const mine = r?.players?.[g.uid];
    if (!r || !mine || mine.left || r.game?.n !== g.n || r.game.i >= ROUNDS) return 'left';
    const opp = oppOf(r, g.uid);
    if (!opp || r.players[opp]?.left) return 'fair';
    if (!mine.here) return 'on';
    if (tries === 3) return 'elsewhere';
    await new Promise((f) => setTimeout(f, 1000)); // the server may not have noticed yet that the old page is gone
  }
})());

export const oppOf = (r: Room, uid: string) => (r.host === uid ? r.guest : r.host);
export const ptsOf = (r: Room, n: number, uid: string | undefined): (number | undefined)[] =>
  Array.from({ length: ROUNDS }, (_, i) => (uid ? r.pts?.[n]?.[uid]?.[i] : undefined) ?? undefined);
export const sum = (pts: (number | undefined)[]) => pts.reduce<number>((a, b) => a + (b ?? 0), 0);
