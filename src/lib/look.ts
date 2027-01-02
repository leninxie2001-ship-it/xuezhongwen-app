import { Course, levelName, UNITS } from './data';
import type { Lang } from './i18n';
import { levelOf } from './level';
import { mockId } from './mock';
import { levelTestId, PASS, stagesOf } from './teach';

// The bear a learner picks as avatar, and what it wears. Every bear and most backgrounds are free; the rest is earned by learning and by winning games.
// Drawing: components/Avatar.tsx, frames and flowers in lib/flowers.ts.

/** The place in each list is what is saved, so new ones go at the end. 0 = nothing special. */
export const PARTS = {
  bear: ['snow', 'brown', 'black', 'panda', 'grandpa', 'baby'],
  fur: ['own', 'honey', 'sakura', 'mint', 'sky', 'grape', 'rainbow'],
  hat: ['none', 'bow', 'beanie', 'straw', 'grad', 'tiger', 'crown', 'beret', 'phones', 'helmet', 'laurel', 'palette', 'sprout', 'daisy', 'bluet', 'peony', 'inky', 'golden', 'wreath', 'posy'],
  eyes: ['none', 'round', 'lens', 'sun', 'race', 'star', 'paint'],
  neck: ['none', 'tie', 'scarf', 'knot', 'bronze', 'silver', 'gold', 'rainbow', 'bell', 'heart'],
  bg: ['sky', 'honey', 'rose', 'mint', 'lilac', 'cream', 'night', 'meadow', 'sunset', 'clouds', 'bamboo', 'sea', 'autumn', 'winter', 'lantern', 'blossom', 'peaks', 'aurora', 'galaxy'],
  frame: ['none', 'grass', 'white', 'blue', 'red', 'black', 'gold', 'garden', 'spring27', 'pair'],
  /** Course and level of an exam that was passed. */
  title: ['none', 'zh1', 'zh2', 'zh3', 'zh4', 'zh5', 'zh6', 'zh7', 'en1', 'en2', 'en3', 'en4', 'en5', 'en6', 'es1', 'es2', 'es3', 'es4', 'es5'],
} as const;
export type Part = keyof typeof PARTS;
export const PART_KEYS = Object.keys(PARTS) as Part[];
export type Look = { [P in Part]: (typeof PARTS)[P][number] };

/** One character for each part: what friends receive. Frame and title came later and are left out while empty, so older versions of the app can read it. */
export const packLook = (l: Look) => {
  const v = PART_KEYS.map((p) => (PARTS[p] as readonly string[]).indexOf(l[p]).toString(36)).join('');
  return v.slice(0, 6) + v.slice(6).replace(/0+$/, '');
};
/** Anything unknown, for example from a newer version of the app, is left out. */
export const readLook = (v = ''): Look => Object.fromEntries(PART_KEYS.map((p, i) => [p, PARTS[p][parseInt(v[i] ?? '0', 36)] ?? PARTS[p][0]])) as Look;
export const isLook = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-z]{6,12}$/.test(v);
export const FIRST_LOOK = packLook(readLook());

// ---- what has to be done for each piece ----

