import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { walk } from './BearFilms2';
import { Bear, blink, BLUE, DARK, Fur, GOLD, GREEN, INK, Line, mix, Pose, rad, RED, seg, SNOW, wave, WOOD } from './filmKit';

// Things that stand in the grammar films, see TeachFilms1.tsx. The stage is 320 x 200.

/** One sentence of a film. It is played on its own, so t starts at 0. */
export type Part = {
  /** A sentence of the same grammar point, as it is written in content/teach/: so it has a translation and a recording. */
  s: string;
  /** When each word lights up, in ms, without the punctuation. The picture shows the same thing at that moment. */
  at: number[];
  /** The words that the grammar point is about, by index. */
  key: number[];
  /** When the whole sentence is read aloud. */
  say: number; ms: number; bg: string; draw: (t: number) => React.ReactNode;
};

/** 1 for a moment after `at`, for a thing whose word lights up. */
export const hit = (t: number, at: number, len = 900) => { const p = (t - at) / len; return p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p); };
export const Halo = ({ x, y, r, o, c = GOLD }: { x: number; y: number; r: number; o: number; c?: string }) => (o > 0.02 ? <Circle cx={x} cy={y} r={r + 5 * o} fill={c} fillOpacity={0.1 * o} stroke={c} strokeWidth={3.5} opacity={o} /> : null);
export const Ground = ({ y = 168, c, edge }: { y?: number; c: string; edge?: string }) => <><Rect x={0} y={y} width={320} height={200 - y} fill={c} />{edge && <Rect x={0} y={y} width={320} height={4} fill={edge} />}</>;
export const Sun = ({ x, y, r = 15, t = 0 }: { x: number; y: number; r?: number; t?: number }) => <G transform={`translate(${x} ${y}) rotate(${t / 90})`}>{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <G key={a} transform={`rotate(${a})`}><Line d={`M0 ${-r - 5}V${-r - 10}`} c={GOLD} w={3.4} /></G>)}<Circle cx={0} cy={0} r={r} fill={GOLD} /></G>;
export const Moon = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <Path transform={`translate(${x} ${y}) scale(${s})`} d="M5 -14A14 14 0 1 0 13 8A12 12 0 0 1 5 -14Z" fill="#FFE98F" />;
export const Cloud = ({ x, y, s = 1, c = '#FFFFFF', o = 1 }: { x: number; y: number; s?: number; c?: string; o?: number }) => <Path transform={`translate(${x} ${y}) scale(${s})`} opacity={o} d="M-22 8A10 10 0 0 1 -18 -8A13 13 0 0 1 6 -12A11 11 0 0 1 20 -3A7 7 0 0 1 20 8Z" fill={c} />;

/** h = the time, such as 7.5. mark = the time that one expects; the way from there to h is coloured. */
export const Clock = ({ x, y, r, h, mark, arc, shake = 0 }: { x: number; y: number; r: number; h: number; mark?: number; arc?: string; shake?: number }) => {
  const p = (hour: number, k: number) => [r * k * Math.sin(hour * 30 * rad), -r * k * Math.cos(hour * 30 * rad)];
  const a = mark ?? h, [x0, y0] = p(Math.min(a, h), 0.74), [x1, y1] = p(Math.max(a, h), 0.74), [hx, hy] = p(h, 0.48), [mx, my] = p((h % 1) * 12, 0.7);
  return (<G transform={`translate(${x} ${y}) rotate(${shake})`}>
    <Circle cx={0} cy={0} r={r} fill="#FFFFFF" stroke={DARK} strokeWidth={r * 0.13} />
    {arc && Math.abs(a - h) > 0.05 && <Path d={`M0 0L${x0} ${y0}A${r * 0.74} ${r * 0.74} 0 0 1 ${x1} ${y1}Z`} fill={arc} opacity={0.35} />}
    {Array.from({ length: 12 }, (_, i) => { const [ax, ay] = p(i, 0.84); return <Circle key={i} cx={ax} cy={ay} r={r * (i % 3 ? 0.035 : 0.07)} fill={DARK} />; })}
    {mark != null && (() => { const [ax, ay] = p(mark, 0.84); return <Circle cx={ax} cy={ay} r={r * 0.13} fill={GOLD} stroke={DARK} strokeWidth={1.4} />; })()}
    <Line d={`M0 0L${mx} ${my}`} w={r * 0.08} /><Line d={`M0 0L${hx} ${hy}`} w={r * 0.14} c={RED} /><Circle cx={0} cy={0} r={r * 0.09} fill={INK} />
  </G>);
};

