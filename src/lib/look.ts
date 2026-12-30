import { UNITS } from './data';
import type { Lang } from './i18n';
import { PASS } from './teach';

// The bear a learner picks as avatar, and what it wears. Every bear and most backgrounds are free; the rest is earned by learning and by winning games.
// Drawing: components/Avatar.tsx.

/** The place in each list is what is saved, so new ones go at the end. 0 = nothing special. */
export const PARTS = {
  bear: ['snow', 'brown', 'black', 'panda', 'grandpa', 'baby'],
  fur: ['own', 'honey', 'sakura', 'mint', 'sky', 'grape', 'rainbow'],
  hat: ['none', 'bow', 'beanie', 'straw', 'grad', 'tiger', 'crown', 'beret', 'phones', 'helmet', 'laurel', 'palette'],
  eyes: ['none', 'round', 'lens', 'sun', 'race', 'star', 'paint'],
  neck: ['none', 'tie', 'scarf', 'knot', 'bronze', 'silver', 'gold', 'rainbow'],
  bg: ['sky', 'honey', 'rose', 'mint', 'lilac', 'cream', 'night'],
} as const;
export type Part = keyof typeof PARTS;
export const PART_KEYS = Object.keys(PARTS) as Part[];
export type Look = { [P in Part]: (typeof PARTS)[P][number] };

/** Six characters, one for each part: what friends receive. */
export const packLook = (l: Look) => PART_KEYS.map((p) => (PARTS[p] as readonly string[]).indexOf(l[p]).toString(36)).join('');
/** Anything unknown, for example from a newer version of the app, is left out. */
export const readLook = (v = ''): Look => Object.fromEntries(PART_KEYS.map((p, i) => [p, PARTS[p][parseInt(v[i] ?? '0', 36)] ?? PARTS[p][0]])) as Look;
export const isLook = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-z]{6}$/.test(v);
export const FIRST_LOOK = packLook(readLook());

// ---- what has to be done for each piece ----

/** Games won, and `run`: draw and guess games won in a row. */
export type Won = 'pk' | 'quiz' | 'draw' | 'run';
/** PKs played, and those won; a tie is half a win. Counted since matching exists, so older wins are only in `pk`. */
export type PkRecord = { n: number; w: number; /** Matched games left in the middle and not made up for yet. */ q?: number; /** When the last ones were left. */ out?: number[] };
export type Games = Record<Won, number> & { seen: Partial<Record<'quiz' | 'draw', string>>; rec?: PkRecord }; // seen = the last game counted
export const NO_GAMES: Games = { pk: 0, quiz: 0, draw: 0, run: 0, seen: {} };
type Kind = 'lessons' | 'words' | 'streak' | 'stages' | 'levels' | 'kept' | 'mock' | 'xp' | Won;
export type Goal = { kind: Kind; need: number };
export const GOALS: Record<string, Goal> = {
  'fur:honey': { kind: 'lessons', need: 5 }, 'fur:sakura': { kind: 'lessons', need: 30 }, 'fur:mint': { kind: 'stages', need: 5 },
  'fur:sky': { kind: 'xp', need: 3000 }, 'fur:grape': { kind: 'mock', need: 60 },
  'hat:bow': { kind: 'lessons', need: 1 }, 'hat:beanie': { kind: 'streak', need: 30 }, 'hat:straw': { kind: 'words', need: 1000 },
  'hat:grad': { kind: 'levels', need: 1 }, 'hat:tiger': { kind: 'streak', need: 100 }, 'hat:crown': { kind: 'mock', need: 90 },
  'eyes:round': { kind: 'lessons', need: 10 }, 'eyes:lens': { kind: 'words', need: 300 }, 'eyes:sun': { kind: 'kept', need: 200 },
  'neck:tie': { kind: 'stages', need: 1 }, 'neck:scarf': { kind: 'streak', need: 7 }, 'neck:knot': { kind: 'kept', need: 30 },
  'neck:bronze': { kind: 'pk', need: 5 }, 'neck:silver': { kind: 'pk', need: 10 }, 'neck:gold': { kind: 'pk', need: 50 }, 'hat:helmet': { kind: 'pk', need: 100 },
  'eyes:race': { kind: 'quiz', need: 5 }, 'eyes:star': { kind: 'quiz', need: 10 }, 'hat:phones': { kind: 'quiz', need: 50 }, 'hat:laurel': { kind: 'quiz', need: 100 },
  'hat:beret': { kind: 'draw', need: 5 }, 'eyes:paint': { kind: 'draw', need: 10 }, 'neck:rainbow': { kind: 'draw', need: 50 }, 'hat:palette': { kind: 'draw', need: 100 },
  'bg:night': { kind: 'run', need: 3 }, 'fur:rainbow': { kind: 'run', need: 5 },
};
export const pieceId = (p: Part, v: string) => `${p}:${v}`;

