import { LIMIT, points, ROUNDS } from './duel';
import type { Game, Me, Room } from './room';

// The computer as an opponent, for when nobody else is looking. The room is only on this phone, in the same shape as a
// real one: lib/room.ts asks here first, so the screens do not need to know.

const BOT = 'computer';
const LOOKS = ['100010', '113011', '200020', '300013', '410024', '500030'];
type Local = { room: Room; tell: (r: Room | null) => void; timer?: ReturnType<typeof setTimeout>; skill: number };
const rooms = new Map<string, Local>();
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export const isBot = (code: string) => rooms.has(code);

/** Opens a room with me and the computer in it, both ready. It has the same lessons as me. */
export function openBot(me: Me, uid: string, name: string, now: number): string {
  const code = `bot${now.toString(36)}`;
  rooms.clear();
  rooms.set(code, {
    room: {
      print: 0, created: now, host: uid, guest: BOT, ready: { [uid]: 1, [BOT]: 1 },
      players: { [uid]: { ...me, here: true }, [BOT]: { name, units: me.units, wins: 0, look: pick(LOOKS), sign: pick(['#1', '#3', '#6']), here: true } },
    },
    tell: () => {}, skill: 0,
  });
  return code;
}

const change = (l: Local, room: Room) => { l.room = room; l.tell(room); };
const put = (l: Local, uid: string, g: Game, pts: number) => {
  const { room } = l, mine = room.pts?.[g.n]?.[uid];
  if (room.game?.n !== g.n || room.game.i !== g.i || mine?.[g.i] != null) return;
  change(l, { ...room, pts: { ...room.pts, [g.n]: { ...room.pts?.[g.n], [uid]: { ...mine, [g.i]: pts } } } });
};
/** The computer thinks for 2.5 to 7 seconds; how often it is right is drawn anew for each game. */
function think(l: Local, wait: number) {
  clearTimeout(l.timer);
  const g = l.room.game!;
  if (g.i >= ROUNDS) return;
  const ms = 2500 + Math.random() * 4500;
  l.timer = setTimeout(() => put(l, BOT, g, points(Math.random() < l.skill, LIMIT - ms)), wait + ms);
}

export const watchBot = (code: string, tell: Local['tell']) => {
  const l = rooms.get(code)!;
  l.tell = tell;
  tell(l.room);
  return () => { l.tell = () => {}; };
};
export const readyBot = (code: string, uid: string, n: number) => {
  const l = rooms.get(code)!;
  change(l, { ...l.room, ready: { [uid]: n, [BOT]: n } });
};
export const pointsBot = (code: string, uid: string, g: Game, pts: number) => put(rooms.get(code)!, uid, g, pts);
export const startBot = (code: string, n: number, now: number, wait: number) => {
  const l = rooms.get(code)!, g = l.room.game;
  if ((g?.n ?? 0) !== n - 1 || (g && g.i < ROUNDS)) return;
  l.skill = 0.5 + Math.random() * 0.35;
  change(l, { ...l.room, game: { n, seed: Math.floor(Math.random() * 0x100000000), i: 0, at: now } });
  think(l, wait);
};
export const nextBot = (code: string, from: Game, now: number, wait: number) => {
  const l = rooms.get(code)!, g = l.room.game;
  if (!g || g.n !== from.n || g.i !== from.i) return;
  change(l, { ...l.room, game: { ...g, i: g.i + 1, at: now } });
  think(l, wait);
};
export const leaveBot = (code: string) => { clearTimeout(rooms.get(code)?.timer); rooms.delete(code); };
