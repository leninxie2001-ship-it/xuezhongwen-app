import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { Action } from '../lib/actions';
import { HEAD } from './Bear';
import { FILMS } from './BearFilms';
import { FILMS2 } from './BearFilms2';
import type { Film } from './filmKit';

// The bear acts out a verb. Every scene is a function of the time in its loop, from 0 to 1, drawn on 200 x 200.
// Scenes have no text in them, so all courses can use them.

const INK = '#2B170A', LINE = '#BCCFE0', WOOD = '#B87443', DARK = '#7A4321', RED = '#E5383B', GOLD = '#FFC247', BLUE = '#4FA3E0', GREEN = '#0C7A58';

/** 0 before a, 1 after b, smooth in between. */
const seg = (t: number, a: number, b: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Up at a..b and down again at c..d. */
const hold = (t: number, a: number, b: number, c: number, d: number) => seg(t, a, b) - seg(t, c, d);
const wave = (t: number, n = 1, at = 0) => Math.sin(2 * Math.PI * (n * t + at));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const Line = ({ d, c = INK, w = 3.5, o }: { d: string; c?: string; w?: number; o?: number }) => <Path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
const Limb = ({ d }: { d: string }) => <><Line d={d} c={LINE} w={19} /><Line d={d} c="#FFFFFF" w={14.5} /></>;
const Body = ({ x = 100, y = 125 }: { x?: number; y?: number }) => (<>
  <Ellipse cx={x} cy={y} rx={31} ry={35} fill="#FFFFFF" stroke={LINE} strokeWidth={2.4} />
  <Ellipse cx={x} cy={y + 5} rx={18} ry={21} fill="#E3EFF9" />
</>);
const Legs = ({ y = 176 }: { y?: number }) => <><Limb d={`M86 150L83 ${y}`} /><Limb d={`M114 150L117 ${y}`} /></>;
const Shadow = ({ x = 100, r = 44, y = 185 }: { x?: number; r?: number; y?: number }) => <Ellipse cx={x} cy={y} rx={r} ry={5} fill={INK} opacity={0.12} />;

type HeadProps = { x?: number; y?: number; s?: number; r?: number; eyes?: 'open' | 'shut' | 'happy'; dx?: number; dy?: number; /** How far the mouth is open, 0 to 1. */ mouth?: number };
function Head({ x = 100, y = 68, s = 0.95, r = 0, eyes = 'open', dx = 0, dy = 0, mouth = 0 }: HeadProps) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${r}) scale(${s}) translate(-50 -54)`}>
      {HEAD}
      {eyes === 'open' && [32, 68].map((e) => <G key={e}><Circle cx={e + dx} cy={49 + dy} r={5.5} fill={INK} /><Circle cx={e + dx + 1.8} cy={47 + dy} r={1.7} fill="#FFFFFF" /></G>)}
      {eyes === 'shut' && <Line d="M26 49Q32 55 38 49M62 49Q68 55 74 49" w={4} />}
      {eyes === 'happy' && <Line d="M26 51Q32 43 38 51M62 51Q68 43 74 51" w={4.2} />}
      {mouth > 0.08
        ? <><Ellipse cx={50} cy={73} rx={6.5} ry={1.5 + 6 * mouth} fill={INK} /><Ellipse cx={50} cy={73 + 3.6 * mouth} rx={4} ry={2.4 * mouth} fill="#F58E7D" /></>
        : <Line d="M50 66V70M42 71Q46 77 50 71Q54 77 58 71" />}
    </G>
  );
}

const Note = ({ x, y, c, o }: { x: number; y: number; c: string; o: number }) => (
  <G transform={`translate(${x} ${y})`} opacity={o}><Ellipse cx={0} cy={0} rx={6} ry={4.6} fill={c} /><Line d="M5 -1V-20Q8 -13 14 -12" c={c} w={3} /></G>
);
/** Sound waves around a point; dir 1 = to the right, -1 = to the left. */
const Waves = ({ x, y, t, dir = 1, c = BLUE, n = 3 }: { x: number; y: number; t: number; dir?: 1 | -1; c?: string; n?: number }) => (<>
  {[0, 1, 2].map((i) => {
    const p = (t * n + i / 3) % 1, r = 8 + 22 * p;
    return <Line key={i} d={`M${x + dir * r * 0.7} ${y - r * 0.7}Q${x + dir * r * 1.3} ${y} ${x + dir * r * 0.7} ${y + r * 0.7}`} c={c} w={3.4} o={Math.sin(Math.PI * p)} />;
  })}
</>);
const Table = ({ y = 152 }: { y?: number }) => <><Rect x={0} y={y} width={200} height={80} fill={WOOD} /><Rect x={0} y={y} width={200} height={7} fill="#D59A67" /></>;
const Window = ({ night }: { night?: boolean }) => (<>
  <Rect x={132} y={16} width={52} height={50} rx={6} fill={night ? '#34407A' : '#8FD0F5'} stroke="#FFFFFF" strokeWidth={5} />
  {night ? <><Path d="M163 27A14 14 0 1 0 171 49A12 12 0 0 1 163 27Z" fill="#FFE98F" /><Circle cx={144} cy={28} r={1.8} fill="#FFE98F" /><Circle cx={173} cy={26} r={1.8} fill="#FFE98F" /></>
    : <Circle cx={158} cy={42} r={11} fill={GOLD} />}
</>);
const Bed = ({ front, puff = 0 }: { front?: boolean; puff?: number }) => (front
  ? <><Path d={`M30 200V${142 - puff}Q30 ${126 - puff} 48 ${126 - puff}H152Q170 ${126 - puff} 170 ${142 - puff}V200Z`} fill={BLUE} />
    <Path d={`M30 ${145 - puff}V${140 - puff}Q30 ${124 - puff} 48 ${124 - puff}H152Q170 ${124 - puff} 170 ${140 - puff}V${145 - puff}Z`} fill="#FFFFFF" />
    <Line d="M60 160V166M100 170V176M140 160V166M78 188V194M122 188V194" c="#CFE6F7" w={6} /></>
  : <><Rect x={20} y={62} width={160} height={140} rx={16} fill={WOOD} stroke={DARK} strokeWidth={3} /><Rect x={48} y={78} width={104} height={54} rx={18} fill="#FFFFFF" stroke="#D9E6F2" strokeWidth={2.5} /></>);
const Shirt = ({ y, w }: { y: number; w: number }) => (
  <Path d={`M${100 - w * 0.55} ${y}Q100 ${y + 9} ${100 + w * 0.55} ${y}L${100 + w + 17} ${y + 17}L${100 + w + 6} ${y + 33}L${100 + w - 1} ${y + 28}V${y + 58}Q100 ${y + 65} ${100 - w + 1} ${y + 58}V${y + 28}L${100 - w - 6} ${y + 33}L${100 - w - 17} ${y + 17}Z`} fill={RED} stroke="#B3261E" strokeWidth={2.5} strokeLinejoin="round" />
);
const Apple = ({ x, y }: { x: number; y: number }) => <><Circle cx={x} cy={y} r={8} fill={RED} /><Line d={`M${x} ${y - 7}Q${x + 1} ${y - 12} ${x + 4} ${y - 13}`} c={GREEN} w={2.6} /></>;

type Scene = { bg: string; /** Length of the loop in seconds. */ s: number; /** The moment shown when the phone asks for less motion. */ still: number; draw: (t: number) => React.ReactNode };

const film = ({ bg, ms, still, draw }: Film): Scene => ({ bg, s: ms / 1000, still: still / ms, draw: (t) => draw(t * ms) });

const SCENES: Record<Action, Scene> = {
  hesitate: film(FILMS.hesitate), regret: film(FILMS.regret), farewell: film(FILMS.farewell), flee: film(FILMS.flee),
  mistake: film(FILMS2.mistake), apologize: film(FILMS2.apologize), queue: film(FILMS2.queue), waste: film(FILMS2.waste), giveUp: film(FILMS2.giveUp), shy: film(FILMS2.shy), lost: film(FILMS2.lost), awake: film(FILMS2.awake), comfort: film(FILMS2.comfort), hug: film(FILMS2.hug), adventure: film(FILMS2.adventure), quarrel: film(FILMS2.quarrel),
  sleep: { bg: '#C9CFEE', s: 3.6, still: 0.3, draw: (t) => (<>
    <Window night /><Bed /><Head y={106 - 1.5 * wave(t)} r={-5} eyes="shut" mouth={0.25 + 0.2 * wave(t)} /><Bed front puff={3 + 3 * wave(t)} />
    {[0, 1, 2].map((i) => { const p = (t + i / 3) % 1, k = 5 + 7 * p, x = 54 - 26 * p, y = 72 - 52 * p; return <Line key={i} d={`M${x - k} ${y - k}H${x + k}L${x - k} ${y + k}H${x + k}`} c="#34407A" w={4} o={Math.sin(Math.PI * p)} />; })}
  </>) },
  getup: { bg: '#FFE9C9', s: 3.6, still: 0.6, draw: (t) => {
    const up = hold(t, 0.18, 0.42, 0.9, 1), ring = t < 0.3 ? 5 * wave(t, 14) : 0, y = 108 - 40 * up, st = hold(t, 0.4, 0.52, 0.82, 0.92);
    return (<>
      <Window /><Bed />
      <G transform={`rotate(${ring} 24 50)`}><Line d="M14 62L10 68M34 62L38 68" w={4} /><Circle cx={13} cy={33} r={6} fill={GOLD} /><Circle cx={35} cy={33} r={6} fill={GOLD} /><Circle cx={24} cy={49} r={17} fill="#FFFFFF" stroke={RED} strokeWidth={5} /><Line d="M24 40V49L31 52" w={3} /></G>
      <Body y={y + 57} />
      <Head y={y} eyes={up < 0.5 ? 'shut' : st > 0.5 ? 'happy' : 'open'} mouth={st} />
      {up > 0.05 && <><Limb d={`M76 ${y + 42}L${mix(62, 50, st)} ${mix(y + 58, y + 12, st)}L${mix(66, 44, st)} ${mix(y + 70, y - 24, st)}`} /><Limb d={`M124 ${y + 42}L${mix(138, 150, st)} ${mix(y + 58, y + 12, st)}L${mix(134, 156, st)} ${mix(y + 70, y - 24, st)}`} /></>}
      <Bed front />
    </>);
  } },
  eat: { bg: '#FFE3A6', s: 2.4, still: 0.5, draw: (t) => {
    const k = hold(t, 0.05, 0.35, 0.6, 0.9), x = mix(128, 111, k), y = mix(134, 92, k), chew = t > 0.55 ? 0.3 + 0.3 * wave(t, 5) : k; // the tip of the chopsticks
    return (<>
      <Body /><Head y={70} eyes={t > 0.5 && t < 0.95 ? 'happy' : 'open'} dy={2} mouth={Math.max(0, chew)} /><Table />
      <Path d="M74 130H142Q140 158 122 160H94Q76 158 74 130Z" fill={RED} /><Path d="M76 131Q84 116 96 121Q108 111 120 120Q134 116 140 131Z" fill="#FFFFFF" stroke="#E3DED6" strokeWidth={2} />
      <Limb d="M76 110L58 134L78 146" />
      <Line d={`M${x} ${y}L${x + 48} ${y - 6}M${x} ${y + 5}L${x + 48} ${y + 3}`} c={DARK} w={3.6} />
      {k > 0.1 && t < 0.58 && <Ellipse cx={x - 1} cy={y + 2} rx={7.5} ry={5.5} fill="#FFFFFF" stroke="#D8CFC6" strokeWidth={1.6} />}
      <Limb d={`M124 110L${mix(152, 156, k)} ${mix(136, 122, k)}L${x + 32} ${y + 3}`} />
    </>);
  } },
  drink: { bg: '#CDEBDD', s: 3, still: 0.5, draw: (t) => {
    const k = hold(t, 0.08, 0.32, 0.74, 0.94), left = 1 - 0.75 * seg(t, 0.34, 0.72) + 0.75 * seg(t, 0.96, 1), x = mix(134, 107, k), y = mix(122, 108, k), a = -58 * k, h = 30 * left;
    return (<>
      <Shadow /><Legs /><Body /><Head r={-5 * k} y={68 - 2 * k} eyes={k > 0.7 ? 'happy' : 'open'} mouth={k > 0.6 ? 0.4 : 0} />
      <Limb d="M76 110L62 130L74 144" />
      <G transform={`translate(${x} ${y}) rotate(${a}) scale(1.35)`}>
        <Path d={`M-10.5 ${17 - h}H10.5L9 17H-9Z`} fill={BLUE} />
        <Path d="M-13 -19L-10 19H10L13 -19" fill="#FFFFFF" fillOpacity={0.35} stroke="#5E8FB5" strokeWidth={3} strokeLinejoin="round" />
      </G>
      <Limb d={`M124 110L${mix(150, 154, k)} 130L${x + mix(15, 21, k)} ${y + mix(6, 13, k)}`} />
    </>);
  } },
  cook: { bg: '#FBD3CF', s: 1.8, still: 0.4, draw: (t) => {
    const up = Math.sin(Math.PI * seg(t, 0.15, 0.85)), tilt = -9 * hold(t, 0, 0.18, 0.2, 0.45), bits: [number, string][] = [[-20, GREEN], [-7, RED], [7, GOLD], [20, '#F28C28']];
    return (<>
      <Body /><Head y={76} eyes={up > 0.5 ? 'happy' : 'open'} dy={up > 0.5 ? 0 : 3} mouth={up * 0.5} />
      <Path d="M76 46Q60 38 66 24Q74 12 86 19Q100 4 114 19Q126 12 134 24Q140 38 124 46V56Q100 48 76 56Z" fill="#FFFFFF" stroke="#C9BFB4" strokeWidth={2.5} strokeLinejoin="round" />
      <Rect x={0} y={166} width={200} height={40} fill="#8F99A8" /><Rect x={0} y={166} width={200} height={6} fill="#C3CAD4" />
      {[44, 58, 72, 86, 100].map((x, i) => <Path key={x} d={`M${x - 5} 167Q${x - 5} 160 ${x} ${152 - 3 * wave(t, 4, i / 3)}Q${x + 5} 160 ${x + 5} 167Z`} fill={i % 2 ? GOLD : '#F2682A'} />)}
      <Limb d="M76 114L52 126L40 116" /><Line d="M40 122V88" c={DARK} w={5} /><Ellipse cx={40} cy={82} rx={8} ry={10} fill="#8F99A8" />
      <G transform={`rotate(${tilt} 130 146)`}>
        {bits.map(([x, c], i) => <Rect key={c} x={68 + x} y={134 - (56 + 10 * (i % 2)) * up} width={9} height={9} rx={3} fill={c} transform={`rotate(${360 * t + 40 * i} ${72 + x} ${138 - (56 + 10 * (i % 2)) * up})`} />)}
        <Line d="M112 143L148 137" c={INK} w={7} /><Path d="M32 138H114Q108 158 73 158Q38 158 32 138Z" fill="#3A3338" />
      </G>
      <Limb d="M124 114L152 124L142 138" />
    </>);
  } },
  buy: { bg: '#CFE6F7', s: 3.6, still: 0.3, draw: (t) => {
    const pay = seg(t, 0.12, 0.34), get = seg(t, 0.5, 0.74), end = seg(t, 0.94, 1), reach = Math.max(hold(t, 0.05, 0.25, 0.34, 0.46), hold(t, 0.48, 0.56, 0.6, 0.74)), px = mix(100, 122, reach);
    return (<>
      <Shadow x={58} /><G transform="translate(-42 0)"><Legs /><Body /><Head eyes={get > 0.8 ? 'happy' : 'open'} dx={3} mouth={get > 0.8 ? 0.4 : 0} /><Limb d="M76 110L64 130L72 144" /></G>
      <Rect x={124} y={50} width={5} height={96} fill={DARK} /><Rect x={188} y={50} width={5} height={96} fill={DARK} />
      <Rect x={118} y={138} width={82} height={48} fill={WOOD} /><Rect x={114} y={132} width={86} height={8} rx={3} fill="#D59A67" />
      {[146, 164, 182].map((x) => <Apple key={x} x={x} y={123} />)}<Apple x={155} y={109} /><Apple x={173} y={109} />
      {[0, 1, 2, 3, 4].map((i) => <Path key={i} d={`M${114 + 17.5 * i} 32H${131.5 + 17.5 * i}V56Q${122.7 + 17.5 * i} 66 ${114 + 17.5 * i} 56Z`} fill={i % 2 ? '#FFFFFF' : RED} />)}
      {t >= 0.48 && <G opacity={seg(t, 0.48, 0.52) - end} transform={`translate(${mix(136, 100, get)} ${mix(108, 126, get)})`}><Line d="M-7 0Q-7 -13 0 -13Q7 -13 7 0" c={DARK} w={3} /><Apple x={-4} y={0} /><Apple x={5} y={-1} /><Path d="M-14 0H14L12 27H-12Z" fill="#F6DDBB" stroke={WOOD} strokeWidth={2.4} /></G>}
      <Limb d={`M82 110L${mix(98, 104, reach)} 132L${px} ${mix(134, 128, reach)}`} />
      {t < 0.5 && <G opacity={1 - seg(t, 0.4, 0.46)}><Circle cx={mix(100, 134, pay)} cy={mix(128, 123, pay)} r={9} fill={GOLD} stroke="#B9851B" strokeWidth={2.5} /><Line d={`M${mix(100, 134, pay)} ${mix(124, 119, pay)}v8`} c="#B9851B" w={2.5} /></G>}
    </>);
  } },
  wear: { bg: '#E3D9F5', s: 3.2, still: 0.9, draw: (t) => {
    const k = seg(t, 0.12, 0.55), out = seg(t, 0.95, 1), y = mix(6, 96, k), arms = 1 - seg(t, 0.5, 0.68), on = t > 0.6;
    return (<>
      <Shadow /><Legs /><Body /><Head eyes={on ? 'happy' : 'open'} mouth={on ? 0.5 : 0} dy={-2} />
      <Limb d={`M76 112L${mix(56, 44, arms)} ${mix(128, 92, arms)}L${mix(50, 50, arms)} ${mix(142, y + 22, arms)}`} /><Limb d={`M124 112L${mix(144, 156, arms)} ${mix(128, 92, arms)}L${mix(150, 150, arms)} ${mix(142, y + 22, arms)}`} />
      <G opacity={seg(t, 0, 0.06) - out}><Shirt y={y} w={mix(42, 34, seg(t, 0.4, 0.6))} /></G>
    </>);
  } },
  sit: { bg: '#CDEBDD', s: 3.2, still: 0.6, draw: (t) => {
    const k = hold(t, 0.2, 0.42, 0.88, 1), y = 26 * k - 3 * hold(t, 0.4, 0.46, 0.46, 0.56);
    return (<>
      <Shadow r={56} y={188} />
      <Line d="M62 146V62M138 146V62" c={DARK} w={8} /><Rect x={62} y={66} width={76} height={18} rx={6} fill={WOOD} /><Rect x={62} y={98} width={76} height={12} rx={5} fill={WOOD} />
      <Line d="M56 150V186M144 150V186" c={DARK} w={8} /><Rect x={48} y={142} width={104} height={13} rx={6} fill="#D59A67" stroke={DARK} strokeWidth={2.4} />
      <G transform={`translate(0 ${mix(-12, -14, k)})`}>
        {k < 0.6 && <Legs y={190} />}
        <Body y={125 + y * 0.6} /><Head y={66 + y * 0.6} eyes={k > 0.8 ? 'happy' : 'open'} />
        <Limb d={`M76 ${110 + y * 0.6}L62 ${130 + y * 0.6}L${mix(68, 78, k)} ${mix(146, 158, k)}`} /><Limb d={`M124 ${110 + y * 0.6}L138 ${130 + y * 0.6}L${mix(132, 122, k)} ${mix(146, 158, k)}`} />
        {k >= 0.6 && [80, 120].map((x, i) => <G key={x}><Limb d={`M${x} 162L${x + 5 * wave(t, 4, i / 2)} 184`} /><Ellipse cx={x + 5 * wave(t, 4, i / 2)} cy={185} rx={5} ry={4} fill="#F6C1C4" /></G>)}
      </G>
    </>);
  } },
  drive: { bg: '#CFE6F7', s: 2.4, still: 0, draw: (t) => {
    const y = 1.6 * wave(t, 4);
    return (<>
      {[0, 1].map((i) => { const x = 230 - ((t + i / 2) % 1) * 260; return <G key={i}><Rect x={x - 4} y={104} width={8} height={46} fill={DARK} /><Circle cx={x} cy={90} r={24} fill="#5DB58A" /></G>; })}
      <Rect x={0} y={150} width={200} height={50} fill="#8F99A8" />
      {[0, 1, 2, 3].map((i) => <Rect key={i} x={((i * 65 + 260 - t * 260) % 260) - 40} y={180} width={34} height={5} rx={2} fill="#FFFFFF" />)}
      <G transform={`translate(0 ${y})`}>
        <Path d="M46 112L62 62Q64 56 72 56H124Q131 56 135 62L156 112Z" fill="#E4F4FE" stroke={RED} strokeWidth={7} strokeLinejoin="round" />
        <Head x={96} y={80} s={0.66} dx={4} eyes="happy" /><Line d="M134 92L124 114" w={5} /><Limb d="M92 112L112 106L126 102" />
        <Path d="M14 124Q14 108 30 108H164Q190 112 190 130V146Q190 154 182 154H22Q14 154 14 146Z" fill={RED} /><Rect x={178} y={120} width={12} height={12} rx={5} fill={GOLD} /><Line d="M98 112V148M84 124H92" c="#B3261E" w={3} />
      </G>
      {[54, 150].map((x) => <G key={x} transform={`rotate(${720 * t} ${x} 156)`}><Circle cx={x} cy={156} r={18} fill="#3A3338" /><Circle cx={x} cy={156} r={9} fill="#D5DBE3" /><Line d={`M${x - 7} 156H${x + 7}M${x} 149V163`} c="#8F99A8" w={2.5} /></G>)}
      {[0, 1].map((i) => { const p = (t * 2 + i / 2) % 1; return <Circle key={i} cx={10 - 8 * p} cy={148 - 10 * p} r={3 + 5 * p} fill="#FFFFFF" opacity={1 - p} />; })}
    </>);
  } },
  phone: { bg: '#FFE3A6', s: 2.8, still: 0.2, draw: (t) => {
    const talk = t < 0.55 ? Math.max(0, wave(t, 7)) : 0;
    return (<>
      <Shadow /><Legs /><Body /><Head r={5} eyes={t > 0.6 ? 'happy' : 'open'} mouth={talk} />
      <Limb d={`M76 110L52 124L${50 + 4 * wave(t, 2)} ${104 + 5 * wave(t, 2)}`} />
      <Limb d="M124 112L156 122L147 86" />
      <G transform="rotate(9 144 72)"><Rect x={134} y={44} width={20} height={48} rx={5} fill="#2F3A5F" /><Rect x={150} y={49} width={3} height={36} rx={1} fill="#9CC9EC" /></G>
      <Line d="M137 88Q147 94 154 87" c={LINE} w={16} /><Line d="M137 88Q147 94 154 87" c="#FFFFFF" w={12} />
      <Waves x={156} y={48} t={t} c={GREEN} n={2} />
    </>);
  } },
  look: { bg: '#CDEBDD', s: 4, still: 0.12, draw: (t) => {
    const x = 100 + 72 * wave(t), y = 31 + 10 * wave(t, 2, 0.1), k = wave(t), f = 3 + 7 * Math.abs(wave(t, 9));
    return (<>
      <Shadow /><Legs /><Body /><Head y={74} r={4 * k} dx={5.5 * k} dy={-3} mouth={0.18} />
      <Limb d="M76 114L62 132L72 146" /><Limb d="M124 114L156 96L134 58" />
      <G transform={`translate(${x} ${y})`}><Ellipse cx={-f} cy={-4} rx={f} ry={9} fill="#EE6C8A" /><Ellipse cx={f} cy={-4} rx={f} ry={9} fill="#EE6C8A" /><Ellipse cx={-f * 0.8} cy={6} rx={f * 0.75} ry={6} fill={GOLD} /><Ellipse cx={f * 0.8} cy={6} rx={f * 0.75} ry={6} fill={GOLD} /><Line d="M0 -8V9M0 -8L-4 -14M0 -8L4 -14" w={2.6} /></G>
    </>);
  } },
  listen: { bg: '#E3D9F5', s: 2.8, still: 0.2, draw: (t) => (<>
    <Shadow x={118} /><Rect x={6} y={150} width={56} height={8} rx={3} fill={WOOD} /><Line d="M14 158V186M54 158V186" c={DARK} w={6} />
    <Line d="M46 108L56 78" w={3} /><Rect x={8} y={108} width={50} height={42} rx={8} fill={RED} /><Circle cx={26} cy={130} r={12 + wave(t, 6)} fill="#FFF3DC" /><Circle cx={26} cy={130} r={5} fill={INK} /><Line d="M46 122H51M46 130H51M46 138H51" c="#FFF3DC" w={3} />
    <G transform="translate(22 0)"><Legs /><Body /><Head r={-9 + 2 * wave(t, 2)} eyes="shut" /><Limb d="M124 110L138 130L128 144" /><Limb d="M76 112L48 98L58 54" /></G>
    <Waves x={52} y={82} t={t} n={2} />
  </>) },
  speak: { bg: '#CFE6F7', s: 2.8, still: 0.4, draw: (t) => {
    const k = hold(t, 0.05, 0.15, 0.9, 0.98), talk = k * (0.5 + 0.5 * wave(t, 6));
    return (<>
      <Shadow x={76} /><G transform="translate(-24 6)"><Legs /><Body /><Head dx={2} mouth={talk} /><Limb d="M76 110L62 130L72 144" /><Limb d={`M124 110L148 128L${158 + 3 * wave(t, 2)} ${112 + 6 * wave(t, 2)}`} /></G>
      <G transform={`translate(126 74) scale(${0.4 + 0.6 * k}) translate(-126 -74)`} opacity={k}>
        <Path d="M132 16H178Q192 16 192 30V46Q192 60 178 60H146L124 74L130 58Q118 56 118 46V30Q118 16 132 16Z" fill="#FFFFFF" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        {[0, 1, 2].map((i) => <Circle key={i} cx={137 + 18 * i} cy={38 - 4 * Math.max(0, wave(t, 3, -i / 6))} r={5} fill={INK} />)}
      </G>
    </>);
  } },
  read: { bg: '#FFE9C9', s: 3.2, still: 0.2, draw: (t) => {
    const flip = seg(t, 0.74, 0.96), scan = ((t / 0.74) * 3) % 1, x = Math.cos(Math.PI * flip) * 46;
    return (<>
      <Shadow /><Legs /><Body /><Head y={64} dx={t < 0.74 ? -4 + 8 * scan : 0} dy={5} mouth={t < 0.74 ? 0.35 + 0.35 * wave(t, 6) : 0} />
      <Path d="M100 112Q76 100 48 108V160Q76 152 100 164Q124 152 152 160V108Q124 100 100 112Z" fill="#FFFFFF" stroke={GREEN} strokeWidth={5} strokeLinejoin="round" />
      <Line d="M58 120Q76 116 91 122M58 131Q76 127 91 133M58 142Q76 138 91 144M142 120Q124 116 109 122M142 131Q124 127 109 133M142 142Q124 138 109 144" c="#C9BFB4" w={3} />
      {flip > 0 && flip < 1 && <Path d={`M100 112Q${100 + x / 2} ${100 - 14 * Math.sin(Math.PI * flip)} ${100 + x} ${108 - 16 * Math.sin(Math.PI * flip)}V${158 - 16 * Math.sin(Math.PI * flip)}Q${100 + x / 2} ${152 - 14 * Math.sin(Math.PI * flip)} 100 164Z`} fill="#FFF3DC" stroke="#C9BFB4" strokeWidth={2} />}
      <Line d="M100 112V164" c="#C9BFB4" w={2.5} />
      <Limb d="M74 112L42 124L50 142" /><Limb d="M126 112L158 124L150 142" />
    </>);
  } },
  write: { bg: '#FBD3CF', s: 3.4, still: 0.7, draw: (t) => {
    const p = Math.min(1, t / 0.86), row = Math.min(2, Math.floor(p * 3)), k = p * 3 - row, end = t > 0.86 ? 1 - seg(t, 0.94, 1) : 1, hx = 66 + 50 * k, hy = 150 + 13 * row + 2 * wave(t, 20);
    const line = (i: number, to: number) => `M66 ${150 + 13 * i}${Array.from({ length: Math.round(to * 10) }, (_, n) => `q2.5 ${n % 2 ? 6 : -6} 5 0`).join('')}`;
    return (<>
      <Body y={118} /><Head y={64} r={3} dx={-3 + 5 * k} dy={5} />
      <Table y={128} /><Path d="M56 136H132L138 196H50Z" fill="#FFFFFF" stroke="#D8CFC6" strokeWidth={2} />
      {[0, 1, 2].map((i) => i <= row && <Line key={i} d={line(i, i < row ? 1 : k)} c="#2F6FD6" w={3} o={end} />)}
      <Limb d="M76 108L48 128L46 156" />
      <Line d={`M${hx + 3} ${hy - 5}L${hx + 24} ${hy - 40}`} c={GOLD} w={8} /><Line d={`M${hx} ${hy}L${hx + 3} ${hy - 5}`} w={4} /><Line d={`M${hx + 24} ${hy - 40}L${hx + 27} ${hy - 45}`} c="#EE6C8A" w={8} />
      <Limb d={`M124 108L${mix(150, 160, k)} 132L${hx + 16} ${hy - 15}`} />
    </>);
  } },
  sing: { bg: '#E3D9F5', s: 2.8, still: 0.15, draw: (t) => {
    const a = 4 * wave(t), c = [RED, '#2F6FD6', GREEN, '#8E5BD0'];
    return (<>
      <Shadow />
      {[0, 1, 2, 3].map((i) => { const p = (t + i / 4) % 1, d = i % 2 ? 1 : -1; return <Note key={i} x={100 + d * (46 + 34 * p) - 4} y={86 - 58 * p + 4 * wave(t, 3)} c={c[i]} o={Math.sin(Math.PI * p)} />; })}
      <G transform={`rotate(${a} 100 180)`}>
        <Legs /><Body /><Head r={a} eyes="happy" mouth={0.65 + 0.35 * wave(t, 4)} />
        <Limb d={`M76 110L48 116L${36 + a} ${92 - 2 * a}`} />
        <Line d="M116 126L108 108" c="#3A3338" w={8} /><Circle cx={106} cy={102} r={8.5} fill="#8F99A8" stroke="#3A3338" strokeWidth={2.5} />
        <Limb d="M124 112L146 130L118 128" />
      </G>
    </>);
  } },
  search: { bg: '#CDEBDD', s: 4, still: 0.1, draw: (t) => {
    const k = wave(t), x = 100 + 38 * k, y = 126 + 5 * wave(t, 2);
    const q = Math.abs(wave(t, 2));
    return (<>
      <Body y={122} /><Head y={66} x={100 + 8 * k} r={7 * k} dx={5 * k} dy={5} />
      <Path d="M150 18Q150 8 160 8Q170 8 170 18Q170 25 160 29V35" fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" transform={`translate(0 ${-3 * q})`} /><Circle cx={160} cy={45 - 3 * q} r={3.4} fill={RED} />
      <Limb d="M76 108L54 124L62 142" />
      <Path d="M0 200V160Q8 148 16 160Q26 144 36 160Q48 146 58 160Q70 146 80 160Q92 146 102 160Q114 146 124 160Q136 146 146 160Q158 146 168 160Q180 146 190 160Q196 150 200 158V200Z" fill="#5DB58A" />
      <Limb d={`M124 108L${148 + 6 * k} 124L${x + 26} ${y + 30}`} />
      <Line d={`M${x + 17} ${y + 18}L${x + 32} ${y + 37}`} c={DARK} w={8} />
      <Circle cx={x} cy={y} r={23} fill="#DDF0FF" stroke={GOLD} strokeWidth={6} />
      <Path d={`M${x - 20} ${y + 6}Q${x - 14} ${y - 8} ${x - 7} ${y + 6}Q${x} ${y - 10} ${x + 7} ${y + 6}Q${x + 14} ${y - 8} ${x + 20} ${y + 6}Q${x + 13} ${y + 20} ${x} ${y + 20}Q${x - 13} ${y + 20} ${x - 20} ${y + 6}Z`} fill="#5DB58A" />
      <Line d={`M${x - 12} ${y - 12}Q${x - 7} ${y - 17} ${x} ${y - 17}`} c="#FFFFFF" w={3.5} />
    </>);
  } },
  give: { bg: '#FBD3CF', s: 3.2, still: 0.4, draw: (t) => {
    const k = seg(t, 0.2, 0.5), out = seg(t, 0.93, 1), x = mix(96, 130, k), y = mix(124, 130, k), got = t > 0.52, back = seg(t, 0.55, 0.7);
    const cub = (d: string) => <><Line d={d} c="#D9963A" w={15} /><Line d={d} c="#FFD58A" w={11} /></>;
    return (<>
      <Shadow x={56} /><Shadow x={158} r={28} />
      <G transform="translate(-46 0)"><Legs /><Body /><Head dx={4} dy={2} eyes={got ? 'happy' : 'open'} mouth={got ? 0.3 : 0} /><Limb d="M76 110L64 130L72 144" /></G>
      {cub('M150 164L148 179')}{cub('M168 164L170 179')}<Ellipse cx={159} cy={150} rx={20} ry={22} fill="#FFD58A" stroke="#D9963A" strokeWidth={2.2} />
      <Circle cx={142} cy={92} r={9} fill="#FFD58A" stroke="#D9963A" strokeWidth={2.2} /><Circle cx={176} cy={92} r={9} fill="#FFD58A" stroke="#D9963A" strokeWidth={2.2} />
      <Circle cx={159} cy={110} r={25} fill="#FFD58A" stroke="#D9963A" strokeWidth={2.2} /><Ellipse cx={156} cy={118} rx={11} ry={8} fill="#FFF3DC" /><Ellipse cx={155} cy={114} rx={4} ry={3} fill={INK} />
      {got ? <Line d="M143 107Q147 101 151 107M163 107Q167 101 171 107" w={3} /> : <><Circle cx={147} cy={106} r={3.4} fill={INK} /><Circle cx={166} cy={106} r={3.4} fill={INK} /></>}
      {got ? <Ellipse cx={155} cy={121} rx={4} ry={3.4} fill={INK} /> : <Line d="M151 120Q155 123 159 120" w={2.4} />}
      <G transform={`translate(${x} ${y})`} opacity={seg(t, 0, 0.05) - out}>
        <Rect x={-15} y={-13} width={30} height={27} rx={3} fill="#2F6FD6" /><Rect x={-3.5} y={-13} width={7} height={27} fill={GOLD} /><Path d="M0 -13Q-14 -26 -13 -14ZM0 -13Q14 -26 13 -14Z" fill={GOLD} stroke="#B9851B" strokeWidth={1.5} />
      </G>
      <Limb d={`M78 110L${mix(84, 96, k * (1 - back))} 136L${mix(mix(86, 116, k), 88, back)} ${mix(136, 142, back)}`} />
      {cub(`M172 142L${mix(178, 164, k)} 152L${mix(172, 142, k)} ${mix(158, 143, k)}`)}
    </>);
  } },
  play: { bg: '#CFE6F7', s: 1.8, still: 0.3, draw: (t) => {
    const h = Math.sin(Math.PI * t), y = 62 - 34 * h, j = 9 * Math.max(0, wave(t, 1, -0.02)), u = 1 - h; // the ball goes up once per loop
    return (<>
      <Path d="M0 170Q50 156 100 166T200 164V200H0Z" fill="#A5E0B5" /><Shadow r={44 - j} />
      <G transform={`translate(15 ${34 - j}) scale(0.85)`}>
        <Limb d="M86 146L80 170" /><Limb d="M114 146L120 170" /><Body /><Head y={78} eyes="happy" mouth={0.5 + 0.3 * h} />
        <Limb d={`M76 114L48 102L${mix(56, 66, u)} ${mix(66, 48, u)}`} /><Limb d={`M124 114L152 102L${mix(144, 134, u)} ${mix(66, 48, u)}`} />
      </G>
      <G transform={`translate(100 ${y}) rotate(${360 * t})`}><Circle cx={0} cy={0} r={21} fill="#FFFFFF" /><Path d="M0 0L0 -21A21 21 0 0 1 18.2 -10.5ZM0 0L18.2 10.5A21 21 0 0 1 0 21ZM0 0L-18.2 10.5A21 21 0 0 1 -18.2 -10.5Z" fill={RED} /><Path d="M0 0L18.2 -10.5A21 21 0 0 1 18.2 10.5Z" fill={GOLD} /><Path d="M0 0L0 21A21 21 0 0 1 -18.2 10.5Z" fill={BLUE} /><Path d="M0 0L-18.2 -10.5A21 21 0 0 1 0 -21Z" fill="#5DB58A" /><Circle cx={0} cy={0} r={21} fill="none" stroke={INK} strokeWidth={2} /></G>
    </>);
  } },
  work: { bg: '#FFE9C9', s: 2.4, still: 0.1, draw: (t) => {
    const a = 5 * Math.max(0, wave(t, 6)), b = 5 * Math.max(0, wave(t, 6, 0.5));
    return (<>
      <Body /><Path d="M93 100H107L104 109L109 134L100 144L91 134L96 109Z" fill="#2F6FD6" /><Head y={68} r={3} dx={5} dy={3 + 2 * wave(t, 2)} />
      <Table />
      {[0, 1, 2, 3].map((i) => <Rect key={i} x={10 + (i % 2) * 3} y={145 - 7 * i} width={34} height={8} rx={1.5} fill="#FFFFFF" stroke="#C9BFB4" strokeWidth={1.8} />)}
      <Path d="M164 158H186L184 184H166Z" fill={RED} /><Line d="M186 163Q195 164 192 172Q190 177 185 175" c={RED} w={3.5} />
      {[0, 1].map((i) => <Line key={i} d={`M${170 + 10 * i} ${150 - 3 * wave(t, 1, i / 2)}q-4 -5 0 -9t0 -8`} c="#FFFFFF" w={2.8} />)}
      <Line d="M150 162L166 106" c="#5F6876" w={7} /><Line d="M146 156L160 108" c="#9CC9EC" w={3} /><Line d="M72 165H150" c="#5F6876" w={9} /><Line d="M80 160H140" c="#D5DBE3" w={3} />
      <Limb d={`M76 112L58 138L88 ${152 - 1.6 * a}`} /><Limb d={`M124 112L142 134L116 ${152 - 1.6 * b}`} />
    </>);
  } },
};

const FPS = 20;
/** Time in the loop, from 0 to 1. Stands still when the phone is set to reduce motion. */
function useLoop({ s, still }: Scene) {
  const [t, setT] = useState(0);
  useEffect(() => {
    let id: ReturnType<typeof setInterval> | undefined, gone = false;
    const run = (calm: boolean) => {
      if (gone) return;
      clearInterval(id);
      if (calm) { setT(still); return; }
      const from = Date.now();
      id = setInterval(() => setT(((Date.now() - from) / 1000 / s) % 1), 1000 / FPS);
    };
    AccessibilityInfo.isReduceMotionEnabled().then(run, () => run(false));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', run);
    return () => { gone = true; clearInterval(id); sub.remove(); };
  }, [s, still]);
  return t;
}

/** The bear doing what a word says. Decoration only: the word and its meaning are always beside it. */
export function ActionPic({ action, size }: { action: Action; size: number }) {
  const scene = SCENES[action], t = useLoop(scene);
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" style={{ borderRadius: size * 0.14, overflow: 'hidden', backgroundColor: scene.bg }} aria-hidden>
      {scene.draw(t)}
    </Svg>
  );
}
/** One moment of a scene, for checking the drawings. */
export const frame = (action: Action, t: number) => ({ bg: SCENES[action].bg, s: SCENES[action].s, art: SCENES[action].draw(t) });
