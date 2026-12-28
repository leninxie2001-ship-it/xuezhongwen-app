import AsyncStorage from '@react-native-async-storage/async-storage';
import { get, onDisconnect, onValue, ref, remove, serverTimestamp, set } from 'firebase/database';
import { contentPrint, sharedUnits } from './duel';
import { connect, guarded, RoomError, serverNow, signIn } from './room';
import { BY } from './data';
import { PAIRS } from './spyPairs';

// Game rooms for a group: join with a room number, the host picks the game.
// Rules: server/database.rules.json. Only the host's phone moves a game on.
//   parties/{pin}             the room, readable by everyone in it
//   partySecrets/{pin}/{uid}  a player's secret word, readable only by that player (and the host's phone, which deals)

export const MAX_PLAYERS = 30;
export const SPY_MIN = 3;
export const SPY_MAX = 12;
export const CLUE_MAX = 40;
const STALE = 3 * 3600_000;

/** units: finished lessons, see packUnits. */
export type PartyPlayer = { name: string; units: string; here: boolean };
type Base = { n: string; at: number }; // n = id of this game, at = server time of the last step
/** i = question number, show = its result is on screen. i === count means the podium. */
export type QuizGame = Base & { kind: 'quiz'; seed: number; units: string; count: number; sec: number; i: number; show: boolean };
export type SpyGame = Base & {
  kind: 'spy'; order: string[]; round: number; phase: 'clue' | 'vote' | 'out' | 'end';
  turn: string; // whose clue we wait for
  skip?: Record<string, boolean>; // turns the host skipped this round
  out?: Record<string, boolean>;
  last?: string; lastSpy?: boolean; // who was voted out just now, '' = a tie
  win?: Side; spies?: Record<string, boolean>; words?: { civ: string; spy: string }; // only at the end
};
export type Side = 'civ' | 'spy';
type ByRound<T> = Record<string, Record<number, Record<string, T>>>; // game -> question or round -> player
export type Party = {
  print: number; created: number; host: string; players: Record<string, PartyPlayer>; game?: QuizGame | SpyGame;
  pts?: ByRound<number>; clues?: ByRound<string | true>; votes?: ByRound<string>; // true = said out loud
};
export type PartySeat = { pin: string; uid: string };
export type Secrets = Record<string, { n: string; w: string }>;

const at = (pin: string, path = '') => ref(connect().db, `parties/${pin}${path}`);
const secretAt = (pin: string, path = '') => ref(connect().db, `partySecrets/${pin}${path}`);
const fail = (e: RoomError) => Promise.reject(Object.assign(new Error(e), { room: e }));
const old = (p: Party) => p.created < serverNow() - STALE;

// ---- the room ----

export const createParty = (me: Omit<PartyPlayer, 'here'>) => guarded((async (): Promise<PartySeat> => {
  const { uid } = await signIn();
  for (let tries = 0; tries < 8; tries++) {
    const pin = String(Math.floor(1e5 + Math.random() * 9e5));
    const there = (await get(at(pin))).val() as Party | null;
    if (there && !old(there)) continue;
    try {
      await set(at(pin), { print: contentPrint(), created: serverTimestamp(), host: uid, players: { [uid]: { ...me, here: true } } });
      return keep({ pin, uid });
    } catch { /* someone took this number first: try another */ }
  }
  return fail('offline');
})());

export const joinParty = (pin: string, me: Omit<PartyPlayer, 'here'>) => guarded((async (): Promise<PartySeat> => {
  const { uid } = await signIn();
  const p = (await get(at(pin))).val() as Party | null;
  if (!p?.players || old(p)) return fail('missing');
  if (p.print !== contentPrint()) return fail('version');
  if (!p.players[uid] && Object.keys(p.players).length >= MAX_PLAYERS) return fail('full');
  await set(at(pin, `/players/${uid}`), { ...me, here: true });
  return keep({ pin, uid });
})());

// The seat is kept, so reloading the page or restarting the app leads back into the room.
const KEY = 'xuezhongwen-party';
const keep = async (seat: PartySeat) => { await AsyncStorage.setItem(KEY, JSON.stringify(seat)).catch(() => {}); return seat; };
export const lastSeat = () => guarded((async (): Promise<PartySeat | null> => {
  const seat: PartySeat | null = JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null');
  if (!seat || (await signIn()).uid !== seat.uid) return null;
  const p = (await get(at(seat.pin))).val() as Party | null;
  return p?.players?.[seat.uid] && !old(p) ? seat : null;
})()).catch(() => null);

/** Follows the room and keeps my "here" flag right through lost connections. */
export function watchParty({ pin, uid }: PartySeat, onParty: (p: Party | null) => void, onOnline: (on: boolean) => void) {
  const here = at(pin, `/players/${uid}/here`);
  const offs = [
    onValue(at(pin), (v) => onParty(v.val()), () => onParty(null)),
    onValue(ref(connect().db, '.info/connected'), (v) => {
      onOnline(!!v.val());
      if (v.val()) onDisconnect(here).set(false).then(() => set(here, true)).catch(() => {});
    }),
  ];
  return () => { offs.forEach((f) => f()); onDisconnect(here).cancel().catch(() => {}); };
}

/** The host closes the room, anyone else just leaves it. */
export async function leaveParty({ pin, uid }: PartySeat, host: boolean) {
  AsyncStorage.removeItem(KEY).catch(() => {});
  if (host) await remove(secretAt(pin)).catch(() => {});
  await remove(at(pin, host ? '' : `/players/${uid}`)).catch(() => {});
}
export const removePlayer = (pin: string, uid: string) => remove(at(pin, `/players/${uid}`)).catch(() => {});

