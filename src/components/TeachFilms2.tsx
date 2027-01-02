import { Circle, G, Path, Rect } from 'react-native-svg';
import { BROWN, SAKURA, Tree } from './BearFilms2';
import { bell, BLUE, DARK, Drop, flow, GOLD, GREEN, HONEY, INK, Line, mix, RED, seg, wave, WOOD } from './filmKit';
import { Arrow, Beach, BedBack, BedFront, Bike, Camera, Car, Clock, Cloud, Desk, Door, DoorLeaf, going, Ground, Halo, hit, Laptop, Melon, Moon, Parasol, Part, pop, Room, Slice, Sun, Table, way, Who, Yes } from './teachKit';
import { Bedroom } from './TeachFilms1';

// Grammar films of HSK 3 and of the Spanish course, see TeachFilms1.tsx.

// ---- HSK 3 ----

// 把: first take hold of the thing, then say where it ends up.
const takeMelon: Part = { s: '他 把 西瓜 拿 到 房间 里 了 。', at: [400, 1300, 1800, 3000, 4200, 4500, 4900, 5900], key: [1, 2], say: 6700, ms: 10600, bg: '#CFE6F7', draw: (t) => {
  const lift = seg(t, 2100, 2700), put = seg(t, 4800, 5400), x = flow(t, [[0, 44], [1300, 44], [1900, 74], [3000, 74], [4700, 226], [10600, 226]]), walk = going(t, 1300, 1900) + going(t, 3000, 4700);
  const mx = put > 0 ? mix(x + 22, 276, put) : mix(104, x + 22, lift), my = put > 0 ? mix(148, 131, put) - 10 * bell(put) : mix(166, 148, lift) - 3 * walk * lift * Math.abs(wave(t, 560));
  return (<>
    <Sun x={30} y={32} r={12} t={t} /><Cloud x={104} y={36} s={0.8} /><Ground y={176} c="#8CCFA6" /><Room x={160} y={60} w={150} h={120} /><Rect x={156} y={94} width={10} height={84} fill="#FFF3DC" /><Path d="M162 94L142 86V186L162 180Z" fill={WOOD} stroke={DARK} strokeWidth={2} />
    <Rect x={184} y={74} width={30} height={26} fill="#8FD0F5" stroke="#FFFFFF" strokeWidth={3} /><Table x={250} y={147} w={54} h={30} />
    <Who t={t} x={x} y={188} s={0.62} go={walk} yaw={0.7} happy={put > 0.9} nod={6 * bell((t - 1900) / 900)} armL={{ a: mix(20, 34, lift * (1 - put)), e: mix(10, 56, lift * (1 - put)) }} armR={{ a: mix(20, 30, lift * (1 - put)), e: mix(10, 50, lift * (1 - put)) }} />
    <Halo x={x} y={130} r={38} o={hit(t, 400)} /><Halo x={mx} y={my} r={24} o={seg(t, 1300, 1600) - seg(t, 5600, 5900)} /><Melon x={mx} y={my} />
    <Path d="M160 60H310V180H160Z" fill="none" stroke={GOLD} strokeWidth={7} opacity={hit(t, 4500, 1100)} /><Arrow a={[106, 112]} b={[276, 104]} up={16} k={seg(t, 3000, 4700)} o={1 - seg(t, 5900, 6200)} />
    {t > 5900 && <Yes x={276} y={96} s={pop(t, 5900)} />}
  </>);
} };
const giveBike: Part = { s: '我 把 自行车 送 给 弟弟 了 。', at: [400, 1300, 1700, 3000, 3900, 4200, 5500], key: [1, 2], say: 6300, ms: 10000, bg: '#CDEBDD', draw: (t) => {
  const k = seg(t, 3000, 4700), x = mix(62, 148, k), bx = mix(110, 212, k), got = seg(t, 4900, 5300), back = seg(t, 5000, 5900);
  return (<>
    <Tree x={22} y={170} s={0.7} c="#A9D9C0" /><Tree x={304} y={170} s={0.8} c="#A9D9C0" /><Ground y={172} c="#8CCFA6" />
    <Who t={t} x={mix(x, 112, back)} y={188} s={0.68} go={bell(k) + bell(back) * 0.7} yaw={0.7} happy={got > 0.5} armR={{ a: mix(60, 24, got), e: mix(26, 10, got) }} />
    <Who t={t} fur={HONEY} x={268} y={188} s={0.5} yaw={-0.7} happy={k > 0.6} lift={7 * got * Math.abs(wave(t, 620)) * (1 - seg(t, 7600, 7800))} armL={{ a: mix(20, 74, seg(t, 4300, 4800)), e: mix(10, 26, k) }} armR={{ a: mix(20, 110, got), e: 20 }} />
    <Halo x={62} y={120} r={40} o={hit(t, 400)} /><Halo x={bx} y={164} r={40} o={seg(t, 1300, 1600) - seg(t, 5200, 5500)} /><Bike x={bx} y={190} spin={(bx - 110) * 3.6} />
    <Arrow a={[92, 78]} b={[262, 92]} up={14} k={seg(t, 3000, 4500)} o={1 - seg(t, 5500, 5800)} /><Halo x={268} y={140} r={34} o={hit(t, 4200)} />
    {t > 5500 && <Yes x={268} y={88} s={pop(t, 5500)} />}
  </>);
} };

