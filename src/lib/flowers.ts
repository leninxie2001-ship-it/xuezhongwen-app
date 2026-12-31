import type { Look } from './look';

// The drawings of the avatar frames and of the flowers for the hair. Everything of one colour is joined into one path, so that a list with
// many avatars stays quick. Frames are drawn in a square of 100 with the bear in the middle: see components/Avatar.tsx.

export type Layer = { d: string; fill?: string; line?: string; w?: number };
/** Outer radius of the bear inside a frame, of 50. */
export const INNER = 37;

const n1 = (v: number) => +v.toFixed(2);
/** A point r away from x, y. Angles are in degrees, clockwise from the top. */
const at = (x: number, y: number, a: number, r: number) => `${n1(x + r * Math.sin((a * Math.PI) / 180))} ${n1(y - r * Math.cos((a * Math.PI) / 180))}`;
const ring = (a: number, r: number): [number, number] => at(50, 50, a, r).split(' ').map(Number) as [number, number];
const dot = (x: number, y: number, r: number) => `M${n1(x - r)} ${n1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/** n round petals of length r, each `w` degrees to both sides. */
const petals = (x: number, y: number, r: number, n: number, w: number, turn = 0) => Array.from({ length: n }, (_, i) => {
  const a = turn + (i * 360) / n;
  return `M${n1(x)} ${n1(y)}C${at(x, y, a - w, r * 1.33)} ${at(x, y, a + w, r * 1.33)} ${n1(x)} ${n1(y)}Z`;
}).join('');
const leaf = (x: number, y: number, a: number, r: number, w = 24) => `M${n1(x)} ${n1(y)}Q${at(x, y, a - w, r * 0.6)} ${at(x, y, a, r)}Q${at(x, y, a + w, r * 0.6)} ${n1(x)} ${n1(y)}Z`;
const arc = (from: number, to: number, r: number) => `M${at(50, 50, from, r)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${at(50, 50, to, r)}`;
const range = (from: number, to: number, step: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
/** Pairs of leaves along the stem, pointing the way it grows. */
const leaves = (angles: number[], r: number, size: number, way = 1) => angles.map((a, i) => { const [x, y] = ring(a, r); return leaf(x, y, a + way * (i % 2 ? 50 : 130), size); }).join('');

type Spot = [angle: number, radius: number, size: number];
const each = (spots: Spot[], f: (x: number, y: number, size: number, angle: number) => string) => spots.map(([a, r, size]) => f(...ring(a, r), size, a)).join('');

type Tone = { edge: string; out: string; mid: string; in: string; heart: string };
const RED: Tone = { edge: '#8E1626', out: '#C9243A', mid: '#E5484F', in: '#F58A86', heart: '#FFC247' };
const BLACK: Tone = { edge: '#D9A63A', out: '#241F2B', mid: '#3D3547', in: '#5D5169', heart: '#FFC247' };
const GOLD: Tone = { edge: '#B9781B', out: '#F5B02E', mid: '#FFCB52', in: '#FFE59A', heart: '#D9702B' };
const BLUE: Tone = { edge: '#2A5DA8', out: '#4C8FE0', mid: '#79B4F2', in: '#B9DBFB', heart: '#FFD34D' };
const PINK: Tone = { edge: '#C25578', out: '#F08FAE', mid: '#F9B4C8', in: '#FFDDE6', heart: '#FFC247' };
const VIOLET: Tone = { edge: '#6A4BA5', out: '#9B7BD4', mid: '#B9A0E6', in: '#DCCDF5', heart: '#FFD34D' };
const WHITE: Tone = { edge: '#A9BACB', out: '#FFFFFF', mid: '#F3F7FB', in: '#FFFFFF', heart: '#FFC247' };

const daisy = (spots: Spot[]): Layer[] => [
  { d: each(spots, (x, y, r, a) => petals(x, y, r, 9, 19, a)), fill: WHITE.out, line: WHITE.edge, w: 0.5 },
  { d: each(spots, (x, y, r) => dot(x, y, r * 0.32)), fill: '#FFC247', line: '#D9963A', w: 0.4 },
];
/** Five petals: forget-me-nots, and plum blossom in pink. */
const five = (spots: Spot[], c: Tone): Layer[] => [
  { d: each(spots, (x, y, r, a) => petals(x, y, r, 5, 38, a)), fill: c.out, line: c.edge, w: 0.5 },
  { d: each(spots, (x, y, r, a) => petals(x, y, r * 0.62, 5, 22, a)), fill: c.in },
  { d: each(spots, (x, y, r) => dot(x, y, r * 0.24)), fill: c.heart },
];
/** Three rows of petals. */
const peony = (spots: Spot[], c: Tone): Layer[] => [
  { d: each(spots, (x, y, r, a) => petals(x, y, r, 7, 32, a)), fill: c.out, line: c.edge, w: 0.5 },
  { d: each(spots, (x, y, r, a) => petals(x, y, r * 0.74, 6, 34, a + 25)), fill: c.mid, line: c.edge, w: 0.4 },
  { d: each(spots, (x, y, r, a) => petals(x, y, r * 0.48, 5, 36, a)), fill: c.in, line: c.edge, w: 0.3 },
  { d: each(spots, (x, y, r) => dot(x, y, r * 0.16)), fill: c.heart },
];
const buds = (spots: Spot[], c: Tone): Layer => ({ d: each(spots, (x, y, r, a) => leaf(x, y, a, r, 34)), fill: c.mid, line: c.edge, w: 0.4 });
const dots = (spots: Spot[], fill: string): Layer => ({ d: each(spots, dot), fill });
const stem = (from: number, to: number, line: string, w: number, r = 41): Layer => ({ d: to - from >= 360 ? dot(50, 50, r) : arc(from, to, r), line, w });

const G1 = '#7DBB5B', G2 = '#4E9A52', G3 = '#2F7347';
/** Blades of grass standing up along the bottom, longest in the middle. */
const grass = (reach: number, step: number, size: number, lean: number) => range(180 - reach, 180 + reach, step).map((a, i) => {
  const [x, y] = ring(a, 46), far = 1 - Math.abs(a - 180) / (reach * 1.6);
  return leaf(x, y, (180 - a) * 0.22 + ((i % 3) - 1) * lean, size * far + (i % 2) * 3, 15);
}).join('');

function lantern(x: number, y: number): Layer[] {
  return [
    { d: `M${x} ${y - 10}V${y - 6}M${x} ${y + 6}V${y + 10}M${x - 1.6} ${y + 7}V${y + 9.5}M${x + 1.6} ${y + 7}V${y + 9.5}`, line: '#D9963A', w: 0.9 },
    { d: `M${x - 7} ${y}a7 5.8 0 1 0 14 0a7 5.8 0 1 0 -14 0Z`, fill: '#E5383B', line: '#A81E2A', w: 0.6 },
    { d: `M${x} ${y - 5.6}V${y + 5.6}M${x - 2} ${y - 5.4}Q${x - 6} ${y} ${x - 2} ${y + 5.4}M${x + 2} ${y - 5.4}Q${x + 6} ${y} ${x + 2} ${y + 5.4}`, line: '#FFB24D', w: 0.6 },
    { d: `M${x - 3} ${y - 6.8}h6v1.8h-6ZM${x - 3} ${y + 5}h6v1.8h-6Z`, fill: '#FFC247' },
  ];
}

/** The head of a little bear. */
const cub = (x: number, y: number, r: number, fur: string, edge: string, muzzle: string): Layer[] => [
  { d: dot(x - r * 0.68, y - r * 0.72, r * 0.36) + dot(x + r * 0.68, y - r * 0.72, r * 0.36), fill: fur, line: edge, w: 0.6 },
  { d: dot(x, y, r), fill: fur, line: edge, w: 0.6 },
  { d: dot(x, y + r * 0.38, r * 0.42), fill: muzzle },
  { d: dot(x - r * 0.42, y - r * 0.1, r * 0.13) + dot(x + r * 0.42, y - r * 0.1, r * 0.13) + dot(x, y + r * 0.2, r * 0.17), fill: '#2B170A' },
  { d: dot(x - r * 0.66, y + r * 0.3, r * 0.17) + dot(x + r * 0.66, y + r * 0.3, r * 0.17), fill: '#F7A6B4' },
];
const heart = (x: number, y: number, r: number) => `M${n1(x)} ${n1(y + r)}C${n1(x - r * 2)} ${n1(y - r * 0.3)} ${n1(x - r * 0.9)} ${n1(y - r * 1.5)} ${n1(x)} ${n1(y - r * 0.4)}C${n1(x + r * 0.9)} ${n1(y - r * 1.5)} ${n1(x + r * 2)} ${n1(y - r * 0.3)} ${n1(x)} ${n1(y + r)}Z`;

const both = (spots: Spot[]): Spot[] => spots.flatMap(([a, r, z]): Spot[] => [[a, r, z], [360 - a, r, z]]);

const DRAW: Record<Exclude<Look['frame'], 'none'>, () => Layer[]> = {
  grass: () => [
    stem(0, 360, '#CFE6B8', 3, 40), stem(0, 360, G1, 1.2, 41.5),
    { d: grass(84, 4, 18, 14), fill: G2 }, { d: grass(78, 6, 12, 22), fill: G1 },
  ],
  white: () => [
    stem(0, 360, G1, 1.4),
    { d: leaves(range(20, 160, 14), 41, 9, 1) + leaves(range(200, 340, 14), 41, 9, -1), fill: G1, line: G2, w: 0.4 },
    ...daisy([[180, 40, 10], [153, 41.5, 8], [207, 41.5, 8], [126, 42.5, 6.5], [234, 42.5, 6.5], [0, 42, 7], [24, 43, 5], [336, 43, 5]]),
  ],
  blue: () => [
    stem(0, 360, G2, 1.4),
    { d: leaves(range(8, 172, 12), 41, 10, 1) + leaves(range(188, 352, 12), 41, 10, -1), fill: G2, line: G3, w: 0.4 },
    buds(both([[100, 43, 6], [58, 43, 6], [30, 43, 6]]), BLUE),
    ...five([...both([[157, 40.5, 9], [134, 42, 7.5], [113, 41, 6], [78, 42, 7.5], [18, 42.5, 6.5]]), [180, 41, 8], [0, 41, 8.5]], BLUE),
    dots(both([[146, 47, 1], [124, 47, 0.9], [90, 47, 1], [44, 46, 1]]), '#B9DBFB'),
  ],
  red: () => [
    stem(0, 360, G3, 1.6),
    { d: leaves(range(6, 174, 11), 41, 12, 1) + leaves(range(186, 354, 11), 41, 12, -1), fill: G2, line: G3, w: 0.5 },
    buds(both([[106, 42, 8], [38, 42, 8]]), RED),
    ...peony([...both([[151, 40, 10.5], [123, 40.5, 9], [84, 41, 9], [57, 41.5, 7.5], [21, 41.5, 7.8]]), [180, 39, 11], [0, 40.5, 9.5]], RED),
  ],
  black: () => [
    stem(0, 360, '#D9A63A', 1.2, 39), stem(0, 360, '#D9A63A', 0.7, 43),
    { d: leaves(range(6, 174, 11), 41, 12, 1) + leaves(range(186, 354, 11), 41, 12, -1), fill: '#4B5A55', line: '#D9A63A', w: 0.5 },
    buds(both([[104, 42, 8], [36, 42, 8]]), BLACK),
    ...peony([...both([[150, 40, 10.5], [121, 40.5, 9.2], [82, 41, 9], [56, 41.5, 7.8], [20, 41.5, 8]]), [180, 39, 11], [0, 40, 9.8]], BLACK),
    dots(both([[136, 48, 1], [110, 48, 0.9], [94, 47.5, 1], [68, 48, 1], [46, 47.5, 0.9], [29, 48, 1], [9, 49, 0.8]]), '#FFC247'),
  ],
  gold: () => [
    stem(0, 360, '#F5B02E', 2.4, 40), stem(0, 360, '#FFF0C2', 0.8, 40),
    { d: leaves(range(6, 174, 9), 41, 13, 1) + leaves(range(186, 354, 9), 41, 13, -1), fill: '#FFDB7D', line: '#C98A1F', w: 0.5 },
    ...five(both([[136, 44.5, 5], [100, 44, 5.4], [70, 45, 4.6], [34, 44.5, 5]]), WHITE),
    ...peony([...both([[153, 40, 9.5], [118, 41, 8.8], [84, 41, 8.5], [52, 41, 8.5], [20, 41.5, 8]]), [180, 39, 11], [0, 40.5, 9.5]], GOLD),
    { d: both([[145, 49, 0], [109, 49, 0], [76, 49, 0], [43, 49, 0], [10, 49, 0]]).map(([a, r]) => { const [x, y] = ring(a, r - 1); return `M${at(x, y, 0, 2)}Q${x} ${y} ${at(x, y, 90, 2)}Q${x} ${y} ${at(x, y, 180, 2)}Q${x} ${y} ${at(x, y, 270, 2)}Q${x} ${y} ${at(x, y, 0, 2)}Z`; }).join(''), fill: '#E5383B' },
  ],
  garden: () => [
    stem(0, 360, G3, 1.6),
    { d: leaves(range(5, 175, 9), 41, 13, 1) + leaves(range(185, 355, 9), 41, 13, -1), fill: G2, line: G3, w: 0.5 },
    ...daisy(both([[164, 45, 5], [98, 44.5, 5.5], [36, 45, 5]])),
    ...five(both([[134, 45, 5.2], [67, 44.5, 5.2], [10, 45.5, 4.4]]), VIOLET),
    ...peony([[180, 39.5, 10.5]], RED), ...peony([[150, 40.5, 9], [308, 41.5, 7.5]], BLUE), ...peony([[210, 40.5, 9], [52, 41.5, 7.5]], PINK),
    ...peony([[116, 41.5, 8.2], [338, 41.5, 7.2]], GOLD), ...peony([[244, 41.5, 8.2], [22, 41.5, 7.2]], RED), ...peony([[82, 41.5, 7.8]], VIOLET), ...peony([[278, 41.5, 7.8]], BLACK),
    ...peony([[0, 40.5, 8.5]], PINK),
  ],
  spring27: () => [
    stem(0, 360, '#C9243A', 5, 41), stem(0, 360, '#FFC247', 0.8, 44), stem(0, 360, '#FFC247', 0.8, 38),
    // Clouds on the ring.
    { d: range(0, 345, 15).map((a) => { const [x, y] = ring(a, 41); return `M${at(x, y, a - 90, 2.6)}Q${at(x, y, a - 45, 3)} ${n1(x)} ${n1(y)}Q${at(x, y, a + 135, 3)} ${at(x, y, a + 90, 2.6)}`; }).join(''), line: '#FFC247', w: 0.7 },
    { d: `M${at(50, 50, 322, 42)}Q${at(50, 50, 345, 47)} ${at(50, 50, 8, 43)}M${at(50, 50, 52, 42)}Q${at(50, 50, 32, 48)} ${at(50, 50, 12, 43)}`, line: '#6B3A22', w: 1.6 },
    { d: leaves([140, 152, 208, 220], 42, 11, 1), fill: G2, line: G3, w: 0.4 },
    ...lantern(8, 57), ...lantern(92, 57),
    ...five([[0, 41, 8], [24, 43, 6.5], [336, 43, 6.5], [46, 43, 5], [314, 43, 5]], PINK),
    ...peony([[180, 39.5, 10.5], [156, 41.5, 7.5], [204, 41.5, 7.5]], RED),
    dots([[12, 48.5, 1], [348, 48.5, 1], [35, 48, 1], [325, 48, 1], [168, 48.5, 1], [192, 48.5, 1], [140, 47, 1.1], [220, 47, 1.1]], '#FFC247'),
  ],
  // For inviting a friend: two bears side by side, one half of the ring in the colours of each.
  pair: () => [
    stem(0, 360, G2, 1.4),
    { d: leaves(range(8, 150, 12), 41, 11, 1) + leaves(range(210, 352, 12), 41, 11, -1), fill: G1, line: G2, w: 0.4 },
    ...five([[128, 41.5, 7], [82, 41.5, 7.5], [36, 42, 6.5]], PINK), ...daisy([[105, 42.5, 6], [59, 42.5, 6]]),
    ...five([[232, 41.5, 7], [278, 41.5, 7.5], [324, 42, 6.5]], BLUE), ...daisy([[255, 42.5, 6], [301, 42.5, 6]]),
    dots(both([[117, 48, 0.9], [94, 48, 0.9], [70, 48, 0.9], [47, 48, 0.9], [20, 47, 0.9]]), '#FFC247'),
    { d: heart(50, 8.5, 4.6), fill: '#E5484F', line: '#8E1626', w: 0.6 },
    ...cub(39.5, 87.5, 10, '#FFFFFF', '#9DB6CC', '#E3EFF9'), ...cub(60.5, 87.5, 10, '#B87443', '#7A4321', '#F6DDBB'),
    { d: heart(50, 95, 2.4), fill: '#E5484F', line: '#FFFFFF', w: 0.5 },
  ],
};
const done: Partial<Record<Look['frame'], Layer[]>> = {};
export const frameOf = (f: Look['frame']): Layer[] => (f === 'none' ? [] : (done[f] ??= DRAW[f]()));

// ---- flowers for the hair, in the square of the bear ----

const X = 72, Y = 17;
const spot = (dx: number, dy: number, r: number): Spot => {
  const x = X + dx - 50, y = Y + dy - 50;
  return [(Math.atan2(x, -y) * 180) / Math.PI, Math.hypot(x, y), r];
};
const twig = (fill: string, line: string): Layer => ({ d: leaf(X, Y, 100, 19) + leaf(X, Y, 235, 19) + leaf(X, Y, 330, 17), fill, line, w: 1 });
export const HAIR = {
  sprout: [{ d: 'M50 20Q48 10 50 2', line: G2, w: 3.5 }, { d: `${leaf(50, 3, 292, 19, 34)}${leaf(50, 3, 68, 19, 34)}`, fill: G1, line: G2, w: 1.6 }],
  daisy: [twig(G1, G2), ...daisy([spot(0, 0, 14)])],
  bluet: [twig(G2, G3), ...five([spot(-9, -5, 10), spot(9, 5, 10), spot(6, -10, 8)], BLUE)],
  peony: [twig(G2, G3), ...peony([spot(0, 0, 16)], RED)],
  inky: [twig('#4B5A55', '#D9A63A'), ...peony([spot(0, 0, 17)], BLACK)],
  golden: [twig('#FFDB7D', '#C98A1F'), ...peony([spot(0, 0, 17)], GOLD)],
  wreath: [
    { d: 'M17 33Q28 11 50 10Q72 11 83 33', line: G3, w: 3 },
    { d: [[24, 24, 200], [34, 15, 20], [44, 12, 160], [56, 12, 200], [66, 15, 340], [76, 24, 160]].map(([x, y, a]) => leaf(x, y, a, 11)).join(''), fill: G2, line: G3, w: 0.8 },
    ...peony([spot(-52, 13, 8)], VIOLET), ...peony([spot(8, 13, 8)], BLUE), ...peony([spot(-41, 0, 9)], PINK), ...peony([spot(-3, 0, 9)], GOLD), ...peony([spot(-22, -7, 11)], RED),
  ],
  // A sun hat full of little flowers.
  posy: [
    { d: 'M29 20Q29 -10 50 -10Q71 -10 71 20Z', fill: '#FFE3A6', line: '#D9A24A', w: 2 },
    { d: 'M36 6Q50 1 64 6M41 -4Q50 -7 59 -4', line: '#EBC27A', w: 1.6 },
    { d: 'M10 28Q12 16 30 15Q50 9 70 15Q88 16 90 28Q50 14 10 28Z', fill: '#FFEFC9', line: '#D9A24A', w: 2 },
    { d: 'M29 15Q50 8 71 15', line: '#F08FAE', w: 4.5 },
    { d: leaf(37, 12, 250, 10) + leaf(63, 12, 110, 10) + leaf(50, 8, 20, 11), fill: G1, line: G2, w: 0.8 },
    ...five([spot(-34, -4, 8.5), spot(-8, -4, 8.5)], BLUE), ...five([spot(-21, -8, 11)], PINK),
  ],
} satisfies Partial<Record<Look['hat'], Layer[]>>;
