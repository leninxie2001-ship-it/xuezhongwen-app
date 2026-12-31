import AsyncStorage from '@react-native-async-storage/async-storage';
import { get, onDisconnect, onValue, ref, remove, serverTimestamp, set, update } from 'firebase/database';
import { alike, gameActionOf } from './actions';
import { clash, contentPrint, Question, rng, sharedUnits, shuffled } from './duel';
import { connect, guarded, INTRO, RoomError, sendLook, sendSign, serverNow, signIn } from './room';
import { bare } from './quiz';
import { mask } from './safety';
import { BY, Course, COURSES, Unit, UNITS, Word } from './data';
import { DRAW } from './drawWords';
import { PAIRS } from './spyPairs';

// Game rooms for a group: join with a room number, the host picks the game.
// Rules: server/database.rules.json. Only the host's phone moves a game on.
//   parties/{pin}             the room, readable by everyone in it
//   partySecrets/{pin}/{uid}  a player's secret word, readable only by that player (and the host's phone, which deals)
//   partyInk/{pin}            the drawing on screen, kept apart so that only the board follows it

/** The fewest and the most players of each game. */
export const SEATS: Record<Game['kind'], [min: number, max: number]> = { quiz: [2, 6], act: [2, 6], spy: [3, 12], draw: [2, 12] };
const MAX_PLAYERS = Math.max(...Object.values(SEATS).map(([, max]) => max));
export const clueMax = (c: Course) => (c === 'zh' ? 40 : 80);
export const DRAW_WIN_MIN = 3; // with two, who draws earns the same as who guesses, so it is always a tie
export const PICK_MS = 15_000; // to choose a word to draw
export const TRY_MAX = 30;
const STALE = 3 * 3600_000;

/** units: finished lessons, see packUnits. */
export type PartyPlayer = { name: string; units: string; here: boolean; look?: string; sign?: string };
type Base = { n: string; at: number }; // n = id of this game, at = server time of the last step
/** Quiz race, or act: guess the action. i = question number, show = its result is on screen. i === count means the podium. */
export type QuizGame = Base & { kind: 'quiz' | 'act'; seed: number; units: string; count: number; sec: number; i: number; show: boolean };
export type SpyGame = Base & {
  kind: 'spy'; order: string[]; round: number; phase: 'clue' | 'vote' | 'out' | 'end';
  turn: string; // whose clue we wait for
  skip?: Record<string, boolean>; // turns the host skipped this round
  out?: Record<string, boolean>;
  last?: string; lastSpy?: boolean; // who was voted out just now, '' = a tie
  win?: Side; spies?: Record<string, boolean>; words?: { civ: string; spy: string }; // only at the end
};
/** i = number of the drawing, turn = who draws it. i === count means the podium. */
export type DrawGame = Base & { kind: 'draw'; seed: number; c: Course; lv: number; order: string[]; count: number; sec: number; i: number; show: boolean; turn: string };
export type Game = QuizGame | SpyGame | DrawGame;
export type Side = 'civ' | 'spy';
type ByRound<T> = Record<string, Record<number, Record<string, T>>>; // game -> question, round or drawing -> player
export type Party = {
  print: number; created: number; host: string; players: Record<string, PartyPlayer>; game?: Game;
  pts?: ByRound<number>; clues?: ByRound<string | true>; votes?: ByRound<string>; // true = said out loud
  picks?: Record<string, Record<number, { k: number; at: number }>>; tries?: ByRound<string>; // the chosen word, and everyone's last wrong guess
};
export type PartySeat = { pin: string; uid: string };
export type Secrets = Record<string, { n: string; w: string }>; // w = key of the word

const at = (pin: string, path = '') => ref(connect().db, `parties/${pin}${path}`);
const secretAt = (pin: string, path = '') => ref(connect().db, `partySecrets/${pin}${path}`);
const inkAt = (pin: string, path = '') => ref(connect().db, `partyInk/${pin}${path}`);
const fail = (e: RoomError) => Promise.reject(Object.assign(new Error(e), { room: e }));
const old = (p: Party) => p.created < serverNow() - STALE;

// ---- the room ----

export const createParty = ({ look, sign, ...me }: Omit<PartyPlayer, 'here'>) => guarded((async (): Promise<PartySeat> => {
  const { uid } = await signIn();
  for (let tries = 0; tries < 8; tries++) {
    const pin = String(Math.floor(1e5 + Math.random() * 9e5));
    const there = (await get(at(pin))).val() as Party | null;
    if (there && !old(there)) continue;
    try {
      await set(at(pin), { print: contentPrint(), created: serverTimestamp(), host: uid, players: { [uid]: { ...me, here: true } } });
      sendLook(`parties/${pin}/players/${uid}`, look);
      sendSign(`parties/${pin}/players/${uid}`, sign);
      return keep({ pin, uid });
    } catch { /* someone took this number first: try another */ }
  }
  return fail('offline');
})());