// 才 and 就: the gold dot is the time one expects, the hand is when it happens.
const onlyAtNine: Part = { s: '八 点 上课 ， 他 九 点 才 来 。', at: [500, 800, 1500, 2700, 3700, 4000, 4700, 5300], key: [6], say: 6300, ms: 10000, bg: '#FFF3DC', draw: (t) => {
  const h = mix(8, 9, seg(t, 2900, 4300)), come = way(t, 5200, 6000, 346, 262), late = seg(t, 4500, 4800);
  return (<>
    <Ground y={170} c="#D9B98C" edge="#C2A072" /><Rect x={20} y={26} width={96} height={56} rx={4} fill={GREEN} stroke={WOOD} strokeWidth={5} /><Line d="M34 46H84M34 60H70" c="#CDEBDD" w={3.5} o={seg(t, 1500, 1900)} />
    <Door x={278} y={172} w={44} h={92} open={seg(t, 4900, 5200)} />
    {[0, 1].map((i) => <Who key={i} t={t + 700 * i} fur={i ? SAKURA : HONEY} x={42 + 56 * i} y={182} s={0.52} legs={false} shadow={false} yaw={seg(t, 5300, 5600) * 0.8} look={[0, -1.5 * (1 - seg(t, 5300, 5600))]} />)}
    {[14, 70, 158].map((x, i) => <G key={x}><Desk x={x} y={158} w={i === 2 ? 52 : 48} /></G>)}
    <Path d="M166 156V126H202V156" fill="none" stroke={DARK} strokeWidth={3} strokeDasharray="6 5" /><Halo x={184} y={140} r={28} o={hit(t, 2700, 1200)} c={RED} />
    <Clock x={184} y={62} r={42} h={h} mark={8} arc={RED} /><Halo x={68} y={54} r={46} o={hit(t, 1500)} /><Circle cx={184} cy={62} r={47} fill="none" stroke={GOLD} strokeWidth={6} opacity={hit(t, 700)} /><Circle cx={184} cy={62} r={47} fill="none" stroke={RED} strokeWidth={6} opacity={late * (0.6 + 0.4 * wave(t, 700))} />
    {t > 5100 && <><Who t={t} x={come} y={190} s={0.62} go={going(t, 5200, 6000) * 1.4} yaw={-0.7} lean={-8 * going(t, 5200, 6000)} brow={0.9} mouth={0.4 + 0.3 * wave(t, 420)} blush={0.8} wear={<Line d="M80 102L112 140" c={BLUE} w={5} />} />{[0, 0.5].map((q) => { const p = (t / 800 + q) % 1; return <Drop key={q} x={come + (q ? 30 : -30)} y={96 + 18 * p} o={bell(p) * seg(t, 5700, 6000)} s={0.9} />; })}</>}
  </>);
} };
const atFive: Part = { s: '她 每 天 五 点 就 起床 了 。', at: [500, 1200, 1500, 2700, 3000, 3800, 4700, 5300], key: [5], say: 6200, ms: 9800, bg: '#E6DDF2', draw: (t) => (<>
  <Bedroom t={t} day={0.04} h={mix(3.6, 5, seg(t, 1900, 3000))} mark={7} arc={t > 3600 ? GREEN : undefined} up={seg(t, 4600, 5200)} asleep={t < 4500} />
  <Halo x={84} y={112} r={34} o={hit(t, 500)} /><Circle cx={164} cy={62} r={33} fill="none" stroke={GREEN} strokeWidth={5} opacity={seg(t, 3600, 3900) * (0.6 + 0.4 * wave(t, 700))} /><Circle cx={164} cy={62} r={33} fill="none" stroke={GOLD} strokeWidth={5} opacity={hit(t, 2700)} />
  <Rect x={200} y={20} width={96} height={84} rx={10} fill="none" stroke={GOLD} strokeWidth={5} opacity={hit(t, 1300)} />
</>) };

