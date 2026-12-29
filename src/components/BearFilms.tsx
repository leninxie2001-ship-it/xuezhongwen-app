import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// Short stories for harder words, played by ActionPic.tsx. Every film is a function of time in ms, drawn on 200 x 200, without text.
// flow, wave, seg, bell and seeded come from rossark-motion-skill (MIT), templates/react-native/motion.ts.
type K = readonly (readonly [number, number])[];
function flow(t: number, k: K): number {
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
const seg = (t: number, a: number, b: number) => { const p = Math.min(1, Math.max(0, (t - a) / (b - a))); return p * p * (3 - 2 * p); };
const wave = (t: number, period: number, phase = 0) => Math.sin((t / period + phase) * Math.PI * 2);
const bell = (p: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
const seeded = (i: number, salt = 0) => { const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453; return x - Math.floor(x); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Eyelids: 0 open, 1 closed, for blinks at the given moments (close 110 ms, reopen 190 ms). */
const blink = (t: number, at: number[]) => at.reduce((m, a) => Math.max(m, t < a ? 0 : t < a + 110 ? (t - a) / 110 : t < a + 150 ? 1 : Math.max(0, 1 - (t - a - 150) / 190)), 0);

const INK = '#2B170A', WOOD = '#B87443', DARK = '#7A4321', RED = '#E5383B', GOLD = '#FFC247', BLUE = '#4FA3E0', GREEN = '#0C7A58';
const Line = ({ d, c = INK, w = 3.5, o }: { d: string; c?: string; w?: number; o?: number }) => <Path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;

type Fur = { f: string; o: string; m: string; e: string };
const SNOW: Fur = { f: '#FFFFFF', o: '#BCCFE0', m: '#E3EFF9', e: '#F6C1C4' };
const HONEY: Fur = { f: '#FFD58A', o: '#D9963A', m: '#FFF3DC', e: '#F9B8A6' };
/** a = angle of the upper arm away from the body, e = bend of the elbow, both in degrees. */
type Arm = { a: number; e: number; /** Stretch of the forearm. */ r?: number };
type Pose = {
  fur?: Fur; x: number; /** Where the feet are. */ y: number; s: number;
  lean?: number; sy?: number; lift?: number; yaw?: number; head?: number; nod?: number;
  armL: Arm; armR: Arm; /** Swing of the legs in degrees, and how far the feet are off the floor. */ legL?: number; legR?: number; upL?: number; upR?: number;
  lid?: number; happy?: boolean; /** Sad or worried eyebrows, 0 to 1. */ brow?: number; look?: [number, number]; mouth?: number; frown?: number; shadow?: boolean; hold?: React.ReactNode; legs?: boolean;
};
const rad = Math.PI / 180;
const armPath = (side: 1 | -1, { a, e, r = 1 }: Arm) => {
  const sx = 100 + side * 25, sy = 111, ex = sx + side * 21 * Math.sin(a * rad), ey = sy + 21 * Math.cos(a * rad);
  return { d: `M${sx} ${sy}L${ex} ${ey}L${ex + side * 21 * r * Math.sin((a + e) * rad)} ${ey + 21 * r * Math.cos((a + e) * rad)}`, hx: ex + side * 21 * r * Math.sin((a + e) * rad), hy: ey + 21 * r * Math.cos((a + e) * rad) };
};
function Bear(p: Pose) {
  const { fur = SNOW, sy = 1, lean = 0, lift = 0, yaw = 0, head = 0, nod = 0, lid = 0, brow = 0, look = [0, 0], mouth = 0, frown = 0, legL = 0, legR = 0, upL = 0, upR = 0 } = p;
  const limb = (d: string) => <><Line d={d} c={fur.o} w={19} /><Line d={d} c={fur.f} w={14.5} /></>; // not a component: a new one per frame would be mounted again each time
  const leg = (hx: number, a: number, up: number) => `M${hx} 150L${hx + 14 * Math.sin(a * rad) + 3 * Math.sign(yaw) * (up / 10)} ${150 + 14 * Math.cos(a * rad) - up * 0.2}L${hx + 27 * Math.sin(a * rad)} ${150 + 27 * Math.cos(a * rad) - up}`;
  const L = armPath(-1, p.armL), R = armPath(1, p.armR), eye = 10 * yaw, nose = 13 * yaw;
  return (<>
    {p.shadow !== false && <Ellipse cx={p.x} cy={p.y + 1} rx={42 * p.s * (1 - lift / 120)} ry={4.5 * p.s} fill={INK} opacity={0.13} />}
    <G transform={`translate(${p.x} ${p.y - lift}) scale(${p.s * (1 / sy ** 0.6)} ${p.s * sy}) translate(-100 -185)`}>
      {p.legs !== false && <>{limb(leg(87, legL, upL))}{limb(leg(113, legR, upR))}</>}
      <G transform={`rotate(${lean} 100 158)`}>
        <Ellipse cx={100} cy={125} rx={31} ry={35} fill={fur.f} stroke={fur.o} strokeWidth={2.4} />
        <Ellipse cx={100 + 7 * yaw} cy={130} rx={18 - 3 * Math.abs(yaw)} ry={21} fill={fur.m} />
        <G transform={`translate(100 ${68 + nod}) rotate(${head} 0 28) scale(0.95) translate(-50 -54)`}>
          {[25, 75].map((x) => <G key={x}><Circle cx={x - 8 * yaw} cy={29} r={12.5} fill={fur.f} stroke={fur.o} strokeWidth={2.5} /><Circle cx={x - 8 * yaw} cy={29} r={6.5} fill={fur.e} /></G>)}
          <Path d="M50 19C73 19 87 34 87 54C87 75 72 86 50 86C28 86 13 75 13 54C13 34 27 19 50 19Z" fill={fur.f} stroke={fur.o} strokeWidth={2.5} />
          <Ellipse cx={50 + nose * 0.9} cy={68} rx={19 - 2 * Math.abs(yaw)} ry={14} fill={fur.m} />
          <Ellipse cx={50 + nose} cy={61} rx={7} ry={5} fill={INK} />
          {[32, 68].map((x) => { const ex = x + eye + look[0]; return p.happy
            ? <Line key={x} d={`M${x + eye - 6} 51Q${x + eye} 43 ${x + eye + 6} 51`} w={4.2} />
            : lid > 0.85 ? <Line key={x} d={`M${x + eye - 6} 50Q${x + eye} 54 ${x + eye + 6} 50`} w={4} />
            : <G key={x}><Ellipse cx={ex} cy={49 + look[1]} rx={5.7} ry={6 * (1 - lid)} fill={INK} />{lid < 0.4 && <Circle cx={ex + 1.8} cy={46.8 + look[1]} r={1.8} fill="#FFFFFF" />}</G>; })}
          {brow > 0.05 && <Line d={`M${25 + eye} ${40 - 1 * brow}L${36 + eye} ${40 - 6 * brow}M${75 + eye} ${40 - 1 * brow}L${64 + eye} ${40 - 6 * brow}`} o={Math.min(1, brow * 2)} />}
          <G transform={`translate(${nose * 0.95} 0)`}>
            {mouth > 0.08 ? <><Ellipse cx={50} cy={73} rx={6.5} ry={1.5 + 6 * mouth} fill={INK} /><Ellipse cx={50} cy={73 + 3.6 * mouth} rx={4} ry={2.4 * mouth} fill="#F58E7D" /></>
              : frown > 0.5 ? <Line d="M42 77Q50 70 58 77" /> : <Line d="M50 66V70M42 71Q46 77 50 71Q54 77 58 71" />}
          </G>
        </G>
        {limb(L.d)}{limb(R.d)}
        {p.hold && <G transform={`translate(${R.hx} ${R.hy})`}>{p.hold}</G>}
      </G>
    </G>
  </>);
}
const Drop = ({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`} opacity={o}><Path d="M0 -8Q6 1 0 5Q-6 1 0 -8Z" fill={BLUE} /></G>;
/** The story starts and ends in the background colour, so the loop has no jump. */
const Fade = ({ t, len, c }: { t: number; len: number; c: string }) => { const o = Math.max(1 - seg(t, 0, 220), seg(t, len - 260, len)); return o > 0.01 ? <Rect x={0} y={0} width={200} height={200} fill={c} opacity={o} /> : null; };

export type Film = { bg: string; ms: number; /** The moment shown when the phone asks for less motion. */ still: number; draw: (t: number) => React.ReactNode };

// 犹豫: two shops. To the left, to the right, back again, and still no choice.
const Noodles = () => <><Path d="M-15 0H15Q14 14 6 15H-6Q-14 14 -15 0Z" fill={RED} /><Line d="M-9 -1Q-7 -6 -3 -2Q0 -7 4 -2Q8 -6 10 -1" c={GOLD} w={3.4} /><Line d="M2 -4L15 -15M6 -3L18 -12" c={DARK} w={2.4} /></>;
const Cone = () => <><Path d="M-8 2H8L0 19Z" fill="#E9BE6E" stroke="#B98533" strokeWidth={1.6} strokeLinejoin="round" /><Circle cx={-5} cy={-2} r={7} fill="#F7B9C4" /><Circle cx={5} cy={-2} r={7} fill="#9ED8BF" /><Circle cx={0} cy={-10} r={7} fill="#FFF3DC" /></>;
const Shop = ({ x, c, children }: { x: number; c: string; children: React.ReactNode }) => (<G transform={`translate(${x} 0)`}>
  <Rect x={-36} y={62} width={72} height={92} fill="#FFF3DC" stroke={DARK} strokeWidth={2.4} />
  <Rect x={-27} y={100} width={26} height={54} rx={3} fill={WOOD} /><Circle cx={-6} cy={128} r={2} fill={GOLD} /><Rect x={5} y={100} width={24} height={28} rx={3} fill="#CFE6F7" stroke={DARK} strokeWidth={2} />
  {[0, 1, 2, 3, 4].map((i) => <Path key={i} d={`M${-40 + 16 * i} 76H${-24 + 16 * i}V90Q${-32 + 16 * i} 99 ${-40 + 16 * i} 90Z`} fill={i % 2 ? '#FFFFFF' : c} />)}
  <Circle cx={0} cy={44} r={27} fill="#FFFFFF" stroke={c} strokeWidth={4} /><G transform="translate(0 42)">{children}</G>
</G>);
const hesitate: Film = { bg: '#CFE6F7', ms: 6800, still: 5400, draw: (t) => {
  const X: K = [[0, 100], [500, 100], [1350, 66], [2100, 66], [3300, 134], [4050, 134], [4800, 100], [6800, 100]];
  const x = flow(t, X), v = flow(t + 60, X) - flow(t - 60, X), go = Math.min(1, Math.abs(v) / 5), step = (t / 420) % 1;
  const yaw = flow(t, [[0, 0], [350, 0], [650, -0.85], [1900, -0.8], [2250, 0.85], [3850, 0.8], [4200, -0.8], [4750, -0.6], [5150, 0.75], [5600, -0.7], [6050, 0.6], [6500, 0], [6800, 0]]);
  const think = seg(t, 1250, 1500) - seg(t, 1950, 2150) + seg(t, 3200, 3450) - seg(t, 3900, 4100) + seg(t, 4650, 4950);
  const s = 0.62, lean = 5 * Math.sign(v) * go + 1.2 * wave(t, 3400), sw = wave(t, 840);
  const who = Math.max(seg(t, 4750, 5000) - seg(t, 6450, 6650), 0);
  return (<>
    <Rect x={0} y={150} width={200} height={50} fill="#E9DCC8" /><Rect x={0} y={150} width={200} height={5} fill="#D5C3A6" />
    <Shop x={40} c={RED}><Noodles /></Shop><Shop x={160} c="#EE6C8A"><Cone /></Shop>
    <Bear x={x} y={188} s={s} lean={lean} sy={1 + 0.012 * wave(t, 2270)} lift={go * 3 * Math.abs(sw)} yaw={yaw} head={0.5 * -lean + 5 * yaw * think + 1.5 * wave(t, 3400, 0.2)}
      legL={26 * go * sw} legR={-26 * go * sw} upL={go * 7 * Math.max(0, wave(t, 840, 0.25))} upR={go * 7 * Math.max(0, wave(t, 840, 0.75))}
      armL={{ a: 22 + 22 * go * -sw + 3 * wave(t, 3400, 0.1), e: 12 }} armR={{ a: mix(22 + 22 * go * sw, 38, think), e: mix(12, -174 + 5 * wave(t, 700), think), r: 1 + 0.75 * think }}
      lid={blink(t, [380, 1980, 3900, 5050, 6000])} brow={think} look={[2.5 * yaw, 0]} frown={think} />
    {[0, 1, 2].map((i) => <Circle key={i} cx={x + 27 + 5 * i} cy={102 - 8 * i} r={1.8 + 1.1 * i} fill="#FFFFFF" opacity={who} />)}
    <G opacity={who} transform={`translate(${x} ${60 + 1.5 * wave(t, 1700)})`}><Path d="M-36 0A17 17 0 0 1 -12 -18A19 19 0 0 1 16 -17A17 17 0 0 1 37 2A15 15 0 0 1 20 20H-22A15 15 0 0 1 -36 0Z" fill="#FFFFFF" stroke={INK} strokeWidth={2.4} />
      <G transform={`translate(-17 -1) scale(${0.72 + 0.13 * -yaw})`}><Noodles /></G><G transform={`translate(18 -1) scale(${0.72 + 0.13 * yaw})`}><Cone /></G></G>
    <Fade t={t} len={6800} c="#CFE6F7" />
  </>);
} };

// 后悔: eats the whole cake, then sees whose it was.
const regret: Film = { bg: '#FFE3A6', ms: 7600, still: 6000, draw: (t) => {
  const bites = [1150, 1850, 2550], eaten = bites.reduce((n, b) => n + seg(t, b, b + 90), 0) / 3; // how much of the cake is gone
  const reach = bites.reduce((m, b) => Math.max(m, seg(t, b - 330, b) - seg(t, b + 60, b + 330)), 0);
  const chew = bites.some((b) => t > b + 60 && t < b + 520) ? 0.35 + 0.35 * wave(t, 230) : 0;
  const full = seg(t, 2950, 3200) - seg(t, 3750, 3900), see = seg(t, 3850, 4050), sorry = seg(t, 4950, 5350);
  const cub = flow(t, [[0, 236], [3900, 236], [4700, 166], [7600, 166]]), cg = t > 3900 && t < 4700 ? 1 : 0, cry = seg(t, 5000, 5300);
  const jump = bell((t - 3950) / 330), shake = sorry * 7 * wave(t, 620);
  const w = 46 * (1 - eaten);
  return (<>
    <Rect x={0} y={0} width={200} height={200} fill="#FFE3A6" /><Rect x={14} y={22} width={34} height={40} rx={4} fill="#8FD0F5" stroke="#FFFFFF" strokeWidth={4} /><Rect x={0} y={174} width={200} height={26} fill="#E9C27A" />
    <Bear x={68} y={186 - 6} s={0.86} shadow={false} legs={false} lift={5 * jump} lean={5 * reach - 3 * full - 4 * sorry} sy={1 + 0.013 * wave(t, 2530) + 0.05 * jump - 0.04 * sorry}
      yaw={flow(t, [[0, 0.5], [2900, 0.45], [3300, 0], [3850, 0.1], [4100, 0.75], [5000, 0.8], [5300, 0], [6700, 0.1], [7100, 0.6], [7600, 0.6]])} head={-2 * reach + shake + 2 * wave(t, 3800)} nod={3 * reach + 5 * sorry}
      happy={t > 200 && t < 3700 && (chew > 0 || full > 0.4)} lid={Math.max(blink(t, [500, 3900, 4600]), sorry * (t < 6650 ? 1 : 1 - seg(t, 6650, 6850)))} look={[3 * see * (1 - sorry), 0]}
      brow={Math.max(see * 0.6, sorry)} mouth={Math.max(chew, reach * 0.8, see * (1 - sorry) * 0.7)} frown={sorry}
      armL={{ a: mix(mix(20, 48, full), 118, sorry) + 3 * wave(t, 2530, 0.3), e: mix(mix(10, -110, full), 78, sorry) }}
      armR={{ a: mix(mix(mix(30, 34, reach), 48, full), 116, sorry) + 3 * wave(t, 1900), e: mix(mix(mix(28, 118, reach), -112, full), 80, sorry) }} />
    <Path d="M92 34Q86 26 92 20M104 30Q104 22 112 20" fill="none" stroke={RED} strokeWidth={3.4} strokeLinecap="round" opacity={bell((t - 3950) / 700)} />
    <Drop x={112} y={62 + 26 * ((t / 900) % 1)} o={sorry * bell((t / 900) % 1)} /><Drop x={24} y={62 + 26 * ((t / 900 + 0.5) % 1)} o={sorry * bell((t / 900 + 0.5) % 1)} />
    {cub < 230 && <Bear fur={HONEY} x={cub} y={186} s={0.56} lift={cg * 5 * Math.abs(wave(t, 560))} yaw={mix(-0.7, -0.45, cry)} lean={-3 * cg} head={3 * wave(t, 2400) + 4 * cry} nod={5 * cry}
      legL={cg * 24 * wave(t, 560)} legR={-cg * 24 * wave(t, 560)} lid={blink(t, [4800, 6100])} brow={cry} frown={cry} mouth={t < 4750 ? 0.4 : cry * (0.3 + 0.2 * wave(t, 520))} look={[-2, 3 * seg(t, 4600, 4800)]}
      armL={{ a: mix(60, 24, cry) + 4 * wave(t, 1300), e: mix(80, -150, cry) }} armR={{ a: 26, e: 14 }} />}
    {cry > 0.1 && [0, 0.5].map((q) => { const p = (t / 760 + q) % 1; return <Drop key={q} x={cub - 9 + (q ? 13 : -6) } y={122 + 26 * p} s={0.7} o={bell(p)} />; })}
    <Rect x={0} y={150} width={134} height={12} rx={4} fill="#D59A67" /><Rect x={6} y={162} width={120} height={40} fill={WOOD} />
    <Ellipse cx={100} cy={149} rx={31} ry={5} fill="#FFFFFF" stroke="#C9BFB4" strokeWidth={1.8} />
    {eaten < 0.97 && <G><Path d={`M${123 - w} 146V${118}Q${123 - w / 2} 112 123 118V146Z`} fill="#F6DDBB" stroke={WOOD} strokeWidth={2} strokeLinejoin="round" /><Path d={`M${123 - w} 132H123`} stroke="#EE6C8A" strokeWidth={5} /><Path d={`M${123 - w} 118Q${123 - w / 2} 112 123 118V125Q${123 - w / 4} 121 ${123 - w / 2} 126Q${123 - w * 0.75} 122 ${123 - w} 126Z`} fill="#FFFFFF" stroke="#E8C6BA" strokeWidth={1.4} /><Circle cx={116} cy={111} r={5.5} fill={RED} /></G>}
    {eaten > 0.3 && [0, 1, 2, 3, 4].map((i) => <Circle key={i} cx={82 + 34 * seeded(i)} cy={147 + 3 * seeded(i, 2)} r={1.7} fill={WOOD} />)}
    <G transform={`translate(116 146) rotate(${mix(-78, 0, seg(t, 3450, 3800)) + 5 * bell((t - 3780) / 400)}) scale(${mix(0.6, 1, seg(t, 3450, 3800))})`} opacity={seg(t, 3400, 3480)}>
      <Line d="M0 0V-14" c={DARK} w={2.4} /><Rect x={-15} y={-42} width={30} height={29} rx={4} fill="#FFFFFF" stroke={DARK} strokeWidth={2} />
      <Circle cx={-7} cy={-34} r={3.4} fill={HONEY.f} stroke={HONEY.o} strokeWidth={1.2} /><Circle cx={7} cy={-34} r={3.4} fill={HONEY.f} stroke={HONEY.o} strokeWidth={1.2} /><Circle cx={0} cy={-27} r={9.5} fill={HONEY.f} stroke={HONEY.o} strokeWidth={1.4} /><Circle cx={-3.6} cy={-28} r={1.3} fill={INK} /><Circle cx={3.6} cy={-28} r={1.3} fill={INK} /><Ellipse cx={0} cy={-24.5} rx={2} ry={1.4} fill={INK} />
    </G>
    <Fade t={t} len={7600} c="#FFE3A6" />
  </>);
} };

// 告别: the train takes a friend away.
const farewell: Film = { bg: '#FBD3CF', ms: 7000, still: 3000, draw: (t) => {
  const s = Math.max(0, t - 1500) / 1000, go = 9 * s * s + 1.5 * s * s * s, spin = (go / 9) / rad; // the train starts slowly
  const bye = 1 - seg(t, 5000, 5700), far = seg(t, 2300, 4300), wv = 14 * wave(t, 640) * bye;
  const lean = 3 * far * bye + 1.2 * wave(t, 3500), car = (x: number, c: string, kid?: boolean) => (<G key={x} transform={`translate(${x + go} ${0.7 * wave(t, 260, x)})`}>
    <Rect x={-62} y={58} width={122} height={78} rx={9} fill={c} /><Rect x={-62} y={116} width={122} height={7} fill="#FFF3DC" />
    {[-32, 28].map((w) => <Rect key={w} x={w - 21} y={70} width={42} height={36} rx={6} fill="#E4F4FE" stroke="#FFFFFF" strokeWidth={3} />)}
    {kid && <><G transform="translate(-32 0)"><Bear fur={HONEY} x={0} y={146} s={0.48} shadow={false} legs={false} yaw={flow(t, [[0, 0], [1600, 0], [3200, -0.6], [7000, -0.6]])} head={4 * wave(t, 1600)} mouth={0.35} happy={t < 1700} brow={seg(t, 1700, 2100)} lid={blink(t, [2500, 3700])} armL={{ a: 20, e: 0 }} armR={{ a: 62, e: 116 + 16 * wave(t, 560, 0.2), r: 1.7 }} /></G>
      <Path d="M-62 107H-4V136H-62Z" fill={c} /><Rect x={-62} y={116} width={60} height={7} fill="#FFF3DC" /></>}
    {[-40, -16, 16, 40].map((w) => <G key={w} transform={`translate(${w} 139) rotate(${spin})`}><Circle cx={0} cy={0} r={9} fill="#3A3338" /><Circle cx={0} cy={0} r={4} fill="#D5DBE3" /><Line d="M0 -7V7" c="#8F99A8" w={1.6} /></G>)}
  </G>);
  const tear = (t - 4300) / 900;
  return (<>
    <Circle cx={150} cy={40} r={15} fill="#F9A26C" /><Path d="M0 96Q40 62 84 92Q130 58 200 90V150H0Z" fill="#E9A9A6" />
    <Rect x={0} y={146} width={200} height={5} fill="#5F6876" />
    {car(6, GREEN)}{car(132, GREEN, true)}{car(258, GREEN)}
    <Rect x={0} y={152} width={200} height={48} fill="#D9CBB8" /><Rect x={0} y={152} width={200} height={6} fill={GOLD} />
    <G transform="translate(166 0)"><Rect x={14} y={40} width={5} height={118} fill={DARK} /><Circle cx={16.5} cy={36} r={13} fill="#FFFFFF" stroke={DARK} strokeWidth={3.4} /><Line d="M16.5 28V36L22 39" w={2.4} /></G>
    <Bear x={mix(46, 62, seg(t, 2300, 3700))} y={193} s={0.66} lean={lean} sy={(1 + 0.013 * wave(t, 2330)) * (1 - 0.03 * (1 - bye))}
      yaw={flow(t, [[0, 0.35], [1700, 0.4], [2800, 0.7], [4000, 0.85], [5200, 0.85], [6000, 0.4], [7000, 0.4]])} head={-0.45 * lean + 2 * wave(t, 3500, 0.2) + 6 * (1 - bye)} nod={6 * (1 - bye)}
      legL={far * bye * -4} legR={far * bye * 5} upL={0} lid={Math.max(blink(t, [900, 2600, 3900]), t > 5600 ? seg(t, 5600, 5800) - seg(t, 6300, 6500) : 0)} happy={t < 1500} brow={seg(t, 1500, 2200)} mouth={bye * (0.3 + 0.2 * wave(t, 900))} frown={1 - bye}
      armL={{ a: 20 + 3 * wave(t, 2700, 0.4), e: 10 + 4 * wave(t, 2100) }} armR={{ a: mix(16, 74, bye) + wv * 0.25, e: mix(8, 98, bye) + wv, r: 1 + 0.45 * bye }} />
    {tear > 0 && tear < 2.6 && <Drop x={62 + 20} y={122 + 22 * (tear % 1)} s={0.75} o={bell(tear % 1)} />}
    <Fade t={t} len={7000} c="#FBD3CF" />
  </>);
} };

// 逃跑: a paw in the honey, and then the bees.
const flee: Film = { bg: '#CDEBDD', ms: 6400, still: 4600, draw: (t) => {
  const run = seg(t, 1900, 2250), cam = 0.15 * Math.max(0, t - 1950) * seg(t, 1950, 2700), st = 380, c = wave(t, st), hop = bell((t - 1600) / 330);
  const dip = seg(t, 250, 550) - seg(t, 800, 1050), lick = seg(t, 900, 1100) - seg(t, 1450, 1600);
  const back = seg(t, 3300, 3550) - seg(t, 4200, 4450); // a look behind
  const x = flow(t, [[0, 94], [1900, 94], [2900, 124], [4300, 114], [5500, 130], [6400, 138]]), hiveX = 40 - cam;
  const bee = (i: number) => {
    const out = seg(t, 1250 + 110 * i, 1800 + 110 * i), tx = x - 66 + 34 * seeded(i) - 16 * (i % 2), ty = 62 + 58 * seeded(i, 3);
    return { x: mix(hiveX + 8, tx, out) + 5 * wave(t, 700, seeded(i, 1)), y: mix(74, ty, out) + 5 * wave(t, 460, seeded(i, 2)), o: Math.min(1, out * 6) };
  };
  return (<>
    <Circle cx={168} cy={34} r={14} fill={GOLD} />
    {[0, 1].map((i) => <Path key={i} d={`M${((i * 230 - cam * 0.25 + 460) % 460) - 150} 158q50 -62 110 0Z`} fill="#A9D9C0" />)}
    <Rect x={0} y={156} width={200} height={44} fill="#8CCFA6" />
    {[0, 1, 2, 3, 4].map((i) => { const gx = ((i * 62 - cam + 6200) % 310) - 30; return <G key={i}><Line d={`M${gx} 178l-4 -8M${gx} 178v-10M${gx} 178l4 -8`} c="#5DB58A" w={2.6} /></G>; })}
    {[1, 2].map((i) => { const gx = 60 + 190 * i - cam; return gx > -40 && gx < 240 ? <G key={i}><Rect x={gx - 5} y={104} width={10} height={56} fill={DARK} /><Circle cx={gx} cy={88} r={28} fill="#5DB58A" /></G> : null; })}
    {hiveX > -70 && <G transform={`translate(${hiveX} 0)`}><Rect x={-22} y={40} width={18} height={124} fill={DARK} /><Circle cx={-24} cy={26} r={40} fill="#5DB58A" /><Circle cx={12} cy={20} r={26} fill="#5DB58A" /><Line d="M-8 52H18" c={DARK} w={6} />
      <G transform={`rotate(${2 * wave(t, 1900) + 5 * hop * wave(t, 130)} 12 54)`}><Path d="M12 54Q28 58 28 76Q28 96 12 98Q-4 96 -4 76Q-4 58 12 54Z" fill={GOLD} stroke="#B9851B" strokeWidth={2.4} /><Line d="M0 66H24M-3 77H27M0 88H24" c="#B9851B" w={2} /><Circle cx={14} cy={82} r={5} fill={INK} /></G></G>}
    {run > 0.5 && [0, 1, 2].map((i) => { const p = (t / 420 + i / 3) % 1; return <Circle key={i} cx={x - 22 - 26 * p} cy={186 - 8 * p} r={2.5 + 4 * p} fill="#FFFFFF" opacity={(1 - p) * 0.8} />; })}
    <Bear x={x} y={190} s={0.72} lift={12 * hop + run * 7 * Math.abs(wave(t, st, 0.12))} sy={1 + 0.07 * hop + 0.012 * wave(t, 2100) + run * 0.03 * wave(t, st / 2)}
      lean={-9 * dip + 13 * run} yaw={mix(mix(-0.75, -0.2, lick), 0.9, run) * (1 - back) - 0.75 * back} head={-0.45 * 13 * run + 3 * wave(t, st, 0.3) * run + 2 * wave(t, 2900)}
      legL={46 * run * c} legR={-46 * run * c} upL={run * 11 * Math.max(0, wave(t, st, 0.3))} upR={run * 11 * Math.max(0, wave(t, st, 0.8))}
      lid={blink(t, [120, 3280, 4180])} happy={lick > 0.4} brow={seg(t, 1600, 1700)} mouth={Math.max(lick * (0.35 + 0.3 * wave(t, 240)), seg(t, 1580, 1680) * (0.65 + 0.2 * wave(t, 300)))} look={[-1.5 * back, 0]}
      armL={{ a: mix(mix(24, 122, dip), 40 + 36 * -c, run), e: mix(mix(mix(10, 8, dip), -150, lick), 62, run) }} armR={{ a: mix(36, 44 + 12 * c, run) + 20 * hop, e: mix(48, 66, run) }}
      hold={<G transform={`rotate(${-13 * run})`}><Path d="M-13 -12H13Q17 0 13 14H-13Q-17 0 -13 -12Z" fill="#E08A2B" stroke={DARK} strokeWidth={2.4} /><Path d="M-13 -12Q-6 -2 -2 -8Q3 2 7 -7Q10 -4 13 -12Z" fill={GOLD} /><Rect x={-14} y={-17} width={28} height={6} rx={2} fill="#F6DDBB" stroke={DARK} strokeWidth={1.8} /></G>} />
    {run > 0.5 && [0, 0.5].map((q) => { const p = (t / 520 + q) % 1; return <Drop key={q} x={x - 24 - 16 * p} y={84 - 12 * bell(p) + 12 * p} s={0.75} o={bell(p)} />; })}
    {[0, 1, 2, 3, 4, 5, 6].map((i) => { const b = bee(i); return b.o < 0.02 ? null : <G key={i} opacity={b.o} transform={`translate(${b.x} ${b.y}) rotate(${8 + 8 * wave(t, 600, i / 7)})`}>
      <Ellipse cx={-2} cy={-7} rx={4} ry={6 - 2.5 * Math.abs(wave(t, 110, i / 7))} fill="#FFFFFF" stroke="#9CC9EC" strokeWidth={1.2} /><Ellipse cx={3} cy={-7} rx={4} ry={6 - 2.5 * Math.abs(wave(t, 110, 0.2 + i / 7))} fill="#FFFFFF" stroke="#9CC9EC" strokeWidth={1.2} />
      <Ellipse cx={0} cy={0} rx={9} ry={6.5} fill={GOLD} stroke={INK} strokeWidth={1.8} /><Line d="M-2.5 -5.5V5.5M2 -5.8V5.8" w={2.4} /><Circle cx={6} cy={-1} r={1.3} fill={INK} /><Line d="M4 -4L8 -3" w={1.4} /><Line d="M-9 0H-12" w={2} /></G>; })}
    <Fade t={t} len={6400} c="#CDEBDD" />
  </>);
} };

export const FILMS = { hesitate, regret, farewell, flee } satisfies Record<string, Film>;