export const joinParty = (pin: string, { look, sign, ...me }: Omit<PartyPlayer, 'here'>) => guarded((async (): Promise<PartySeat> => {
  const { uid } = await signIn();
  const p = (await get(at(pin))).val() as Party | null;
  if (!p?.players || old(p)) return fail('missing');
  if (p.print !== contentPrint()) return fail('version');
  // Who comes in during a quiz plays the rest of it; the other games only let them watch.
  const g = p.game, max = (g?.kind === 'quiz' || g?.kind === 'act') && g.i < g.count ? SEATS[g.kind][1] : MAX_PLAYERS;
  if (!p.players[uid] && Object.keys(p.players).length >= max) return fail('full');
  await set(at(pin, `/players/${uid}`), { ...me, here: true });
  sendLook(`parties/${pin}/players/${uid}`, look);
  sendSign(`parties/${pin}/players/${uid}`, sign);
  return keep({ pin, uid });
})());

// The seat is kept, so reloading the page or restarting the app leads back into the room.
const KEY = 'xuezhongwen-party';
export const PARTY_NAME_KEY = 'xuezhongwen-party-name'; // the name typed last in a game room
const keep = async (seat: PartySeat) => { await AsyncStorage.setItem(KEY, JSON.stringify(seat)).catch(() => {}); return seat; };
export const lastSeat = () => guarded((async (): Promise<PartySeat | null> => {
  const seat: PartySeat | null = JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null');
  if (!seat || (await signIn()).uid !== seat.uid) return null;
  const p = (await get(at(seat.pin))).val() as Party | null;
  return p?.players?.[seat.uid] && !old(p) ? seat : null;
})()).catch(() => null);

/** The room I was in last, when it was left without closing it. */
export async function leaveLastParty() {
  const seat = await lastSeat();
  if (seat) await leaveParty(seat, (await get(at(seat.pin, '/host'))).val() === seat.uid);
}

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
  if (host) await Promise.all([remove(secretAt(pin)), clearInk(pin)]).catch(() => {});
  await remove(at(pin, host ? '' : `/players/${uid}`)).catch(() => {});
}
export const removePlayer = (pin: string, uid: string) => remove(at(pin, `/players/${uid}`)).catch(() => {});

/** Host only. Every step carries the server time, so all phones share one clock. */
export const setGame = (pin: string, game: Omit<QuizGame, 'at'> | Omit<SpyGame, 'at'> | Omit<DrawGame, 'at'> | null) =>
  set(at(pin, '/game'), game && { ...game, at: serverTimestamp() }).catch(() => {});
const newId = () => `g${Math.floor(Math.random() * 1e9).toString(36)}`;

// ---- quiz race and guess the action ----

export const QUIZ_LEAD = INTRO; // the players, then the countdown
export const quizStart = (g: QuizGame) => g.at + (g.i === 0 ? QUIZ_LEAD : 800);
export const quizPoints = (right: boolean, msLeft: number, sec: number) =>
  right ? 500 + Math.round(500 * Math.min(1, Math.max(0, msLeft / (sec * 1000)))) : 0;
export const startQuiz = (pin: string, kind: QuizGame['kind'], units: string, count: number, sec: number) =>
  setGame(pin, { n: newId(), kind, seed: Math.floor(Math.random() * 0x100000000), units, count, sec, i: 0, show: false });
export const sendQuizPoints = ({ pin, uid }: PartySeat, g: QuizGame | DrawGame, pts: number) =>
  set(at(pin, `/pts/${g.n}/${g.i}/${uid}`), pts).catch(() => {}); // too late: counts as 0
export const quizUnits = (g: QuizGame) => sharedUnits(g.units, g.units);

const actWords = (units: Unit[]) => units.flatMap((u) => u.words).filter(gameActionOf);
/** How many different moving pictures the words of these lessons have. */
export const actCount = (units: Unit[]) => new Set(actWords(units).map(gameActionOf)).size;
/** Every picture once, with its word and three others. Wrong answers come from the same lessons first. */
export function actQuestions(units: Unit[], seed: number, count: number): Question[] {
  const rand = rng(seed), act = (w: Word) => gameActionOf(w)!;
  const pool = shuffled(actWords(units), rand), more = shuffled(actWords(UNITS.filter((u) => u.c === units[0]?.c)), rand);
  return pool.filter((w, i) => pool.findIndex((x) => act(x) === act(w)) === i).slice(0, count).map((w) => {
    const opts = [w];
    for (const x of [...shuffled(pool, rand), ...more]) if (opts.length < 4 && opts.every((o) => !clash(o, x) && act(o) !== act(x)) && !alike(act(w), act(x))) opts.push(x);
    return { w, type: 'act', opts: shuffled(opts, rand) };
  });
}