/** A house cut open: what is inside is drawn by the film after it. */
export const Room = ({ x, y = 62, w, h = 110, c = '#FFF3DC', roof = RED }: { x: number; y?: number; w: number; h?: number; c?: string; roof?: string }) => (<>
  <Path d={`M${x - 10} ${y}L${x + w / 2} ${y - 38}L${x + w + 10} ${y}Z`} fill={roof} strokeLinejoin="round" />
  <Rect x={x} y={y} width={w} height={h} fill={c} stroke={DARK} strokeWidth={3.5} />
</>);
/** A door seen from the front, its foot at y. open 0..1, hinge on the right. */
export const Door = ({ x, y, w = 48, h = 88, open = 0, inside = '#4A3A34', c = WOOD }: { x: number; y: number; w?: number; h?: number; open?: number; inside?: string; c?: string }) => (<><Rect x={x - 3} y={y - h - 3} width={w + 6} height={h + 3} fill={DARK} /><Rect x={x} y={y - h} width={w} height={h} fill={inside} /><DoorLeaf x={x} y={y} w={w} h={h} open={open} c={c} /></>);
export const DoorLeaf = ({ x, y, w = 48, h = 88, open = 0, c = WOOD }: { x: number; y: number; w?: number; h?: number; open?: number; c?: string }) => {
  const e = mix(x, x + w * 1.4, open), d = 9 * Math.sin(Math.PI * Math.min(1, open * 0.6)); // the free edge comes forward
  return <><Path d={`M${x + w} ${y - h}L${e} ${y - h - d}V${y + d}L${x + w} ${y}Z`} fill={c} stroke={DARK} strokeWidth={2} strokeLinejoin="round" /><Circle cx={mix(e, x + w, 0.16)} cy={y - h * 0.45} r={2.8} fill={GOLD} /></>;
};

/** A bed from the front: put the bear between BedBack and BedFront. */
export const BedBack = ({ x, y = 176 }: { x: number; y?: number }) => <><Rect x={x - 48} y={y - 82} width={96} height={80} rx={12} fill={WOOD} stroke={DARK} strokeWidth={2.5} /><Rect x={x - 36} y={y - 72} width={72} height={34} rx={12} fill="#FFFFFF" stroke="#CFE0EE" strokeWidth={2} /></>;
export const BedFront = ({ x, y = 176, down = 0 }: { x: number; y?: number; down?: number }) => <><Path d={`M${x - 46} ${y - 34 + 14 * down}Q${x} ${y - 44 + 20 * down} ${x + 46} ${y - 34 + 14 * down}V${y + 4}H${x - 46}Z`} fill={BLUE} stroke="#2F6FD6" strokeWidth={2.5} strokeLinejoin="round" /><Line d={`M${x - 42} ${y - 24 + 14 * down}Q${x} ${y - 34 + 20 * down} ${x + 42} ${y - 24 + 14 * down}`} c="#FFFFFF" w={4} /><Rect x={x - 50} y={y + 2} width={100} height={12} rx={4} fill={DARK} /></>;