/** Games won, and `run`: draw and guess games won in a row. */
export type Won = 'pk' | 'quiz' | 'draw' | 'run';
/** PKs played, and those won; a tie is half a win. Counted since matching exists, so older wins are only in `pk`. */
export type PkRecord = { n: number; w: number; /** When the last ones were left. */ out?: number[]; /** PK points in each level, for example { es1: 120 }: see lib/match.ts. */ pts?: Record<string, number> };
export type Games = Record<Won, number> & { seen: Partial<Record<'quiz' | 'draw', string>>; rec?: PkRecord }; // seen = the last game counted
export const NO_GAMES: Games = { pk: 0, quiz: 0, draw: 0, run: 0, seen: {} };
type Kind = 'lessons' | 'words' | 'streak' | 'stages' | 'levels' | 'kept' | 'mock' | 'bear' | 'tier' | 'title' | 'fest' | 'invite' | 'duo' | Won;
/** bear: `need` = the level of the bear, see lib/level.ts. tier: `need` = the highest level passed in any course. title and fest: `of` = the piece itself. invite: a friend came with my link, or I with theirs, see lib/invite.ts. */
export type Goal = { kind: Kind; need: number; of?: string };
/** Frames for opening the app on these days, the first and the last included. They stay after that. */
export const FESTS: Partial<Record<Look['frame'], [from: string, to: string]>> = {
  spring27: ['2027-02-05', '2027-02-20'], // Spring Festival: New Year's Eve to the Lantern Festival
};
const TITLES = PARTS.title.slice(1);
const splitTitle = (v: string) => ({ c: v.slice(0, 2) as Course, lv: Number(v[2]) });
export const GOALS: Record<string, Goal> = {
  'fur:honey': { kind: 'lessons', need: 5 }, 'fur:sakura': { kind: 'lessons', need: 30 }, 'fur:mint': { kind: 'stages', need: 5 },
  'fur:sky': { kind: 'bear', need: 14 }, 'fur:grape': { kind: 'mock', need: 60 },
  'hat:bow': { kind: 'lessons', need: 1 }, 'hat:beanie': { kind: 'streak', need: 30 }, 'hat:straw': { kind: 'words', need: 1000 },
  'hat:grad': { kind: 'levels', need: 1 }, 'hat:tiger': { kind: 'streak', need: 100 }, 'hat:crown': { kind: 'mock', need: 90 },
  'eyes:round': { kind: 'lessons', need: 10 }, 'eyes:lens': { kind: 'words', need: 300 }, 'eyes:sun': { kind: 'kept', need: 200 },
  'neck:tie': { kind: 'stages', need: 1 }, 'neck:scarf': { kind: 'streak', need: 7 }, 'neck:knot': { kind: 'kept', need: 30 },
  'neck:bronze': { kind: 'pk', need: 5 }, 'neck:silver': { kind: 'pk', need: 10 }, 'neck:gold': { kind: 'pk', need: 50 }, 'hat:helmet': { kind: 'pk', need: 100 },
  'eyes:race': { kind: 'quiz', need: 5 }, 'eyes:star': { kind: 'quiz', need: 10 }, 'hat:phones': { kind: 'quiz', need: 50 }, 'hat:laurel': { kind: 'quiz', need: 100 },
  'hat:beret': { kind: 'draw', need: 5 }, 'eyes:paint': { kind: 'draw', need: 10 }, 'neck:rainbow': { kind: 'draw', need: 50 }, 'hat:palette': { kind: 'draw', need: 100 },
  'bg:night': { kind: 'run', need: 3 }, 'fur:rainbow': { kind: 'run', need: 5 },
  'frame:pair': { kind: 'invite', need: 1 }, 'hat:posy': { kind: 'invite', need: 1 },
  'neck:bell': { kind: 'duo', need: 1 }, 'bg:meadow': { kind: 'duo', need: 3 }, 'neck:heart': { kind: 'duo', need: 6 }, 'bg:sunset': { kind: 'duo', need: 10 },
  ...Object.fromEntries(([['clouds', 2], ['bamboo', 3], ['sea', 4], ['autumn', 5], ['winter', 7], ['lantern', 9], ['blossom', 11], ['peaks', 17], ['aurora', 20], ['galaxy', 25]] as [Look['bg'], number][]).map(([v, need]): [string, Goal] => [`bg:${v}`, { kind: 'bear', need }])),
  // Every level passed gives its title, a flower and a frame.
  ...Object.fromEntries(TITLES.map((v): [string, Goal] => [`title:${v}`, { kind: 'title', need: 1, of: v }])),
  ...Object.fromEntries((['sprout', 'daisy', 'bluet', 'peony', 'inky', 'golden', 'wreath'] as Look['hat'][]).map((v, i): [string, Goal] => [`hat:${v}`, { kind: 'tier', need: i + 1 }])),
  ...Object.fromEntries((['grass', 'white', 'blue', 'red', 'black', 'gold', 'garden'] as Look['frame'][]).map((v, i): [string, Goal] => [`frame:${v}`, { kind: 'tier', need: i + 1 }])),
  ...Object.fromEntries(Object.keys(FESTS).map((v): [string, Goal] => [`frame:${v}`, { kind: 'fest', need: 1, of: v }])),
};
export const pieceId = (p: Part, v: string) => `${p}:${v}`;

