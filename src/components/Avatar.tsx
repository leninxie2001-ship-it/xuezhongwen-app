import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { frameOf, HAIR, INNER, type Layer } from '../lib/flowers';
import { isLook, Look, readLook } from '../lib/look';

// The bear family. The head has the same shape as the bear of the brand, see Bear.tsx.

const INK = '#2B170A';
type Fur = { f: string; o: string; m: string; e: string }; // fur, outline, muzzle, inner ear
type Kind = Fur & { dark?: string; whites?: boolean; old?: boolean; baby?: boolean }; // dark = ears, eye patches and body of the panda
const BEAR: Record<Look['bear'], Kind> = {
  snow: { f: '#FFFFFF', o: '#BCCFE0', m: '#E3EFF9', e: '#F6C1C4' },
  brown: { f: '#B87443', o: '#7A4321', m: '#F6DDBB', e: '#EBB58A' },
  black: { f: '#4A4350', o: '#26212B', m: '#D9C4AE', e: '#8A7C8C', whites: true },
  panda: { f: '#FFFFFF', o: '#3A3338', m: '#F3EFEA', e: '#5B5258', dark: '#3A3338', whites: true },
  grandpa: { f: '#C9BFB4', o: '#8F8378', m: '#F7F2EC', e: '#E8C6BA', old: true },
  baby: { f: '#FFD58A', o: '#D9963A', m: '#FFF3DC', e: '#F9B8A6', baby: true },
};
const FUR: Record<Look['fur'], Fur | null> = {
  own: null,
  honey: { f: '#F2B950', o: '#B97A1E', m: '#FFF0CF', e: '#F9D9A0' },
  sakura: { f: '#F7B9C4', o: '#C9728A', m: '#FFEFF1', e: '#FFDCE2' },
  mint: { f: '#9ED8BF', o: '#4E9A7C', m: '#EAF8F1', e: '#D2F0E3' },
  sky: { f: '#9CC9EC', o: '#4C86B5', m: '#EAF4FC', e: '#D3E8F8' },
  grape: { f: '#B9A3DE', o: '#7A61A8', m: '#F2ECFB', e: '#DDD0F2' },
  rainbow: { f: '', o: '#7A61A8', m: '#FFFFFF', e: '#FFF3DC' }, // f is a gradient, see below
};
const RAINBOW = ['#F58C9B', '#FFC98A', '#FFE98F', '#A5E0B5', '#9CC9EC', '#C3A8EA'];
const BG: Record<Look['bg'], string> = { sky: '#CFE6F7', honey: '#FFE3A6', rose: '#FBD3CF', mint: '#CDEBDD', lilac: '#E3D9F5', cream: '#FFE9C9', night: '#34407A', meadow: '#BFE3F7', sunset: '#FFC98A', clouds: '#9CCBF0', bamboo: '#DDF0C8', sea: '#BFE8F5', autumn: '#FFE0B0', winter: '#A9C6E6', lantern: '#7A1F2E', blossom: '#DDEBFA', peaks: '#F9D3C0', aurora: '#1E2F52', galaxy: '#2B1F52' };
const STARS = [[14, 2, 1.8], [30, -7, 1.3], [72, -9, 1.6], [-1, 24, 1.4], [99, 26, 1.8], [4, 44, 1.1], [103, 48, 1.3], [58, -11, 1.1], [92, 12, 1.2]];

const Line = ({ d, c, w = 3.5 }: { d: string; c: string; w?: number }) => <Path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
const Dot = ({ x, y, r, c }: { x: number; y: number; r: number; c: string }) => <Circle cx={x} cy={y} r={r} fill={c} />;

const Layers = ({ of }: { of: Layer[] }) => of.map((l, i) => <Path key={i} d={l.d} fill={l.fill ?? 'none'} stroke={l.line} strokeWidth={l.w} strokeLinecap="round" strokeLinejoin="round" />);

const star = (x: number, y: number, r: number) => `${Array.from({ length: 10 }, (_, i) => {
  const a = (i * Math.PI) / 5, d = i % 2 ? r * 0.5 : r;
  return `${i ? 'L' : 'M'}${(x + d * Math.sin(a)).toFixed(1)} ${(y - d * Math.cos(a)).toFixed(1)}`;
}).join('')}Z`;
const Medal = ({ c, edge }: { c: string; edge: string }) => (<>
  <Line d="M30 80L50 89L70 80" c="#2F6FD6" w={5} />
  <Circle cx={50} cy={91.5} r={8} fill={c} stroke={edge} strokeWidth={2} />
  <Path d={star(50, 92, 4.6)} fill={edge} />
</>);