export const Table = ({ x, y, w, h = 30 }: { x: number; y: number; w: number; h?: number }) => <><Rect x={x + 6} y={y + 4} width={7} height={h} fill={DARK} /><Rect x={x + w - 13} y={y + 4} width={7} height={h} fill={DARK} /><Rect x={x} y={y} width={w} height={8} rx={3} fill={WOOD} /></>;
export const Melon = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`}><Ellipse cx={0} cy={0} rx={21} ry={17} fill="#3E9B5F" stroke="#1F6B3C" strokeWidth={2.4} /><Line d="M-10 -14Q-16 0 -10 14M0 -16Q-3 0 0 16M10 -14Q16 0 10 14" c="#1F6B3C" w={3} /><Line d="M0 -17Q2 -23 7 -22" c="#1F6B3C" w={2.6} /></G>;
/** left = how much red is left, 1 to 0. */
export const Slice = ({ x, y, left = 1, s = 1 }: { x: number; y: number; left?: number; s?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`}><Path d="M-16 -2A16 16 0 0 0 16 -2L13 -2A13 13 0 0 1 -13 -2Z" fill="#3E9B5F" stroke="#1F6B3C" strokeWidth={1.6} strokeLinejoin="round" />{left > 0.05 && <><Path d={`M-12 -2A12 12 0 0 0 12 -2L0 ${-2 - 16 * left}Z`} fill={RED} /><Circle cx={-4} cy={0} r={1.3} fill={INK} /><Circle cx={4} cy={0} r={1.3} fill={INK} /></>}</G>;
export const Bike = ({ x, y, s = 1, spin = 0 }: { x: number; y: number; s?: number; spin?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`}>
  {[-24, 24].map((w) => <G key={w} transform={`translate(${w} -16) rotate(${spin})`}><Circle cx={0} cy={0} r={15} fill="none" stroke={INK} strokeWidth={3.4} /><Line d="M-13 0H13M0 -13V13" c="#8F99A8" w={1.5} /></G>)}
  <Line d="M-24 -16L-10 -40H14L0 -16H-24M0 -16L-12 -44M24 -16L13 -48" c={RED} w={4} /><Line d="M-19 -45H-5" c={DARK} w={5} /><Line d="M13 -48Q16 -54 6 -53" w={3.6} />
</G>;
export const Camera = ({ x, y, s = 1, ghost }: { x: number; y: number; s?: number; ghost?: boolean }) => <G transform={`translate(${x} ${y}) scale(${s})`}>{ghost
  ? <Path d="M-16 -9H-7L-4 -14H6L9 -9H16V11H-16ZM7 1A7 7 0 1 1 -7 1A7 7 0 1 1 7 1" fill="none" stroke={DARK} strokeWidth={2} strokeDasharray="4 3" />
  : <><Path d="M-16 -9H-7L-4 -14H6L9 -9H16V11H-16Z" fill="#3A3338" stroke={INK} strokeWidth={2} strokeLinejoin="round" /><Circle cx={0} cy={1} r={7.5} fill="#CFE6F7" stroke="#FFFFFF" strokeWidth={2} /><Circle cx={0} cy={1} r={3.4} fill={BLUE} /><Circle cx={12} cy={-5} r={1.8} fill={RED} /></>}</G>;
/** heads = what looks out of the windows. */
export const Plane = ({ x, y, s = 1, r = 0, heads, ghost }: { x: number; y: number; s?: number; r?: number; heads?: React.ReactNode; ghost?: boolean }) => <G transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{ghost
  ? <Path d="M-60 -8L-72 -36H-58L-40 -16H34Q60 -14 62 0Q60 14 34 16H-44Q-58 12 -60 -8Z" fill="none" stroke={DARK} strokeWidth={2.4} strokeDasharray="6 4" />
  : <><Path d="M-60 -8L-72 -36H-58L-40 -16Z" fill={RED} /><Path d="M-60 -8L-40 -18H34Q60 -16 62 0Q60 16 34 18H-44Q-58 14 -60 -8Z" fill="#FFFFFF" stroke="#9CB6CB" strokeWidth={2.4} />
    <Path d="M40 -12Q54 -10 57 -3H42Z" fill="#8FD0F5" />{[-28, -2, 22].map((w) => <Circle key={w} cx={w} cy={-3} r={9} fill="#8FD0F5" />)}{heads}{[-28, -2, 22].map((w) => <Circle key={w} cx={w} cy={-3} r={9} fill="none" stroke="#9CB6CB" strokeWidth={2.4} />)}<Path d="M-8 9H16L-14 36H-28Z" fill={RED} /></>}</G>;
/** A face in a small window. */
export const Face = ({ x, y, s, fur = SNOW }: { x: number; y: number; s: number; fur?: Fur }) => <G transform={`translate(${x} ${y}) scale(${s})`}>{[-5, 5].map((e) => <Circle key={e} cx={e} cy={-5} r={2.6} fill={fur.f} stroke={fur.o} strokeWidth={0.8} />)}<Circle cx={0} cy={0} r={7} fill={fur.f} stroke={fur.o} strokeWidth={0.8} /><Ellipse cx={0} cy={2.8} rx={3.4} ry={2.4} fill={fur.m} />{[-3, 3].map((e) => <Circle key={e} cx={e} cy={-1} r={1.1} fill={INK} />)}<Ellipse cx={0} cy={1.5} rx={1.4} ry={1} fill={INK} /></G>;
/** A Chinese tower. */
export const Pagoda = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`}>{[0, 1, 2].map((i) => { const w = 27 - 6 * i, b = -27 * i; return <G key={i}><Rect x={-w * 0.72} y={b - 18} width={w * 1.44} height={18} fill="#F6DDBB" stroke={DARK} strokeWidth={1.8} /><Path d={`M-4 ${b}V${b - 11}H4V${b}Z`} fill={DARK} /><Path d={`M${-w - 7} ${b - 20}Q${-w} ${b - 21} ${-w + 9} ${b - 29}H${w - 9}Q${w} ${b - 21} ${w + 7} ${b - 20}Q0 ${b - 14} ${-w - 7} ${b - 20}Z`} fill={RED} stroke="#8E1626" strokeWidth={1.6} strokeLinejoin="round" /></G>; })}<Line d="M0 -84V-96" c={GOLD} w={3.4} /></G>;
export const Desk = ({ x, y, w = 84, children }: { x: number; y: number; w?: number; children?: React.ReactNode }) => <><Rect x={x} y={y} width={w} height={34} fill={WOOD} /><Rect x={x - 4} y={y} width={w + 8} height={7} rx={2} fill="#D59A67" />{children}</>;
export const Laptop = ({ x, y }: { x: number; y: number }) => <><Path d={`M${x - 17} ${y - 21}H${x + 17}V${y}H${x - 17}Z`} fill="#8F99A8" stroke="#5F6876" strokeWidth={2} /><Circle cx={x} cy={y - 11} r={3} fill="#D5DBE3" /><Rect x={x - 21} y={y - 2} width={42} height={4} rx={2} fill="#5F6876" /></>;

/** The outline of somebody who is not there. */
export const Ghost = ({ x, y, s, o = 1 }: { x: number; y: number; s: number; o?: number }) => <G opacity={o} transform={`translate(${x} ${y}) scale(${s}) translate(-100 -185)`}><Path d="M74 46A12 12 0 1 1 90 36Q100 32 110 36A12 12 0 1 1 126 46Q138 62 133 78Q128 92 118 95Q132 108 131 128Q130 148 120 156V182H80V156Q70 148 69 128Q68 108 82 95Q72 92 67 78Q62 62 74 46Z" fill="#FFFFFF" fillOpacity={0.35} stroke={DARK} strokeWidth={3} strokeDasharray="8 6" /></G>;
export const No = ({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`} opacity={o}><Line d="M-14 -14L14 14M14 -14L-14 14" c="#FFFFFF" w={12} /><Line d="M-14 -14L14 14M14 -14L-14 14" c={RED} w={7} /></G>;
export const Yes = ({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`} opacity={o}><Circle cx={0} cy={0} r={15} fill={GREEN} stroke="#FFFFFF" strokeWidth={3} /><Line d="M-6.5 0L-1.5 5.5L7.5 -5.5" c="#FFFFFF" w={4.4} /></G>;
/** An arrow from a to b over a bow of height `up`, drawn as far as k. */
export const Arrow = ({ a, b, up = 0, k, c = GREEN, w = 6, o = 1 }: { a: [number, number]; b: [number, number]; up?: number; k: number; c?: string; w?: number; o?: number }) => {
  if (k < 0.04 || o < 0.02) return null;
  const at = (p: number): [number, number] => [mix(a[0], b[0], p), mix(a[1], b[1], p) - up * 4 * p * (1 - p)];
  const n = 14, pts = Array.from({ length: n + 1 }, (_, i) => at((k * i) / n)), [x, y] = pts[n], [px, py] = pts[n - 1], dir = Math.atan2(y - py, x - px) / rad;
  const d = `M${pts.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}`, head = 'M-11 -9L2 0L-11 9';
  return <G opacity={o}><Line d={d} c="#FFFFFF" w={w + 5} /><G transform={`translate(${x} ${y}) rotate(${dir})`}><Line d={head} c="#FFFFFF" w={w + 5} /></G><Line d={d} c={c} w={w} /><G transform={`translate(${x} ${y}) rotate(${dir})`}><Line d={head} c={c} w={w} /></G></G>;
};
/** An action in progress: a ring that keeps turning. */
export const Busy = ({ x, y, t, o = 1 }: { x: number; y: number; t: number; o?: number }) => <G transform={`translate(${x} ${y})`} opacity={o}><Circle cx={0} cy={0} r={17} fill="#FFFFFF" stroke="#CDEBDD" strokeWidth={6} /><G transform={`rotate(${(t / 1400) * 360})`}><Path d="M0 -17A17 17 0 0 1 17 0" fill="none" stroke={GREEN} strokeWidth={6} strokeLinecap="round" /></G><Circle cx={0} cy={0} r={5} fill={RED} opacity={0.55 + 0.45 * Math.sin(t / 220)} /></G>;
export const Car = ({ x, y, s = 1, c = BLUE }: { x: number; y: number; s?: number; c?: string }) => <G transform={`translate(${x} ${y}) scale(${s})`}><Path d="M-28 -6V-16Q-27 -20 -20 -20L-13 -32H10L19 -20Q28 -19 28 -12V-6Z" fill={c} stroke={INK} strokeWidth={2} strokeLinejoin="round" /><Path d="M-13 -20L-9 -28H-1V-20ZM3 -20V-28H8L13 -20Z" fill="#E4F4FE" />{[-15, 15].map((w) => <G key={w}><Circle cx={w} cy={-6} r={7} fill="#3A3338" /><Circle cx={w} cy={-6} r={2.8} fill="#D5DBE3" /></G>)}</G>;
/** Snow over a part of the stage. */
export const Snow = ({ t, x = 0, w = 320, h = 176, n = 16, o = 1 }: { t: number; x?: number; w?: number; h?: number; n?: number; o?: number }) => <G opacity={o}>{Array.from({ length: n }, (_, i) => { const p = (t / 3600 + i * 0.377) % 1; return <Circle key={i} cx={x + ((i * 61.8) % w)} cy={h * p} r={2 + (i % 3) * 0.7} fill="#FFFFFF" stroke="#BFD9EA" strokeWidth={0.8} />; })}</G>;
export const Beach = ({ x, t = 0 }: { x: number; t?: number }) => <><Rect x={x} y={136} width={320 - x} height={64} fill={BLUE} /><Path d={`M${x + 34} 150Q${x + 46} ${146 + 2 * Math.sin(t / 400)} ${x + 58} 150T${x + 82} 150M${x + 60} 168Q${x + 72} ${164 + 2 * Math.sin(t / 400 + 1)} ${x + 84} 168T${x + 108} 168`} fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" /><Path d={`M${x - 70} 168Q${x - 10} 150 ${x + 14} 150Q${x + 34} 160 ${x + 30} 176Q${x + 44} 188 ${x + 40} 200H${x - 70}Z`} fill="#F6DDA4" /></>;
export const Parasol = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`}><Line d="M0 0V-58" c={DARK} w={4} /><Path d="M-34 -46A34 30 0 0 1 34 -46Q23 -52 11 -46Q0 -52 -11 -46Q-23 -52 -34 -46Z" fill={RED} /><Path d="M-11 -46Q-9 -66 0 -76Q9 -66 11 -46Q0 -52 -11 -46Z" fill="#FFFFFF" /></G>;
export const pop = (t: number, at: number) => { const p = seg(t, at, at + 260); return p + 0.16 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - at - 120) / 330))); };

/** A bear that breathes, blinks and hangs its arms, unless told otherwise. go = walking, 0 to 1. */
export function Who({ t, go = 0, armL, armR, lid, ...p }: Partial<Pose> & { x: number; y: number; s: number; t: number; go?: number }) {
  const off = p.x * 7, swing = 20 * go * wave(t, 560);
  return <Bear {...walk(t, go)} sy={1 + 0.012 * wave(t + off, 2300)} head={1.5 * wave(t + off, 3400)} lid={lid ?? blink((t + off) % 3100, [1500])} armL={armL ?? { a: 20 - swing, e: 10 }} armR={armR ?? { a: 20 + swing, e: 10 }} {...p} />;
}
/** How much somebody walks who goes from a to b: starts and stops softly. */
export const going = (t: number, a: number, b: number) => seg(t, a, a + 180) - seg(t, b - 180, b);
/** The way from x0 to x1 at an even pace. */
export const way = (t: number, a: number, b: number, x0: number, x1: number) => { const p = Math.min(1, Math.max(0, (t - a) / (b - a))); return mix(x0, x1, p + 0.05 * Math.sin(2 * Math.PI * p) * -1); };
