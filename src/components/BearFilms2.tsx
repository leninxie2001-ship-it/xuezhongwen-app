import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { Cone } from './BearFilms';
import { Bear, bell, blink, BLUE, DARK, Drop, Fade, Film, flow, Fur, GOLD, GREEN, HONEY, INK, K, Line, mix, RED, seg, SNOW, wave, WOOD } from './filmKit';

// The second set of bear films, see BearFilms.tsx.

export const SAKURA: Fur = { f: '#F7B9C4', o: '#C9728A', m: '#FFEFF1', e: '#FFDCE2' };
export const MINT: Fur = { f: '#9ED8BF', o: '#4E9A7C', m: '#EAF8F1', e: '#D2F0E3' };
export const BROWN: Fur = { f: '#C98A58', o: '#7A4321', m: '#F6DDBB', e: '#EBB58A' };

/** Legs of a walk: `k` from 0 (standing) to 1. */
export const walk = (t: number, k: number, period = 560) => ({
  legL: 26 * k * wave(t, period), legR: -26 * k * wave(t, period), upL: 7 * k * Math.max(0, wave(t, period, 0.25)), upR: 7 * k * Math.max(0, wave(t, period, 0.75)), lift: 2.5 * k * Math.abs(wave(t, period)),
});
const Floor = ({ y = 156, c, edge }: { y?: number; c: string; edge?: string }) => <><Rect x={0} y={y} width={200} height={200 - y} fill={c} />{edge && <Rect x={0} y={y} width={200} height={4} fill={edge} />}</>;
export const Tree = ({ x, y = 158, s = 1, c = '#5DB58A' }: { x: number; y?: number; s?: number; c?: string }) => <G transform={`translate(${x} ${y}) scale(${s})`}><Rect x={-6} y={-46} width={12} height={48} fill={DARK} /><Path d="M0 -118L30 -66H16L38 -30H-38L-16 -66H-30Z" fill={c} strokeLinejoin="round" /></G>;
const Heart = ({ x, y, s, o = 1 }: { x: number; y: number; s: number; o?: number }) => <Path transform={`translate(${x} ${y}) scale(${s})`} opacity={o} d="M0 9Q-13 -1 -9 -8Q-4 -13 0 -6Q4 -13 9 -8Q13 -1 0 9Z" fill="#EE4F6B" />;
export const Ask = ({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`} opacity={o}><Line d="M-9 -9Q-9 -19 0 -19Q9 -19 9 -10Q9 -4 0 0V6" c={RED} w={5} /><Circle cx={0} cy={15} r={3.4} fill={RED} /></G>;
/** The sign of anger, next to a head. */
const Cross = ({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`} opacity={o}><Line d="M-9 -3Q-3 -3 -3 -9M3 -9Q3 -3 9 -3M9 3Q3 3 3 9M-3 9Q-3 3 -9 3" c={RED} w={3.2} /></G>;

// 误会: a broken vase and a little bear beside it. But it was the cat.
const Cat = ({ x, y, t }: { x: number; y: number; t: number }) => (<G transform={`translate(${x} ${y})`}>
  <Line d={`M16 -4Q30 -8 ${27 + 3 * wave(t, 900)} ${-26 + 2 * wave(t, 700)}`} c="#F28C28" w={6} />
  <Ellipse cx={2} cy={-9} rx={17} ry={11} fill="#F28C28" /><Path d="M-24 -21L-23 -36L-14 -30H-6L2 -36L3 -21Q2 -9 -10 -9Q-23 -9 -24 -21Z" fill="#F28C28" stroke="#C96A12" strokeWidth={1.6} strokeLinejoin="round" />
  <Circle cx={-16} cy={-22} r={2.2} fill={INK} /><Circle cx={-5} cy={-22} r={2.2} fill={INK} /><Line d="M-13 -16Q-10.5 -13 -10.5 -17Q-10.5 -13 -8 -16" w={1.6} /><Line d="M-26 -18H-20M0 -18H6" w={1.2} />
  <Line d="M-10 -31V-38" c={GREEN} w={2.4} /><Circle cx={-10} cy={-42} r={6} fill="#EE6C8A" /><Circle cx={-10} cy={-42} r={2.4} fill={GOLD} />
</G>);
const mistake: Film = { bg: '#E3D9F5', ms: 7600, still: 5900, draw: (t) => {
  const come = seg(t, 300, 1200), mad = seg(t, 1450, 1700) - seg(t, 4300, 4500), cat = seg(t, 3500, 4300), oops = seg(t, 4650, 4950), sorry = seg(t, 5500, 5900);
  const no = seg(t, 1900, 2100) - seg(t, 3400, 3600), wk = bell((t - 300) / 900);
  return (<>
    <Floor c="#D9C7A8" edge="#C2AC86" y={150} /><Rect x={146} y={96} width={46} height={6} rx={2} fill={WOOD} /><Rect x={151} y={102} width={5} height={60} fill={DARK} /><Rect x={183} y={102} width={5} height={60} fill={DARK} />
    <Bear x={mix(-34, 52, come)} y={186} s={0.68} {...walk(t, wk)} lean={5 * wk + 7 * mad} yaw={flow(t, [[0, 0.8], [3900, 0.8], [4600, 0.95], [5300, 0.7], [7600, 0.6]])} head={3 * mad * wave(t, 620) - 5 * sorry} nod={3 * sorry}
      sy={1 + 0.012 * wave(t, 2300)} lid={blink(t, [1300, 4400, 5200, 6500])} brow={sorry > 0 || oops > 0 ? 0.8 * oops : -mad} blush={oops} mouth={mad * (0.45 + 0.4 * wave(t, 260)) + bell((t - 4500) / 700) * 0.8} frown={mad}
      armL={{ a: mix(mix(18, 34, mad), 24, oops) + 2 * wave(t, 2100), e: mix(-95 * mad, 0, oops) }} armR={{ a: mix(mix(16, 82 + 5 * wave(t, 260), mad), 100, sorry), e: mix(mix(8, 4, mad), 118 + 7 * wave(t, 420), sorry), r: 1 + 0.5 * sorry }} />
    <Cross x={82} y={70 + 1.5 * wave(t, 400)} o={mad} s={1 + 0.1 * wave(t, 400)} /><Drop x={88} y={76 + 14 * seg(t, 4800, 6200)} o={oops * (1 - seg(t, 6000, 6300))} s={1.1} />
    <G transform="translate(110 0)"><Ellipse cx={0} cy={188} rx={32} ry={3.5} fill="#9CC9EC" opacity={0.8} /><Path d="M-10 188Q-24 180 -20 164L-13 170L-7 160L0 169L7 162L12 171L19 165Q23 180 9 188Z" fill={BLUE} stroke="#2F6FD6" strokeWidth={1.8} strokeLinejoin="round" /><Path d="M-18 178Q0 183 19 178" fill="none" stroke="#FFFFFF" strokeWidth={3} /><G transform="translate(-31 182) rotate(-68)"><Path d="M-9 -7H9L6 -2L7 8L1 4L-3 9L-7 5L-6 -2Z" fill={BLUE} stroke="#2F6FD6" strokeWidth={1.6} strokeLinejoin="round" /></G></G>
    {cat > 0 && <Cat x={mix(222, 172, cat)} y={97 - 6 * bell((t - 3500) / 260) - 3 * cat * Math.abs(wave(t, 520)) * (1 - seg(t, 4200, 4400))} t={t} />}
    <Bear fur={HONEY} x={154} y={190} s={0.5} yaw={flow(t, [[0, -0.4], [1900, -0.7], [3700, -0.6], [4200, 0.7], [4900, 0.6], [5500, -0.5], [7600, -0.5]])} head={9 * no * wave(t, 480) + 2 * wave(t, 2600)} lid={blink(t, [900, 3650, 5400])} brow={0.9 * (seg(t, 1500, 1800) - seg(t, 5500, 5800))} happy={t > 5800} frown={t < 5600 && t > 1500 ? 1 : 0} mouth={no * 0.3}
      sy={1 + 0.012 * wave(t, 1900)} armL={{ a: 20 + 34 * no + 3 * wave(t, 1700), e: 8 + 80 * no + 24 * no * wave(t, 480) }} armR={{ a: mix(20 + 34 * no, 118, seg(t, 4000, 4300) - seg(t, 5300, 5600)), e: 8 + 80 * no - 24 * no * wave(t, 480) }} />
    <Fade t={t} len={7600} c="#E3D9F5" />
  </>);
} };

// 道歉: the ice cream is on the floor. A deep bow, and a new one.
const apologize: Film = { bg: '#CDEBDD', ms: 7200, still: 2700, draw: (t) => {
  const bow = seg(t, 1500, 2000) - seg(t, 2900, 3300) + 0.55 * (seg(t, 3500, 3800) - seg(t, 4000, 4300)), give = seg(t, 4500, 5100), got = seg(t, 5300, 5600), fall = Math.min(1, Math.max(0, (t - 350) / 420)) ** 2;
  const cone = (x: number, y: number, r = 0) => <G transform={`translate(${x} ${y}) rotate(${r}) scale(1.15)`}><Cone /></G>;
  return (<>
    <Circle cx={30} cy={34} r={13} fill={GOLD} /><Floor c="#8CCFA6" /><Tree x={186} s={0.7} c="#A9D9C0" /><Tree x={14} s={0.55} c="#A9D9C0" />
    <Bear x={mix(58, 66, give)} y={188} s={0.7} lean={34 * bow + 5 * give * (1 - got)} yaw={0.75} head={12 * bow + 2 * wave(t, 2700)} nod={7 * bow} sy={1 + 0.012 * wave(t, 2300) - 0.03 * bow} lid={Math.max(blink(t, [600, 4400]), Math.min(1, bow * 1.6))} brow={0.95 * (1 - got)} happy={got > 0.5} blush={0.7 * (1 - got)} frown={1 - seg(t, 5200, 5400)} mouth={bell((t - 350) / 700) * 0.8 + (bow > 0.3 ? 0.25 : 0)}
      legL={-3} legR={3} armL={{ a: mix(20, 6, bow) + 2 * wave(t, 2100), e: mix(8, 0, bow) }} armR={{ a: mix(mix(22, -6, bow), 68, give), e: mix(6, 32, give), r: 1 + 0.2 * give }} hold={give > 0.05 && got < 0.5 ? <G transform={`rotate(${-5 * give}) scale(1.5)`}><G transform="translate(0 -10)"><Cone /></G></G> : null} />
    <Drop x={92} y={80 + 14 * ((t / 800) % 1)} o={(1 - give) * bell((t / 800) % 1)} s={0.9} />
    {fall < 1 ? cone(mix(120, 112, fall), mix(128, 176, fall), 150 * fall) : <G><Path d="M94 186Q96 178 106 179Q112 174 119 179Q130 178 131 186Q112 191 94 186Z" fill="#F7B9C4" /><Path d="M112 187Q116 180 128 183Q132 187 124 189Z" fill="#9ED8BF" /><G transform="translate(113 176) rotate(172)"><Path d="M-8 2H8L0 19Z" fill="#E9BE6E" stroke="#B98533" strokeWidth={1.6} strokeLinejoin="round" /></G></G>}
    <Bear fur={HONEY} x={150} y={190} s={0.58} yaw={-0.7} lean={-2 * got} lift={5 * got * Math.abs(wave(t, 620)) * (1 - seg(t, 6500, 6700))} head={mix(3 * wave(t, 800), 3 * wave(t, 1700), got)} nod={mix(4, 0, got)} lid={blink(t, [900, 2600, 4200])} look={[0, 2.5 * (seg(t, 700, 900) - seg(t, 1600, 1900))]} brow={0.95 * (1 - seg(t, 4700, 5100))} happy={got > 0.4} frown={1 - give} mouth={got * 0.5}
      sy={1 + 0.012 * wave(t, 1900)} armL={{ a: mix(mix(50, 24, seg(t, 700, 1000)), 58, give), e: mix(mix(40, -125, seg(t, 700, 1000)), 44, give) }} armR={{ a: mix(26, 62, got) + 3 * wave(t, 1500), e: mix(-120, 80 + 10 * wave(t, 420), Math.max(got, 1 - seg(t, 700, 1000))) }} holdL={got >= 0.5 ? <G transform="scale(1.7) translate(0 -10)"><Cone /></G> : null} />
    {[0, 0.5].map((q) => { const p = (t / 900 + q) % 1; return <Drop key={q} x={q ? 156 : 136} y={134 + 20 * p} s={0.7} o={(seg(t, 900, 1100) - seg(t, 4600, 4900)) * bell(p)} />; })}
    <Fade t={t} len={7200} c="#CDEBDD" />
  </>);
} };

// 排队: one step at a time, up to the ice cream.
const queue: Film = { bg: '#FFE9C9', ms: 7600, still: 2300, draw: (t) => {
  const steps = [1300, 3100, 4900], moved = steps.map((a) => seg(t, a, a + 650)), at = moved[0] + moved[1] + moved[2], stepping = steps.reduce((m, a) => m + bell((t - a) / 650), 0);
  const who: { fur: Fur; n: number }[] = [{ fur: BROWN, n: 0 }, { fur: MINT, n: 1 }, { fur: SAKURA, n: 2 }, { fur: SNOW, n: 3 }, { fur: HONEY, n: 4 }];
  const got = seg(t, 6100, 6400);
  return (<>
    <Floor c="#E9C27A" edge="#D5A95A" /><Rect x={156} y={106} width={48} height={66} fill="#FFFFFF" stroke="#EE6C8A" strokeWidth={3} /><Rect x={150} y={102} width={54} height={8} rx={3} fill="#EE6C8A" /><Rect x={190} y={52} width={5} height={52} fill={DARK} />
    {[0, 1, 2, 3].map((i) => <Path key={i} d={`M${146 + 15 * i} 42H${161 + 15 * i}V58Q${153.5 + 15 * i} 67 ${146 + 15 * i} 58Z`} fill={i % 2 ? '#FFFFFF' : '#EE6C8A'} />)}<Circle cx={178} cy={26} r={15} fill="#FFFFFF" stroke="#EE6C8A" strokeWidth={3} /><G transform="translate(178 24) scale(0.72)"><Cone /></G>
    {who.map(({ fur, n }) => {
      const spot = n - at, me = n === 3, gone = spot < 0 ? Math.min(1, -spot) : 0; // the first one takes the ice cream and leaves
      if (gone >= 1) return null;
      const x = 136 - 38 * Math.max(0, spot) + 92 * gone, busy = Math.min(1, stepping), served = me ? got : gone > 0 ? 1 : 0;
      return <G key={n} opacity={1 - seg(gone, 0.7, 1)}><Bear fur={fur} x={x} y={188 + (n % 2)} s={n === 4 ? 0.44 : n === 1 ? 0.5 : 0.56} {...walk(t + 90 * n, busy, 430)} yaw={mix(0.75, me ? -0.1 : 0.9, served)} lean={3 * busy} head={(me ? 5 * wave(t, 1300) * (1 - got) : 2 * wave(t, 2300, n / 5))} sy={1 + 0.013 * wave(t, 2100, n / 5)}
        lid={blink(t, [600 + 340 * n, 3900 + 260 * n])} happy={served > 0.5} mouth={me ? 0.5 * got : 0} armL={{ a: 18 + 3 * wave(t, 1900, n / 5), e: 8 }} armR={{ a: mix(18, 62, served), e: mix(8, 84, served) }} hold={served > 0.4 ? <G transform="scale(1.6) translate(0 -9)"><Cone /></G> : null} /></G>;
    })}
    <Fade t={t} len={7600} c="#FFE9C9" />
  </>);
} };

// 浪费: one bite of each apple, and the rest goes into the bin.
const Apple = ({ bite }: { bite?: boolean }) => <><Circle cx={0} cy={0} r={11} fill={RED} />{bite && <><Circle cx={11} cy={-3} r={6.5} fill="#FFF3DC" /></>}<Line d="M0 -10Q1 -16 5 -17" c={GREEN} w={3} /></>;
const waste: Film = { bg: '#CFE6F7', ms: 7000, still: 1700, draw: (t) => {
  const T = 2150, i = Math.min(2, Math.floor(t / T)), u = t - i * T, on = t < 3 * T; // three apples, one after the other
  const take = on ? seg(u, 150, 450) : 0, eat = on ? seg(u, 500, 800) - seg(u, 1050, 1250) : 0, toss = on ? seg(u, 1300, 1550) : 0, back = on ? seg(u, 1750, 2050) : 1, fly = on ? Math.min(1, Math.max(0, (u - 1500) / 420)) : 0, held = u > 430 && u < 1500 && on, bitten = u > 850;
  const inBin = i + (on ? (fly >= 1 ? 1 : 0) : 1), left = 4 - i - (u > 430 || !on ? 1 : 0);
  const aL = mix(mix(20, 62, take), 40, seg(u, 450, 600)), handOut = toss * (1 - back);
  return (<>
    <Floor c="#D9CBB8" edge="#C2AC86" />
    {[0, 1, 2, 3, 4, 5].map((n) => <G key={n} opacity={n < 2 * inBin ? 1 : 0} transform={`translate(${152 + [2, 20, 11, -3, 25, 11][n]} ${[136, 137, 129, 141, 143, 122][n]}) scale(0.85) rotate(${40 * n})`}><Apple bite /></G>)}
    <Path d="M136 140H190L184 190H142Z" fill="#8F99A8" stroke="#5F6876" strokeWidth={2.5} strokeLinejoin="round" /><Rect x={132} y={135} width={62} height={8} rx={4} fill="#5F6876" /><Line d="M152 152L154 180M163 152V180M174 152L172 180" c="#5F6876" w={3} />
    <Bear x={84} y={188} s={0.74} yaw={flow(t, on ? [[0, 0.1], [i * T + 100, 0.1], [i * T + 350, -0.6], [i * T + 700, 0], [i * T + 1200, 0.1], [i * T + 1500, 0.8], [i * T + 1900, 0.6], [i * T + 2150, 0.1]] : [[0, 0.1]])} lean={-4 * take * (1 - eat) * (u < 600 ? 1 : 0) + 6 * handOut} head={2 * wave(t, 2600) + 4 * eat} sy={1 + 0.012 * wave(t, 2300)}
      lid={blink(t, [80, 2200, 4400])} happy={eat > 0.5 || !on} brow={bell((u - 1050) / 500) * (on ? -0.6 : 0)} mouth={eat * (0.6 + 0.3 * wave(t, 260)) + (u > 1050 && u < 1350 && on ? 0.3 + 0.3 * wave(t, 240) : 0)}
      armL={{ a: on ? mix(aL, 20, seg(u, 600, 900)) : 20, e: on ? 20 * take * (1 - seg(u, 450, 700)) : 8 }}
      armR={{ a: mix(mix(26, 40, eat), 92, handOut), e: mix(mix(20, 165, Math.max(eat, held ? 0.6 : 0)), 20, handOut), r: 1 + 0.45 * eat }} hold={held ? <G transform="translate(0 -6)"><Apple bite={bitten} /></G> : null} />
    {fly > 0 && fly < 1 && <G transform={`translate(${mix(124, 162, fly)} ${mix(118, 136, fly) - 42 * bell(fly)}) rotate(${300 * fly})`}><Apple bite /></G>}
    <Path d="M14 158H58L53 186H19Z" fill="#E9BE6E" stroke="#B98533" strokeWidth={2.5} strokeLinejoin="round" />{[24, 38, 49, 31].slice(0, Math.max(0, left)).map((x, n) => <G key={x} transform={`translate(${x} ${n === 3 ? 140 : 152})`}><Apple /></G>)}<Path d="M14 158H58L57 164H15Z" fill="#D5A95A" />
    <Fade t={t} len={7000} c="#CFE6F7" />
  </>);
} };

// 放弃: the honey hangs too high. Three jumps, and that's it.
const giveUp: Film = { bg: '#FFE3A6', ms: 7300, still: 5100, draw: (t) => {
  const jumps = [600, 1550, 2500], hop = jumps.reduce((m, a, n) => m + (26 - 5 * n) * bell((t - a) / 520), 0), crouch = jumps.reduce((m, a) => m + bell((t - a + 230) / 240) + 0.8 * bell((t - a - 510) / 220), 0), up = Math.min(1, jumps.reduce((m, a) => m + seg(t, a - 80, a + 120) - seg(t, a + 420, a + 640), 0));
  const tired = seg(t, 3200, 3600), no = seg(t, 4100, 4300) - seg(t, 5200, 5400), go = seg(t, 5700, 7250), wk = seg(t, 5650, 5900);
  return (<>
    <Circle cx={30} cy={36} r={13} fill={GOLD} /><Floor c="#C9D98A" edge="#AFC26B" /><Rect x={168} y={0} width={20} height={164} fill={DARK} /><Line d="M172 34Q130 22 92 30" c={DARK} w={9} /><Circle cx={180} cy={6} r={36} fill="#5DB58A" /><Circle cx={92} cy={24} r={13} fill="#5DB58A" />
    <G transform={`translate(116 27) scale(0.85) rotate(${4 * wave(t, 1700) + 3 * up * wave(t, 300)})`}><Line d="M0 0V16" c={DARK} w={2.5} /><Path d="M-12 20H12Q16 31 12 43H-12Q-16 31 -12 20Z" fill="#E08A2B" stroke={DARK} strokeWidth={2.2} /><Path d="M-12 20Q-6 30 -2 24Q3 34 7 25Q10 28 12 20Z" fill={GOLD} /><Rect x={-13} y={15} width={26} height={6} rx={2} fill="#F6DDBB" stroke={DARK} strokeWidth={1.6} /></G>
    <Bear x={mix(114, -40, go)} y={188} s={0.62} {...walk(t, wk, 760)} lift={hop + 1.5 * wk * Math.abs(wave(t, 760))} sy={1 - 0.13 * Math.min(1, crouch) + 0.06 * up - 0.035 * tired + 0.02 * tired * wave(t, 720) * (1 - wk)} yaw={flow(t, [[0, 0], [3300, 0], [3900, 0.1], [5400, 0], [5800, -0.85], [7800, -0.85]])} lean={-7 * wk} head={10 * no * wave(t, 640) + 2 * wave(t, 2300) - 6 * wk} nod={-3 * up + 8 * tired} look={[0, mix(-3, 3, tired)]}
      lid={Math.max(blink(t, [200, 3300]), 0.45 * tired + (no > 0.5 ? 0.55 : 0))} brow={mix(0.25 * seg(t, 1400, 1700), 1, tired)} frown={tired} mouth={up * 0.5 * (1 - tired) + (tired - no - wk > 0.5 ? 0.35 + 0.15 * wave(t, 720) : 0)}
      armL={{ a: mix(mix(22, 152, up), 9, tired) + 2 * wave(t, 1900) + 8 * wk * wave(t, 760), e: mix(8, 2, up), r: 1 + 0.35 * up }} armR={{ a: mix(mix(22, 162, up), 7, tired) + 2 * wave(t, 2300) - 8 * wk * wave(t, 760), e: mix(8, 0, up), r: 1 + 0.35 * up }} />
    {[0, 1].map((q) => { const p = (t / 800 + q / 2) % 1; return <Drop key={q} x={114 + (q ? 28 : -28)} y={98 + 16 * p} s={0.8} o={(seg(t, 1700, 2000) - seg(t, 4300, 4600)) * bell(p)} />; })}
    <G transform={`translate(${mix(138, 0, go)} ${mix(116, 112, seg(t, 5000, 5700))})`} opacity={bell((t - 4900) / 1100)}><Path d="M-8 0Q0 -8 8 -2Q14 4 6 8H-6Q-13 6 -8 0Z" fill="#FFFFFF" /></G>
    <Fade t={t} len={7300} c="#FFE3A6" />
  </>);
} };

// 害羞: someone waves. Red cheeks, two paws in front of the face, and one look between them.
const shy: Film = { bg: '#FBD3CF', ms: 7200, still: 3100, draw: (t) => {
  const red = seg(t, 1500, 2100), hide = seg(t, 2100, 2500) - 0.27 * (seg(t, 3700, 3950) - seg(t, 4600, 4800)) - seg(t, 5700, 6100), sway = red * wave(t, 1300), hi = seg(t, 500, 800) - seg(t, 5000, 5300), small = seg(t, 6000, 6250);
  const bow = <><Path d="M73 17L58 7Q55 17 60 27ZM73 17L88 7Q91 17 86 27Z" fill="#E5383B" stroke="#B3261E" strokeWidth={2} strokeLinejoin="round" /><Circle cx={73} cy={17} r={4.5} fill="#F9A8BC" stroke="#B3261E" strokeWidth={2} /></>;
  return (<>
    <Floor c="#F1B5AC" edge="#E59C92" /><Rect x={150} y={22} width={34} height={36} rx={5} fill="#FFFFFF" /><Heart x={167} y={41} s={1.1} />
    <Bear fur={SAKURA} hat={bow} x={154} y={188} s={0.6} yaw={-0.6} head={4 * wave(t, 1500)} sy={1 + 0.012 * wave(t, 2100)} happy={t > 700 && t < 5200} lid={blink(t, [300, 5600])} mouth={hi * (0.35 + 0.2 * wave(t, 460))} armL={{ a: mix(20, 66, hi), e: mix(8, 104 + 15 * wave(t, 480), hi), r: 1 + 0.3 * hi }} armR={{ a: 20 + 3 * wave(t, 1900), e: 8 }} />
    <Bear x={62} y={188} s={0.74} yaw={flow(t, [[0, 0.2], [800, 0.7], [1500, 0.65], [2100, -0.15], [3650, -0.15], [4000, 0.6], [4500, 0.6], [4850, -0.2], [5700, -0.1], [6200, 0.55], [7200, 0.55]])} lean={-3 * red + 2.5 * sway} head={5 * sway - 5 * hide} nod={5 * hide} sy={1 + 0.012 * wave(t, 2300) - 0.04 * hide} legL={5 * sway} legR={5 * sway}
      lid={Math.max(blink(t, [900, 1500]), hide > 0.8 ? 1 : 0)} look={[1, 0]} blush={red * 1.3} brow={0.5 * red} happy={small > 0.5} mouth={bell((t - 850) / 600) * 0.4}
      armL={{ a: mix(20, 112, Math.min(1, 1.5 * hide)) + 2 * wave(t, 1900), e: mix(8, 112, hide), r: 1 + 1.15 * hide }} armR={{ a: mix(mix(20, 108, Math.min(1, 1.5 * hide)), 60, small) + 2 * wave(t, 1700), e: mix(mix(8, 114, hide), 80 + 12 * wave(t, 420), small), r: 1 + 1.15 * hide }} />
    {[0, 1, 2].map((i) => { const p = (t / 1600 + i / 3) % 1; return <Heart key={i} x={62 + 40 * (i - 1) + 4 * wave(t, 900, i / 3)} y={74 - 36 * p} s={0.55} o={red * bell(p) * (1 - seg(t, 6300, 6600))} />; })}
    <Fade t={t} len={7200} c="#FBD3CF" />
  </>);
} };

// 迷路: a map, signs to every side, and the same forest everywhere.
const lost: Film = { bg: '#CDEBDD', ms: 7400, still: 2900, draw: (t) => {
  const X: K = [[0, 40], [300, 40], [1300, 92], [4000, 92], [4700, 66], [5100, 66], [6000, 104], [7400, 104]], x = flow(t, X), v = flow(t + 60, X) - flow(t - 60, X), go = Math.min(1, Math.abs(v) / 4);
  const read = seg(t, 1300, 1600) - seg(t, 3900, 4100) + seg(t, 6100, 6400), turn = 180 * seg(t, 2200, 2500) - 90 * seg(t, 3000, 3300), ask = seg(t, 1900, 2200) - seg(t, 3800, 4000) + seg(t, 6200, 6500);
  const sign = (y: number, d: 1 | -1, c: string, r: number) => <G transform={`translate(0 ${y}) rotate(${r}) scale(${d} 1)`}><Path d="M-10 -8H22L32 0L22 8H-10Z" fill={c} stroke={DARK} strokeWidth={2.2} strokeLinejoin="round" /></G>;
  return (<>
    <Floor c="#8CCFA6" y={150} /><Path d="M84 200Q100 176 92 150H108Q118 176 136 200Z" fill="#E9DCC8" /><Path d="M0 176Q60 166 100 172Q150 178 200 164V178Q150 190 100 184Q60 178 0 190Z" fill="#E9DCC8" />
    <Tree x={20} s={0.95} /><Tree x={58} y={154} s={0.7} c="#7CC7A1" /><Tree x={134} y={153} s={0.62} c="#7CC7A1" /><Tree x={190} s={0.9} />
    <G transform="translate(156 0)"><Rect x={-3.5} y={74} width={7} height={102} fill={DARK} />{sign(88, 1, GOLD, -4)}{sign(108, -1, '#F6DDBB', 3)}{sign(128, 1, '#F6DDBB', 6)}</G>
    <Bear x={x} y={190} s={0.68} {...walk(t, go)} yaw={flow(t, [[0, 0.7], [1300, 0.6], [1700, 0], [3900, 0], [4150, -0.85], [5000, -0.8], [5350, 0.85], [6000, 0.6], [6400, 0], [7400, 0]])} lean={4 * Math.sign(v) * go} head={read * 6 * wave(t, 1500) + 2 * wave(t, 2600)} nod={3 * read} sy={1 + 0.012 * wave(t, 2200)}
      lid={blink(t, [1500, 2700, 4100, 5300, 6700])} look={[read * 2.5 * wave(t, 1100), 3 * read]} brow={Math.max(0.25, 0.9 * seg(t, 1900, 2300))} frown={seg(t, 1900, 2100)} mouth={bell((t - 4200) / 900) * 0.4}
      armL={{ a: mix(20 + 14 * go * wave(t, 560), 34, read), e: mix(8, -84, read) }} armR={{ a: mix(22 - 14 * go * wave(t, 560), 34, read), e: mix(20, -84, read) }} />
    <G opacity={read} transform={`translate(${x} ${133 + 1.5 * wave(t, 1700)}) rotate(${turn + 3 * wave(t, 1300)})`}><Path d="M-25 -14L-8 -18L8 -14L25 -18V14L8 18L-8 14L-25 18Z" fill="#FFF3DC" stroke={WOOD} strokeWidth={2.2} strokeLinejoin="round" /><Line d="M-8 -18V14M8 -14V18" c="#D5C3A6" w={1.6} /><Path d="M-19 9Q-12 -8 -2 3T15 -5" fill="none" stroke={BLUE} strokeWidth={2.6} strokeDasharray="4 3" /><Line d="M13 -9L19 -3M19 -9L13 -3" c={RED} w={2.6} /></G>
    <Ask x={x - 26} y={62 + 2 * wave(t, 900)} s={0.85} o={ask} /><Ask x={x + 2} y={50 - 2 * wave(t, 900)} s={1.1} o={ask} /><Ask x={x + 30} y={64 + 2 * wave(t, 1100)} s={0.75} o={ask} />
    <Fade t={t} len={7400} c="#CDEBDD" />
  </>);
} };

// 失眠: the clock turns, the sheep jump, and the eyes stay open.
const awake: Film = { bg: '#3E4A86', ms: 7600, still: 3800, draw: (t) => {
  const r = flow(t, [[0, 0], [900, 0], [1300, -13], [2500, -13], [2900, 13], [4300, 13], [4700, 0], [7600, 0]]), try2 = seg(t, 5000, 5400) - seg(t, 6000, 6080), sheep = seg(t, 700, 1000) - seg(t, 4900, 5200), hours = 90 + t / 7600 * 1080, wide = seg(t, 6000, 6100);
  return (<>
    <Rect x={10} y={14} width={44} height={42} rx={5} fill="#232C5C" stroke="#8C97CF" strokeWidth={3.5} /><Path d="M37 22A12 12 0 1 0 44 41A10.5 10.5 0 0 1 37 22Z" fill="#FFE98F" /><Circle cx={20} cy={24} r={1.5} fill="#FFE98F" />
    <G transform="translate(172 38)"><Circle cx={0} cy={0} r={18} fill="#FFFFFF" stroke={GOLD} strokeWidth={4} /><G transform={`rotate(${hours / 12})`}><Line d="M0 0V-8" w={3} /></G><G transform={`rotate(${hours})`}><Line d="M0 0V-12" w={2.2} /></G></G>
    <Rect x={24} y={86} width={152} height={120} rx={14} fill={WOOD} stroke={DARK} strokeWidth={3} /><Rect x={50} y={98} width={100} height={48} rx={17} fill="#DDE4F5" />
    <Bear x={100} y={233} s={0.98} shadow={false} legs={false} head={r} yaw={r / 26} nod={3 * Math.abs(wave(t, 2400)) + 2} look={[r / 8 + 1.5 * wave(t, 1700), -1.5 - wide]} lid={Math.max(blink(t, [500, 1250, 2850, 4650, 6800, 7100]), try2, 0.12 * (1 - wide))} brow={0.7} frown={1} armL={{ a: 10, e: 0 }} armR={{ a: 10, e: 0 }} />
    {[80, 120].map((x) => <Line key={x} d={`M${x + r / 4 - 7} ${126 + 2 * Math.abs(wave(t, 2400))}Q${x + r / 4} ${130 + 2 * Math.abs(wave(t, 2400))} ${x + r / 4 + 7} ${126 + 2 * Math.abs(wave(t, 2400))}`} c="#8FA6C9" w={2.5} />)}
    <Path d={`M30 200V${163 + wave(t, 2400)}Q30 151 46 151H154Q170 151 170 ${163 + wave(t, 2400)}V200Z`} fill="#6C7BC4" /><Path d="M30 166Q30 149 46 149H154Q170 149 170 166Z" fill="#FFFFFF" />
    <G opacity={sheep}><Circle cx={80} cy={86} r={2.5} fill="#FFFFFF" /><Circle cx={84} cy={77} r={3.5} fill="#FFFFFF" /><Rect x={62} y={8} width={86} height={60} rx={26} fill="#FFFFFF" /><Line d="M97 56V42M113 56V42M92 47H118" c={WOOD} w={3} />
      {[0, 0.5].map((q) => { const p = (t / 1500 + q) % 1, x = mix(76, 134, p), y = 52 - 24 * bell((p - 0.22) / 0.56); return <G key={q} opacity={Math.min(1, 6 * Math.min(p, 1 - p))} transform={`translate(${x} ${y})`}><Line d="M-4 4V8M3 4V8" w={2} /><Ellipse cx={0} cy={0} rx={8} ry={6} fill="#E3EFF9" stroke="#8FA6C9" strokeWidth={1.6} /><Circle cx={8} cy={-2} r={3.6} fill={INK} /></G>; })}</G>
    <Fade t={t} len={7600} c="#3E4A86" />
  </>);
} };

// 安慰: a friend cries. Come closer, a paw on the head, and stay.
const comfort: Film = { bg: '#CFE6F7', ms: 7400, still: 3200, draw: (t) => {
  const come = seg(t, 700, 1700), wk = bell((t - 700) / 1000), pat = seg(t, 2100, 2500) - seg(t, 5900, 6300), pt = wave(t, 760) * pat, better = seg(t, 4300, 5000), smile = t > 4700;
  return (<>
    <Floor c="#A5D9B4" edge="#8CC79D" /><Tree x={24} s={0.75} c="#8CCFA6" /><Rect x={106} y={158} width={84} height={9} rx={4} fill={WOOD} /><Rect x={114} y={166} width={7} height={22} fill={DARK} /><Rect x={175} y={166} width={7} height={22} fill={DARK} />
    <Bear fur={HONEY} x={146} y={184} s={0.64} yaw={flow(t, [[0, 0.1], [1900, 0.1], [2500, -0.2], [4300, -0.25], [4900, -0.65], [7400, -0.6]])} head={mix(3 * wave(t, 520), 3 * wave(t, 1900) - 4, better)} nod={mix(7, 1.5 * pt, better)} sy={1 + mix(0.022 * wave(t, 520), 0.012 * wave(t, 2100), better)} legL={-8 + 4 * wave(t, 1500)} legR={8 + 4 * wave(t, 1500, 0.4)}
      lid={better < 0.5 ? 0.9 : blink(t, [5300, 6500])} brow={1 - better} happy={smile && t > 5000} frown={1 - better} mouth={(1 - better) * (0.3 + 0.25 * wave(t, 520))} armL={{ a: 22 + 2 * wave(t, 1700), e: 6 }} armR={{ a: mix(105, 22, better), e: mix(108, 8, better), r: mix(1.5, 1, better) }} />
    {[0, 0.33, 0.66].map((q, i) => { const p = (t / 820 + q) % 1; return <Drop key={q} x={[132, 156, 134][i]} y={118 + 30 * p} s={0.8} o={(1 - better) * bell(p)} />; })}
    <Bear x={mix(-34, 82, come)} y={188} s={0.76} {...walk(t, wk)} yaw={0.65} lean={5 * wk + 5 * pat} head={-3 * pat + 2 * wave(t, 2300)} nod={2 * pat} sy={1 + 0.012 * wave(t, 2400)} lid={blink(t, [500, 1900, 3500, 5100, 6600])} brow={0.75 * (1 - better)} happy={t > 5200 && t < 6500} mouth={(seg(t, 2700, 2800) - seg(t, 4100, 4200)) * (0.3 + 0.25 * wave(t, 420))}
      armL={{ a: 20 + 3 * wave(t, 2100), e: 8 }} armR={{ a: mix(20, 80 + 7 * pt, pat), e: mix(8, 6 - 8 * pt, pat), r: 1 + 0.12 * pat }} />
    {[0, 1, 2].map((i) => { const p = (t / 1700 + i / 3) % 1; return <Heart key={i} x={116 + 16 * (i - 1) + 3 * wave(t, 800, i / 3)} y={74 - 40 * p} s={0.7} o={better * bell(p)} />; })}
    <Fade t={t} len={7400} c="#CFE6F7" />
  </>);
} };

// 拥抱: two friends run up to each other.
const hug: Film = { bg: '#FFE9C9', ms: 6200, still: 3000, draw: (t) => {
  const see = seg(t, 100, 400), run = seg(t, 900, 1900), k = seg(t, 850, 1000) - seg(t, 1800, 1950), tight = seg(t, 1850, 2200) - seg(t, 5000, 5500), part = seg(t, 5000, 5500), sq = bell((t - 1880) / 420), sway = tight * wave(t, 1500);
  const wv = see * (1 - seg(t, 800, 1000));
  const one = (side: 1 | -1, fur: Fur, s: number) => { // side 1 comes from the left
    const inner = { a: mix(mix(18, 74, Math.max(k, wv * 0.2)), 70, tight), e: mix(mix(8, 10, k), 34, tight), r: 1 + 0.9 * tight }, outer = { a: mix(mix(18, 76, wv), 78, k) * (1 - tight) + 24 * tight, e: (mix(8, 98 + 14 * wave(t, 420), wv) * (1 - k) + 14 * k) * (1 - tight) - 100 * tight };
    return <Bear fur={fur} x={100 - side * mix(mix(76, 28, run), 34, part)} y={188} s={s} {...walk(t + (side > 0 ? 0 : 130), k, 380)} lift={9 * k * Math.abs(wave(t, 380)) + 2 * wv * Math.abs(wave(t, 420))} yaw={side * mix(0.75, 0.9, tight)} lean={side * (8 * k + 4 * tight) + 3 * sway} head={side * (6 * tight - 3 * k) + 2 * wave(t, 2100)} sy={1 - 0.06 * sq + 0.014 * wave(t, 1500)}
      happy={t > 1000 && t < 5600} lid={blink(t, [500, 5800])} blush={0.8 * tight} mouth={Math.max(k * 0.7, wv * 0.5)} armL={side > 0 ? outer : inner} armR={side > 0 ? inner : outer} />;
  };
  return (<>
    <Circle cx={100} cy={64} r={mix(34, 44, tight)} fill="#FFD98E" opacity={0.6} /><Floor c="#C9D98A" edge="#AFC26B" /><Tree x={12} s={0.7} c="#A9C97A" /><Tree x={190} s={0.8} c="#A9C97A" />
    {one(-1, BROWN, 0.7)}{one(1, SNOW, 0.74)}
    {[0, 1, 2, 3].map((i) => { const p = (t / 1500 + i / 4) % 1; return <Heart key={i} x={100 + 24 * (i - 1.5) + 4 * wave(t, 900, i / 4)} y={78 - 58 * p} s={0.6 + 0.3 * (i % 2)} o={tight * bell(p)} />; })}
    <Fade t={t} len={6200} c="#FFE9C9" />
  </>);
} };

// 冒险: an old bridge, a crocodile below, a treasure on the other side.
const adventure: Film = { bg: '#BFE3EE', ms: 7800, still: 3300, draw: (t) => {
  const X: K = [[0, 24], [700, 26], [1700, 62], [2300, 74], [3300, 78], [3900, 92], [5500, 158], [7800, 160]], x = flow(t, X), v = flow(t + 60, X) - flow(t - 60, X), go = Math.min(1, Math.abs(v) / 3.5);
  const slip = seg(t, 2350, 2450) - seg(t, 3300, 3700), on = seg(x, 34, 60) - seg(x, 134, 152), shake = on * (2.5 * wave(t, 620) + 6 * slip * wave(t, 300)), won = seg(t, 5700, 6000), jaw = Math.max(0, wave(t, 900)), fall = Math.max(0, t - 2400) / 1000;
  const deck = (px: number) => 128 + 13 * Math.sin(Math.PI * Math.min(1, Math.max(0, (px - 40) / 108))) + shake * 0.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, (px - 40) / 108)));
  const hat = <><Ellipse cx={50} cy={24} rx={42} ry={8} fill="#C9A06A" stroke={DARK} strokeWidth={2} /><Path d="M27 22Q28 -2 42 1Q50 5 58 1Q72 -2 73 22Q50 29 27 22Z" fill="#C9A06A" stroke={DARK} strokeWidth={2} /><Line d="M28 18Q50 25 72 18" c={DARK} w={5} /></>;
  return (<>
    <Path d="M0 90L34 56L64 92L104 50L150 96L178 70L200 90V130H0Z" fill="#A9D3DD" /><Path d="M0 128H42L36 200H0Z" fill="#B98A5E" /><Path d="M0 128H42L41 136H0Z" fill="#5DB58A" /><Path d="M146 128H200V200H152Z" fill="#B98A5E" /><Path d="M146 128H200V136H147Z" fill="#5DB58A" />
    <Path d={`M37 184Q56 ${180 + 2 * wave(t, 1400)} 76 184T115 184T151 184V200H36Z`} fill={BLUE} />
    <G transform={`translate(${94 + 8 * wave(t, 3900)} ${184 + wave(t, 1400)})`}><G transform={`rotate(${-20 * jaw} -8 0)`}><Path d="M-8 -5L26 -7Q31 -4 28 0L-8 1Z" fill="#3F9A63" /><Path d="M2 1L5 5L8 1L11 5L14 1L17 5L20 1L23 5L26 0Z" fill="#FFFFFF" /></G><Path d="M-34 6Q-28 -9 -8 -7L-4 3L28 4Q30 9 24 10H-34Z" fill="#3F9A63" /><Circle cx={-9} cy={-9} r={5} fill="#3F9A63" /><Circle cx={-8} cy={-10} r={2} fill="#FFFFFF" /><Circle cx={-7.5} cy={-10} r={1.1} fill={INK} /></G>
    <Rect x={36} y={100} width={6} height={32} fill={DARK} /><Rect x={146} y={100} width={6} height={32} fill={DARK} />
    <Path d={`M39 104Q94 ${128 + shake} 149 104`} fill="none" stroke="#C9A06A" strokeWidth={2.5} />
    {Array.from({ length: 11 }, (_, i) => { const px = 44 + 10 * i, gap = i === 4; return gap && fall > 0 ? <Rect key={i} x={px} y={deck(px + 4) + 90 * fall * fall} width={9} height={5} rx={1.5} fill={WOOD} transform={`rotate(${160 * fall} ${px + 4} ${deck(px + 4) + 90 * fall * fall})`} opacity={fall < 0.8 ? 1 : 0} /> : <Rect key={i} x={px} y={deck(px + 4)} width={9} height={5} rx={1.5} fill={WOOD} stroke={DARK} strokeWidth={1} />; })}
    <G transform="translate(187 128)"><Path d="M-13 -13H13V0H-13Z" fill={WOOD} stroke={DARK} strokeWidth={2} /><G transform={`rotate(${28 * won} 13 -13)`}><Path d="M-13 -13Q-12 -24 0 -24Q12 -24 13 -13Z" fill={WOOD} stroke={DARK} strokeWidth={2} /></G><Rect x={-3} y={-14} width={6} height={6} fill={GOLD} />{won > 0.2 && <Path d="M-10 -14Q0 -22 10 -14Z" fill={GOLD} />}</G>
    {[0, 1, 2, 3].map((i) => <Line key={i} d={`M${187 + 26 * Math.sin((i - 1.5) * 0.6)} ${118 - 26 * Math.cos((i - 1.5) * 0.6)}l${7 * Math.sin((i - 1.5) * 0.6)} ${-7 * Math.cos((i - 1.5) * 0.6)}`} c={GOLD} w={3} o={won * (0.6 + 0.4 * wave(t, 500, i / 4))} />)}
    <Bear hat={hat} x={x} y={(x > 40 && x < 150 ? deck(x) : 128) + 1} s={0.48} shadow={false} {...walk(t, go, 640)} lift={7 * won * Math.abs(wave(t, 560))} lean={3 * go + 9 * slip * wave(t, 420) + 3 * on * wave(t, 1240)} yaw={mix(0.75, 0.1, won)} head={-2 * go + 5 * slip * wave(t, 420, 0.2)} sy={1 + 0.012 * wave(t, 2100) - 0.05 * slip}
      lid={blink(t, [500, 2000, 3700, 5000])} look={[1, 3 * slip]} brow={Math.max(0.55 * on, slip)} happy={won > 0.5} mouth={Math.max(0.9 * slip, 0.6 * won)} armL={{ a: mix(mix(20, 84 + 16 * wave(t, 420) * slip + 7 * wave(t, 900), on), 146, won), e: mix(8, 6, on) }} armR={{ a: mix(mix(20, 82 - 16 * wave(t, 420) * slip + 7 * wave(t, 1100), on), 142, won), e: mix(8, 10, on) }} />
    {[0, 1].map((q) => { const p = (t / 560 + q / 2) % 1; return <Drop key={q} x={x + (q ? 23 : -23)} y={64 + 14 * p} s={0.7} o={slip * bell(p)} />; })}
    <Fade t={t} len={7800} c="#BFE3EE" />
  </>);
} };