type Learned = { best: Record<string, number>; xp: number; streak: number; cards: Record<string, number>; games: Games; got: string[]; duo: string[] };
const KEPT = 4; // step of a word that was right three times in a row, see lib/srs.ts
const MOCK_PASS = 60; // the target of every mock exam, in %, see lib/mock.ts
/** Titles of the levels passed: with the level test, or with the target score in the mock exam. */
const titlesOf = (best: Learned['best']) => TITLES.filter((v) => {
  const { c, lv } = splitTitle(v);
  return best[levelTestId(c, lv)] >= PASS || best[mockId(c, lv)] >= MOCK_PASS;
});
const pad = (n: number) => String(n).padStart(2, '0');
const day = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export function tally({ best, xp, streak, cards, games, got, duo }: Learned): Record<Kind, number> {
  const done = UNITS.filter((u) => best[u.id] != null);
  const passed = (end: string) => Object.keys(best).filter((id) => id.endsWith(end) && best[id] >= PASS).length;
  return {
    pk: games.pk, quiz: games.quiz, draw: games.draw, run: games.run, duo: duo.length,
    lessons: done.length, words: done.reduce((n, u) => n + u.words.length, 0), streak, bear: levelOf(xp),
    stages: passed('-t'), levels: passed('-test'),
    kept: Object.keys(cards).filter((k) => cards[k] % 10 >= KEPT && !k.startsWith('gram:')).length,
    mock: Math.floor(Math.max(0, ...Object.keys(best).filter((id) => id.startsWith('mock-')).map((id) => best[id]))),
    // Titles in `got` too: some are given, see `grants` in lib/friends.tsx.
    tier: Math.max(0, ...titlesOf(best).map((v) => splitTitle(v).lv), ...got.filter((id) => id.startsWith('title:')).map((id) => Number(id.at(-1)))),
    title: 0, fest: 0, invite: 0, // yes or no, see `earned`
  };
}
export function earned(s: Learned): string[] {
  const n = tally(s), titles: string[] = titlesOf(s.best), d = day();
  return Object.keys(GOALS).filter((id) => {
    const { kind, need, of } = GOALS[id];
    if (kind === 'title') return titles.includes(of!);
    if (kind === 'fest') { const [from, to] = FESTS[of as Look['frame']]!; return d >= from && d <= to; }
    return n[kind] >= need;
  });
}
/** Adds new pieces. A title is worn at once when there is none yet, or a lower one of the same course. */
export function gain<S extends { got: string[]; fresh: string[]; look: string }>(s: S, ids: string[]): S {
  const add = ids.filter((id) => !s.got.includes(id));
  if (!add.length) return s;
  const look = readLook(s.look), old = look.title;
  const best = add.filter((id) => id.startsWith('title:')).map((id) => id.slice(6)).filter((v) => old === 'none' || (v.slice(0, 2) === old.slice(0, 2) && v > old)).sort((a, b) => Number(b[2]) - Number(a[2]))[0];
  return { ...s, got: [...s.got, ...add], fresh: [...s.fresh, ...add], look: best ? packLook({ ...look, title: best as Look['title'] }) : s.look };
}
/** Whether the dressing room lists it: titles of the open course, and no frame of a festival that is over, unless it was earned. */
export function listed(id: string, got: string[], learn: Course) {
  const g = GOALS[id];
  if (!g || got.includes(id)) return true;
  if (g.kind === 'title') return splitTitle(g.of!).c === learn;
  return g.kind !== 'fest' || day() <= FESTS[g.of as Look['frame']]![1];
}
/** What the levels of the bear give, in order. */
export const ROAD = Object.entries(GOALS).filter(([, g]) => g.kind === 'bear').map(([id, g]) => ({ id, lv: g.need })).sort((a, b) => a.lv - b.lv);
/** Pieces earned and all there are. Titles, frames of a festival and presents for an invitation are extra. */
export function progress(got: string[]): [have: number, all: number] {
  const all = Object.keys(GOALS).filter((id) => !['title', 'fest', 'invite'].includes(GOALS[id].kind));
  return [all.filter((id) => got.includes(id)).length, all.length];
}
/** Whether "3 / 10" says something about this goal. */
export const counted = (g: Goal) => !['tier', 'title', 'fest', 'invite'].includes(g.kind);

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
const TONGUE: Record<Lang, Record<Course, string>> = { en: { zh: 'HSK', en: 'English', es: 'Spanish' }, es: { zh: 'HSK', en: 'Inglés', es: 'Español' }, zh: { zh: 'HSK', en: '英语', es: '西语' } };
/** "HSK 3", "Spanish B2" */
export function titleText(v: string, lang: Lang) {
  const { c, lv } = splitTitle(v), name = levelName(c, lv);
  return name === 'IELTS' ? (lang === 'zh' ? '雅思' : name) : `${TONGUE[lang][c]} ${name}`;
}
const titleNames = (lang: Lang, none: string) => ({ 'title:none': none, ...Object.fromEntries(TITLES.map((v) => [`title:${v}`, titleText(v, lang)])) });
const hasTest = (v: string) => { const { c, lv } = splitTitle(v); return stagesOf(c, lv).length > 0; };
const TIER = ['A1 / HSK 1', 'A2 / HSK 2', 'B1 / HSK 3', 'B2 / HSK 4', 'C1 / HSK 5', 'IELTS / HSK 6', 'HSK 7–9'];
const festDays = (of: string, locale: string) => FESTS[of as Look['frame']]!.map((d) => new Date(`${d}T12:00`).toLocaleDateString(locale, { day: 'numeric', month: 'long' }));
const now = (have: number, g: Goal) => `${Math.min(have, g.need)}${pct(g)} / ${g.need}${pct(g)}`;