type Learned = { best: Record<string, number>; xp: number; streak: number; cards: Record<string, number>; games: Games };
const KEPT = 4; // step of a word that was right three times in a row, see lib/srs.ts
export function tally({ best, xp, streak, cards, games }: Learned): Record<Kind, number> {
  const done = UNITS.filter((u) => best[u.id] != null);
  const passed = (end: string) => Object.keys(best).filter((id) => id.endsWith(end) && best[id] >= PASS).length;
  return {
    pk: games.pk, quiz: games.quiz, draw: games.draw, run: games.run,
    lessons: done.length, words: done.reduce((n, u) => n + u.words.length, 0), streak, xp,
    stages: passed('-t'), levels: passed('-test'),
    kept: Object.keys(cards).filter((k) => cards[k] % 10 >= KEPT).length,
    mock: Math.floor(Math.max(0, ...Object.keys(best).filter((id) => id.startsWith('mock-')).map((id) => best[id]))),
  };
}
export function earned(s: Learned): string[] {
  const n = tally(s);
  return Object.keys(GOALS).filter((id) => n[GOALS[id].kind] >= GOALS[id].need);
}

/** After a game with others: only the first place, not shared, is a win. The same game counts once, also when its result opens again. */
export function played(g: Games, kind: 'quiz' | 'draw', id: string, won: boolean): Games {
  if (g.seen[kind] === id) return g;
  const n = { ...g, seen: { ...g.seen, [kind]: id } };
  if (won) n[kind]++;
  if (kind === 'draw') n.run = won ? g.run + 1 : 0;
  return n;
}
export const mergeGames = (a: Games, b: Games): Games => ({ pk: Math.max(a.pk, b.pk), quiz: Math.max(a.quiz, b.quiz), draw: Math.max(a.draw, b.draw), run: Math.max(a.run, b.run), seen: { ...a.seen, ...b.seen }, rec: b.rec && b.rec.n >= (a.rec?.n ?? 0) ? b.rec : a.rec });
/** The nearest piece of these kinds that is still to be earned. */
export const nextPiece = (kinds: Won[], games: Games, got: string[]) => Object.keys(GOALS)
  .filter((id) => !got.includes(id) && (kinds as string[]).includes(GOALS[id].kind)).map((id) => ({ id, goal: GOALS[id], have: games[GOALS[id].kind as Won] }))
  .sort((a, b) => (a.goal.need - a.have) - (b.goal.need - b.have))[0];

// ---- texts ----

type Texts = {
  title: string; sub: string; change: string; mine: string; parts: Record<Part, string>; names: Record<string, string>;
  goal: (g: Goal) => string; now: (have: number, g: Goal) => string; locked: string; got: (n: number, all: number) => string;
  fresh: (n: number) => string; see: string; wears: string; next: string;
};
const pct = (g: Goal) => (g.kind === 'mock' ? '%' : '');
const now = (have: number, g: Goal) => `${Math.min(have, g.need)}${pct(g)} / ${g.need}${pct(g)}`;