// 吵架: louder and louder, and then two backs.
const quarrel: Film = { bg: '#FBD3CF', ms: 7200, still: 3900, draw: (t) => {
  const talkA = bell((t - 300) / 1100) + bell((t - 2500) / 700) + seg(t, 3300, 3400) - seg(t, 4700, 4800), talkB = bell((t - 1400) / 1100) + seg(t, 3200, 3300) - seg(t, 4700, 4800), both = seg(t, 3200, 3500) - seg(t, 4650, 4850), off = seg(t, 4900, 5400), heat = seg(t, 0, 3300);
  const bubble = (x: number, side: 1 | -1, k: number, c: string) => k < 0.03 ? null : <G transform={`translate(${x} 46) scale(${mix(0.6, 1 + 0.18 * both, Math.min(1, k * 1.6))}) rotate(${3 * wave(t, 240)})`} opacity={Math.min(1, 2.5 * k)}>
    <Path d="M-31 -4L-36 -17L-20 -17L-14 -29L-3 -20L10 -30L15 -18L31 -21L27 -6L37 4L23 10L22 22L7 16L-6 23L-12 14L-28 17L-24 5Z" fill="#FFFFFF" stroke={c} strokeWidth={3} strokeLinejoin="round" /><Path d={`M${-side * 4} 16L${-side * 12} 33L${-side * 15} 14Z`} fill="#FFFFFF" stroke={c} strokeWidth={2.5} strokeLinejoin="round" /><Path d="M4 -17L-9 0H-1L-5 13L10 -5H2Z" fill={c} /><Line d="M-19 -7L-13 -1M-13 -7L-19 -1M15 -5L21 1M21 -5L15 1" c={c} w={3} /></G>;
  const one = (side: 1 | -1, fur: Fur, talk: number, s: number) => {
    const tk = Math.min(1, talk), point = { a: mix(mix(28, 84 + 7 * wave(t, 260), tk), 34, off), e: mix(mix(-90, 14, tk), -92, off), r: 1 - 0.2 * both }, rest = { a: mix(34 + 14 * tk * wave(t, 300), 34, off), e: -96 };
    return <Bear fur={fur} x={100 - side * (48 - 5 * tk - 2 * off)} y={188} s={s} yaw={side * flow(t, [[0, 0.75], [4850, 0.8], [5400, -0.85], [6300, -0.85], [6450, -0.35], [6750, -0.85], [7200, -0.85]])} lean={side * (9 * tk - 3 * off)} head={tk * 4 * wave(t, 260) - side * 5 * off} nod={-3 * off} lift={3 * tk * Math.abs(wave(t, 300))} sy={1 + 0.014 * wave(t, 1500, side / 4)}
      lid={Math.max(blink(t, side > 0 ? [1500, 2900] : [900, 3000]), off * (t > 6250 && t < 6800 ? 0.2 : 1))} brow={-1} blush={0.9 * heat} mouth={tk * (0.65 + 0.35 * wave(t, 230))} frown={1} armL={side > 0 ? rest : point} armR={side > 0 ? point : rest} />;
  };
  return (<>
    <Floor c="#E5B9A8" edge="#D3A08D" />
    {one(-1, BROWN, talkB, 0.68)}{one(1, SNOW, talkA, 0.72)}
    {bubble(56, 1, talkA, RED)}{bubble(146, -1, talkB, '#D9601A')}
    {[[24, 0], [176, 0.4]].map(([x, ph]) => { const p = (t / 900 + ph) % 1; return <G key={x} opacity={off * bell(p)} transform={`translate(${x} ${78 - 20 * p}) scale(${0.7 + 0.5 * p})`}><Path d="M-8 0Q0 -8 8 -2Q14 4 6 8H-6Q-13 6 -8 0Z" fill="#FFFFFF" /></G>; })}
    <Cross x={86} y={72} o={off} s={0.95 + 0.1 * wave(t, 500)} /><Cross x={116} y={76} o={off} s={0.95 + 0.1 * wave(t, 500, 0.5)} />
    <Fade t={t} len={7200} c="#FBD3CF" />
  </>);
} };

export const FILMS2 = { mistake, apologize, queue, waste, giveUp, shy, lost, awake, comfort, hug, adventure, quarrel } satisfies Record<string, Film>;