// 被: the thing comes first, and something happens to it.
const camera: Part = { s: '我 的 相机 被 弟弟 拿 走 了 。', at: [400, 700, 1200, 2500, 2900, 3800, 4600, 5400], key: [3], say: 6300, ms: 10000, bg: '#F3E4D2', draw: (t) => {
  const x = flow(t, [[0, 350], [2500, 350], [3600, 214], [4200, 214], [5300, 352], [10000, 352]]), took = seg(t, 3800, 4150), sneak = going(t, 2500, 3600), run = seg(t, 4200, 4400), see = seg(t, 5300, 5500);
  return (<>
    <Ground y={172} c="#D9B98C" edge="#C2A072" /><Rect x={122} y={18} width={70} height={52} rx={5} fill="#8FD0F5" stroke="#FFFFFF" strokeWidth={5} />
    <Who t={t} x={66} y={188} s={0.74} yaw={flow(t, [[0, 0.7], [1900, 0.7], [2400, -0.8], [5200, -0.8], [5500, 0.8], [10000, 0.8]])} happy={t < 1900} brow={see} mouth={see * (1 - seg(t, 7000, 7400)) * 0.8} frown={see} armR={{ a: mix(20, 78, see), e: mix(10, 60, see) }} armL={{ a: mix(20, 70, see), e: mix(10, 70, see) }} />
    <Table x={122} y={142} w={78} h={36} />
    <Halo x={66} y={110} r={40} o={hit(t, 400)} /><Halo x={160} y={129} r={28} o={seg(t, 1200, 1500) - seg(t, 3700, 3900)} />
    {took < 0.5 ? <Camera x={160} y={130} s={1.15} /> : <Camera x={160} y={130} s={1.15} ghost />}
    {x < 345 && <Who t={t} fur={HONEY} x={x} y={188} s={0.54} go={sneak * 0.7 + run * 1.5} yaw={run > 0.5 ? 0.85 : -0.8} lean={run * 10 - 4 * sneak} happy={run > 0.3} armL={run > 0.5 ? undefined : { a: mix(30, 100, seg(t, 3600, 3850)), e: 20, r: 1 + 0.6 * seg(t, 3600, 3850) }} armR={{ a: 50, e: 60 }} hold={run > 0.5 ? <Camera x={0} y={-4} s={1.5} /> : null} holdL={took >= 0.5 && run <= 0.5 ? <Camera x={0} y={-4} s={1.5} /> : null} />}
    <Halo x={214} y={146} r={36} o={hit(t, 2900, 1100)} /><Arrow a={[176, 104]} b={[300, 104]} up={12} k={seg(t, 4200, 5100)} c={RED} />
  </>);
} };
const eaten: Part = { s: '西瓜 被 孩子 吃 完 了 。', at: [500, 1700, 2200, 3200, 5600, 6100], key: [1], say: 6900, ms: 10400, bg: '#CDEBDD', draw: (t) => {
  const bite = [3200, 4000, 4800], left = bite.map((b) => 1 - seg(t, b + 100, b + 600)), eat = seg(t, 3000, 3200) - seg(t, 5500, 5700), full = seg(t, 5600, 5900);
  return (<>
    <Sun x={284} y={34} r={13} t={t} /><Ground y={170} c="#8CCFA6" />
    <Who t={t} fur={HONEY} x={way(t, 1300, 2300, -30, 92)} y={192} s={0.72} go={going(t, 1300, 2300)} yaw={0.6 * (1 - full)} happy={full > 0.5 || eat > 0.5} mouth={eat * (0.45 + 0.4 * wave(t, 260))} blush={0.7 * full} armR={{ a: mix(20, 44, Math.max(eat, full)), e: mix(10, eat > 0 ? -150 : -110, Math.max(eat, full)) }} armL={{ a: mix(20, 44, full), e: mix(10, -110, full) }} />
    <Halo x={92} y={120} r={42} o={hit(t, 2200)} /><Table x={144} y={142} w={160} h={38} />
    {left.map((l, i) => <G key={i}><Halo x={174 + 50 * i} y={130} r={24} o={(seg(t, 500, 800) - seg(t, 2900, 3100)) * 0.9} /><Slice x={174 + 50 * i} y={127} left={l} s={1.35} /></G>)}
    {t > 5600 && [0, 1, 2].map((i) => <Line key={i} d={`M${162 + 50 * i} 108l6 6l12 -14`} c={GREEN} w={5} o={seg(t, 5600 + 120 * i, 5750 + 120 * i)} />)}
  </>);
} };

