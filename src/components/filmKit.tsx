import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// What the bear films are made of: a bear that can act, and helpers for its motion. The films are in BearFilms.tsx and BearFilms2.tsx.
// flow, wave, seg, bell and seeded come from rossark-motion-skill (MIT), templates/react-native/motion.ts.
export type K = readonly (readonly [number, number])[];
export function flow(t: number, k: K): number {
  const n = k.length;
  if (t <= k[0][0]) return k[0][1];
  if (t >= k[n - 1][0]) return k[n - 1][1];
  let i = 0;
  while (k[i + 1][0] < t) i++;
  const slope = (j: number) => (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]);
  const tan = (j: number) => {
    if (j === 0 || j === n - 1) return 0;
    const a = slope(j - 1), b = slope(j);
    if (a * b <= 0) return 0;
    const h0 = k[j][0] - k[j - 1][0], h1 = k[j + 1][0] - k[j][0], w0 = 2 * h1 + h0, w1 = h1 + 2 * h0;
    return (w0 + w1) / (w0 / a + w1 / b);
  };
  const h = k[i + 1][0] - k[i][0], s = (t - k[i][0]) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * k[i][1] + (s3 - 2 * s2 + s) * h * tan(i) + (-2 * s3 + 3 * s2) * k[i + 1][1] + (s3 - s2) * h * tan(i + 1);
}
export const seg = (t: number, a: number, b: number) => { const p = Math.min(1, Math.max(0, (t - a) / (b - a))); return p * p * (3 - 2 * p); };
export const wave = (t: number, period: number, phase = 0) => Math.sin((t / period + phase) * Math.PI * 2);
export const bell = (p: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
export const seeded = (i: number, salt = 0) => { const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453; return x - Math.floor(x); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Eyelids: 0 open, 1 closed, for blinks at the given moments (close 110 ms, reopen 190 ms). */
export const blink = (t: number, at: number[]) => at.reduce((m, a) => Math.max(m, t < a ? 0 : t < a + 110 ? (t - a) / 110 : t < a + 150 ? 1 : Math.max(0, 1 - (t - a - 150) / 190)), 0);

export const INK = '#2B170A', WOOD = '#B87443', DARK = '#7A4321', RED = '#E5383B', GOLD = '#FFC247', BLUE = '#4FA3E0', GREEN = '#0C7A58';
export const Line = ({ d, c = INK, w = 3.5, o }: { d: string; c?: string; w?: number; o?: number }) => <Path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;

export type Fur = { f: string; o: string; m: string; e: string };
export const SNOW: Fur = { f: '#FFFFFF', o: '#BCCFE0', m: '#E3EFF9', e: '#F6C1C4' };
export const HONEY: Fur = { f: '#FFD58A', o: '#D9963A', m: '#FFF3DC', e: '#F9B8A6' };
/** a = angle of the upper arm away from the body, e = bend of the elbow, both in degrees. */
type Arm = { a: number; e: number; /** Stretch of the forearm. */ r?: number };
export type Pose = {
  fur?: Fur; x: number; /** Where the feet are. */ y: number; s: number;
  lean?: number; sy?: number; lift?: number; yaw?: number; head?: number; nod?: number;
  armL: Arm; armR: Arm; /** Swing of the legs in degrees, and how far the feet are off the floor. */ legL?: number; legR?: number; upL?: number; upR?: number;
  lid?: number; happy?: boolean; /** Eyebrows: sad or worried up to 1, angry down to -1. */ brow?: number; /** Red cheeks, 0 to 1. */ blush?: number; hat?: React.ReactNode; look?: [number, number]; mouth?: number; frown?: number; shadow?: boolean; hold?: React.ReactNode; /** In the left paw. */ holdL?: React.ReactNode; legs?: boolean; /** Clothes on the body, and the colours of their sleeves. */ wear?: React.ReactNode; sleeve?: { f: string; o: string };
};
export const rad = Math.PI / 180;
const armPath = (side: 1 | -1, { a, e, r = 1 }: Arm) => {
  const sx = 100 + side * 25, sy = 111, ex = sx + side * 21 * Math.sin(a * rad), ey = sy + 21 * Math.cos(a * rad);
  return { d: `M${sx} ${sy}L${ex} ${ey}L${ex + side * 21 * r * Math.sin((a + e) * rad)} ${ey + 21 * r * Math.cos((a + e) * rad)}`, hx: ex + side * 21 * r * Math.sin((a + e) * rad), hy: ey + 21 * r * Math.cos((a + e) * rad) };
};
export function Bear(p: Pose) {
  const { fur = SNOW, sy = 1, lean = 0, lift = 0, yaw = 0, head = 0, nod = 0, lid = 0, brow = 0, look = [0, 0], mouth = 0, frown = 0, legL = 0, legR = 0, upL = 0, upR = 0 } = p;
  const limb = (d: string, c: { f: string; o: string } = fur) => <><Line d={d} c={c.o} w={19} /><Line d={d} c={c.f} w={14.5} /></>; // not a component: a new one per frame would be mounted again each time
  const leg = (hx: number, a: number, up: number) => `M${hx} 150L${hx + 14 * Math.sin(a * rad) + 3 * Math.sign(yaw) * (up / 10)} ${150 + 14 * Math.cos(a * rad) - up * 0.2}L${hx + 27 * Math.sin(a * rad)} ${150 + 27 * Math.cos(a * rad) - up}`;
  const L = armPath(-1, p.armL), R = armPath(1, p.armR), eye = 10 * yaw, nose = 13 * yaw;
  return (<>
    {p.shadow !== false && <Ellipse cx={p.x} cy={p.y + 1} rx={42 * p.s * (1 - lift / 120)} ry={4.5 * p.s} fill={INK} opacity={0.13} />}
    <G transform={`translate(${p.x} ${p.y - lift}) scale(${p.s * (1 / sy ** 0.6)} ${p.s * sy}) translate(-100 -185)`}>
      {p.legs !== false && <>{limb(leg(87, legL, upL))}{limb(leg(113, legR, upR))}</>}
      <G transform={`rotate(${lean} 100 158)`}>
        <Ellipse cx={100} cy={125} rx={31} ry={35} fill={fur.f} stroke={fur.o} strokeWidth={2.4} />
        <Ellipse cx={100 + 7 * yaw} cy={130} rx={18 - 3 * Math.abs(yaw)} ry={21} fill={fur.m} />
        {p.wear}
        <G transform={`translate(100 ${68 + nod}) rotate(${head} 0 28) scale(0.95) translate(-50 -54)`}>
          {[25, 75].map((x) => <G key={x}><Circle cx={x - 8 * yaw} cy={29} r={12.5} fill={fur.f} stroke={fur.o} strokeWidth={2.5} /><Circle cx={x - 8 * yaw} cy={29} r={6.5} fill={fur.e} /></G>)}
          <Path d="M50 19C73 19 87 34 87 54C87 75 72 86 50 86C28 86 13 75 13 54C13 34 27 19 50 19Z" fill={fur.f} stroke={fur.o} strokeWidth={2.5} />
          <Ellipse cx={50 + nose * 0.9} cy={68} rx={19 - 2 * Math.abs(yaw)} ry={14} fill={fur.m} />
          <Ellipse cx={50 + nose} cy={61} rx={7} ry={5} fill={INK} />
          {[32, 68].map((x) => { const ex = x + eye + look[0]; return p.happy
            ? <Line key={x} d={`M${x + eye - 6} 51Q${x + eye} 43 ${x + eye + 6} 51`} w={4.2} />
            : lid > 0.85 ? <Line key={x} d={`M${x + eye - 6} 50Q${x + eye} 54 ${x + eye + 6} 50`} w={4} />
            : <G key={x}><Ellipse cx={ex} cy={49 + look[1]} rx={5.7} ry={6 * (1 - lid)} fill={INK} />{lid < 0.4 && <Circle cx={ex + 1.8} cy={46.8 + look[1]} r={1.8} fill="#FFFFFF" />}</G>; })}
          {!!p.blush && [24, 76].map((x) => <Ellipse key={x} cx={x + eye} cy={62} rx={7} ry={4.6} fill="#F58E7D" opacity={0.75 * (p.blush ?? 0)} />)}
          {brow < -0.05 && <Line d={`M${24 + eye} ${40 + 5 * brow}L${38 + eye} ${40 - 2 * brow}M${76 + eye} ${40 + 5 * brow}L${62 + eye} ${40 - 2 * brow}`} w={4} o={Math.min(1, -brow * 2)} />}
          {brow > 0.05 && <Line d={`M${25 + eye} ${40 - 1 * brow}L${36 + eye} ${40 - 6 * brow}M${75 + eye} ${40 - 1 * brow}L${64 + eye} ${40 - 6 * brow}`} o={Math.min(1, brow * 2)} />}
          <G transform={`translate(${nose * 0.95} 0)`}>
            {mouth > 0.08 ? <><Ellipse cx={50} cy={73} rx={6.5} ry={1.5 + 6 * mouth} fill={INK} /><Ellipse cx={50} cy={73 + 3.6 * mouth} rx={4} ry={2.4 * mouth} fill="#F58E7D" /></>
              : frown > 0.5 ? <Line d="M42 77Q50 70 58 77" /> : <Line d="M50 66V70M42 71Q46 77 50 71Q54 77 58 71" />}
          </G>
          {p.hat}
        </G>
        {limb(L.d, p.sleeve)}{limb(R.d, p.sleeve)}
        {p.sleeve && [L, R].map((h, i) => <Circle key={i} cx={h.hx} cy={h.hy} r={9} fill={fur.f} stroke={fur.o} strokeWidth={2.4} />)}
        {p.holdL && <G transform={`translate(${L.hx} ${L.hy})`}>{p.holdL}</G>}
        {p.hold && <G transform={`translate(${R.hx} ${R.hy})`}>{p.hold}</G>}
      </G>
    </G>
  </>);
}
export const Drop = ({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`} opacity={o}><Path d="M0 -8Q6 1 0 5Q-6 1 0 -8Z" fill={BLUE} /></G>;
/** The story starts and ends in the background colour, so the loop has no jump. */
export const Fade = ({ t, len, c }: { t: number; len: number; c: string }) => { const o = Math.max(1 - seg(t, 0, 220), seg(t, len - 260, len)); return o > 0.01 ? <Rect x={0} y={0} width={200} height={200} fill={c} opacity={o} /> : null; };

export type Film = { bg: string; ms: number; /** The moment shown when the phone asks for less motion. */ still: number; draw: (t: number) => React.ReactNode };