export const HAT: Record<Look['hat'], React.ReactNode> = {
  none: null,
  bow: (<>
    <Path d="M73 17L58 7Q55 17 60 27ZM73 17L88 7Q91 17 86 27Z" fill="#EE6C8A" stroke="#C94566" strokeWidth={2} strokeLinejoin="round" />
    <Circle cx={73} cy={17} r={4.5} fill="#F9A8BC" stroke="#C94566" strokeWidth={2} />
  </>),
  beanie: (<>
    <Path d="M27 27Q27 -5 50 -5Q73 -5 73 27Q50 11 27 27Z" fill="#E5383B" />
    <Line d="M40 -1Q36 8 37 17M50 -4V14M60 -1Q64 8 63 17" c="#C22A2D" w={2.5} />
    <Line d="M26 28Q50 11 74 28" c="#FFF3DC" w={9} />
    <Dot x={50} y={-7} r={7} c="#FFF3DC" />
  </>),
  straw: (<>
    <Path d="M50 -12L95 27Q50 10 5 27Z" fill="#E9BE6E" stroke="#B98533" strokeWidth={2.5} strokeLinejoin="round" />
    <Line d="M50 -8L27 19M50 -8V14M50 -8L73 19M31 8Q50 0 69 8" c="#B98533" w={1.8} />
  </>),
  grad: (<>
    <Path d="M31 10V26Q50 14 69 26V10Z" fill="#2F3A5F" />
    <Path d="M50 -8L90 7L50 21L10 7Z" fill="#3F4E80" />
    <Line d="M50 6L79 11V23" c="#FFC247" w={2.5} />
    <Path d="M75 22H83L84.5 32H73.5Z" fill="#FFC247" />
  </>),
  tiger: (<>
    {[24, 76].map((x) => <Circle key={x} cx={x} cy={6} r={6.75} fill="#FFF3DC" stroke="#F28C28" strokeWidth={4.5} />)}
    <Path d="M14 41Q12 -4 50 -4Q88 -4 86 41Q50 18 14 41Z" fill="#F28C28" />
    <Line d="M43 0H57M43 5.5H57M42 11H58M50 0V11M17 24L25 25M83 24L75 25M20 15L25 18M80 15L75 18" c={INK} w={2.6} />
    <Dot x={33} y={13} r={4.6} c="#FFFFFF" /><Dot x={67} y={13} r={4.6} c="#FFFFFF" />
    <Dot x={33.6} y={13.6} r={2.4} c={INK} /><Dot x={66.4} y={13.6} r={2.4} c={INK} />
    <Line d="M14 41Q50 18 86 41" c="#E5383B" w={6} />
  </>),
  crown: (<>
    <Path d="M31 24L26 1L39 11L50 -6L61 11L74 1L69 24Q50 13 31 24Z" fill="#FFC247" stroke="#D9963A" strokeWidth={2.5} strokeLinejoin="round" />
    <Dot x={50} y={10} r={3.4} c="#E5383B" /><Dot x={37} y={14.5} r={2.4} c="#4FA3E0" /><Dot x={63} y={14.5} r={2.4} c="#0C7A58" />
  </>),
  beret: (<>
    <Line d="M47 0L50 -7" c="#8E1F33" w={4} />
    <Path d="M22 25Q13 4 44 -1Q82 -5 86 13Q87 24 68 22Q44 16 31 29Q24 31 22 25Z" fill="#C8324A" />
    <Line d="M30 28Q46 15 69 21" c="#8E1F33" w={4} />
  </>),
  phones: (<>
    <Line d="M14 46Q12 7 50 7Q88 7 86 46" c="#E5383B" w={6.5} />
    {[13, 87].map((x) => <Ellipse key={x} cx={x} cy={52} rx={7.5} ry={12.5} fill="#4FA3E0" stroke="#FFFFFF" strokeWidth={3} />)}
  </>),
  helmet: (<>
    <Path d="M50 -5Q62 -16 74 -8Q66 -6 64 2Q58 -4 50 2Z" fill="#E5383B" />
    <Line d="M50 4V-6" c="#D9963A" w={4.5} />
    <Path d="M15 41Q14 2 50 2Q86 2 85 41Q50 19 15 41Z" fill="#8F99A8" stroke="#5F6876" strokeWidth={2} strokeLinejoin="round" />
    <Line d="M33 9Q28 18 27 28M67 9Q72 18 73 28" c="#5F6876" w={2} />
    <Line d="M15 41Q50 19 85 41" c="#FFC247" w={6.5} />
    <Path d="M50 8L58 18L50 27L42 18Z" fill="#FFC247" /><Dot x={50} y={17.5} r={3.4} c="#E5383B" />
  </>),
  laurel: (<>
    <Line d="M19 35Q20 10 46 6M81 35Q80 10 54 6" c="#B9851B" w={2.5} />
    {[[17, 31, -80], [25, 24, -20], [21, 18, -60], [32, 16, -5], [30, 7, -45], [42, 10, 10], [41, 1, -25]].map(([x, y, a]) => (
      <G key={`${x}-${y}`}>
        <Ellipse cx={x} cy={y} rx={7} ry={3.5} fill="#FFC247" stroke="#B9851B" strokeWidth={1.4} transform={`rotate(${a} ${x} ${y})`} />
        <Ellipse cx={100 - x} cy={y} rx={7} ry={3.5} fill="#FFC247" stroke="#B9851B" strokeWidth={1.4} transform={`rotate(${-a} ${100 - x} ${y})`} />
      </G>
    ))}
  </>),
  palette: (<>
    <Path d="M50 -10Q88 -10 88 8Q88 24 64 21Q56 20 52 23Q46 27 34 23Q12 18 12 5Q14 -10 50 -10Z" fill="#E9BE8A" stroke="#A8743C" strokeWidth={2.5} strokeLinejoin="round" />
    <Dot x={28} y={5} r={5} c="#E5383B" /><Dot x={41} y={-2} r={5} c="#FFC247" /><Dot x={56} y={-2} r={5} c="#0C7A58" /><Dot x={70} y={3} r={5} c="#4FA3E0" /><Dot x={75} y={13} r={4} c="#8E5BD0" />
    <Ellipse cx={46} cy={13} rx={6} ry={4} fill="#A8743C" />
  </>),
  sprout: <Layers of={HAIR.sprout} />, daisy: <Layers of={HAIR.daisy} />, bluet: <Layers of={HAIR.bluet} />, peony: <Layers of={HAIR.peony} />,
  inky: <Layers of={HAIR.inky} />, golden: <Layers of={HAIR.golden} />, wreath: <Layers of={HAIR.wreath} />, posy: <Layers of={HAIR.posy} />,
};
export const EYES: Record<Look['eyes'], React.ReactNode> = {
  none: null,
  round: (<>
    {[32, 68].map((x) => <Circle key={x} cx={x} cy={49} r={11.5} fill="#FFFFFF" fillOpacity={0.33} stroke="#7A4321" strokeWidth={3.4} />)}
    <Line d="M43.5 48Q50 43 56.5 48" c="#7A4321" w={3.4} />
  </>),
  lens: (<>
    <Line d="M79 60L89 73" c="#FFC247" w={8} />
    <Circle cx={69} cy={47} r={14.5} fill="#DDF0FF" stroke="#FFC247" strokeWidth={5.5} />
    <Dot x={69} y={47} r={8} c={INK} /><Dot x={72} y={44} r={2.6} c="#FFFFFF" />
  </>),
  sun: (<>
    <Path d="M17 41H47Q48 59 33 59Q18 59 17 41ZM53 41H83Q82 59 67 59Q52 59 53 41Z" fill="#2B2A3A" stroke="#FFC247" strokeWidth={2.6} strokeLinejoin="round" />
    <Line d="M17 41H83" c="#FFC247" w={3} />
    <Line d="M23 46L28 53M59 46L64 53" c="#8D8C98" w={2.5} />
  </>),
  race: (<>
    <Path d="M12 38L48 43L43 59H23ZM88 38L52 43L57 59H77Z" fill="#1F7AE0" stroke="#FFFFFF" strokeWidth={3} strokeLinejoin="round" />
    <Line d="M44 46H56" c="#FFFFFF" w={3} />
    <Line d="M23 45L30 54M77 45L70 54" c="#9CC9EC" w={2.5} />
  </>),
  star: (<>
    {[32, 68].map((x) => <Path key={x} d={star(x, 50, 16)} fill="#FFE98F" fillOpacity={0.55} stroke="#E0651B" strokeWidth={3} strokeLinejoin="round" />)}
    <Line d="M46 46H54" c="#E0651B" w={3} />
  </>),
  paint: (<>
    <Line d="M17 60L27 62M83 60L73 62" c="#E5383B" w={3.4} /><Line d="M18 66.5L28 67M82 66.5L72 67" c="#FFC247" w={3.4} /><Line d="M21 73L30 72M79 73L70 72" c="#4FA3E0" w={3.4} />
  </>),
};
const NECK: Record<Look['neck'], React.ReactNode> = {
  none: null,
  tie: (<>
    <Path d="M50 93L33 84V102ZM50 93L67 84V102Z" fill="#0C7A58" stroke="#0C7A58" strokeWidth={2} strokeLinejoin="round" />
    <Dot x={50} y={93} r={4.6} c="#085B42" />
  </>),
  scarf: (<>
    <Path d="M57 88L71 86L75 108L62 110Z" fill="#E5383B" />
    <Line d="M22 82Q50 101 78 82" c="#E5383B" w={12} />
    <Line d="M35 86L33 93M50 89V96M65 86L67 93" c="#F29B9D" w={2.4} />
  </>),
  knot: (<>
    <Line d="M27 80Q50 95 73 80" c="#E5383B" />
    <Path d="M50 85L58 93L50 101L42 93Z" fill="#E5383B" /><Path d="M50 89.5L53.5 93L50 96.5L46.5 93Z" fill="#FFC247" />
  </>),
  bronze: <Medal c="#D58A4E" edge="#8F5222" />,
  silver: <Medal c="#D5DBE3" edge="#7C8794" />,
  gold: <Medal c="#FFD34D" edge="#B9851B" />,
  bell: (<>
    <Line d="M24 81Q50 97 76 81" c="#E5383B" w={6} />
    <Circle cx={50} cy={94} r={8} fill="#FFC247" stroke="#B9851B" strokeWidth={2} /><Line d="M43 92.5H57" c="#B9851B" w={2} /><Line d="M50 97V101" c="#B9851B" w={2.4} />
  </>),
  heart: (<>
    <Line d="M27 80Q50 95 73 80" c="#FFC247" w={3} />
    <Path d="M50 102Q38 94 40 88Q44 82 50 88Q56 82 60 88Q62 94 50 102Z" fill="#EE6C8A" stroke="#C94566" strokeWidth={2} strokeLinejoin="round" />
  </>),
  rainbow: (<>
    <Path d="M57 86L62 86L66 109L61 110Z" fill="#E5383B" /><Path d="M62 86L67 85.5L71.5 108L66 109Z" fill="#FFC247" /><Path d="M67 85.5L72 84.5L77 107L71.5 108Z" fill="#4FA3E0" />
    <Line d="M22 78.5Q50 96.5 78 78.5" c="#E5383B" w={5} /><Line d="M22 82.5Q50 101 78 82.5" c="#FFC247" w={4.5} /><Line d="M23 86.5Q50 105 77 86.5" c="#4FA3E0" w={4.5} />
  </>),
};