// ---- Spanish ----

/** ser: what does not change when the light does. */
const City = ({ k }: { k: number }) => <>{[[6, 60, 40], [52, 96, 34], [92, 74, 42], [140, 124, 38], [184, 84, 40], [230, 108, 36], [272, 66, 44]].map(([x, h, w], i) => { const g = seg(k, Math.abs(i - 3) * 0.2, Math.abs(i - 3) * 0.2 + 0.4); return g > 0 && <G key={i} transform={`translate(0 ${(1 - g) * (h + 10)})`}><Rect x={x} y={176 - h} width={w} height={h} fill={['#F2B6A0', '#F6DDBB', '#9ED8BF', '#F7B9C4', '#F6DDBB', '#9CC9EC', '#F2B6A0'][i]} stroke={DARK} strokeWidth={2} />{Array.from({ length: Math.floor(h / 20) }, (_, r) => <G key={r}><Rect x={x + 7} y={184 - h + 20 * r} width={8} height={10} fill="#FFF3DC" stroke={DARK} strokeWidth={1} /><Rect x={x + w - 15} y={184 - h + 20 * r} width={8} height={10} fill="#FFF3DC" stroke={DARK} strokeWidth={1} /></G>)}</G>; })}</>;
const bigCity: Part = { s: 'La ciudad es muy grande.', at: [500, 800, 2000, 2900, 3300], key: [2], say: 4500, ms: 8600, bg: '#BFE3F7', draw: (t) => {
  const night = bell((t - 4400) / 2600);
  return (<><Rect x={0} y={0} width={320} height={200} fill="#2E3A70" opacity={night} /><G opacity={1 - night}><Sun x={60} y={40} t={t} /></G><G opacity={night}><Moon x={262} y={38} /></G><City k={mix(0.5, 1, seg(t, 2700, 3900)) * seg(t, 200, 1200)} /><Ground y={174} c="#B9C7BE" />
    <Who t={t} x={160} y={196} s={0.42} look={[0, -2]} head={-4 * seg(t, 2900, 3300)} mouth={0.5 * seg(t, 2900, 3300)} /><Arrow a={[132, 30]} b={[18, 30]} k={seg(t, 3200, 3800)} o={1 - seg(t, 7000, 7400)} /><Arrow a={[188, 30]} b={[302, 30]} k={seg(t, 3200, 3800)} o={1 - seg(t, 7000, 7400)} /></>);
} };
// estar: how someone is now. Before it was different, and it will be again.
const tired: Part = { s: 'Estoy cansado.', at: [2400, 3000], key: [0], say: 4000, ms: 7800, bg: '#FFE9C9', draw: (t) => {
  const low = seg(t, 2000, 2900), v = mix(1, 0.16, low), play = 1 - low;
  return (<><Ground y={172} c="#E9C27A" />
    <Who t={t} x={126} y={190} s={0.86} lift={play * 10 * Math.abs(wave(t, 700))} happy={low < 0.3} lid={low > 0.5 ? 0.55 + 0.2 * wave(t, 2400) : undefined} brow={0.8 * low} frown={low} nod={8 * low} lean={5 * low} armL={{ a: mix(110, 10, low), e: mix(20, 4, low) }} armR={{ a: mix(110, 10, low), e: mix(20, 4, low) }} />
    <G transform="translate(238 84)"><Rect x={-22} y={-44} width={44} height={88} rx={8} fill="#FFFFFF" stroke={DARK} strokeWidth={4} /><Rect x={-9} y={-53} width={18} height={9} rx={2} fill={DARK} /><Rect x={-16} y={38 - 76 * v} width={32} height={76 * v} rx={4} fill={v > 0.45 ? GREEN : RED} /></G>
    <Drop x={172} y={78 + 16 * ((t / 1100) % 1)} o={low * bell((t / 1100) % 1)} /><Halo x={238} y={84} r={56} o={hit(t, 2400)} /></>);
} };
const nearBeach: Part = { s: 'El hotel está cerca de la playa.', at: [500, 800, 2000, 3100, 3600, 3800, 4100], key: [2], say: 5300, ms: 9000, bg: '#CFE6F7', draw: (t) => {
  const drop = seg(t, 2000, 2400);
  return (<><Sun x={286} y={34} t={t} /><Cloud x={150} y={32} /><Ground y={172} c="#F6DDA4" /><Beach x={226} t={t} /><Parasol x={216} y={176} s={0.9} />
    <Rect x={38} y={74} width={86} height={102} fill="#FFFFFF" stroke={DARK} strokeWidth={2.5} /><Rect x={32} y={66} width={98} height={10} rx={2} fill={RED} />{[0, 1, 2].map((r) => [0, 1, 2].map((c) => (r === 2 && c === 1 ? null : <Rect key={`${r}${c}`} x={48 + 25 * c} y={86 + 28 * r} width={16} height={18} fill="#8FD0F5" stroke={DARK} strokeWidth={1.6} />)))}<Rect x={71} y={146} width={20} height={30} fill={WOOD} />
    {[62, 81, 100].map((x) => <Path key={x} transform={`translate(${x} 57) scale(0.62)`} d="M0 -9L2.6 -3L9 -2.5L4 1.8L5.6 8L0 4.6L-5.6 8L-4 1.8L-9 -2.5L-2.6 -3Z" fill={GOLD} stroke={DARK} strokeWidth={1.5} />)}
    <Halo x={81} y={122} r={60} o={hit(t, 700)} />{t > 2000 && <G transform={`translate(81 ${mix(-20, 52, drop)})`}><Path d="M0 0Q-17 -20 -17 -31A17 17 0 0 1 17 -31Q17 -20 0 0Z" fill={RED} stroke="#8E1626" strokeWidth={2} /><Circle cx={0} cy={-31} r={6.5} fill="#FFFFFF" /></G>}
    <Arrow a={[136, 150]} b={[186, 150]} k={seg(t, 3100, 3500)} /><Halo x={262} y={164} r={38} o={hit(t, 4100)} /></>);
} };