const en: Texts = {
  title: 'My bear', sub: 'Pick a bear and dress it. The clothes are earned by learning and winning games, and your friends see what you wear.', change: 'Change my bear', mine: 'My bear', locked: 'Locked', wears: 'Earned and worn', next: 'Next for your bear',
  parts: { bear: 'Bear', fur: 'Fur', hat: 'Hat', eyes: 'Face', neck: 'Neck', bg: 'Background' },
  names: {
    'bear:snow': 'Snow bear', 'bear:brown': 'Brown bear', 'bear:black': 'Black bear', 'bear:panda': 'Panda', 'bear:grandpa': 'Grandpa bear', 'bear:baby': 'Baby bear',
    'fur:own': 'Its own', 'fur:honey': 'Honey', 'fur:sakura': 'Cherry blossom', 'fur:mint': 'Mint', 'fur:sky': 'Sky', 'fur:grape': 'Grape',
    'hat:none': 'None', 'hat:bow': 'Bow', 'hat:beanie': 'Woolly hat', 'hat:straw': 'Bamboo hat', 'hat:grad': 'Graduation cap', 'hat:tiger': 'Tiger hat', 'hat:crown': 'Crown',
    'eyes:none': 'None', 'eyes:round': 'Round glasses', 'eyes:lens': 'Magnifying glass', 'eyes:sun': 'Sunglasses',
    'neck:none': 'None', 'neck:tie': 'Bow tie', 'neck:scarf': 'Scarf', 'neck:knot': 'Chinese knot',
    'bg:sky': 'Sky', 'bg:honey': 'Honey', 'bg:rose': 'Rose', 'bg:mint': 'Mint', 'bg:lilac': 'Lilac', 'bg:cream': 'Cream',
    'fur:rainbow': 'Rainbow', 'hat:beret': "Painter's beret", 'hat:phones': 'Headphones', 'hat:helmet': "General's helmet", 'hat:laurel': 'Laurel wreath', 'hat:palette': 'Palette hat', 'eyes:race': 'Racing glasses', 'eyes:star': 'Star glasses', 'eyes:paint': 'Face paint', 'neck:bronze': 'Bronze medal', 'neck:silver': 'Silver medal', 'neck:gold': 'Gold medal', 'neck:rainbow': 'Rainbow scarf', 'bg:night': 'Starry night',
  },
  goal: ({ kind, need: n }) => ({
    lessons: n === 1 ? 'Finish 1 lesson' : `Finish ${n} lessons`, words: `Learn ${n} words in lessons`, streak: `Study ${n} days in a row`, xp: `Earn ${n} XP`,
    stages: n === 1 ? 'Pass 1 stage test' : `Pass ${n} stage tests`, levels: 'Pass a level test', kept: `Get ${n} words right 3 times in a row in Review`, mock: `Score ${n}% in a mock exam`,
    pk: `Win ${n} PKs`, quiz: `Win ${n} quiz races`, draw: `Win ${n} games of draw and guess with 3 or more players`, run: `Win ${n} games of draw and guess in a row, with 3 or more players`,
  })[kind],
  now, got: (n, all) => `${n} of ${all} earned`, fresh: (n) => (n === 1 ? 'You earned something for your bear!' : `You earned ${n} things for your bear!`), see: 'Try it on',
};
const es: Texts = {
  title: 'Mi oso', sub: 'Elige un oso y vístelo. La ropa se gana aprendiendo y ganando juegos, y tus amigos ven lo que llevas.', change: 'Cambiar mi oso', mine: 'Mi oso', locked: 'Bloqueado', wears: 'Lo que ganó y lleva puesto', next: 'Lo próximo para tu oso',
  parts: { bear: 'Oso', fur: 'Pelo', hat: 'Gorro', eyes: 'Cara', neck: 'Cuello', bg: 'Fondo' },
  names: {
    'bear:snow': 'Oso de nieve', 'bear:brown': 'Oso pardo', 'bear:black': 'Oso negro', 'bear:panda': 'Panda', 'bear:grandpa': 'Oso abuelo', 'bear:baby': 'Osito',
    'fur:own': 'El suyo', 'fur:honey': 'Miel', 'fur:sakura': 'Flor de cerezo', 'fur:mint': 'Menta', 'fur:sky': 'Cielo', 'fur:grape': 'Uva',
    'hat:none': 'Nada', 'hat:bow': 'Lazo', 'hat:beanie': 'Gorro de lana', 'hat:straw': 'Sombrero de bambú', 'hat:grad': 'Birrete', 'hat:tiger': 'Gorro de tigre', 'hat:crown': 'Corona',
    'eyes:none': 'Nada', 'eyes:round': 'Gafas redondas', 'eyes:lens': 'Lupa', 'eyes:sun': 'Gafas de sol',
    'neck:none': 'Nada', 'neck:tie': 'Pajarita', 'neck:scarf': 'Bufanda', 'neck:knot': 'Nudo chino',
    'bg:sky': 'Cielo', 'bg:honey': 'Miel', 'bg:rose': 'Rosa', 'bg:mint': 'Menta', 'bg:lilac': 'Lila', 'bg:cream': 'Crema',
    'fur:rainbow': 'Arcoíris', 'hat:beret': 'Boina de pintor', 'hat:phones': 'Auriculares', 'hat:helmet': 'Casco de general', 'hat:laurel': 'Corona de laurel', 'hat:palette': 'Sombrero paleta', 'eyes:race': 'Gafas de carreras', 'eyes:star': 'Gafas de estrella', 'eyes:paint': 'Cara pintada', 'neck:bronze': 'Medalla de bronce', 'neck:silver': 'Medalla de plata', 'neck:gold': 'Medalla de oro', 'neck:rainbow': 'Bufanda arcoíris', 'bg:night': 'Noche estrellada',
  },
  goal: ({ kind, need: n }) => ({
    lessons: n === 1 ? 'Termina 1 lección' : `Termina ${n} lecciones`, words: `Aprende ${n} palabras en las lecciones`, streak: `Estudia ${n} días seguidos`, xp: `Gana ${n} XP`,
    stages: n === 1 ? 'Aprueba 1 prueba de etapa' : `Aprueba ${n} pruebas de etapa`, levels: 'Aprueba una prueba de nivel', kept: `Acierta ${n} palabras 3 veces seguidas en Repasar`, mock: `Saca un ${n}% en un examen de práctica`,
    pk: `Gana ${n} PK`, quiz: `Gana ${n} carreras de preguntas`, draw: `Gana ${n} partidas de dibuja y adivina entre 3 o más`, run: `Gana ${n} partidas seguidas de dibuja y adivina entre 3 o más`,
  })[kind],
  now, got: (n, all) => `${n} de ${all} conseguidos`, fresh: (n) => (n === 1 ? '¡Ganaste algo para tu oso!' : `¡Ganaste ${n} cosas para tu oso!`), see: 'Probar',
};
const zh: Texts = {
  title: '我的熊', sub: '选一只熊，给它打扮。装扮靠学习和赢游戏得到，好友能看到你戴了什么。', change: '换装扮', mine: '我的熊', locked: '未解锁', wears: '得到并戴着的装扮', next: '下一件装扮',
  parts: { bear: '熊', fur: '毛色', hat: '帽子', eyes: '脸', neck: '脖子', bg: '底色' },
  names: {
    'bear:snow': '雪熊', 'bear:brown': '棕熊', 'bear:black': '黑熊', 'bear:panda': '熊猫', 'bear:grandpa': '熊爷爷', 'bear:baby': '熊宝宝',
    'fur:own': '原色', 'fur:honey': '蜂蜜', 'fur:sakura': '樱花', 'fur:mint': '薄荷', 'fur:sky': '天空', 'fur:grape': '葡萄',
    'hat:none': '不戴', 'hat:bow': '蝴蝶结', 'hat:beanie': '毛线帽', 'hat:straw': '斗笠', 'hat:grad': '学士帽', 'hat:tiger': '虎头帽', 'hat:crown': '皇冠',
    'eyes:none': '不戴', 'eyes:round': '圆眼镜', 'eyes:lens': '放大镜', 'eyes:sun': '墨镜',
    'neck:none': '不戴', 'neck:tie': '领结', 'neck:scarf': '围巾', 'neck:knot': '中国结',
    'bg:sky': '天空', 'bg:honey': '蜂蜜', 'bg:rose': '玫瑰', 'bg:mint': '薄荷', 'bg:lilac': '丁香', 'bg:cream': '奶油',
    'fur:rainbow': '彩虹', 'hat:beret': '画家帽', 'hat:phones': '耳机', 'hat:helmet': '将军盔', 'hat:laurel': '桂冠', 'hat:palette': '调色盘帽', 'eyes:race': '竞速眼镜', 'eyes:star': '星星眼镜', 'eyes:paint': '彩绘脸', 'neck:bronze': '铜牌', 'neck:silver': '银牌', 'neck:gold': '金牌', 'neck:rainbow': '彩虹围巾', 'bg:night': '星空',
  },
  goal: ({ kind, need: n }) => ({
    lessons: `学完 ${n} 课`, words: `在课里学 ${n} 个词`, streak: `连续学习 ${n} 天`, xp: `得到 ${n} XP`,
    stages: `通过 ${n} 次阶段测试`, levels: '通过一次等级测试', kept: `复习时有 ${n} 个词连续答对 3 次`, mock: `模拟考试得 ${n}%`,
    pk: `PK 赢 ${n} 场`, quiz: `抢答赢 ${n} 场`, draw: `你画我猜赢 ${n} 场（3 人以上）`, run: `你画我猜连续赢 ${n} 场（3 人以上）`,
  })[kind],
  now, got: (n, all) => `已得到 ${n} / ${all}`, fresh: (n) => `你的熊得到了 ${n} 件新装扮！`, see: '去试试',
};
export const LOOK_TEXT: Record<Lang, Texts> = { en, es, zh };