const SCENE: Partial<Record<Look['bg'], React.ReactNode>> = {
  night: STARS.map(([x, y, r]) => <Dot key={x} x={x} y={y} r={r} c="#FFE98F" />),
  meadow: (<>
    <Dot x={92} y={4} r={9} c="#FFE98F" />
    <Path d="M2 14Q2 7 9 8Q12 1 19 5Q27 5 26 14Z" fill="#FFFFFF" />
    <Path d="M-12 62Q14 44 44 64Q80 40 112 58V106H-12Z" fill="#8CCB8A" /><Path d="M-12 78Q20 66 50 80Q84 64 112 76V106H-12Z" fill="#63B06B" />
    {[[-1, 70, '#FFFFFF'], [6, 82, '#F58C9B'], [101, 70, '#F58C9B'], [95, 82, '#FFFFFF']].map(([x, y, c]) => <G key={`${x}`}><Dot x={Number(x)} y={Number(y)} r={3.4} c={`${c}`} /><Dot x={Number(x)} y={Number(y)} r={1.4} c="#FFC247" /></G>)}
  </>),
  sunset: (<>
    {[-75, -50, -25, 0, 25, 50, 75].map((a) => <Path key={a} d="M50 50L43 -40H57Z" fill="#FFE3A6" transform={`rotate(${a} 50 50)`} />)}
    <Path d="M-12 74Q50 58 112 74V106H-12Z" fill="#E98A6B" />
  </>),
  // One for the levels of the bear. What is special has to be at the edge: the head covers the middle.
  clouds: <>{[[16, 4, 1.1], [84, 0, 0.9], [102, 40, 0.8], [-2, 44, 0.9], [4, 84, 1], [98, 82, 1]].map(([x, y, k]) => <Path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M-17 7A7 7 0 0 1 -11 -5A10 10 0 0 1 8 -7A8 8 0 0 1 16 7Z" fill="#FFFFFF" />)}</>,
  bamboo: (<>
    {[-2, 12, 90, 103].map((x, i) => <G key={x}><Path d={`M${x} -16V106`} stroke={i % 3 ? '#6FAE4E' : '#8CC468'} strokeWidth={7} /><Line d={`M${x - 3.5} ${8 + i * 5}H${x + 3.5}M${x - 3.5} ${38 - i * 3}H${x + 3.5}M${x - 3.5} ${70 + i * 3}H${x + 3.5}`} c="#4B8236" w={1.8} /></G>)}
    <Path d="M14 2Q26 -8 36 -2Q26 4 14 2ZM14 6Q24 4 30 13Q20 14 14 6ZM88 -2Q76 -12 66 -6Q76 0 88 -2ZM88 4Q80 4 74 12Q84 13 88 4Z" fill="#4E9A52" />
  </>),
  sea: (<>
    <Dot x={18} y={2} r={9} c="#FFD34D" />
    <Path d="M-12 50Q-4 44 4 50T20 50T36 50T52 50T68 50T84 50T100 50T116 50V106H-12Z" fill="#4FA3E0" /><Path d="M-12 68Q-2 61 8 68T28 68T48 68T68 68T88 68T108 68V106H-12Z" fill="#2F7FC2" />
    <Path d="M92 44L92 16L106 44ZM89 44L89 24L80 44Z" fill="#FFFFFF" /><Path d="M78 47H110L104 56H84Z" fill="#E5383B" />
  </>),
  autumn: <>{[[10, 6, 20], [32, -7, 70], [70, -8, 130], [92, 8, 200], [102, 34, 250], [-2, 30, 300], [-1, 58, 40], [102, 62, 100], [8, 84, 160], [94, 88, 220]].map(([x, y, a], i) => <G key={a} transform={`translate(${x} ${y}) rotate(${a})`}><Path d="M0 -9Q7 -2 0 8Q-7 -2 0 -9Z" fill={['#E5582B', '#F28C28', '#C9342E'][i % 3]} /><Line d="M0 -4V12" c="#8F3A1E" w={1.2} /></G>)}</>,
  winter: (<>
    <Path d="M-12 62Q12 46 40 62Q78 42 112 58V106H-12Z" fill="#FFFFFF" />
    {[[2, 50], [97, 48]].map(([x, y]) => <Path key={x} d={`M${x} ${y - 30}L${x + 9} ${y - 14}H${x + 5}L${x + 12} ${y + 4}H${x - 12}L${x - 5} ${y - 14}H${x - 9}Z`} fill="#3F8068" />)}
    {[[14, 4], [30, -6], [48, -10], [70, -5], [86, 5], [20, 18], [80, 16], [102, 10], [-3, 12]].map(([x, y]) => <Dot key={x} x={x} y={y} r={2.2} c="#FFFFFF" />)}
  </>),
  lantern: <>{[[10, 8, 1], [90, 8, 1], [32, -5, 0.7], [68, -5, 0.7], [0, 50, 0.9], [101, 50, 0.9]].map(([x, y, k]) => <G key={x} transform={`translate(${x} ${y}) scale(${k})`}><Line d="M0 -40V-9M0 9V17" c="#FFC247" w={1.6} /><Ellipse cx={0} cy={0} rx={11} ry={9} fill="#F0503C" stroke="#FFC247" strokeWidth={1.4} /><Line d="M0 -8V8M-5 -7Q-8 0 -5 7M5 -7Q8 0 5 7" c="#FFC247" w={1} /></G>)}</>,
  blossom: (<>
    <Line d="M-14 30Q10 14 26 -4M4 17Q2 2 10 -8M114 34Q96 18 74 -2M97 19Q100 4 92 -8" c="#7A4B3A" w={4.5} />
    {[[-3, 24], [9, 9], [24, -3], [5, -2], [102, 26], [90, 10], [76, -3], [97, 0], [-1, 44], [104, 50]].map(([x, y]) => <G key={x} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <Ellipse key={a} cx={0} cy={-4.4} rx={3} ry={4} fill="#F7A9BF" transform={`rotate(${a})`} />)}<Dot x={0} y={0} r={1.7} c="#FFC247" /></G>)}
  </>),
  peaks: (<>
    <Path d="M-16 66L10 2L34 50L62 -8L92 46L106 20L120 66V106H-16Z" fill="#7C86B5" /><Path d="M10 2L2 21L9 17L13 22L19 20ZM62 -8L52 13L60 9L66 15L74 13ZM106 20L99 33L106 31L112 34Z" fill="#FFFFFF" />
    <Path d="M-12 78Q14 62 50 78Q84 62 112 76V106H-12Z" fill="#5A6698" />
  </>),
  aurora: (<>
    <Line d="M-12 26Q14 -12 44 4T112 -4" c="#5BE0A8" w={9} /><Line d="M-12 40Q12 6 46 16T112 10" c="#4FC3D9" w={6} /><Line d="M-12 12Q18 -22 48 -6T112 -16" c="#A98BEA" w={6} />
    {[[0, 58], [102, 40], [98, 66], [6, 74]].map(([x, y]) => <Dot key={x} x={x} y={y} r={1.6} c="#FFFFFF" />)}
  </>),
  galaxy: (<>
    {STARS.map(([x, y, r]) => <Dot key={x} x={x} y={y} r={r} c="#FFFFFF" />)}
    <Dot x={13} y={8} r={8} c="#F2A65A" /><Ellipse cx={13} cy={8} rx={15} ry={4} fill="none" stroke="#FFE3A6" strokeWidth={2.2} transform="rotate(-22 13 8)" />
    <Dot x={94} y={64} r={7} c="#4FC3D9" /><Path d={star(87, 4, 6)} fill="#FFD34D" /><Path d={star(3, 62, 4)} fill="#F7A9BF" />
  </>),
};

