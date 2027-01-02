import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { Ask, MINT, SAKURA, Tree } from './BearFilms2';
import { bell, BLUE, DARK, Drop, flow, GOLD, GREEN, HONEY, INK, Line, mix, RED, seg, seeded, wave, WOOD } from './filmKit';
import { Arrow, BedBack, BedFront, Busy, Car, Clock, Cloud, Desk, Door, DoorLeaf, going, Ground, Halo, hit, No, Part, pop, Room, Snow, Sun, Table, way, Who, Yes } from './teachKit';

// More grammar films of HSK 1 to 4, see TeachFilms1.tsx.

/** What somebody says or thinks. tail = where the mouth is, seen from the middle of the bubble. */
export const Bubble = ({ x, y, k, w = 64, h = 46, tail = [-26, 36], children }: { x: number; y: number; k: number; w?: number; h?: number; tail?: [number, number]; children?: React.ReactNode }) => (k > 0.02 ? <G transform={`translate(${x} ${y}) scale(${k})`}>
  <Path d={`M${tail[0] * 0.3 - 7} ${h / 2 - 3}L${tail[0]} ${tail[1]}L${tail[0] * 0.3 + 8} ${h / 2 - 3}Z`} fill="#FFFFFF" stroke={DARK} strokeWidth={2.5} strokeLinejoin="round" /><Rect x={-w / 2} y={-h / 2} width={w} height={h} rx={15} fill="#FFFFFF" stroke={DARK} strokeWidth={2.5} /><Path d={`M${tail[0] * 0.3 - 5} ${h / 2 - 4}L${tail[0] * 0.75} ${tail[1] * 0.86}L${tail[0] * 0.3 + 6} ${h / 2 - 4}Z`} fill="#FFFFFF" />{children}</G> : null);