// para points ahead to the aim, por back to the reason, or through a place.
const Coins = ({ x, y, n }: { x: number; y: number; n: number }) => <>{Array.from({ length: Math.floor(n) }, (_, i) => <G key={i} transform={`translate(${x + 22 * ((i % 3) - 1) + 3 * (Math.floor(i / 3) % 2)} ${y - 8 * Math.floor(i / 3)})`}><Path d="M-10 -3V3A10 4.5 0 0 0 10 3V-3Z" fill="#D9963A" /><Path d="M-10 -3A10 4.5 0 0 1 10 -3A10 4.5 0 0 1 -10 -3Z" fill={GOLD} stroke="#D9963A" strokeWidth={1.4} /></G>)}</>;
const toEarn: Part = { s: 'Trabajo para ganar dinero.', at: [500, 2000, 3000, 3600], key: [1], say: 4700, ms: 8400, bg: '#CDEBDD', draw: (t) => {
  const a = 4 * wave(t, 260);
  return (<><Ground y={172} c="#A9D9C0" /><Who t={t} x={74} y={194} s={0.8} yaw={0.15} nod={3} legs={false} shadow={false} look={[0, 2]} happy={t > 4200} armL={{ a: 26, e: -46 + a }} armR={{ a: 26, e: -46 - a }} /><Desk x={20} y={154} w={108} /><Laptop x={74} y={154} />
    <Halo x={74} y={112} r={44} o={hit(t, 500)} /><Path d="M216 176V150H292V176Z" fill={WOOD} stroke={DARK} strokeWidth={2.5} /><Path d="M210 142H298V152H210Z" fill="#D59A67" stroke={DARK} strokeWidth={2} /><G opacity={0.35 + 0.65 * seg(t, 3400, 3700)}><Coins x={252} y={136} n={3 + 12 * seg(t, 3200, 4800)} /></G><Halo x={254} y={124} r={42} o={hit(t, 3600)} />
    <Arrow a={[112, 78]} b={[242, 82]} up={18} k={seg(t, 2000, 2900)} c={RED} /></>);
} };
const jam: Part = { s: 'Llegamos tarde por el tráfico.', at: [500, 1400, 2700, 3500, 3800], key: [2], say: 4900, ms: 8600, bg: '#FFE9C9', draw: (t) => {
  const red = 0.5 + 0.5 * wave(t, 900);
  return (<><Ground y={150} c="#9AA3AD" /><Line d="M150 176H320" c="#FFFFFF" w={3.5} /><Rect x={0} y={150} width={138} height={50} fill="#D9CBB8" />
    <Clock x={42} y={50} r={30} h={9.5} mark={9} arc={RED} /><Halo x={42} y={50} r={32} o={hit(t, 1400)} c={RED} />
    {[0, 1].map((i) => <Who key={i} t={t + 500 * i} fur={i ? HONEY : undefined} x={way(t, 0, 1300, 190 + 46 * i, 46 + 46 * i)} y={190} s={i ? 0.56 : 0.64} go={going(t, 0, 1300) * (t < 1300 ? 1 : 0)} yaw={t < 1300 ? -0.7 : 0.1} brow={0.8} frown={t > 1400 ? 1 : 0} blush={0.6} mouth={t < 1400 ? 0.5 : 0} />)}
    <G opacity={0.3 + 0.7 * seg(t, 2500, 2800)}>{[[172, 166, RED], [236, 166, BLUE], [298, 166, GOLD], [196, 198, GREEN], [262, 198, '#EE6C8A'], [322, 198, BLUE]].map(([x, y, c], i) => <G key={i}><Car x={(x as number) + 1.5 * Math.max(0, wave(t, 1300, i / 6))} y={y as number} c={c as string} s={0.95} /><Circle cx={(x as number) - 27} cy={(y as number) - 13} r={3} fill={RED} opacity={red} /></G>)}</G>
    <Halo x={246} y={160} r={44} o={hit(t, 3800)} c={RED} /><Arrow a={[246, 120]} b={[96, 92]} up={22} k={seg(t, 2700, 3600)} c={RED} /></>);
} };
const stroll: Part = { s: 'Paseamos por el centro.', at: [500, 2000, 2800, 3200], key: [1], say: 4300, ms: 8200, bg: '#CFE6F7', draw: (t) => {
  const x = way(t, 300, 7800, 20, 236);
  return (<><Cloud x={260} y={26} s={0.8} /><G opacity={0.45 + 0.55 * seg(t, 2700, 3200)}>{[[70, 70, '#F7B9C4'], [122, 88, '#F6DDBB'], [176, 74, '#9ED8BF'], [226, 84, '#F2B6A0']].map(([a, h, c]) => <G key={a}><Rect x={a as number} y={150 - (h as number)} width={48} height={h as number} fill={c as string} stroke={DARK} strokeWidth={2} /><Path d={`M${(a as number) + 6} 118H${(a as number) + 42}V126H${(a as number) + 6}Z`} fill={RED} /><Rect x={(a as number) + 12} y={126} width={24} height={24} fill="#8FD0F5" stroke={DARK} strokeWidth={1.6} /><Rect x={(a as number) + 9} y={158 - (h as number)} width={10} height={14} fill="#FFF3DC" stroke={DARK} strokeWidth={1.4} /><Rect x={(a as number) + 29} y={158 - (h as number)} width={10} height={14} fill="#FFF3DC" stroke={DARK} strokeWidth={1.4} /></G>)}</G>
    <Ground y={150} c="#E9DCC8" edge="#C2AC86" /><Arrow a={[18, 172]} b={[300, 172]} k={seg(t, 2000, 3600)} c={RED} w={7} o={0.9} />
    {[0, 1].map((i) => <Who key={i} t={t + 280 * i} fur={i ? SAKURA : undefined} x={x + 40 * i} y={192} s={0.6} go={going(t, 300, 7800) * 0.8} yaw={0.55} happy={wave(t, 3000, i / 2) > 0} />)}</>);
} };