export type Rank = { uid: string; name: string; look?: string; total: number; last: number; place: number };
export function ranking(p: Party, g: QuizGame | DrawGame): Rank[] {
  const score = (i: number, uid: string) =>
    g.kind === 'draw' && g.order[i % g.order.length] === uid ? artistPoints(p, g, i) : p.pts?.[g.n]?.[i]?.[uid] ?? 0;
  const rows = Object.entries(p.players).map(([uid, x]) => {
    let total = 0;
    for (let i = 0; i <= Math.min(g.i, g.count - 1); i++) total += score(i, uid);
    return { uid, name: x.name, look: x.look, total, last: g.i < g.count ? score(g.i, uid) : 0, place: 0 };
  }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  rows.forEach((r, i) => { r.place = i && rows[i - 1].total === r.total ? rows[i - 1].place : i + 1; });
  return rows;
}

// ---- who is the undercover ----

const word = (c: Course, h: string): Word | undefined => BY[c === 'zh' ? h : `${c}:${h}`];
/** The course the host has open: its words are played. */
export const courseOf = (p: Party): Course => COURSES[Number(p.players[p.host]?.units[0])] ?? 'zh';
/** Pairs whose two words are both taught up to this level. */
export const pairsUpTo = (c: Course, lv: number) => PAIRS[c].map((x) => x.map((h) => word(c, h))).filter((x) => x.every((w) => w && w.lv <= lv)) as [Word, Word][];
export const spyCount = (players: number) => (players >= 7 ? 2 : 1);

export async function startSpy(pin: string, uids: string[], c: Course, lv: number) {
  const mix = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const [civ, spy] = mix(mix(pairsUpTo(c, lv))[0]).map((w) => w.key);
  const spies = mix(uids).slice(0, spyCount(uids.length));
  const n = newId(), order = mix(uids);
  await set(secretAt(pin), Object.fromEntries(uids.map((u) => [u, { n, w: spies.includes(u) ? spy : civ }])));
  await setGame(pin, { n, kind: 'spy', order, round: 1, phase: 'clue', turn: order[0] });
}
export const watchSecret = ({ pin, uid }: PartySeat, f: (s: Secrets[string] | null) => void) => onValue(secretAt(pin, `/${uid}`), (v) => f(v.val()), () => f(null));
export const watchSecrets = (pin: string, f: (s: Secrets) => void) => onValue(secretAt(pin), (v) => f(v.val() ?? {}), () => f({}));
export const sendClue = ({ pin, uid }: PartySeat, g: SpyGame, clue: string | true) => set(at(pin, `/clues/${g.n}/${g.round}/${uid}`), clue === true ? clue : mask(clue)).then(() => true, () => false);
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

// ---- draw and guess ----

export const drawUpTo = (c: Course, lv: number) => DRAW[c].map((h) => word(c, h)).filter((w) => w && w.lv <= lv) as Word[];
export async function startDraw(pin: string, uids: string[], c: Course, lv: number, laps: number, sec: number) {
  const seed = Math.floor(Math.random() * 0x100000000), order = shuffled(uids, rng(seed));
  await clearInk(pin);
  await setGame(pin, { n: newId(), kind: 'draw', seed, c, lv, order, count: Math.min(50, order.length * laps), sec, i: 0, show: false, turn: order[0] });
}
/** The three words the player who draws can choose from: the same on every phone. */
export function drawChoices(g: DrawGame): Word[] {
  const pool = shuffled(drawUpTo(g.c, g.lv), rng(g.seed));
  return [0, 1, 2].map((k) => pool[(g.i * 3 + k) % pool.length]);
}
/** Characters or letters in a word, without the article. */
export const size = (w: Word) => [...bare(w).replace(/ /g, '')].length;
/** The word and three others, as help in the second half. Words of the same length first, because the length is known. */
export function drawOptions(g: DrawGame, w: Word): Word[] {
  const rand = rng(g.seed + g.i + 1), opts = [w], pool = shuffled(drawUpTo(g.c, g.lv), rand);
  for (const x of [...pool.filter((y) => size(y) === size(w)), ...pool]) if (opts.length < 4 && opts.every((o) => !clash(o, x))) opts.push(x);
  return shuffled(opts, rand);
}
/** On to the next drawing, past players who have left. */
export function nextDrawing(p: Party, g: DrawGame): DrawGame {
  let i = g.i + 1;
  while (i < g.count && !p.players[g.order[i % g.order.length]]) i++;
  return { ...g, i, show: i >= g.count, turn: i < g.count ? g.order[i % g.order.length] : '' };
}
/** Who draws earns the average of what the others got: a clear drawing pays off. */
const artistPoints = (p: Party, g: DrawGame, i: number) =>
  Math.min(1000, Math.round(Object.values(p.pts?.[g.n]?.[i] ?? {}).reduce((a, b) => a + b, 0) / Math.max(1, g.order.length - 1)));

// ---- writing in the language of the course ----

const HAN = /[\u4e00-\u9fff]/;
/** Lower case, only letters and characters, no accents or tones. */
const plain = (x: string) => x.toLowerCase().normalize('NFD').replace(/[^a-z\u4e00-\u9fff]/g, '');
const pinyin = (x: string) => plain(x).replace(/v/g, 'u'); // nv = nü
const ARTICLE = { zh: /^$/, en: /^(the|an?|to) /, es: /^(el|la|los|las|una?|unos|unas) / };
const tidy = (c: Course, x: string) => x.toLowerCase().normalize('NFC').replace(/[\s.,;!?¡¿]+/g, ' ').trim().replace(ARTICLE[c], '');
/** Chinese in characters without pinyin, the other languages in letters without characters. */
const written = (c: Course, x: string) => (c === 'zh' ? HAN.test(x) && !/[a-z\u00c0-\u024f]/i.test(x) : /[a-z]/i.test(x) && !HAN.test(x));
const isMeaning = (w: Word, guess: string) => (w.c === 'zh' ? [w.en, w.es] : [w.zh])
  .some((m) => m.split(/[,;()/；，（）]/).some((x) => plain(x) !== '' && plain(x.replace(/^\s*(to|a|an|the|el|la|los|las) /i, '')) === plain(guess)));

/**
 * Only the word itself counts, written in the language of the course. sound (pinyin), meaning and accent are close,
 * script is the wrong kind of writing.
 */
export function checkGuess(w: Word, guess: string): 'right' | 'sound' | 'meaning' | 'accent' | 'script' | 'wrong' {
  const g = plain(guess);
  if (w.c === 'zh' ? g === w.h : tidy(w.c, guess) === tidy(w.c, w.h)) return 'right';
  if (w.c === 'zh' && g && pinyin(guess) === pinyin(w.p)) return 'sound';
  if (w.c === 'es' && g && plain(tidy('es', guess)) === plain(bare(w))) return 'accent';
  if (g && isMeaning(w, guess)) return 'meaning';
  return written(w.c, guess) ? 'wrong' : 'script';
}
/** What is wrong with a clue: it gives the word itself, or is not in the language of the course. */
export function clueError(w: Word, clue: string): 'word' | 'script' | null {
  if (!written(w.c, clue)) return 'script';
  const has = w.c === 'zh' ? clue.includes(w.h) : ` ${clue.toLowerCase().replace(/[^\p{L}]+/gu, ' ')} `.includes(` ${bare(w).toLowerCase()} `);
  return has ? 'word' : null;
}

export const sendPick = (pin: string, g: DrawGame, k: number) => set(at(pin, `/picks/${g.n}/${g.i}`), { k, at: serverTimestamp() }).catch(() => {});
export const sendTry = ({ pin, uid }: PartySeat, g: DrawGame, guess: string) => set(at(pin, `/tries/${g.n}/${g.i}/${uid}`), mask(guess)).catch(() => {});

/** Pieces of lines, "pen:x,y,x,y…" on a 1000 by 1000 board. Keys sort in drawing order: {line}_{piece}. */
export type Ink = Record<string, string>;
const page = (g: DrawGame) => `/${g.n}/${g.i}`;
export const watchInk = (pin: string, g: DrawGame, f: (ink: Ink) => void) => onValue(inkAt(pin, page(g)), (v) => f(v.val() ?? {}), () => f({}));
export const sendInk = (pin: string, g: DrawGame, id: string, piece: string) => set(inkAt(pin, `${page(g)}/${id}`), piece).catch(() => {});
export const dropInk = (pin: string, g: DrawGame, ids: string[]) => update(inkAt(pin, page(g)), Object.fromEntries(ids.map((id) => [id, null]))).catch(() => {});
export const wipeInk = (pin: string, g: DrawGame) => remove(inkAt(pin, page(g))).catch(() => {});
export const clearInk = (pin: string) => remove(inkAt(pin)).catch(() => {}); // host only