const Eye = ({ x, b }: { x: number; b: Kind }) => (b.whites
  ? <><Dot x={x} y={49} r={6.6} c="#FFFFFF" /><Dot x={x} y={49.4} r={4.6} c={INK} /><Dot x={x + 1.6} y={47.6} r={1.5} c="#FFFFFF" /></>
  : b.baby ? <><Dot x={x} y={51} r={6.6} c={INK} /><Dot x={x + 2} y={48.8} r={2} c="#FFFFFF" /></>
  : <Dot x={x} y={49} r={5.5} c={INK} />);

const FRAME_MIN = 40; // in smaller pictures the bear would be too small to see

/** A bear in a circle, with its frame inside `size`. Decoration only: the name is always beside it. */
export function Avatar({ look, size }: { look: Look; size: number }) {
  if (look.frame === 'none' || size < FRAME_MIN) return <Head look={look} size={size} />;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} aria-hidden>
      <Head look={look} size={(size * INNER) / 50} />
      <Svg style={{ position: 'absolute' }} width={size} height={size} viewBox="0 0 100 100"><Layers of={frameOf(look.frame)} /></Svg>
    </View>
  );
}

/** The same bear as one part of a larger drawing, for example the picture to share. x, y: the top left corner. */
export function AvatarArt({ look, x, y, size }: { look: Look; x: number; y: number; size: number }) {
  const id = `disc${useId().replace(/\W/g, '')}`, framed = look.frame !== 'none';
  const r = framed ? (size * INNER) / 100 : size / 2, c = size / 2;
  return (
    <G transform={`translate(${x} ${y})`}>
      <Defs><ClipPath id={id}><Circle cx={c} cy={c} r={r} /></ClipPath></Defs>
      <Circle cx={c} cy={c} r={r} fill={BG[look.bg]} />
      <G clipPath={`url(#${id})`}><G transform={`translate(${c - r} ${c - r}) scale(${(2 * r) / 118}) translate(9 15)`}><HeadArt look={look} /></G></G>
      {framed && <G transform={`scale(${size / 100})`}><Layers of={frameOf(look.frame)} /></G>}
    </G>
  );
}