/** The sign of the Chinese language, 中. */
const Zh = ({ s = 1, x = 0, y = 0, c = RED }: { s?: number; x?: number; y?: number; c?: string }) => <G transform={`translate(${x} ${y}) scale(${s})`}><Line d="M-11 -7H11V5H-11ZM0 -15V16" c={c} w={4} /></G>;
export const Scribble = ({ x = 0, y = 0, s = 1, c = INK, k = 1 }: { x?: number; y?: number; s?: number; c?: string; k?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`}><Line d="M-20 4Q-16 -9 -12 3T-4 3T4 3T12 3T20 -3" c={c} w={3.4} o={k} /></G>;
export const Bulb = ({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>{[-60, -20, 20, 60].map((a) => <G key={a} transform={`rotate(${a})`}><Line d="M0 -19V-25" c={GOLD} w={3.4} /></G>)}<Path d="M-6 9Q-6 4 -10 0A13 13 0 1 1 10 0Q6 4 6 9Z" fill={GOLD} stroke={DARK} strokeWidth={2} /><Path d="M-5 11H5V16H-5Z" fill="#8F99A8" /></G>;
export const Star = ({ x, y, s, on }: { x: number; y: number; s: number; on: number }) => <Path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -12L3.5 -4.2L12 -3.3L5.6 2.4L7.4 10.8L0 6.4L-7.4 10.8L-5.6 2.4L-12 -3.3L-3.5 -4.2Z" fill={on > 0.5 ? GOLD : '#FFFFFF'} stroke={DARK} strokeWidth={1.8} strokeLinejoin="round" />;
/** How well something is done: five stars, filled one after the other. */
const Stars = ({ x, y, t, show, from }: { x: number; y: number; t: number; show: number; from: number }) => <>{[0, 1, 2, 3, 4].map((i) => t > show && <Star key={i} x={x + 29 * (i - 2)} y={y} s={pop(t, show) * (1 + 0.35 * hit(t, from + 200 * i, 400))} on={t > from + 200 * i ? 1 : 0} />)}</>;
export const Page = ({ x, y, s = 1, day = 4, mark = 1 }: { x: number; y: number; s?: number; day?: number; mark?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`}><Rect x={-34} y={-28} width={68} height={62} rx={7} fill="#FFFFFF" stroke={DARK} strokeWidth={2.5} /><Path d="M-34 -21Q-34 -28 -27 -28H27Q34 -28 34 -21V-12H-34Z" fill={RED} />{[0, 1, 2, 3, 4, 5].map((i) => <Rect key={i} x={-26 + 19 * (i % 3)} y={-6 + 19 * Math.floor(i / 3)} width={14} height={13} rx={3} fill={i === day && mark ? GOLD : '#EFE7E0'} stroke={i === day && mark ? RED : 'none'} strokeWidth={2.5} />)}</G>;
/** An open book; read = how many of its pages are on the left, 0 to 1. */
export const Book = ({ x, y, s = 1, read }: { x: number; y: number; s?: number; read: number }) => <G transform={`translate(${x} ${y}) scale(${s})`}><Path d="M-44 -2L0 6L44 -2V14L0 22L-44 14Z" fill={RED} stroke="#8E1626" strokeWidth={2} strokeLinejoin="round" /><Path d={`M-40 ${-3 - 11 * read}Q-20 ${-10 - 11 * read} 0 ${1 - 3}V16L-40 9Z`} fill="#FFF8EA" stroke="#C9BFB4" strokeWidth={1.5} /><Path d={`M40 ${-3 - 11 * (1 - read)}Q20 ${-10 - 11 * (1 - read)} 0 ${1 - 3}V16L40 9Z`} fill="#FFFFFF" stroke="#C9BFB4" strokeWidth={1.5} /></G>;
export const Pencil = ({ r = 0 }: { r?: number }) => <G transform={`rotate(${r})`}><Path d="M-3 -18H3V12L0 19L-3 12Z" fill={GOLD} stroke={DARK} strokeWidth={1.6} strokeLinejoin="round" /></G>;
export const Rain = ({ t, n, o = 1, big = 1 }: { t: number; n: number; o?: number; big?: number }) => <G opacity={o}>{Array.from({ length: Math.round(n) }, (_, i) => { const p = (t / (900 - 260 * big) + seeded(i)) % 1, x = (i * 53.7) % 330; return <Line key={i} d={`M${x - 10 * p} ${52 + 130 * p}l-3 ${8 + 7 * big}`} c={BLUE} w={2 + 1.4 * big} />; })}</G>;
const Office = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`}><Rect x={-34} y={-106} width={68} height={106} fill="#E4EDF5" stroke="#5F6876" strokeWidth={3} /><Rect x={-39} y={-113} width={78} height={9} rx={2} fill="#5F6876" />{[0, 1, 2].map((r) => [0, 1, 2].map((c) => <Rect key={`${r}${c}`} x={-26 + 19 * c} y={-96 + 23 * r} width={14} height={15} fill="#8FD0F5" />))}<Rect x={-10} y={-24} width={20} height={24} fill="#5F6876" /></G>;
export const House = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <G transform={`translate(${x} ${y}) scale(${s})`}><Path d="M-44 -52L0 -88L44 -52Z" fill={RED} /><Rect x={-34} y={-52} width={68} height={52} fill="#FFF3DC" stroke={DARK} strokeWidth={2.5} /><Rect x={-25} y={-40} width={18} height={18} fill="#8FD0F5" stroke={DARK} strokeWidth={2} /><Rect x={4} y={-36} width={20} height={36} fill={WOOD} stroke={DARK} strokeWidth={2} /></G>;
/** A train that looks to the left; x = its nose. */
export const Train = ({ x, y, n = 3, c = BLUE }: { x: number; y: number; n?: number; c?: string }) => <G transform={`translate(${x} ${y})`}>{Array.from({ length: n }, (_, i) => <G key={i} transform={`translate(${92 * i} 0)`}><Path d={i ? 'M2 -52H90V-6H2Z' : 'M0 -22Q2 -52 26 -52H90V-6H0Z'} fill="#FFFFFF" stroke="#5F6876" strokeWidth={2.5} strokeLinejoin="round" /><Path d={i ? 'M2 -20H90V-10H2Z' : 'M0 -20H90V-10H0Z'} fill={c} />{i === 0 && <Path d="M8 -28Q11 -44 26 -44V-28Z" fill="#8FD0F5" />}{(i ? [10, 36, 62] : [36, 62]).map((w) => <Rect key={w} x={w} y={-44} width={19} height={17} rx={3} fill="#8FD0F5" />)}{[18, 72].map((w) => <Circle key={w} cx={w} cy={-4} r={6} fill="#3A3338" />)}</G>)}</G>;
const Bus = ({ x, y }: { x: number; y: number }) => <G transform={`translate(${x} ${y})`}><Rect x={-38} y={-48} width={76} height={42} rx={7} fill={GREEN} stroke={INK} strokeWidth={2} />{[-31, -12, 7].map((w) => <Rect key={w} x={w} y={-41} width={15} height={15} rx={2} fill="#E4F4FE" />)}<Rect x={26} y={-41} width={9} height={24} rx={2} fill="#E4F4FE" />{[-21, 21].map((w) => <G key={w}><Circle cx={w} cy={-6} r={7.5} fill="#3A3338" /><Circle cx={w} cy={-6} r={3} fill="#D5DBE3" /></G>)}</G>;
const Dish = ({ x, y, i, full = 1 }: { x: number; y: number; i: number; full?: number }) => <G transform={`translate(${x} ${y})`}>{full > 0.05 && <G transform={`scale(1 ${full})`}>{i % 3 === 0 ? <><Path d="M-14 -3Q-12 -17 0 -18Q12 -17 14 -3Z" fill="#FFF8EA" stroke="#C9BFB4" strokeWidth={1.5} /><Line d="M-4 -14Q0 -10 4 -14" c="#C9BFB4" w={1.5} /></> : i % 3 === 1 ? <><Ellipse cx={0} cy={-8} rx={15} ry={7} fill="#E08A2B" stroke={DARK} strokeWidth={1.5} /><Path d="M12 -8L22 -15V-1Z" fill="#E08A2B" stroke={DARK} strokeWidth={1.5} /><Circle cx={-8} cy={-9} r={1.5} fill={INK} /></> : <>{[-8, 0, 8].map((c, k) => <Circle key={c} cx={c} cy={-7 - 3 * (k % 2)} r={7} fill={k % 2 ? RED : '#5DB58A'} />)}</>}</G>}<Ellipse cx={0} cy={0} rx={21} ry={5} fill="#FFFFFF" stroke={BLUE} strokeWidth={2} /></G>;
export const Phones = <><Path d="M14 44A37 37 0 0 1 86 44" fill="none" stroke={RED} strokeWidth={6} /><Rect x={6} y={42} width={14} height={24} rx={6} fill={RED} /><Rect x={80} y={42} width={14} height={24} rx={6} fill={RED} /></>;
const Talk = ({ x, y, t, o, left }: { x: number; y: number; t: number; o: number; left?: boolean }) => <G transform={`translate(${x} ${y}) scale(${left ? -1 : 1} 1)`} opacity={o}><Line d="M0 0l9 -6M1 8h11M0 16l9 6" c={RED} w={3.4 + 0.8 * wave(t, 300)} /></G>;

// ---- HSK 1 ----

// 会 learned, 能 possible today, 可以 allowed.
const canSpeak: Part = { s: '我 会 说 中文 。', at: [500, 1600, 2900, 3500], key: [1], say: 4500, ms: 7900, bg: '#CFE6F7', draw: (t) => {
  const talk = seg(t, 2800, 2950), learn = 1 - seg(t, 1300, 1700);
  return (<><Ground y={172} c="#8CCFA6" />
    {[RED, BLUE, GOLD, GREEN].map((c, i) => <Rect key={c} x={204 + 5 * (i % 2)} y={162 - 13 * i} width={72} height={13} rx={2} fill={c} stroke={DARK} strokeWidth={2} />)}
    <Who t={t} x={104} y={190} s={0.84} yaw={0.3} happy={t > 1700} nod={4 * learn} look={[0, 2 * learn]} mouth={talk * (0.4 + 0.3 * wave(t, 320))} armL={learn > 0.5 ? { a: 34, e: -76 } : undefined} armR={learn > 0.5 ? { a: 34, e: -76 } : undefined} />
    {learn > 0 && <G opacity={learn}><Book x={104} y={138} s={0.85} read={seg(t, 200, 1400)} /></G>}
    <Halo x={104} y={110} r={44} o={hit(t, 500)} />{t > 1600 && <Bulb x={104} y={38} s={pop(t, 1600)} />}<Halo x={240} y={142} r={44} o={hit(t, 1600, 1200)} />
    <Bubble x={212} y={64} k={t > 2900 ? pop(t, 2900) : 0} w={92} h={56} tail={[-62, 40]}>{t > 3500 ? <Zh s={1.2 * pop(t, 3500)} /> : <Scribble />}</Bubble></>);
} };
const cannotCome: Part = { s: '我 今天 不 能 来 。', at: [500, 1400, 2400, 2700, 3700], key: [2, 3], say: 4700, ms: 8300, bg: '#E6DDF2', draw: (t) => (<>
  <Ground y={172} c="#D9B98C" edge="#C2A072" /><Page x={154} y={46} s={0.95} mark={t > 1400 ? 1 : 0} /><Halo x={154} y={48} r={38} o={hit(t, 1400)} />
  <BedBack x={72} y={176} /><Who t={t} x={72} y={204} s={0.76} legs={false} shadow={false} lid={0.45} brow={0.9} frown={1} blush={1} head={4} armL={{ a: 10, e: 4 }} armR={{ a: 10, e: 4 }} hat={<><Path d="M22 31Q50 15 78 31L76 42Q50 30 24 42Z" fill={BLUE} stroke="#2F6FD6" strokeWidth={2} /></>} /><BedFront x={72} y={176} />
  <Line d="M84 120L104 110" c="#FFFFFF" w={6} /><Line d="M84 120L97 113.5" c={RED} w={2.6} />
  {[0, 1].map((i) => <Who key={i} t={t + 500 * i} fur={i ? HONEY : MINT} x={246 + 46 * i} y={188} s={0.5} yaw={-0.6} happy={t < 2600} brow={seg(t, 2700, 3000)} armL={{ a: 74, e: 40 + 20 * wave(t, 700) * (1 - seg(t, 2500, 2800)) }} />)}
  <Halo x={72} y={110} r={42} o={hit(t, 500)} /><Arrow a={[130, 132]} b={[210, 132]} k={seg(t, 2100, 2400)} c="#9A8D84" />{t > 2400 && <No x={168} y={132} s={1.25 * pop(t, 2400)} />}<Halo x={268} y={146} r={48} o={hit(t, 3700)} />
</>) };
const mayISit: Part = { s: '我 可以 坐 这儿 吗 ？', at: [500, 1500, 2600, 3200, 4000], key: [1], say: 4800, ms: 8800, bg: '#CDEBDD', draw: (t) => {
  const ok = seg(t, 6300, 6600), sit = seg(t, 7000, 7600), x = flow(t, [[0, 66], [6800, 66], [7500, 158], [8800, 158]]);
  return (<><Tree x={22} y={168} s={0.8} c="#A9D9C0" /><Tree x={300} y={168} s={0.9} c="#A9D9C0" /><Ground y={168} c="#8CCFA6" />
    <Rect x={120} y={116} width={152} height={22} rx={4} fill={WOOD} stroke={DARK} strokeWidth={2} /><Who t={t} fur={SAKURA} x={232} y={180} s={0.66} shadow={false} yaw={-0.7 * (seg(t, 1300, 1600))} nod={6 * bell((t - 6200) / 400) + 6 * bell((t - 6600) / 400)} happy={ok > 0.5} /><Rect x={116} y={150} width={160} height={12} rx={3} fill={WOOD} stroke={DARK} strokeWidth={2} />{[126, 258].map((l) => <Rect key={l} x={l} y={162} width={8} height={22} fill={DARK} />)}
    <Rect x={132} y={104} width={54} height={46} rx={8} fill={GOLD} fillOpacity={0.35} stroke={GOLD} strokeWidth={4} strokeDasharray="8 6" opacity={seg(t, 3100, 3300) * (1 - sit)} />
    <Who t={t} x={x} y={mix(188, 180, sit)} s={0.66} go={bell(sit)} yaw={0.7 * (1 - sit)} brow={0.5 * (1 - ok)} happy={ok > 0.5} mouth={(seg(t, 1400, 1500) - seg(t, 4300, 4500)) * (0.4 + 0.3 * wave(t, 320))} armR={{ a: mix(20, 72, seg(t, 3000, 3300) * (1 - ok)), e: mix(10, 12, seg(t, 3000, 3300)) }} />
    <Halo x={66} y={124} r={40} o={hit(t, 500)} /><Bubble x={102} y={42} k={t > 1500 && ok < 1 ? pop(t, 1500) * (1 - ok) : 0} w={74} h={54} tail={[-26, 42]}><G transform="translate(0 -1)"><Ask x={0} y={0} s={0.95} /></G></Bubble>
    {t > 6300 && <Yes x={232} y={46} s={1.4 * pop(t, 6300)} />}</>);
} };

// ---- HSK 2 ----

// 看完, 听懂, 写错: first the action, then what came out of it.
const readUp: Part = { s: '这 本 书 我 已经 看 完 了 。', at: [400, 700, 1000, 1900, 2500, 3100, 4500, 5000], key: [5, 6], say: 5800, ms: 9200, bg: '#F3E4D2', draw: (t) => {
  const read = 0.05 + 0.95 * seg(t, 1900, 4400), done = seg(t, 4450, 4700);
  return (<><Ground y={172} c="#D9B98C" edge="#C2A072" /><Who t={t} x={106} y={196} s={0.9} legs={false} shadow={false} nod={5 * (1 - done)} look={[3 * wave(t, 900) * (1 - done), 3 * (1 - done)]} happy={done > 0.5} armL={{ a: mix(30, 122, done), e: mix(-50, 30, done) }} armR={{ a: mix(30, 122, done), e: mix(-50, 30, done) }} />
    <Desk x={34} y={156} w={146} /><Halo x={106} y={146} r={44} o={hit(t, 900, 1200)} /><Halo x={106} y={92} r={44} o={hit(t, 1900)} />
    {done < 0.5 ? <Book x={106} y={140} s={1.2} read={read} /> : <G transform="translate(106 146)"><Rect x={-34} y={-8} width={68} height={16} rx={2} fill={RED} stroke="#8E1626" strokeWidth={2} /><Rect x={-30} y={-4} width={64} height={8} fill="#FFF8EA" /></G>}
    <G transform="translate(206 84)"><Rect x={0} y={-12} width={92} height={24} rx={12} fill="#FFFFFF" stroke={DARK} strokeWidth={3} /><Rect x={4} y={-8} width={84 * read} height={16} rx={8} fill={done > 0.5 ? GREEN : BLUE} /></G>{t > 4500 && <Yes x={252} y={44} s={1.5 * pop(t, 4500)} />}</>);
} };
const understood: Part = { s: '老师 说 的 话 你 听 懂 了 吗 ？', at: [400, 1000, 1400, 1700, 2600, 3200, 4200, 4700, 5000], key: [5, 6], say: 5800, ms: 9400, bg: '#FFF3DC', draw: (t) => {
  const p = seg(t, 2600, 4000), got = seg(t, 4150, 4400);
  return (<><Ground y={172} c="#D9B98C" edge="#C2A072" /><Rect x={110} y={20} width={110} height={64} rx={4} fill={GREEN} stroke={WOOD} strokeWidth={5} /><Zh x={164} y={52} s={1.1} c="#CDEBDD" />
    <Who t={t} x={54} y={190} s={0.82} yaw={0.7} mouth={(seg(t, 900, 1000) - seg(t, 3800, 4000)) * (0.4 + 0.3 * wave(t, 300))} armR={{ a: 60, e: 50 + 14 * wave(t, 900) }} wear={<Path d="M93 100H107L104 109L109 134L100 144L91 134L96 109Z" fill="#2F6FD6" />} /><Talk x={92} y={92} t={t} o={seg(t, 900, 1000) - seg(t, 3800, 4000)} />
    <Who t={t} fur={HONEY} x={262} y={192} s={0.66} yaw={-0.6} brow={0.6 * p * (1 - got)} happy={got > 0.5} armL={{ a: mix(20, 46, p * (1 - got)), e: mix(10, -160, p * (1 - got)), r: 1 + 0.5 * p * (1 - got) }} /><Halo x={54} y={110} r={42} o={hit(t, 400)} /><Halo x={262} y={126} r={40} o={hit(t, 2600)} />
    {t > 1700 && got < 1 && <G opacity={1 - got} transform={`translate(${mix(118, 224, p)} ${112 - 14 * bell(p)})`}><Scribble s={1.1} /></G>}{t > 4200 && <Bulb x={262} y={66} s={1.15 * pop(t, 4200)} />}{t > 5000 && <Ask x={300} y={60} s={0.9 * pop(t, 5000)} />}</>);
} };
const wroteWrong: Part = { s: '对不起 ， 我 写 错 了 你 的 名字 。', at: [500, 1700, 2300, 3300, 3800, 4500, 4800, 5100], key: [2, 3], say: 6000, ms: 9400, bg: '#FBE3E6', draw: (t) => {
  const w = seg(t, 2300, 3200), bad = seg(t, 3300, 3500);
  return (<><Ground y={176} c="#E9C7B0" /><Who t={t} x={56} y={190} s={0.74} yaw={0.6} brow={0.9} blush={0.8} frown={bad} lean={10 * bell((t - 500) / 900)} armR={{ a: 72, e: 24 + 8 * wave(t, 260) * w * (1 - bad) }} hold={<Pencil r={60} />} />
    <Rect x={118} y={54} width={118} height={82} rx={8} fill="#FFFFFF" stroke={DARK} strokeWidth={3} /><G transform="translate(146 94) scale(1)"><Circle cx={0} cy={0} r={18} fill={HONEY.f} stroke={HONEY.o} strokeWidth={2} /><Circle cx={-14} cy={-15} r={7} fill={HONEY.f} stroke={HONEY.o} strokeWidth={2} /><Circle cx={14} cy={-15} r={7} fill={HONEY.f} stroke={HONEY.o} strokeWidth={2} /><Circle cx={-6} cy={-2} r={2.3} fill={INK} /><Circle cx={6} cy={-2} r={2.3} fill={INK} /><Ellipse cx={0} cy={5} rx={3} ry={2} fill={INK} /></G><Line d="M176 118H226" c="#C9BFB4" w={2} />
    <G opacity={w}><Scribble x={201} y={98} s={1.05} c={bad > 0.5 ? RED : INK} /></G>{t > 3300 && <No x={232} y={60} s={0.85 * pop(t, 3300)} />}<Who t={t} fur={HONEY} x={280} y={190} s={0.6} yaw={-0.7} /><Halo x={56} y={116} r={42} o={hit(t, 1700)} /><Halo x={280} y={132} r={38} o={hit(t, 4500)} /><Halo x={201} y={100} r={34} o={hit(t, 5100)} /></>);
} };

// 离: the space between two places.
const near: Part = { s: '我 家 离 公司 很 近 。', at: [400, 700, 1800, 2900, 3900, 4200], key: [2], say: 5100, ms: 8700, bg: '#CFE6F7', draw: (t) => {
  const g = seg(t, 1700, 2400), c = t > 3900 ? GREEN : DARK;
  return (<><Sun x={34} y={34} t={t} /><Cloud x={276} y={32} s={0.8} /><Ground y={164} c="#8CCFA6" /><Rect x={0} y={172} width={320} height={28} fill="#E9DCC8" /><House x={96} y={166} s={1.05} /><Office x={216} y={166} s={0.95} />
    <Halo x={96} y={126} r={50} o={hit(t, 600)} /><Halo x={216} y={112} r={60} o={hit(t, 2900)} /><G opacity={g}><Line d="M134 178V192M180 178V192" c={c} w={4} /><Line d={`M${157 - 21 * g} 185H${157 + 21 * g}M${157 - 21 * g} 185l6 -5M${157 - 21 * g} 185l6 5M${157 + 21 * g} 185l-6 -5M${157 + 21 * g} 185l-6 5`} c={c} w={4} /></G>
    <Who t={t} x={way(t, 4500, 6000, 118, 192)} y={170} s={0.36} go={going(t, 4500, 6000)} yaw={0.6} happy={t > 4200} /></>);
} };
const farAway: Part = { s: '车站 离 这儿 远 吗 ？', at: [500, 1700, 2800, 3800, 4500], key: [1], say: 5300, ms: 8800, bg: '#FFE9C9', draw: (t) => {
  const g = seg(t, 1700, 2700);
  return (<><Ground y={150} c="#E9C27A" /><Path d="M40 200Q120 160 170 168T290 150H302Q250 176 180 180T110 200Z" fill="#E9DCC8" />
    <G transform="translate(282 148) scale(0.52)"><Path d="M-46 -52L0 -76L46 -52Z" fill={BLUE} /><Rect x={-40} y={-52} width={80} height={52} fill="#FFFFFF" stroke={DARK} strokeWidth={3} /><Circle cx={0} cy={-58} r={9} fill="#FFFFFF" stroke={DARK} strokeWidth={2.5} /><G transform="translate(-34 0) scale(0.66)"><Train x={0} y={0} n={1} /></G></G><Halo x={282} y={126} r={30} o={hit(t, 500, 1200)} />
    <Who t={t} x={56} y={186} s={0.74} yaw={0.6} brow={0.4} armR={{ a: 84, e: 8 }} mouth={t > 4400 ? 0.3 : 0} /><G transform={`translate(56 ${mix(-30, 64, seg(t, 2800, 3100))})`}><Path d="M0 0Q-13 -15 -13 -24A13 13 0 0 1 13 -24Q13 -15 0 0Z" fill={RED} stroke="#8E1626" strokeWidth={2} /><Circle cx={0} cy={-24} r={5} fill="#FFFFFF" /></G>
    {Array.from({ length: 11 }, (_, i) => { const q = (i + 0.5) / 11; return q > 1 - g && <Circle key={i} cx={mix(104, 262, q)} cy={mix(150, 118, q) - 22 * bell(q)} r={4.4 - 1.8 * q} fill={RED} stroke="#FFFFFF" strokeWidth={1.4} />; })}{t > 3800 && <Ask x={172} y={66} s={1.5 * pop(t, 3800)} />}</>);
} };

// 得: the action first, then how good it is.
const speakWell: Part = { s: '你 汉语 说 得 很 好 。', at: [500, 1400, 2300, 3100, 3700, 4000], key: [3], say: 5300, ms: 8900, bg: '#CFE6F7', draw: (t) => {
  const talk = seg(t, 1300, 1500) - seg(t, 5000, 5200);
  return (<><Ground y={172} c="#8CCFA6" /><Who t={t} fur={HONEY} x={100} y={190} s={0.82} yaw={0.3} mouth={talk * (0.4 + 0.35 * wave(t, 300))} happy={t > 5200} /><Halo x={100} y={110} r={46} o={hit(t, 500)} /><Bubble x={60} y={38} k={t > 1400 ? pop(t, 1400) : 0} w={70} h={50} tail={[22, 38]}><Zh s={1.05} /></Bubble><Talk x={140} y={94} t={t} o={talk} />
    <Who t={t} x={252} y={190} s={0.74} yaw={-0.6} happy={t > 3900} armL={{ a: mix(20, 70, seg(t, 3900, 4200)), e: mix(10, 96, seg(t, 3900, 4200)) }} /><Stars x={206} y={42} t={t} show={3100} from={3900} /></>);
} };
const writeWell: Part = { s: '她 写 字 写 得 真 漂亮 。', at: [500, 1300, 1800, 2600, 3300, 3900, 4300], key: [4], say: 5600, ms: 9000, bg: '#FBE3E6', draw: (t) => {
  const k = seg(t, 1300, 3200);
  return (<><Ground y={176} c="#E9C7B0" /><Who t={t} fur={SAKURA} x={74} y={194} s={0.86} yaw={0.5} nod={2} happy={t > 4300} armR={{ a: 74, e: 20 + 14 * wave(t, 420) * bell(k) }} hold={<G transform="rotate(64)"><Line d="M0 -18V10" c={DARK} w={5} /><Path d="M-4 9H4L0 22Z" fill={INK} /></G>} /><Halo x={74} y={110} r={44} o={hit(t, 500)} />
    <Rect x={152} y={62} width={138} height={102} rx={4} fill="#FFF8EA" stroke={RED} strokeWidth={4} /><Line d="M221 62V164M152 113H290" c="#F2C9C0" w={2} /><G transform="translate(221 112) scale(2.1)">{k > 0.05 && <Line d={`M-11 -7V${mix(-7, 5, seg(k, 0, 0.25))}`} c={INK} w={4.6} />}{k > 0.25 && <Line d={`M-11 -7H${mix(-11, 11, seg(k, 0.25, 0.45))}V${mix(-7, 5, seg(k, 0.45, 0.6))}`} c={INK} w={4.6} />}{k > 0.6 && <Line d={`M-11 5H${mix(-11, 11, seg(k, 0.6, 0.75))}`} c={INK} w={4.6} />}{k > 0.75 && <Line d={`M0 -16V${mix(-16, 18, seg(k, 0.75, 1))}`} c={INK} w={4.6} />}</G><Stars x={221} y={34} t={t} show={3300} from={4000} /></>);
} };

// 快要 … 了: not yet, but very soon.
const soonRain: Part = { s: '快要 下雨 了 ， 我们 回去 吧 。', at: [600, 1700, 2500, 3700, 4300, 5300], key: [0, 2], say: 6100, ms: 9800, bg: '#BFD3E2', draw: (t) => {
  const dark = seg(t, 0, 2400), run = going(t, 4300, 6600), cx = mix(-70, 90, dark);
  return (<><Rect x={0} y={0} width={320} height={200} fill="#CFE6F7" opacity={1 - dark} /><G opacity={1 - dark}><Sun x={200} y={36} t={t} /></G><Ground y={166} c="#8CCFA6" /><House x={270} y={170} s={1.2} />
    {[0, 1, 2, 3].map((i) => <Cloud key={i} x={cx + 62 * i - 20} y={34 + 9 * (i % 2)} s={1.9} c={i % 2 ? '#6F7F92' : '#8494A6'} />)}{t > 1700 && t < 3400 && <Path d="M128 66L114 92H126L116 116L142 84H130L140 66Z" fill={GOLD} stroke={DARK} strokeWidth={1.8} opacity={hit(t, 1700, 700) + hit(t, 2500, 700)} />}
    {[0, 1].map((i) => { const x = way(t, 4300 + 120 * i, 6600 + 120 * i, 70 + 44 * i, 236 + 30 * i); return <Who key={i} t={t + 300 * i} fur={i ? HONEY : undefined} x={x} y={190} s={i ? 0.5 : 0.62} go={run * 1.3} yaw={t > 4200 ? 0.8 : 0.1} brow={seg(t, 1700, 2000) * (1 - seg(t, 6600, 6900))} look={[0, -3 * (seg(t, 600, 900) - seg(t, 3500, 3800))]} head={-4 * (seg(t, 600, 900) - seg(t, 3500, 3800))} happy={t > 6900} />; })}
    <Halo x={92} y={140} r={50} o={hit(t, 3700)} /><Arrow a={[128, 86]} b={[214, 86]} k={seg(t, 4300, 5000)} o={1 - seg(t, 6400, 6800)} /></>);
} };
const soonMetro: Part = { s: '地铁 快 到 了 。', at: [500, 1800, 2600, 3100], key: [1, 3], say: 4100, ms: 7600, bg: '#DDE6EE', draw: (t) => {
  const k = seg(t, 600, 7600), x = mix(292, 132, 1 - (1 - k) ** 2);
  return (<><Rect x={0} y={20} width={320} height={28} fill="#FFFFFF" /><Line d="M30 34H290" c={BLUE} w={5} />{[30, 95, 160, 225, 290].map((p, i) => <Circle key={p} cx={p} cy={34} r={8} fill={i === 0 ? GOLD : '#FFFFFF'} stroke={BLUE} strokeWidth={4} />)}<G transform={`translate(${mix(218, 62, seg(t, 600, 3400))} 34)`}><Circle cx={0} cy={0} r={9} fill={RED} stroke="#FFFFFF" strokeWidth={3} /></G>
    <Rect x={0} y={60} width={320} height={84} fill="#AEBBC7" /><Line d="M0 142H320" c="#5F6876" w={5} /><Train x={x} y={138} c={BLUE} /><Circle cx={x + 5} cy={112} r={6} fill={GOLD} /><Path d={`M${x} 108L${x - 80} 92V136L${x} 117Z`} fill={GOLD} opacity={0.3} /><Halo x={x + 40} y={110} r={42} o={hit(t, 500)} />
    <Rect x={0} y={150} width={320} height={50} fill="#D9CBB8" /><Rect x={0} y={150} width={320} height={7} fill={GOLD} />{[0, 1].map((i) => <Who key={i} t={t + 600 * i} fur={i ? SAKURA : undefined} x={44 + 44 * i} y={194} s={i ? 0.56 : 0.64} yaw={0.8} lean={3 * seg(t, 1800, 2200)} happy={t > 3100} />)}</>);
} };

// 没有 … 这么: A does not reach B.
const notSoTall: Part = { s: '我 没有 你 这么 高 。', at: [500, 1600, 2500, 3400, 4100], key: [1, 3], say: 5100, ms: 8700, bg: '#CDEBDD', draw: (t) => {
  const a = seg(t, 600, 1000), b = seg(t, 2500, 2900), gap = seg(t, 3400, 4000);
  return (<><Ground y={176} c="#8CCFA6" /><Rect x={150} y={18} width={16} height={162} rx={3} fill="#FFFFFF" stroke={DARK} strokeWidth={2.5} />{Array.from({ length: 9 }, (_, i) => <Line key={i} d={`M150 ${30 + 17 * i}H${i % 2 ? 156 : 160}`} c={DARK} w={2} />)}
    <Who t={t} x={88} y={186} s={0.62} yaw={0.5} look={[1, -2 * b]} brow={0.4 * gap} /><Who t={t} fur={MINT} x={232} y={186} s={0.98} yaw={-0.4} happy={t > 4000} /><Halo x={88} y={130} r={42} o={hit(t, 500)} /><Halo x={232} y={88} r={54} o={hit(t, 2500)} />
    <Line d={`M88 92H${mix(88, 158, a)}`} c={RED} w={4} /><Line d={`M232 38H${mix(232, 158, b)}`} c={GREEN} w={4} /><Arrow a={[127, 88]} b={[127, 44]} k={gap} c={RED} w={5} /><Rect x={152} y={38} width={12} height={54} fill={GOLD} opacity={0.8 * gap} /></>);
} };
const notSoFast: Part = { s: '坐 公交车 没有 坐 地铁 那么 快 。', at: [400, 900, 2000, 3000, 3400, 4300, 4800], key: [2, 5], say: 5700, ms: 9200, bg: '#CFE6F7', draw: (t) => {
  const b = mix(46, 150, seg(t, 3600, 8200)), m = mix(286, 24, seg(t, 3600, 5600));
  return (<><Cloud x={60} y={22} s={0.7} /><Cloud x={220} y={26} s={0.8} /><Rect x={0} y={44} width={320} height={60} fill="#B9C7BE" /><Line d="M0 98H320" c="#FFFFFF" w={3} /><Rect x={0} y={112} width={320} height={88} fill="#8A7460" /><Rect x={0} y={122} width={320} height={66} fill="#4A4F5A" /><Line d="M0 184H320" c="#8F99A8" w={4} />
    {[74, 152].map((y) => <G key={y} transform={`translate(${300} ${y - 32})`}><Line d="M0 0V46" c={DARK} w={4} /><Path d="M1 0H19V14H1Z" fill={RED} /></G>)}
    <Bus x={b} y={98} /><G transform={`translate(${310 - m} 0) scale(-1 1)`}><Train x={0} y={180} n={2} c={RED} /></G>{t > 3800 && t < 5600 && [0, 1, 2].map((i) => <Line key={i} d={`M${Math.max(6, 310 - m - 206 - 12 * i)} ${138 + 13 * i}h-24`} c="#FFFFFF" w={3} />)}
    <Halo x={46} y={74} r={42} o={hit(t, 800)} /><Halo x={44} y={152} r={38} o={hit(t, 3300)} /><Arrow a={[200, 76]} b={[272, 76]} k={seg(t, 5900, 6500)} c={RED} w={5} /></>);
} };

// 学了三年: how long goes after the verb.
const threeYears: Part = { s: '我 学 了 三 年 汉语 。', at: [500, 1300, 2000, 3000, 4100, 4700], key: [3, 4], say: 5600, ms: 9200, bg: '#FFE9C9', draw: (t) => (<>
  <Ground y={172} c="#E9C27A" /><Who t={t} x={72} y={196} s={0.86} legs={false} shadow={false} nod={4 * (1 - seg(t, 5000, 5300))} look={[2 * wave(t, 900), 2]} happy={t > 5000} armL={{ a: 32, e: -56 }} armR={{ a: 32, e: -56 }} /><Desk x={14} y={158} w={118} /><Book x={72} y={144} read={(t / 2400) % 1} /><Halo x={72} y={104} r={44} o={hit(t, 500)} /><Halo x={72} y={146} r={42} o={hit(t, 1300)} />
  {[0, 1, 2].map((i) => { const k = t > 2900 + 400 * i ? pop(t, 2900 + 400 * i) : 0; return <G key={i}>{k > 0 && <><Page x={176 + 54 * i} y={64} s={0.68 * k} day={-1} />{[0, 1, 2, 3, 4, 5].map((c) => <Line key={c} d={`M${160 + 54 * i + 13 * (c % 3)} ${62 + 13 * Math.floor(c / 3)}l7 6`} c={GREEN} w={2.6} o={seg(t, 3000 + 400 * i + 50 * c, 3080 + 400 * i + 50 * c)} />)}</>}</G>; })}
  <Rect x={154} y={102} width={152} height={16} rx={8} fill="#FFFFFF" stroke={DARK} strokeWidth={2.5} /><Rect x={157} y={105} width={146 * seg(t, 2800, 4300)} height={10} rx={5} fill={GREEN} />{t > 4700 && <G transform={`translate(230 146) scale(${pop(t, 4700)})`}><Circle cx={0} cy={0} r={23} fill="#FFFFFF" stroke={RED} strokeWidth={4} /><Zh /></G>}
</>) };
const aMoment: Part = { s: '请 等 一会儿 。', at: [500, 1400, 2500], key: [2], say: 3700, ms: 7600, bg: '#CDEBDD', draw: (t) => (<>
  <Ground y={172} c="#A9D9C0" /><Who t={t} x={68} y={190} s={0.8} yaw={0.4} happy mouth={(seg(t, 400, 500) - seg(t, 2200, 2400)) * 0.4} armR={{ a: 62, e: 104, r: 1.1 }} /><Who t={t} fur={HONEY} x={254} y={190} s={0.64} yaw={-0.6} head={4 * wave(t, 1500) * seg(t, 1400, 1700)} /><Halo x={254} y={128} r={42} o={hit(t, 1400)} />
  <Clock x={162} y={70} r={38} h={9 + 0.16 * seg(t, 2500, 5400)} /><Path d={`M162 70V43A27 27 0 0 1 ${162 + 27 * Math.sin(2 * Math.PI * 0.16 * seg(t, 2500, 5400))} ${70 - 27 * Math.cos(2 * Math.PI * 0.16 * seg(t, 2500, 5400))}Z`} fill={GREEN} opacity={0.5} /><Halo x={162} y={70} r={42} o={hit(t, 2500, 1200)} />
</>) };

// ---- HSK 3 ----

// 听不懂, 吃不完, 走得到: does it work out?
const tooFast: Part = { s: '你 说 得 太 快 ， 我 听 不 懂 。', at: [400, 900, 1300, 1700, 2000, 3100, 3600, 4300, 4700], key: [7], say: 5600, ms: 9200, bg: '#FBE3E6', draw: (t) => {
  const lost = seg(t, 3000, 3300);
  return (<><Ground y={172} c="#E9C7B0" /><Who t={t} fur={SAKURA} x={58} y={190} s={0.8} yaw={0.7} mouth={0.45 + 0.4 * wave(t, 130)} armR={{ a: 60, e: 50 + 20 * wave(t, 260) }} /><Who t={t} x={256} y={190} s={0.76} yaw={-0.5} brow={lost} frown={lost} head={5 * lost * wave(t, 1500)} armL={{ a: mix(20, 46, lost), e: mix(10, -165, lost), r: 1 + 0.5 * lost }} />
    {t > 900 && [0, 1, 2, 3, 4, 5].map((i) => { const p = (t / 620 + i / 6) % 1; return <Scribble key={i} x={mix(104, 214, p)} y={92 + 32 * seeded(i) - 16 * bell(p)} s={0.7} c={i % 2 ? RED : INK} k={bell(p)} />; })}
    <Halo x={58} y={110} r={42} o={hit(t, 400)} /><Halo x={256} y={118} r={42} o={hit(t, 3100)} />{t > 4300 && <Ask x={256} y={46} s={1.5 * pop(t, 4300)} />}</>);
} };
const tooMuch: Part = { s: '这么 多 菜 ， 我们 吃 不 完 。', at: [500, 900, 1300, 2400, 3100, 4500, 4900], key: [5], say: 5800, ms: 9400, bg: '#FFE9C9', draw: (t) => {
  const eat = seg(t, 3000, 3200) - seg(t, 4300, 4500), full = seg(t, 4400, 4800);
  return (<><Ground y={178} c="#E9C27A" />{[0, 1].map((i) => <Who key={i} t={t + 250 * i} fur={i ? HONEY : undefined} x={92 + 136 * i} y={180} s={0.78} legs={false} shadow={false} yaw={(i ? -0.3 : 0.3) * (1 - full)} mouth={eat * (0.4 + 0.4 * wave(t, 260, i / 2))} happy={eat > 0.5} lid={full > 0.5 ? 0.6 : undefined} brow={0.8 * full} blush={0.8 * full} armL={{ a: 34, e: mix(-40, -110, full) }} armR={{ a: 34, e: mix(-40 - 100 * eat * (0.5 + 0.5 * wave(t, 520, i / 2)), -110, full) }} />)}
    <Path d="M30 138H290L314 190H6Z" fill="#D59A67" stroke={DARK} strokeWidth={2.5} strokeLinejoin="round" /><Rect x={6} y={190} width={308} height={10} fill={WOOD} />{[0, 1, 2, 3, 4, 5].map((i) => <Dish key={`a${i}`} x={38 + 49 * i} y={148} i={i} full={(t > 300 + 90 * i ? pop(t, 300 + 90 * i) : 0) * (i === 1 || i === 4 ? 1 - seg(t, 3200, 4300) : 1)} />)}{[0, 1, 2, 3, 4].map((i) => <Dish key={`b${i}`} x={62 + 49 * i} y={176} i={i + 1} full={t > 800 + 90 * i ? pop(t, 800 + 90 * i) : 0} />)}
    <Halo x={92} y={92} r={40} o={hit(t, 2400)} /><Halo x={228} y={92} r={40} o={hit(t, 2400)} />{t > 4500 && <No x={160} y={60} s={1.5 * pop(t, 4500)} />}</>);
} };
const walkable: Part = { s: '路 不 远 ， 十 分钟 走 得 到 。', at: [400, 900, 1200, 2100, 2400, 3300, 4000, 5000], key: [6], say: 5900, ms: 9400, bg: '#CFE6F7', draw: (t) => {
  const k = seg(t, 3300, 5000), x = mix(44, 236, k);
  return (<><Sun x={36} y={34} t={t} /><Tree x={112} y={160} s={0.7} c="#5DB58A" /><Tree x={186} y={160} s={0.6} c="#5DB58A" /><Ground y={158} c="#8CCFA6" /><Rect x={0} y={172} width={320} height={22} fill="#E9DCC8" /><Path d="M0 172H320V194H0Z" fill="none" stroke={GOLD} strokeWidth={5} opacity={hit(t, 400)} /><House x={274} y={172} s={0.95} />
    <Clock x={160} y={52} r={33} h={3 + k / 6} /><Path d={`M160 52V28A24 24 0 0 1 ${160 + 24 * Math.sin((Math.PI / 3) * Math.max(k, seg(t, 2100, 2700)))} ${52 - 24 * Math.cos((Math.PI / 3) * Math.max(k, seg(t, 2100, 2700)))}Z`} fill={GREEN} opacity={0.5} /><Halo x={160} y={52} r={37} o={hit(t, 2200, 1100)} />
    <Who t={t} x={x} y={190} s={0.6} go={going(t, 3300, 5000)} yaw={0.7 * (1 - seg(t, 5000, 5300))} happy={t > 5000} />{t > 5000 && <Yes x={274} y={68} s={1.3 * pop(t, 5000)} />}</>);
} };

// 前面来了一辆汽车: first an empty place, and then something new in it.
const carComes: Part = { s: '前面 来 了 一 辆 汽车 。', at: [500, 1700, 2200, 3200, 3500, 4000], key: [1, 2], say: 4900, ms: 8400, bg: '#CFE6F7', draw: (t) => {
  const x = mix(372, 212, 1 - (1 - seg(t, 1500, 3200)) ** 1.5);
  return (<><Sun x={40} y={34} t={t} /><Cloud x={190} y={36} /><Ground y={146} c="#8CCFA6" /><Tree x={146} y={150} s={0.6} /><Rect x={0} y={156} width={320} height={38} fill="#9AA3AD" /><Line d="M110 176H134M154 176H178M198 176H222M242 176H266M286 176H310" c="#FFFFFF" w={4} />
    <Rect x={116} y={62} width={198} height={130} rx={12} fill={GOLD} fillOpacity={0.12} stroke={GOLD} strokeWidth={5} strokeDasharray="10 7" opacity={seg(t, 400, 600) - seg(t, 1700, 2100)} /><G transform={`translate(${x} 188) scale(-1 1)`}><Car x={0} y={0} s={1.9} c={RED} /></G>
    <Who t={t} x={58} y={188} s={0.74} yaw={0.8} mouth={0.5 * bell((t - 2000) / 900)} happy={t > 4200} armR={{ a: mix(20, 82, seg(t, 2000, 2300)), e: 10 }} /><Halo x={212} y={160} r={54} o={hit(t, 4000)} /></>);
} };
const outOfRoom: Part = { s: '房间 里 突然 走 出来 一 个 人 。', at: [500, 900, 2000, 2900, 3300, 4400, 4700, 5000], key: [3, 4], say: 5900, ms: 9400, bg: '#F3E4D2', draw: (t) => {
  const open = seg(t, 1950, 2250), x = way(t, 2800, 4300, 226, 166), wow = seg(t, 2000, 2150);
  return (<><Ground y={166} c="#D9B98C" edge="#C2A072" /><Door x={198} y={172} w={62} h={116} open={open} inside="#6B4A34" />{t > 2300 && <Who t={t} fur={MINT} x={x} y={mix(178, 190, seg(t, 2800, 3600))} s={mix(0.58, 0.74, seg(t, 2800, 3600))} go={going(t, 2800, 4300)} yaw={-0.6 * (1 - seg(t, 4300, 4600))} happy={t > 4400} armL={t > 4400 ? { a: 70, e: 90 + 16 * wave(t, 480) } : undefined} />}{open > 0 && <DoorLeaf x={198} y={172} w={62} h={116} open={open} />}
    <Path d="M198 172V56H260V172Z" fill="none" stroke={GOLD} strokeWidth={7} opacity={hit(t, 600, 1100)} /><Who t={t} x={50} y={190} s={0.7} yaw={0.7} lift={12 * bell((t - 2000) / 350)} brow={wow * (1 - seg(t, 4800, 5100))} mouth={wow * (1 - seg(t, 4600, 4900)) * 0.7} armL={{ a: mix(20, 60, wow * (1 - seg(t, 4600, 4900))), e: 30 }} armR={{ a: mix(20, 60, wow * (1 - seg(t, 4600, 4900))), e: 30 }} /><Line d="M78 74L86 62M88 82L101 75M66 70L67 56" c={RED} w={4} o={hit(t, 2000, 1100)} /><Halo x={166} y={118} r={44} o={hit(t, 5000)} /></>);
} };

// 一边 … 一边 …: both rings turn at the same time.
const musicWork: Part = { s: '他 一边 听 音乐 ， 一边 做 练习 。', at: [500, 1300, 1800, 2200, 3500, 4000, 4400], key: [1, 4], say: 5400, ms: 9400, bg: '#E6DDF2', draw: (t) => {
  const ear = seg(t, 1700, 2000), w = seg(t, 3900, 4200);
  return (<><Ground y={176} c="#D9B98C" /><Who t={t} x={160} y={196} s={0.92} legs={false} shadow={false} head={5 * ear * wave(t, 900)} happy={t > 2200 && w < 0.5} nod={4 * w} look={[0, 2 * w]} hat={ear > 0.5 ? Phones : null} armL={{ a: 32, e: -52 }} armR={{ a: 32 + 3 * w * wave(t, 300), e: -52 + 9 * w * wave(t, 420) }} /><Desk x={78} y={158} w={164} /><Path d="M132 150L196 150L204 164H124Z" fill="#FFFFFF" stroke="#8F99A8" strokeWidth={2} /><Line d={`M138 155H${mix(138, 184, seg(t, 4100, 6400))}M136 160H${mix(136, 180, seg(t, 6400, 8800))}`} c={INK} w={2} />{w > 0.3 && <G transform={`translate(${182 + 5 * wave(t, 420)} 148) scale(0.9)`}><Pencil r={28} /></G>}
    {t > 1300 && <><Busy x={54} y={60} t={t} /><G opacity={ear}>{[0, 1].map((i) => { const p = (t / 1500 + i / 2) % 1; return <G key={i} transform={`translate(${98 - 14 * p + 8 * i} ${74 - 34 * p})`} opacity={bell(p)}><Ellipse cx={0} cy={0} rx={6} ry={4.6} fill={i ? RED : BLUE} /><Line d="M5 -1V-20Q8 -13 14 -12" c={i ? RED : BLUE} w={3} /></G>; })}</G></>}{t > 3500 && <><Busy x={266} y={60} t={t} /><G transform="translate(222 62) scale(0.9)"><Rect x={-13} y={-17} width={26} height={33} rx={3} fill="#FFFFFF" stroke={DARK} strokeWidth={2} /><Line d="M-7 -8H7M-7 0H7M-7 8H2" c={BLUE} w={2.6} /></G></>}<Halo x={160} y={100} r={46} o={hit(t, 500)} /></>);
} };
const phoneWalk: Part = { s: '别 一边 走路 ， 一边 看 手机 。', at: [500, 1500, 2000, 3200, 3700, 4100], key: [1, 3], say: 6100, ms: 9600, bg: '#DDEBF7', draw: (t) => {
  const x = way(t, 1500, 5200, 50, 196), bonk = seg(t, 5150, 5250), ph = seg(t, 3100, 3500);
  return (<><Ground y={164} c="#B9C7BE" /><Tree x={290} y={166} s={0.9} c="#A9D9C0" /><Rect x={232} y={40} width={11} height={150} rx={3} fill="#5F6876" /><Circle cx={237} cy={38} r={13} fill={GOLD} stroke="#5F6876" strokeWidth={4} />
    <Who t={t} x={x - 8 * bell((t - 5200) / 500)} y={190} s={0.74} go={going(t, 1500, 5200)} yaw={0.75} nod={6 * ph * (1 - bonk)} look={[0, 3 * ph * (1 - bonk)]} lean={-9 * bonk} brow={bonk} frown={bonk} lid={t > 5200 && t < 6000 ? 1 : undefined} armR={{ a: mix(20, 40, ph), e: mix(10, 86, ph) }} hold={ph > 0.5 ? <G transform="translate(2 -8) rotate(14)"><Rect x={-8} y={-14} width={16} height={28} rx={3} fill="#3A3338" /><Rect x={-5.5} y={-10} width={11} height={19} fill="#8FD0F5" /></G> : null} />
    <Path d="M222 68L232 80L246 72L242 86L256 92L242 97L244 111L232 103L222 112L220 98L206 94L219 86Z" fill={GOLD} stroke={RED} strokeWidth={2.5} strokeLinejoin="round" opacity={seg(t, 5150, 5250) - seg(t, 5900, 6200)} />{t > 1500 && <><Busy x={80} y={38} t={Math.min(t, 5200)} />{[[108, 46], [120, 32]].map(([fx, fy]) => <G key={fx}><Ellipse cx={fx} cy={fy} rx={6} ry={5} fill={DARK} />{[-6, 0, 6].map((d) => <Circle key={d} cx={fx + 8} cy={fy + d * 0.8} r={2} fill={DARK} />)}</G>)}</>}{t > 3200 && <><Busy x={158} y={38} t={Math.min(t, 5200)} /><Rect x={182} y={23} width={18} height={31} rx={3} fill="#3A3338" /><Rect x={185} y={27} width={12} height={21} fill="#8FD0F5" /></>}{t > 500 && <No x={34} y={38} s={1.25 * pop(t, 500)} />}</>);
} };

// 越来越: step by step, a little more each time.
const colderStill: Part = { s: '天气 越 来 越 冷 了 。', at: [500, 1500, 1800, 2100, 3600, 4400], key: [1, 2, 3], say: 5300, ms: 9000, bg: '#CFE6F7', draw: (t) => {
  const st = [1500, 2700, 3900].reduce((n, a) => n + seg(t, a, a + 400), 0), k = st / 3, v = mix(0.86, 0.14, k);
  return (<><Rect x={0} y={0} width={320} height={200} fill="#8FA9C4" opacity={k * 0.8} /><G opacity={1 - k}><Sun x={44} y={38} t={t} /></G><Ground y={172} c="#8CCFA6" /><Rect x={0} y={172 - 8 * k} width={320} height={28 + 8 * k} fill="#FFFFFF" opacity={k} /><Snow t={t} n={Math.round(6 + 16 * k)} o={Math.min(1, k * 1.4)} />
    <Who t={t} x={104 + (k > 0.6 ? 1.5 * wave(t, 130) : 0)} y={190} s={0.86} happy={k < 0.2} brow={Math.max(0, k * 1.3 - 0.3)} frown={k > 0.6 ? 1 : 0} blush={k} armL={{ a: 24, e: mix(0, -112, seg(k, 0.5, 0.9)) }} armR={{ a: 24, e: mix(0, -112, seg(k, 0.5, 0.9)) }} wear={st > 0.6 ? <><Path d="M72 96Q100 110 128 96L127 109Q100 121 73 109Z" fill={RED} /><Path d="M112 108L124 106L127 136H114Z" fill={RED} /></> : null} hat={st > 1.6 ? <><Path d="M17 42Q17 10 50 9Q83 10 83 42Z" fill={BLUE} stroke="#2F6FD6" strokeWidth={2} /><Rect x={13} y={35} width={74} height={11} rx={5} fill="#FFFFFF" stroke="#9CB6CB" strokeWidth={1.6} /><Circle cx={50} cy={8} r={8} fill="#FFFFFF" stroke="#9CB6CB" strokeWidth={1.6} /></> : null} />
    <G transform="translate(206 138)"><Rect x={-11} y={-104} width={22} height={112} rx={11} fill="#FFFFFF" stroke={DARK} strokeWidth={3} /><Circle cx={0} cy={14} r={17} fill={k > 0.5 ? BLUE : RED} stroke={DARK} strokeWidth={3} /><Rect x={-5} y={-94 * v} width={10} height={94 * v + 12} rx={5} fill={k > 0.5 ? BLUE : RED} /></G>{[0, 1, 2].map((i) => <Arrow key={i} a={[240 + 23 * i, 48 + 22 * i]} b={[240 + 23 * i, 74 + 22 * i]} k={seg(t, 1500 + 1200 * i, 1900 + 1200 * i)} c={BLUE} w={6} />)}</>);
} };
const moreCars: Part = { s: '城市 里 的 汽车 越 来 越 多 。', at: [400, 800, 1100, 1700, 2700, 3000, 3300, 4600], key: [4, 5, 6], say: 5600, ms: 9200, bg: '#FFE9C9', draw: (t) => {
  const at = [1700, 2700, 3200, 3900, 4200, 4500, 4700, 4900], spot = [[150, 158], [60, 158], [244, 190], [110, 190], [226, 158], [30, 190], [176, 190], [298, 158]];
  return (<>{[[6, 70, 40], [50, 96, 36], [90, 78, 44], [138, 112, 38], [180, 86, 42], [226, 100, 38], [268, 74, 48]].map(([x, h, w], i) => <G key={i}><Rect x={x} y={130 - h} width={w} height={h} fill={['#F2B6A0', '#F6DDBB', '#9ED8BF', '#F7B9C4', '#FFFFFF', '#9CC9EC', '#F2B6A0'][i]} stroke={DARK} strokeWidth={2} />{[0, 1, 2].map((r) => <G key={r}><Rect x={x + 7} y={138 - h + 20 * r} width={8} height={10} fill="#FFF3DC" stroke={DARK} strokeWidth={1} /><Rect x={x + w - 15} y={138 - h + 20 * r} width={8} height={10} fill="#FFF3DC" stroke={DARK} strokeWidth={1} /></G>)}</G>)}
    <Rect x={0} y={130} width={320} height={70} fill="#9AA3AD" /><Line d="M0 164H320" c="#FFFFFF" w={3} /><Path d="M4 8H316V128H4Z" fill="none" stroke={GOLD} strokeWidth={6} opacity={hit(t, 400, 1100)} />
    {spot.map(([x, y], i) => t > at[i] && <Car key={i} x={mix(x - 380, x, 1 - (1 - seg(t, at[i], at[i] + 800)) ** 2)} y={y} c={[RED, BLUE, GREEN, GOLD, '#EE6C8A', BLUE, RED, GREEN][i]} s={1.1} />)}</>);
} };
const harderRain: Part = { s: '雨 越 下 越 大 。', at: [500, 1500, 2100, 3300, 3900], key: [1, 3], say: 4800, ms: 8600, bg: '#BFD3E2', draw: (t) => {
  const k = seg(t, 1400, 4300);
  return (<><Rect x={0} y={0} width={320} height={200} fill="#4A5B70" opacity={0.45 * k} /><Ground y={172} c="#7FB794" /><Ellipse cx={220} cy={186} rx={mix(8, 78, k)} ry={mix(2, 8, k)} fill={BLUE} opacity={0.7} />{[0, 1, 2, 3, 4, 5].map((i) => <Cloud key={i} x={10 + 62 * i} y={26 + 8 * (i % 2)} s={mix(1.3, 2, k)} c={i % 2 ? '#8494A6' : '#6F7F92'} />)}
    <Rain t={t} n={mix(7, 52, k)} big={k} /><Who t={t} x={112} y={190} s={0.78} yaw={0.1} brow={k} frown={k > 0.6 ? 1 : 0} armR={{ a: 46, e: 130, r: 1 }} hold={<G transform="translate(-10 0)"><Line d="M10 8L0 -62" c={DARK} w={4.5} /><Path d="M-62 -56A62 50 0 0 1 62 -56Q46 -68 31 -56Q16 -68 0 -56Q-16 -68 -31 -56Q-46 -68 -62 -56Z" fill={RED} stroke="#8E1626" strokeWidth={2} strokeLinejoin="round" /></G>} />
    {[0, 1, 2].map((i) => <Drop key={i} x={236 + 30 * i} y={104} s={(1 + 0.75 * i) * (t > 1500 + 1100 * i ? pop(t, 1500 + 1100 * i) : 0)} />)}</>);
} };

// ---- HSK 4 ----

// 来不及, 来得及: the gold dot is the time it has to be done by.
const noTime: Part = { s: '我 起 晚 了 ， 来不及 吃 早饭 。', at: [400, 900, 1400, 1900, 3100, 4300, 4700], key: [4], say: 5700, ms: 9300, bg: '#FFF3DC', draw: (t) => {
  const up = seg(t, 900, 1300), x = flow(t, [[0, 60], [2700, 60], [4200, 190], [5400, 352], [9300, 352]]), run = going(t, 2700, 5400);
  return (<><Ground y={172} c="#D9B98C" edge="#C2A072" /><BedBack x={60} y={170} /><BedFront x={60} y={170} down={t > 2600 ? 1 : up} />
    <Clock x={140} y={48} r={32} h={mix(8.2, 8.6, seg(t, 0, 2200))} mark={8} arc={RED} /><Circle cx={140} cy={48} r={37} fill="none" stroke={RED} strokeWidth={5} opacity={(seg(t, 1400, 1600)) * (0.6 + 0.4 * wave(t, 600))} />
    <Table x={196} y={138} w={92} h={42} />{[0, 1].map((i) => <Line key={i} d={`M${222 + 16 * i} ${112 - 3 * wave(t, 900, i / 2)}q-5 -6 0 -11t0 -8`} c="#C9BFB4" w={3} o={0.7} />)}<Path d="M208 118H252Q250 138 238 138H222Q210 138 208 118Z" fill="#FFFFFF" stroke={BLUE} strokeWidth={2.5} /><Path d="M258 138Q258 122 270 122Q282 122 282 138Z" fill="#FFF8EA" stroke="#C9BFB4" strokeWidth={2} />
    {x < 345 && <Who t={t} x={x} y={t > 2600 ? 190 : mix(200, 192, up)} s={0.72} legs={t > 2600} shadow={t > 2600} go={run * 1.5} lean={9 * run} yaw={0.8 * run} lid={t < 800 ? 1 : undefined} brow={up} mouth={up * 0.6} armL={t < 2600 ? { a: mix(10, 110, up), e: 30 } : undefined} armR={t < 2600 ? { a: mix(10, 110, up), e: 30 } : undefined} />}{t < 2600 && <BedFront x={60} y={170} down={up} />}
    <Halo x={242} y={122} r={44} o={hit(t, 4500, 1200)} />{t > 3100 && <No x={242} y={72} s={1.3 * pop(t, 3100)} />}</>);
} };
const inTime: Part = { s: '现在 出发 ， 来得及 赶上 火车 。', at: [500, 1400, 2800, 4200, 4800], key: [2], say: 5900, ms: 9600, bg: '#CFE6F7', draw: (t) => {
  const x = way(t, 1400, 4300, 34, 196), on = seg(t, 4300, 4700);
  return (<><Cloud x={250} y={32} /><Ground y={160} c="#D9CBB8" /><Rect x={0} y={148} width={320} height={12} fill="#9AA3AD" /><G transform="translate(126 148) scale(1.35)"><Train x={0} y={0} n={2} c={GREEN} /></G>{on > 0.5 && <G transform="translate(199 101)"><Circle cx={-9} cy={-8} r={4} fill="#FFFFFF" stroke="#BCCFE0" strokeWidth={1.5} /><Circle cx={9} cy={-8} r={4} fill="#FFFFFF" stroke="#BCCFE0" strokeWidth={1.5} /><Circle cx={0} cy={0} r={11} fill="#FFFFFF" stroke="#BCCFE0" strokeWidth={1.5} /><Line d="M-6 -1Q-4 -4 -2 -1M2 -1Q4 -4 6 -1" w={1.8} /><Ellipse cx={0} cy={3} rx={2.2} ry={1.6} fill={INK} /></G>}
    <Clock x={62} y={54} r={36} h={mix(7, 7.5, seg(t, 1400, 4300))} mark={8} arc={GREEN} /><Halo x={62} y={54} r={40} o={hit(t, 500)} /><Circle cx={62} cy={54} r={41} fill="none" stroke={GREEN} strokeWidth={5} opacity={(seg(t, 2800, 3000)) * (0.6 + 0.4 * wave(t, 700))} />
    {on < 1 && <G opacity={1 - on}><Who t={t} x={x} y={mix(194, 182, on)} s={mix(0.62, 0.5, on)} go={going(t, 1400, 4300)} yaw={0.7} happy={t > 2800} wear={<Path d="M78 102L70 104V138L79 142Z" fill={RED} stroke="#8E1626" strokeWidth={2} />} /></G>}<Halo x={210} y={112} r={60} o={hit(t, 4800)} />{t > 4700 && <Yes x={126} y={48} s={1.3 * pop(t, 4700)} />}</>);
} };

export const FILMS_3: Record<string, Part[]> = {
  'zh:会 ， 能 ， 可以': [canSpeak, cannotCome, mayISit],
  'zh:看完，听懂': [readUp, understood, wroteWrong],
  'zh:离这儿很近': [near, farAway],
  'zh:他跑得很快': [speakWell, writeWell],
  'zh:快要 … 了': [soonRain, soonMetro],
  'zh:没有你这么高': [notSoTall, notSoFast],
  'zh:学了三年': [threeYears, aMoment],
  'zh:看得懂，看不懂': [tooFast, tooMuch, walkable],
  'zh:前面来了一辆车': [carComes, outOfRoom],
  'zh:一边 … 一边 …': [musicWork, phoneWalk],
  'zh:越来越 …': [colderStill, moreCars, harderRain],
  'zh:来得及，来不及': [noTime, inTime],
};