const en: Texts = {
  title: 'My bear', sub: 'Pick a bear and dress it. The clothes are earned by learning and winning games, and your friends see what you wear.', change: 'Change my bear', mine: 'My bear', locked: 'Locked', wears: 'Earned and worn', next: 'Next for your bear',
  parts: { bear: 'Bear', fur: 'Fur', hat: 'Hat', eyes: 'Face', neck: 'Neck', bg: 'Background', frame: 'Frame', title: 'Title' },
  names: {
    'bear:snow': 'Snow bear', 'bear:brown': 'Brown bear', 'bear:black': 'Black bear', 'bear:panda': 'Panda', 'bear:grandpa': 'Grandpa bear', 'bear:baby': 'Baby bear',
    'fur:own': 'Its own', 'fur:honey': 'Honey', 'fur:sakura': 'Cherry blossom', 'fur:mint': 'Mint', 'fur:sky': 'Sky', 'fur:grape': 'Grape',
    'hat:none': 'None', 'hat:bow': 'Bow', 'hat:beanie': 'Woolly hat', 'hat:straw': 'Bamboo hat', 'hat:grad': 'Graduation cap', 'hat:tiger': 'Tiger hat', 'hat:crown': 'Crown',
    'eyes:none': 'None', 'eyes:round': 'Round glasses', 'eyes:lens': 'Magnifying glass', 'eyes:sun': 'Sunglasses',
    'neck:none': 'None', 'neck:tie': 'Bow tie', 'neck:scarf': 'Scarf', 'neck:knot': 'Chinese knot',
    'bg:sky': 'Sky', 'bg:honey': 'Honey', 'bg:rose': 'Rose', 'bg:mint': 'Mint', 'bg:lilac': 'Lilac', 'bg:cream': 'Cream',
    'fur:rainbow': 'Rainbow', 'hat:beret': "Painter's beret", 'hat:phones': 'Headphones', 'hat:helmet': "General's helmet", 'hat:laurel': 'Laurel wreath', 'hat:palette': 'Palette hat', 'eyes:race': 'Racing glasses', 'eyes:star': 'Star glasses', 'eyes:paint': 'Face paint', 'neck:bronze': 'Bronze medal', 'neck:silver': 'Silver medal', 'neck:gold': 'Gold medal', 'neck:rainbow': 'Rainbow scarf', 'bg:night': 'Starry night', 'neck:bell': 'Friendship bell', 'neck:heart': 'Heart pendant', 'bg:meadow': 'Meadow', 'bg:sunset': 'Sunrise', 'bg:clouds': 'Clouds', 'bg:bamboo': 'Bamboo', 'bg:sea': 'Sea', 'bg:autumn': 'Autumn leaves', 'bg:winter': 'First snow', 'bg:lantern': 'Lanterns', 'bg:blossom': 'Cherry tree', 'bg:peaks': 'Mountain peaks', 'bg:aurora': 'Northern lights', 'bg:galaxy': 'Galaxy',
    'hat:sprout': 'Sprout', 'hat:daisy': 'White daisy', 'hat:bluet': 'Forget-me-nots', 'hat:peony': 'Red peony', 'hat:inky': 'Black peony', 'hat:golden': 'Golden peony', 'hat:wreath': 'Flower wreath', 'hat:posy': 'Flower hat',
    'frame:none': 'None', 'frame:grass': 'Fresh grass', 'frame:white': 'White daisies', 'frame:blue': 'Blue flowers', 'frame:red': 'Red peonies', 'frame:black': 'Black peonies', 'frame:gold': 'Golden blossom', 'frame:garden': 'Hundred flowers', 'frame:spring27': 'Spring Festival 2027', 'frame:pair': 'Two bears',
    ...titleNames('en', 'None'),
  },
  goal: ({ kind, need: n, of = '' }) => ({
    lessons: n === 1 ? 'Finish 1 lesson' : `Finish ${n} lessons`, words: `Learn ${n} words in lessons`, streak: `Study ${n} days in a row`, bear: `Reach bear level ${n}`,
    stages: n === 1 ? 'Pass 1 stage test' : `Pass ${n} stage tests`, levels: 'Pass a level test', kept: `Get ${n} words right 3 times in a row in Review`, mock: `Score ${n}% in a mock exam`,
    pk: `Win ${n} PKs`, quiz: `Win ${n} games of quiz race or guess the action`, draw: `Win ${n} games of draw and guess with 3 or more players`, run: `Win ${n} games of draw and guess in a row, with 3 or more players`, duo: n === 1 ? 'Finish 1 weekly quest with a friend' : `Finish ${n} weekly quests with a friend`,
    tier: `Pass an exam: ${TIER[n - 1]} or higher`, title: kind === 'title' ? `Pass the ${titleText(of, 'en')} ${hasTest(of) ? 'level test, or reach the target in its mock exam' : 'mock exam with the target score'}` : '', invite: 'Invite a friend with your link. When they finish their first lesson, you both get it', fest: kind === 'fest' ? `Open the app between ${festDays(of, 'en-GB').join(' and ')} ${FESTS[of as Look['frame']]![0].slice(0, 4)}` : '',
  })[kind],
  now, got: (n, all) => `${n} of ${all} earned`, fresh: (n) => (n === 1 ? 'You earned something for your bear!' : `You earned ${n} things for your bear!`), see: 'Try it on',
};
const es: Texts = {
  title: 'Mi oso', sub: 'Elige un oso y vístelo. La ropa se gana aprendiendo y ganando juegos, y tus amigos ven lo que llevas.', change: 'Cambiar mi oso', mine: 'Mi oso', locked: 'Bloqueado', wears: 'Lo que ganó y lleva puesto', next: 'Lo próximo para tu oso',
  parts: { bear: 'Oso', fur: 'Pelo', hat: 'Gorro', eyes: 'Cara', neck: 'Cuello', bg: 'Fondo', frame: 'Marco', title: 'Título' },
  names: {
    'bear:snow': 'Oso de nieve', 'bear:brown': 'Oso pardo', 'bear:black': 'Oso negro', 'bear:panda': 'Panda', 'bear:grandpa': 'Oso abuelo', 'bear:baby': 'Osito',
    'fur:own': 'El suyo', 'fur:honey': 'Miel', 'fur:sakura': 'Flor de cerezo', 'fur:mint': 'Menta', 'fur:sky': 'Cielo', 'fur:grape': 'Uva',
    'hat:none': 'Nada', 'hat:bow': 'Lazo', 'hat:beanie': 'Gorro de lana', 'hat:straw': 'Sombrero de bambú', 'hat:grad': 'Birrete', 'hat:tiger': 'Gorro de tigre', 'hat:crown': 'Corona',
    'eyes:none': 'Nada', 'eyes:round': 'Gafas redondas', 'eyes:lens': 'Lupa', 'eyes:sun': 'Gafas de sol',
    'neck:none': 'Nada', 'neck:tie': 'Pajarita', 'neck:scarf': 'Bufanda', 'neck:knot': 'Nudo chino',
    'bg:sky': 'Cielo', 'bg:honey': 'Miel', 'bg:rose': 'Rosa', 'bg:mint': 'Menta', 'bg:lilac': 'Lila', 'bg:cream': 'Crema',
    'fur:rainbow': 'Arcoíris', 'hat:beret': 'Boina de pintor', 'hat:phones': 'Auriculares', 'hat:helmet': 'Casco de general', 'hat:laurel': 'Corona de laurel', 'hat:palette': 'Sombrero paleta', 'eyes:race': 'Gafas de carreras', 'eyes:star': 'Gafas de estrella', 'eyes:paint': 'Cara pintada', 'neck:bronze': 'Medalla de bronce', 'neck:silver': 'Medalla de plata', 'neck:gold': 'Medalla de oro', 'neck:rainbow': 'Bufanda arcoíris', 'bg:night': 'Noche estrellada', 'neck:bell': 'Campanita de amigos', 'neck:heart': 'Collar de corazón', 'bg:meadow': 'Pradera', 'bg:sunset': 'Amanecer', 'bg:clouds': 'Nubes', 'bg:bamboo': 'Bambú', 'bg:sea': 'Mar', 'bg:autumn': 'Hojas de otoño', 'bg:winter': 'Primera nieve', 'bg:lantern': 'Farolillos', 'bg:blossom': 'Cerezo', 'bg:peaks': 'Montañas', 'bg:aurora': 'Aurora boreal', 'bg:galaxy': 'Galaxia',
    'hat:sprout': 'Brote', 'hat:daisy': 'Margarita blanca', 'hat:bluet': 'Nomeolvides', 'hat:peony': 'Peonía roja', 'hat:inky': 'Peonía negra', 'hat:golden': 'Peonía dorada', 'hat:wreath': 'Corona de flores', 'hat:posy': 'Sombrero de flores',
    'frame:none': 'Nada', 'frame:grass': 'Hierba fresca', 'frame:white': 'Margaritas blancas', 'frame:blue': 'Flores azules', 'frame:red': 'Peonías rojas', 'frame:black': 'Peonías negras', 'frame:gold': 'Flores doradas', 'frame:garden': 'Cien flores', 'frame:spring27': 'Año Nuevo chino 2027', 'frame:pair': 'Dos osos',
    ...titleNames('es', 'Nada'),
  },
  goal: ({ kind, need: n, of = '' }) => ({
    lessons: n === 1 ? 'Termina 1 lección' : `Termina ${n} lecciones`, words: `Aprende ${n} palabras en las lecciones`, streak: `Estudia ${n} días seguidos`, bear: `Llega al nivel ${n} del oso`,
    stages: n === 1 ? 'Aprueba 1 prueba de etapa' : `Aprueba ${n} pruebas de etapa`, levels: 'Aprueba una prueba de nivel', kept: `Acierta ${n} palabras 3 veces seguidas en Repasar`, mock: `Saca un ${n}% en un examen de práctica`,
    pk: `Gana ${n} PK`, quiz: `Gana ${n} carreras de preguntas o partidas de adivina la acción`, draw: `Gana ${n} partidas de dibuja y adivina entre 3 o más`, run: `Gana ${n} partidas seguidas de dibuja y adivina entre 3 o más`, duo: n === 1 ? 'Completa 1 misión semanal con un amigo' : `Completa ${n} misiones semanales con un amigo`,
    tier: `Aprueba un examen: ${TIER[n - 1]} o superior`, title: kind === 'title' ? `${hasTest(of) ? `Aprueba la prueba de nivel ${titleText(of, 'es')}, o llega a la meta en su examen de práctica` : `Llega a la meta en el examen de práctica ${titleText(of, 'es')}`}` : '', invite: 'Invita a un amigo con tu enlace. Cuando termine su primera lección, los dos lo reciben', fest: kind === 'fest' ? `Abre la app entre el ${festDays(of, 'es').join(' y el ')} de ${FESTS[of as Look['frame']]![0].slice(0, 4)}` : '',
  })[kind],
  now, got: (n, all) => `${n} de ${all} conseguidos`, fresh: (n) => (n === 1 ? '¡Ganaste algo para tu oso!' : `¡Ganaste ${n} cosas para tu oso!`), see: 'Probar',
};
const zh: Texts = {
  title: '我的熊', sub: '选一只熊，给它打扮。装扮靠学习和赢游戏得到，好友能看到你戴了什么。', change: '换装扮', mine: '我的熊', locked: '未解锁', wears: '得到并戴着的装扮', next: '下一件装扮',
  parts: { bear: '熊', fur: '毛色', hat: '帽子', eyes: '脸', neck: '脖子', bg: '底色', frame: '边框', title: '称号' },
  names: {
    'bear:snow': '雪熊', 'bear:brown': '棕熊', 'bear:black': '黑熊', 'bear:panda': '熊猫', 'bear:grandpa': '熊爷爷', 'bear:baby': '熊宝宝',
    'fur:own': '原色', 'fur:honey': '蜂蜜', 'fur:sakura': '樱花', 'fur:mint': '薄荷', 'fur:sky': '天空', 'fur:grape': '葡萄',
    'hat:none': '不戴', 'hat:bow': '蝴蝶结', 'hat:beanie': '毛线帽', 'hat:straw': '斗笠', 'hat:grad': '学士帽', 'hat:tiger': '虎头帽', 'hat:crown': '皇冠',
    'eyes:none': '不戴', 'eyes:round': '圆眼镜', 'eyes:lens': '放大镜', 'eyes:sun': '墨镜',
    'neck:none': '不戴', 'neck:tie': '领结', 'neck:scarf': '围巾', 'neck:knot': '中国结',
    'bg:sky': '天空', 'bg:honey': '蜂蜜', 'bg:rose': '玫瑰', 'bg:mint': '薄荷', 'bg:lilac': '丁香', 'bg:cream': '奶油',
    'fur:rainbow': '彩虹', 'hat:beret': '画家帽', 'hat:phones': '耳机', 'hat:helmet': '将军盔', 'hat:laurel': '桂冠', 'hat:palette': '调色盘帽', 'eyes:race': '竞速眼镜', 'eyes:star': '星星眼镜', 'eyes:paint': '彩绘脸', 'neck:bronze': '铜牌', 'neck:silver': '银牌', 'neck:gold': '金牌', 'neck:rainbow': '彩虹围巾', 'bg:night': '星空', 'neck:bell': '友谊铃铛', 'neck:heart': '爱心项链', 'bg:meadow': '草地', 'bg:sunset': '日出', 'bg:clouds': '云朵', 'bg:bamboo': '竹林', 'bg:sea': '大海', 'bg:autumn': '秋叶', 'bg:winter': '初雪', 'bg:lantern': '灯笼', 'bg:blossom': '樱花树', 'bg:peaks': '高山', 'bg:aurora': '极光', 'bg:galaxy': '银河',
    'hat:sprout': '小芽', 'hat:daisy': '白雏菊', 'hat:bluet': '勿忘我', 'hat:peony': '红牡丹', 'hat:inky': '黑牡丹', 'hat:golden': '金牡丹', 'hat:wreath': '花环', 'hat:posy': '小花帽',
    'frame:none': '不用', 'frame:grass': '青草', 'frame:white': '白花', 'frame:blue': '蓝花', 'frame:red': '红花', 'frame:black': '黑花', 'frame:gold': '金花', 'frame:garden': '百花', 'frame:spring27': '2027 春节', 'frame:pair': '双熊花框',
    ...titleNames('zh', '不用'),
  },
  goal: ({ kind, need: n, of = '' }) => ({
    lessons: `学完 ${n} 课`, words: `在课里学 ${n} 个词`, streak: `连续学习 ${n} 天`, bear: `小熊升到 ${n} 级`,
    stages: `通过 ${n} 次阶段测试`, levels: '通过一次等级测试', kept: `复习时有 ${n} 个词连续答对 3 次`, mock: `模拟考试得 ${n}%`,
    pk: `PK 赢 ${n} 场`, quiz: `抢答或动作竞猜赢 ${n} 场`, draw: `你画我猜赢 ${n} 场（3 人以上）`, run: `你画我猜连续赢 ${n} 场（3 人以上）`, duo: `和好友完成 ${n} 次每周任务`,
    tier: kind === 'tier' ? `通过 ${TIER[n - 1].replace('IELTS', '雅思')}${n < TIER.length ? ' 或更高的考试' : ' 的考试'}` : '', title: kind === 'title' ? `${hasTest(of) ? `通过 ${titleText(of, 'zh')} 等级测试，或模拟考试达到目标分` : `${titleText(of, 'zh')} 模拟考试达到目标分`}` : '', invite: '用你的链接邀请朋友，朋友学完第一课，两个人都得到', fest: kind === 'fest' ? `${FESTS[of as Look['frame']]![0].slice(0, 4)} 年${festDays(of, 'zh-CN').join('到')}打开 app` : '',
  })[kind],
  now, got: (n, all) => `已得到 ${n} / ${all}`, fresh: (n) => `你的熊得到了 ${n} 件新装扮！`, see: '去试试',
};
export const LOOK_TEXT: Record<Lang, Texts> = { en, es, zh };