const Head = ({ look, size }: { look: Look; size: number }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: BG[look.bg] }} aria-hidden>
    <Svg width={size} height={size} viewBox="-9 -15 118 118"><HeadArt look={look} /></Svg>
  </View>
);

function HeadArt({ look }: { look: Look }) {
  const b: Kind = { ...BEAR[look.bear], ...FUR[look.fur] }, shade = `fur${useId().replace(/\W/g, '')}`;
  if (look.fur === 'rainbow') b.f = `url(#${shade})`;
  const limb = b.dark ?? b.f, ear = b.baby ? 14 : 12.5;
  const place = `${look.hat === 'none' ? 'translate(-7 -11) scale(1.14)' : ''} ${b.baby ? 'translate(7 14) scale(0.86)' : ''}`.trim();
  return (<>
        {look.fur === 'rainbow' && <Defs><LinearGradient id={shade} x1="0" y1="0" x2="1" y2="1">{RAINBOW.map((c, i) => <Stop key={c} offset={i / (RAINBOW.length - 1)} stopColor={c} />)}</LinearGradient></Defs>}
        {SCENE[look.bg]}
        <G {...(place && { transform: place })}>
          <Path d="M50 80C78 80 92 94 95 116H5C8 94 22 80 50 80Z" fill={b.f === '#FFFFFF' && !b.dark ? b.m : limb} stroke={b.o} strokeWidth={2.5} />
          {(b.baby ? [21, 79] : [25, 75]).map((x) => <G key={x}><Circle cx={x} cy={29} r={ear} fill={limb} stroke={b.dark ?? b.o} strokeWidth={2.5} /><Dot x={x} y={29} r={ear * 0.52} c={b.e} /></G>)}
          <Path d="M50 19C73 19 87 34 87 54C87 75 72 86 50 86C28 86 13 75 13 54C13 34 27 19 50 19Z" fill={b.f} stroke={b.o} strokeWidth={2.5} />
          {b.dark && <><Ellipse cx={31} cy={50} rx={9.5} ry={11.5} fill={b.dark} transform="rotate(25 31 50)" /><Ellipse cx={69} cy={50} rx={9.5} ry={11.5} fill={b.dark} transform="rotate(-25 69 50)" /></>}
          {b.old ? <Path d="M27 66Q24 88 37 92Q42 100 50 99Q58 100 63 92Q76 88 73 66Q62 58 50 60Q38 58 27 66Z" fill="#FFFFFF" stroke="#D8CFC6" strokeWidth={2} />
            : <Ellipse cx={50} cy={68} rx={b.baby ? 16 : 19} ry={b.baby ? 12 : 14} fill={b.m} />}
          {b.baby && <><Ellipse cx={21} cy={63} rx={5.5} ry={3.8} fill="#F58E7D" fillOpacity={0.6} /><Ellipse cx={79} cy={63} rx={5.5} ry={3.8} fill="#F58E7D" fillOpacity={0.6} /><Line d="M50 19Q46 11 51 8M50 19Q54 13 58 13" c={b.o} w={3} /></>}
          <Ellipse cx={50} cy={b.baby ? 63 : 61} rx={b.baby ? 5.5 : 7} ry={b.baby ? 4 : 5} fill={INK} />
          <Eye x={32} b={b} />{look.eyes !== 'lens' && <Eye x={68} b={b} />}
          {b.old && <Line d="M22 38Q30 31 40 37M78 38Q70 31 60 37" c="#FFFFFF" w={6} />}
          <Line d="M50 66V70M42 71Q46 77 50 71Q54 77 58 71" c={INK} w={b.baby ? 3 : 3.5} />
          {EYES[look.eyes]}
          {HAT[look.hat]}
          {NECK[look.neck]}
        </G>
  </>);
}

const COLORS = ['#0c7a58', '#2f6fd6', '#c2410c', '#7c3aed', '#b45309'];
/** Another player: the bear, or the first letter of the name when their app does not send one yet. */
export function Face({ look, name, id, size }: { look?: string; name: string; id: string; size: number }) {
  if (isLook(look)) return <Avatar look={readLook(look)} size={size} />;
  const color = COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
  return <View style={[st.letter, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.45 }}>{[...name][0]}</Text></View>;
}
const st = StyleSheet.create({ letter: { alignItems: 'center', justifyContent: 'center' } });