// Two past tenses: the wide band is what was going on, the dot is what happened once.
const Line2 = ({ t, from, dot }: { t: number; from: number; dot: number }) => <G><Rect x={0} y={174} width={320} height={26} fill="#FFFFFF" opacity={0.92} /><Line d="M14 187H306" c="#C9BFB4" w={3} /><Path d={`M20 179H${20 + Math.max(0, 276 * Math.min(1, (t - from) / (dot + 1500 - from)))}V195H20Z`} fill={BLUE} opacity={t > from ? 0.7 : 0} />{t > dot && <><Circle cx={20 + (276 * (dot - from)) / (dot + 1500 - from)} cy={187} r={10.5 * pop(t, dot)} fill={RED} stroke="#FFFFFF" strokeWidth={3} /></>}</G>;
const sunny: Part = { s: 'Hacía sol y fuimos a la playa.', at: [500, 900, 2600, 3100, 4100, 4300, 4600], key: [0, 3], say: 5600, ms: 9400, bg: '#BFE3F7', draw: (t) => {
  return (<><Sun x={70} y={48} r={23} t={t * 2} /><Halo x={70} y={48} r={38} o={hit(t, 600, 1300)} /><Cloud x={190} y={36} s={0.7} /><Ground y={150} c="#F6DDA4" /><Beach x={226} t={t} /><Parasol x={206} y={162} s={0.95} />
    {[0, 1].map((i) => <Who key={i} t={t + 300 * i} fur={i ? HONEY : undefined} x={way(t, 3000, 4500, -70 + 44 * i, 118 + 44 * i)} y={172} s={0.54} go={going(t, 3000, 4500)} yaw={0.6} happy armR={{ a: mix(30, 110, seg(t, 4600, 4900)), e: 20 }} />)}
    <Halo x={250} y={150} r={38} o={hit(t, 4600)} /><Line2 t={t} from={500} dot={3100} /></>);
} };
const sleepy: Part = { s: 'Estaba cansada y me acosté pronto.', at: [500, 1000, 2700, 3200, 3500, 4600], key: [0, 4], say: 5700, ms: 9400, bg: '#E6DDF2', draw: (t) => {
  const bed = seg(t, 3100, 3700), yawn = bell((t - 900) / 1500);
  return (<><Ground y={164} c="#D9B98C" /><Rect x={24} y={24} width={60} height={50} rx={6} fill="#4A5596" stroke="#FFFFFF" strokeWidth={5} /><Moon x={58} y={48} s={0.9} /><Clock x={126} y={48} r={23} h={8.5} /><Halo x={126} y={48} r={26} o={hit(t, 4600)} />
    <BedBack x={236} y={160} /><Who t={t} fur={SAKURA} x={flow(t, [[0, 120], [2500, 120], [3300, 236], [9400, 236]])} y={mix(172, 194, bed)} s={mix(0.68, 0.76, bed)} legs={bed < 0.3} shadow={bed < 0.2} go={going(t, 2500, 3200) * 0.7} yaw={0.6 * going(t, 2500, 3200)} lid={bed > 0.6 ? 1 : 0.5 + 0.4 * yawn} mouth={yawn * 0.9} brow={0.6 * (1 - bed)} nod={4 * (1 - bed)} armR={{ a: mix(16, 44, yawn), e: mix(6, -160, yawn), r: 1 + 0.5 * yawn }} /><BedFront x={236} y={160} down={1 - bed} />
    {bed > 0.9 && [0, 1].map((i) => { const p = (t / 1900 + i / 2) % 1; return <G key={i} transform={`translate(${274 + 16 * p} ${70 - 30 * p}) scale(${0.5 + 0.5 * p})`} opacity={bell(p)}><Line d="M-6 -7H6L-6 7H6" c="#5A6BB0" w={4} /></G>; })}
    <Line2 t={t} from={500} dot={3500} /></>);
} };
const tenOClock: Part = { s: 'Eran las diez cuando llegó Carlos.', at: [500, 900, 1200, 2700, 3400, 4000], key: [0, 4], say: 5100, ms: 8800, bg: '#F3E4D2', draw: (t) => {
  const open = seg(t, 2900, 3300), x = way(t, 3300, 4200, 290, 216);
  return (<><Ground y={156} c="#D9B98C" edge="#C2A072" /><Rect x={22} y={34} width={60} height={50} rx={6} fill="#2E3A70" stroke="#FFFFFF" strokeWidth={5} /><Moon x={56} y={58} s={0.8} />
    <Clock x={152} y={54} r={34} h={10} /><Halo x={152} y={54} r={38} o={hit(t, 1100, 1300)} /><Door x={252} y={162} w={52} h={104} open={open} inside="#2E3A70" />
    <Path d="M30 118H120A12 12 0 0 1 132 130V164H18V130A12 12 0 0 1 30 118Z" fill={BLUE} stroke="#2F6FD6" strokeWidth={2.5} /><Who t={t} x={76} y={180} s={0.66} legs={false} shadow={false} yaw={mix(0, 0.8, seg(t, 3000, 3300))} happy={t > 4000} armR={{ a: mix(20, 100, seg(t, 4000, 4300)), e: mix(10, 40 + 20 * wave(t, 500), seg(t, 4000, 4300)) }} /><Rect x={12} y={150} width={126} height={20} rx={9} fill={BLUE} stroke="#2F6FD6" strokeWidth={2.5} />
    {t > 3250 && <Who t={t} fur={BROWN} x={x} y={174} s={0.62} go={going(t, 3300, 4200)} yaw={-0.6} happy={t > 4000} armL={{ a: mix(20, 104, seg(t, 4100, 4400)), e: mix(10, 40 + 20 * wave(t, 460), seg(t, 4100, 4400)) }} />}{open > 0 && <DoorLeaf x={252} y={162} w={52} h={104} open={open} />}
    <Halo x={216} y={112} r={36} o={hit(t, 4000)} /><Line2 t={t} from={500} dot={3400} /></>);
} };

export const FILMS_2: Record<string, Part[]> = {
  'zh:把书放在桌子上': [takeMelon, giveBike],
  'zh:九点才来': [onlyAtNine, atFive],
  'zh:相机被弟弟拿走了': [camera, eaten],
  'es:ser 还是 estar': [bigCity, tired, nearBeach],
  'es:为了、因为：para 和 por': [toEarn, jam, stroll],
  'es:两种过去时怎么选': [sunny, sleepy, tenOClock],
};