/** Host only. Every step carries the server time, so all phones share one clock. */
export const setGame = (pin: string, game: Omit<QuizGame, 'at'> | Omit<SpyGame, 'at'> | null) =>
  set(at(pin, '/game'), game && { ...game, at: serverTimestamp() }).catch(() => {});
const newId = () => `g${Math.floor(Math.random() * 1e9).toString(36)}`;

// ---- quiz ----

export const QUIZ_LEAD = 3000; // countdown before the first question
export const quizStart = (g: QuizGame) => g.at + (g.i === 0 ? QUIZ_LEAD : 800);
export const quizPoints = (right: boolean, msLeft: number, sec: number) =>
  right ? 500 + Math.round(500 * Math.min(1, Math.max(0, msLeft / (sec * 1000)))) : 0;
export const startQuiz = (pin: string, units: string, count: number, sec: number) =>
  setGame(pin, { n: newId(), kind: 'quiz', seed: Math.floor(Math.random() * 0x100000000), units, count, sec, i: 0, show: false });
export const sendQuizPoints = ({ pin, uid }: PartySeat, g: QuizGame, pts: number) =>
  set(at(pin, `/pts/${g.n}/${g.i}/${uid}`), pts).catch(() => {}); // too late: counts as 0
export const quizUnits = (g: QuizGame) => sharedUnits(g.units, g.units);

export type Rank = { uid: string; name: string; total: number; last: number; place: number };
export function ranking(p: Party, g: QuizGame): Rank[] {
  const rows = Object.entries(p.players).map(([uid, x]) => {
    let total = 0;
    for (let i = 0; i <= Math.min(g.i, g.count - 1); i++) total += p.pts?.[g.n]?.[i]?.[uid] ?? 0;
    return { uid, name: x.name, total, last: p.pts?.[g.n]?.[g.i]?.[uid] ?? 0, place: 0 };
  }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  rows.forEach((r, i) => { r.place = i && rows[i - 1].total === r.total ? rows[i - 1].place : i + 1; });
  return rows;
}

// ---- who is the undercover ----

/** Pairs whose two words are both taught up to this level. */
export const pairsUpTo = (lv: number) => PAIRS.filter((x) => x.every((h) => BY[h] && BY[h].lv <= lv));
export const spyCount = (players: number) => (players >= 7 ? 2 : 1);

export async function startSpy(pin: string, uids: string[], lv: number) {
  const mix = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const [civ, spy] = mix(mix(pairsUpTo(lv))[0]);
  const spies = mix(uids).slice(0, spyCount(uids.length));
  const n = newId(), order = mix(uids);
  await set(secretAt(pin), Object.fromEntries(uids.map((u) => [u, { n, w: spies.includes(u) ? spy : civ }])));
  await setGame(pin, { n, kind: 'spy', order, round: 1, phase: 'clue', turn: order[0] });
}
export const watchSecret = ({ pin, uid }: PartySeat, f: (s: Secrets[string] | null) => void) => onValue(secretAt(pin, `/${uid}`), (v) => f(v.val()), () => f(null));
export const watchSecrets = (pin: string, f: (s: Secrets) => void) => onValue(secretAt(pin), (v) => f(v.val() ?? {}), () => f({}));
export const sendClue = ({ pin, uid }: PartySeat, g: SpyGame, clue: string | true) => set(at(pin, `/clues/${g.n}/${g.round}/${uid}`), clue).then(() => true, () => false);
export const sendVote = ({ pin, uid }: PartySeat, g: SpyGame, to: string) => set(at(pin, `/votes/${g.n}/${g.round}/${uid}`), to).catch(() => {});

export const cluesOf = (p: Party, g: SpyGame) => p.clues?.[g.n]?.[g.round] ?? {};
export const votesOf = (p: Party, g: SpyGame) => p.votes?.[g.n]?.[g.round] ?? {};
/** Still playing: not voted out and still in the room. */
export const aliveIn = (p: Party, g: SpyGame) => g.order.filter((u) => p.players[u] && !g.out?.[u]);
/** The next player without a clue. A different player starts every round, and nobody loses a turn when someone else leaves. */
export function nextTurn(p: Party, g: SpyGame) {
  const alive = aliveIn(p, g), from = (g.round - 1) % Math.max(1, alive.length), clues = cluesOf(p, g);
  const open = [...alive.slice(from), ...alive.slice(0, from)].filter((u) => clues[u] == null && !g.skip?.[u]);
  return open.includes(g.turn) ? g.turn : open[0];
}
/** The spies are the few with the other word. */
export function spiesIn(g: SpyGame, secrets: Secrets) {
  const by: Record<string, string[]> = {};
  for (const u of g.order) if (secrets[u]?.n === g.n) (by[secrets[u].w] ??= []).push(u);
  const [spy, civ] = Object.entries(by).sort((a, b) => a[1].length - b[1].length);
  return spy && civ ? { spies: spy[1], words: { spy: spy[0], civ: civ[0] } } : null;
}
export function verdict(alive: string[], spies: string[]): Side | null {
  const left = alive.filter((u) => spies.includes(u)).length;
  return left === 0 ? 'civ' : left >= alive.length - left ? 'spy' : null;
}
/** Who has the most votes; '' for a tie or no votes. */
export function votedOut(votes: Record<string, string>, alive: string[]) {
  const count: Record<string, number> = {};
  for (const [by, to] of Object.entries(votes)) if (alive.includes(by) && alive.includes(to)) count[to] = (count[to] ?? 0) + 1;
  const [a, b] = Object.entries(count).sort((x, y) => y[1] - x[1]);
  return a && a[1] !== b?.[1] ? a[0] : '';
}
