import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { MINT, SAKURA, Tree } from './BearFilms2';
import { bell, BLUE, DARK, flow, GOLD, GREEN, HONEY, INK, Line, mix, RED, seg, wave, WOOD } from './filmKit';
import { Arrow, BedBack, BedFront, Busy, Clock, Cloud, Desk, Door, DoorLeaf, Face, Ghost, going, Ground, Halo, hit, Laptop, Moon, No, Pagoda, Part, Plane, pop, Room, Snow, Sun, Table, way, Who, Yes } from './teachKit';

// Grammar films of HSK 1 and 2. In every film the picture follows the order of the Chinese sentence, word by word.
// The pictures have no text in them.

// ---- HSK 1 ----

// 三个朋友: first how many, then a place for each one (个), then who.
const counted = (n: number, who: (i: number, x: number, k: number) => React.ReactNode, s: string, bg: string): Part => ({
  s, at: [500, 2000, 3500], key: [1], say: 4900, ms: 7600, bg, draw: (t) => {
    const xs = Array.from({ length: n }, (_, i) => 160 + (i - (n - 1) / 2) * 92);
    return (<>
      <Ground y={176} c="#E9DCC8" edge="#D5C3A6" />
      {xs.map((x, i) => { const a = pop(t, 500 + 330 * i), m = pop(t, 2000 + 200 * i), k = pop(t, 3500 + 260 * i); return (<G key={i}>
        {a > 0 && <G transform={`translate(${x} ${mix(100, 30, seg(t, 1750, 2100))}) scale(${a * mix(1, 0.42, seg(t, 1750, 2100))})`}><Circle cx={0} cy={0} r={27} fill={RED} /><Circle cx={-8} cy={-9} r={6} fill="#FFFFFF" opacity={0.5} /></G>}
        {m > 0 && <G transform={`translate(${x} 116) scale(${m})`}><Rect x={-40} y={-66} width={80} height={128} rx={18} fill="#FFFFFF" fillOpacity={0.65} stroke={GOLD} strokeWidth={6} /></G>}
        {k > 0 && who(i, x, k)}
      </G>); })}
    </>);
  },
});
const friends = counted(3, (i, x, k) => <Who t={t0(i)} fur={[HONEY, MINT, SAKURA][i]} x={x} y={172} s={0.66 * k} happy armR={{ a: 70, e: 100 }} shadow={false} />, '三 个 朋友', '#CFE6F7');
const kids = counted(2, (i, x, k) => <Who t={t0(i)} fur={HONEY} x={x} y={172} s={0.5 * k} happy shadow={false} armL={{ a: 62, e: 80 }} armR={{ a: 62, e: 80 }} />, '两 个 孩子', '#CDEBDD');
function t0(i: number) { return 400 * i; }

/** A bedroom with a window and a clock. up = how far the bear has got up. */
export const Bedroom = ({ t, h, day, up, mark, arc, ring = 0, asleep }: { t: number; h: number; day: number; up: number; mark?: number; arc?: string; ring?: number; asleep: boolean }) => (<>
  <Ground y={176} c="#D9B98C" edge="#C2A072" />
  <Rect x={206} y={24} width={84} height={74} rx={8} fill={BLUE} opacity={day} /><Rect x={206} y={24} width={84} height={74} rx={8} fill="#2E3A70" opacity={1 - day} />
  {day < 0.9 && <G opacity={1 - day}><Moon x={262} y={48} /><Circle cx={224} cy={42} r={2} fill="#FFE98F" /><Circle cx={238} cy={70} r={2} fill="#FFE98F" /></G>}
  {day > 0.05 && <Circle cx={248} cy={mix(104, 58, day)} r={15} fill={GOLD} opacity={day} />}
  <Rect x={200} y={92} width={96} height={12} fill="#FBE7C6" /><Rect x={206} y={24} width={84} height={74} rx={8} fill="none" stroke="#FFFFFF" strokeWidth={6} /><Line d="M248 24V98" c="#FFFFFF" w={4} />
  <BedBack x={84} y={178} />
  <Who t={t} x={84} y={mix(206, 196, up)} s={0.78} shadow={false} legs={false} lid={asleep ? 1 : undefined} happy={up > 0.7} head={asleep ? 5 + 2 * wave(t, 2600) : 2 * wave(t, 2000)}
    armL={{ a: mix(10, 128, up), e: mix(4, 34, up) }} armR={{ a: mix(10, 128, up), e: mix(4, 34, up) }} mouth={bell((up - 0.1) / 0.9) * 0.6} />
  <BedFront x={84} y={178} down={up} />
  {asleep && [0, 1].map((i) => { const p = (t / 1900 + i / 2) % 1; return <G key={i} transform={`translate(${122 + 18 * p} ${84 - 34 * p}) scale(${0.5 + 0.5 * p})`} opacity={bell(p)}><Line d="M-6 -7H6L-6 7H6" c="#5A6BB0" w={4} /></G>; })}
  <Clock x={164} y={62} r={28} h={h} mark={mark} arc={arc} shake={ring * 9 * wave(t, 110)} />
  {ring > 0.1 && <Line d="M128 38L120 30M200 38L204 30" c={RED} w={4} o={ring} />}
</>);
// 我早上七点起床: who, in the morning, at seven, gets up.
const getUp: Part = { s: '我 早上 七 点 起床 。', at: [500, 1500, 2700, 3000, 4200], key: [1, 2, 3], say: 5300, ms: 8800, bg: '#F3E4D2', draw: (t) => (<>
  <Bedroom t={t} day={seg(t, 1400, 2300)} h={mix(5, 7, seg(t, 2400, 3300))} ring={seg(t, 3500, 3600) - seg(t, 4300, 4500)} up={seg(t, 4150, 4700)} asleep={t < 4050} />
  <Halo x={84} y={112} r={34} o={hit(t, 500)} /><Halo x={248} y={60} r={40} o={hit(t, 1600)} /><Halo x={164} y={62} r={32} o={hit(t, 2800, 1100)} />
</>) };

// 他回家了: on the way he is 回家; when the door is shut behind him, 了.
const goHome: Part = { s: '他 回 家 了 。', at: [500, 1300, 2300, 4400], key: [3], say: 5300, ms: 8200, bg: '#CFE6F7', draw: (t) => {
  const x = way(t, 1200, 3500, 48, 238), in_ = seg(t, 3450, 3800), open = seg(t, 2700, 3200) - seg(t, 3850, 4300), lit = seg(t, 4350, 4600);
  return (<>
    <Sun x={40} y={34} t={t} /><Cloud x={120} y={40} s={0.9} /><Ground y={172} c="#8CCFA6" /><Path d="M0 196L0 184H220L214 172H262L270 184V196Z" fill="#E9DCC8" />
    <Room x={176} y={66} w={124} h={108} /><Rect x={188} y={92} width={26} height={28} rx={3} fill={lit > 0 ? GOLD : '#8FD0F5'} stroke={DARK} strokeWidth={2.5} />
    <Door x={222} y={174} w={56} h={92} open={open} inside={lit > 0 ? GOLD : '#6B4A34'} />
    {in_ < 1 && <Who t={t} x={x} y={mix(190, 176, seg(t, 2900, 3500))} s={0.56} go={going(t, 1200, 3500)} yaw={0.75 * (1 - in_)} happy={t > 2300} shadow={in_ < 0.1} />}
    {t > 3600 && <DoorLeaf x={222} y={174} w={56} h={92} open={open} />}
    <Halo x={48} y={128} r={36} o={hit(t, 500)} /><Halo x={238} y={100} r={58} o={hit(t, 2300)} />
    {t > 4400 && <Yes x={250} y={124} s={1.25 * pop(t, 4400)} />}
    {lit > 0 && [0, 1].map((i) => { const p = (t / 2200 + i / 2) % 1; return <Circle key={i} cx={200 + 8 * wave(t, 1800, i / 2)} cy={36 - 26 * p} r={4 + 5 * p} fill="#FFFFFF" opacity={0.8 * bell(p)} />; })}
  </>);
} };
// 她昨天没有来: an empty place, so no 了.
const notCome: Part = { s: '她 昨天 没有 来 。', at: [500, 1600, 2900, 3800], key: [2], say: 4800, ms: 8000, bg: '#FFE9C9', draw: (t) => {
  const back = seg(t, 1500, 2100), sad = seg(t, 2900, 3300);
  return (<>
    <Ground y={172} c="#E9C27A" edge="#D5A95A" />
    <G transform="translate(160 48)"><Rect x={-34} y={-28} width={68} height={62} rx={7} fill="#FFFFFF" stroke={DARK} strokeWidth={2.5} /><Path d="M-34 -21Q-34 -28 -27 -28H27Q34 -28 34 -21V-12H-34Z" fill={RED} />
      {[0, 1, 2, 3, 4, 5].map((i) => <Rect key={i} x={-26 + 19 * (i % 3)} y={-5 + 18 * Math.floor(i / 3)} width={14} height={13} rx={3} fill={i === 4 ? '#F2DCCB' : '#F4EFEA'} />)}
      <Rect x={-9 + 2} y={11} width={18} height={17} rx={4} fill="none" stroke={RED} strokeWidth={3} opacity={1 - back} /><Rect x={-28} y={11} width={18} height={17} rx={4} fill={GOLD} fillOpacity={0.55} stroke={RED} strokeWidth={3} opacity={back} /></G>
    <Arrow a={[168, 92]} b={[140, 92]} up={-9} k={back} w={4.5} c={RED} />
    <Ghost x={248} y={180} s={0.68} /><Halo x={248} y={124} r={46} o={hit(t, 500, 1000) + hit(t, 3800, 1000)} />
    <Who t={t} x={70} y={182} s={0.72} yaw={flow(t, [[0, 0.3], [700, 0.8], [2400, 0.8], [3000, 0.5], [8000, 0.6]])} brow={sad} frown={sad} nod={3 * sad} />
    <Table x={112} y={144} w={88} h={40} />{[132, 180].map((x) => <G key={x}><Path d={`M${x - 8} 128H${x + 8}L${x + 6} 144H${x - 6}Z`} fill="#FFFFFF" stroke={BLUE} strokeWidth={2.4} /></G>)}
    <No x={248} y={118} s={1.9 * pop(t, 2900)} o={t > 2900 ? 1 : 0} />
  </>);
} };

// 我在公司工作: first into the office, then the work.
const office: Part = { s: '我 在 公司 工作 。', at: [500, 1700, 2100, 4200], key: [1, 2], say: 5300, ms: 8800, bg: '#CFE6F7', draw: (t) => {
  const x = way(t, 1300, 3300, 40, 236), work = seg(t, 3900, 4200), a = 4 * work * wave(t, 260);
  return (<>
    <Cloud x={50} y={36} s={0.9} /><Cloud x={104} y={60} s={0.6} /><Ground y={178} c="#B9C7BE" />
    <Rect x={140} y={30} width={172} height={150} fill="#E4EDF5" stroke="#5F6876" strokeWidth={4} /><Rect x={130} y={20} width={192} height={14} rx={3} fill="#5F6876" />
    {[0, 1, 2, 3].map((i) => <Rect key={i} x={154 + 38 * i} y={44} width={28} height={26} rx={3} fill="#8FD0F5" stroke="#FFFFFF" strokeWidth={3} />)}
    <Rect x={138} y={92} width={6} height={86} fill="#CFE6F7" />
    <Halo x={40} y={126} r={36} o={hit(t, 500)} /><Path d="M140 30H312V180H140Z" fill="none" stroke={GOLD} strokeWidth={8} opacity={hit(t, 1900, 1500)} />
    <Who t={t} x={x} y={188} s={0.62} go={going(t, 1300, 3300)} yaw={0.75 * (1 - seg(t, 3200, 3500))} nod={3 * work} look={[0, 2 * work]} armL={work > 0 ? { a: 26, e: -50 + a } : undefined} armR={work > 0 ? { a: 26, e: -50 - a } : undefined}
      wear={<Path d="M93 100H107L104 109L109 134L100 144L91 134L96 109Z" fill="#2F6FD6" />} />
    <G opacity={seg(t, 200, 500)}><Desk x={192} y={156} w={90} /><Laptop x={236} y={156} />
      {[0, 1, 2, 3].map((i) => t > 4300 + 450 * i && <Rect key={i} x={260 + (i % 2) * 2} y={150 - 5 * i} width={20} height={6} fill="#FFFFFF" stroke="#8F99A8" strokeWidth={1.4} />)}</G>
  </>);
} };

// 正在: the ring turns as long as it goes on.
const watchTv: Part = { s: '他 正在 看 电视 。', at: [500, 1500, 2600, 3300], key: [1], say: 4300, ms: 8200, bg: '#F3E4D2', draw: (t) => {
  const ball = Math.abs(wave(t, 1500));
  return (<>
    <Ground y={172} c="#D9B98C" edge="#C2A072" />
    <Rect x={28} y={104} width={130} height={56} rx={16} fill="#5DB58A" stroke={GREEN} strokeWidth={2.5} />
    <Who t={t} x={94} y={190} s={0.72} legs={false} shadow={false} yaw={0.8} happy={wave(t, 2600) > 0.4} mouth={0.3 + 0.3 * wave(t, 900)} armR={{ a: 40, e: 60 }} armL={{ a: 24, e: 30 }} />
    <Rect x={20} y={148} width={146} height={30} rx={12} fill="#4BA077" stroke={GREEN} strokeWidth={2.5} />
    <Path d="M220 82L180 120V150L220 138Z" fill="#8FD0F5" opacity={0.25 + 0.1 * wave(t, 700)} />
    <Rect x={218} y={62} width={92} height={68} rx={6} fill="#3A3338" /><Rect x={224} y={68} width={80} height={56} rx={3} fill="#8CCFA6" /><Circle cx={236 + 28 * (1 + wave(t, 2600))} cy={114 - 30 * ball} r={7} fill="#FFFFFF" stroke={INK} strokeWidth={2} /><Line d="M288 124V94H304" c="#FFFFFF" w={3} /><Path d="M234 130H294V136H234Z" fill={INK} /><Desk x={222} y={138} w={84} />
    <Halo x={94} y={120} r={36} o={hit(t, 500)} /><Halo x={264} y={96} r={48} o={hit(t, 3300)} />
    {t > 1500 && <G transform={`translate(160 42) scale(${1.25 * pop(t, 1500)})`}><Busy x={0} y={0} t={t} /></G>}
  </>);
} };
const cooking: Part = { s: '妈妈 正在 做饭 。', at: [500, 1500, 2700], key: [1], say: 3700, ms: 7600, bg: '#FFE9C9', draw: (t) => (<>
  <Ground y={172} c="#E9C27A" /><Rect x={210} y={26} width={84} height={44} rx={4} fill={WOOD} stroke={DARK} strokeWidth={2.5} /><Line d="M252 26V70" c={DARK} /><Circle cx={246} cy={50} r={2.4} fill={GOLD} /><Circle cx={258} cy={50} r={2.4} fill={GOLD} />
  <Who t={t} fur={SAKURA} x={112} y={192} s={0.82} yaw={0.6} nod={2} happy={t > 2700} armR={{ a: 54 + 5 * wave(t, 620), e: 38 + 8 * wave(t, 620, 0.25) }} armL={{ a: 26, e: -60 }}
    wear={<><Path d="M84 106H116L124 150Q100 160 76 150Z" fill={RED} /><Rect x={90} y={126} width={20} height={12} rx={3} fill="#FFFFFF" /></>} hold={<Line d="M0 0L16 26" c={DARK} w={5} />} />
  <Desk x={146} y={150} w={174} /><Rect x={178} y={144} width={74} height={6} fill="#5F6876" />{[0, 1, 2, 3].map((i) => <Path key={i} d={`M${190 + 15 * i} 146q-5 -5 0 ${-9 - 2 * wave(t, 200, i / 3)}q5 5 0 9Z`} fill="#F28C28" />)}
  <Path d="M176 108H254V130Q254 142 240 142H190Q176 142 176 130Z" fill="#5F6876" stroke={INK} strokeWidth={2.4} /><Line d="M168 114H176M254 114H262" w={6} /><Ellipse cx={215} cy={108} rx={39} ry={6} fill="#F6DDBB" stroke={INK} strokeWidth={2.4} />
  {[0, 1, 2].map((i) => { const p = (t / 1500 + i / 3) % 1; return <Line key={i} d={`M${196 + 19 * i} ${98 - 26 * p}q-5 -6 0 -11t0 -10`} c="#FFFFFF" w={4.4} o={bell(p)} />; })}
  <Halo x={112} y={110} r={42} o={hit(t, 500)} /><Halo x={214} y={124} r={48} o={hit(t, 2700)} />
  {t > 1500 && <G transform={`translate(50 46) scale(${1.25 * pop(t, 1500)})`}><Busy x={0} y={0} t={t} /></G>}
</>) };

// 我们坐飞机去中国: in the order in which it happens: get on, fly, arrive.
const fly: Part = { s: '我们 坐 飞机 去 中国 。', at: [500, 1500, 2300, 3200, 5200], key: [1, 2, 3], say: 6100, ms: 9800, bg: '#BFE3F7', draw: (t) => {
  const board = [seg(t, 1500, 1900), seg(t, 1850, 2250)], k = seg(t, 3100, 5200), x = mix(104, 204, k), y = 138 - 84 * Math.sin(Math.PI * k) - 2 * k, r = -22 * Math.cos(Math.PI * k) * seg(k, 0, 0.15) * (1 - seg(k, 0.85, 1));
  return (<>
    <Cloud x={60} y={34} /><Cloud x={196} y={26} s={0.8} /><Path d="M180 200Q230 150 320 156V200Z" fill="#8CCFA6" /><Ground y={178} c="#B9C7BE" />
    <Path d="M196 200Q250 154 320 160V200Z" fill="#8CCFA6" /><Pagoda x={280} y={166} s={0.95} />
    {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const q = (i + 0.5) / 9; return q < k - 0.14 && <Circle key={i} cx={mix(104, 204, q)} cy={138 - 84 * Math.sin(Math.PI * q) - 2 * q} r={3} fill="#FFFFFF" />; })}
    <Plane x={x} y={y} r={r} s={mix(0.95, 0.6, k)} heads={<>{[0, 1].map((i) => board[i] > 0.5 && <Face key={i} x={-2 + 24 * i} y={-2} s={0.95} fur={i ? HONEY : undefined} />)}</>} />
    {[0, 1].map((i) => board[i] < 0.5 && <Who key={i} t={t} fur={i ? HONEY : undefined} x={34 + 34 * i + 60 * board[i]} y={194 - 24 * board[i]} s={mix(0.5, 0.25, board[i])} go={going(t, 1500 + 350 * i, 1950 + 350 * i)} yaw={0.6} happy />)}
    <Halo x={52} y={148} r={42} o={hit(t, 500)} /><Halo x={104} y={134} r={52} o={hit(t, 2300, 800)} /><Halo x={280} y={120} r={46} o={hit(t, 5200, 1300)} />
  </>);
} };

// ---- HSK 2 ----

// 来 is towards the one who speaks, 去 away from them.
const Talking = ({ x, y, t, o }: { x: number; y: number; t: number; o: number }) => <G opacity={o}><Line d={`M${x} ${y}l-9 -6M${x - 1} ${y + 8}h-11M${x} ${y + 16}l-9 6`} c={RED} w={3.6 + 0.8 * wave(t, 300)} /></G>;
const upHere: Part = { s: '我 在 上面 ， 你 上来 吧 。', at: [500, 1000, 1500, 2700, 3500, 4700], key: [4], say: 5600, ms: 9200, bg: '#CFE6F7', draw: (t) => {
  const k = way(t, 3600, 5800, 0, 5), n = Math.floor(k), f = k - n, x = 44 + 29.2 * k, y = 186 - 18 * (n + seg(f, 0.25, 0.8));
  return (<>
    <Sun x={36} y={36} t={t} /><Cloud x={110} y={34} s={0.9} /><Ground y={182} c="#8CCFA6" />
    {[0, 1, 2, 3, 4].map((i) => <Rect key={i} x={74 + 29 * i} y={166 - 18 * i} width={260} height={40 + 18 * i} fill={i % 2 ? '#E9DCC8' : '#F2E7D6'} stroke="#C2AC86" strokeWidth={2} />)}
    <Who t={t} x={262} y={95} s={0.52} yaw={-0.7} mouth={(seg(t, 2500, 2600) - seg(t, 4900, 5000)) * (0.4 + 0.3 * wave(t, 300))} happy={t > 5600} armL={{ a: 76, e: 50 + 40 * (seg(t, 3300, 3500) - seg(t, 5600, 5800)) * (0.5 + 0.5 * wave(t, 520)) }} />
    <Talking x={230} y={46} t={t} o={seg(t, 2500, 2600) - seg(t, 4900, 5000)} />
    <Who t={t} fur={HONEY} x={x} y={y} s={0.46} go={going(t, 3600, 5800)} yaw={0.7} look={[0, -2]} happy={t > 5700} />
    <Halo x={262} y={50} r={36} o={hit(t, 500)} /><Halo x={44} y={146} r={34} o={hit(t, 2700)} /><Path d="M190 95H320" stroke={GOLD} strokeWidth={8} opacity={hit(t, 1500)} />
    <Arrow a={[58, 112]} b={[206, 32]} up={14} k={seg(t, 3500, 4500)} o={1 - seg(t, 5100, 5500)} />
  </>);
} };
const comeIn: Part = { s: '外面 很 冷 ， 你 快 进来 吧 ！', at: [500, 1000, 1400, 2500, 2900, 3400, 4600], key: [5], say: 5400, ms: 9000, bg: '#A9C4DA', draw: (t) => {
  const x = way(t, 3600, 5100, 62, 196), cold = 1 - seg(t, 4700, 5100);
  return (<>
    <Ground y={176} c="#EEF6FB" /><G><Tree x={22} y={178} s={0.9} c="#DDECF5" /></G><Snow t={t} w={140} />
    <Room x={142} y={60} w={166} h={118} c="#FFE3A6" /><Rect x={138} y={96} width={10} height={80} fill="#FFE3A6" /><Path d="M144 96L122 88V182L144 176Z" fill={WOOD} stroke={DARK} strokeWidth={2} />
    <Circle cx={178} cy={82} r={9} fill={GOLD} /><Line d="M178 60V73" c={DARK} w={2.5} />
    <Who t={t} x={268} y={176} s={0.56} yaw={-0.75} mouth={(seg(t, 2300, 2400) - seg(t, 4800, 4900)) * (0.4 + 0.3 * wave(t, 300))} armL={{ a: 72, e: 40 + 45 * (seg(t, 3000, 3200) - seg(t, 5000, 5200)) * (0.5 + 0.5 * wave(t, 480)) }} happy={t > 5100} />
    <Talking x={234} y={120} t={t} o={seg(t, 2300, 2400) - seg(t, 4800, 4900)} />
    <Who t={t} fur={HONEY} x={x + cold * 1.4 * wave(t, 130)} y={186} s={0.5} go={going(t, 3600, 5100)} yaw={0.7} brow={cold} frown={cold} happy={t > 5100} armL={cold > 0.5 ? { a: 26, e: -112 } : undefined} armR={cold > 0.5 && t < 3500 ? { a: 26, e: -112 } : undefined} />
    <Halo x={62} y={148} r={36} o={hit(t, 2500)} /><Rect x={3} y={3} width={132} height={172} rx={12} fill="none" stroke={GOLD} strokeWidth={6} opacity={hit(t, 500)} />
    <Arrow a={[70, 92]} b={[228, 98]} up={12} k={seg(t, 3400, 4300)} />
  </>);
} };
const goIn: Part = { s: '孩子 都 在 里面 ， 我们 也 进去 吧 。', at: [500, 1000, 1400, 1700, 2900, 3300, 3800, 5000], key: [6], say: 5800, ms: 9600, bg: '#CDEBDD', draw: (t) => {
  const go = (i: number) => ({ x: way(t, 3900 + 250 * i, 5700 + 250 * i, 92 - 52 * i, 206 - 48 * i), go: going(t, 3900 + 250 * i, 5700 + 250 * i) }), me = go(0), you = go(1), talk = seg(t, 2700, 2800) - seg(t, 4000, 4100);
  return (<>
    <Sun x={30} y={30} r={12} t={t} /><Ground y={176} c="#8CCFA6" /><Room x={146} y={60} w={166} h={118} roof={BLUE} /><Rect x={142} y={96} width={10} height={80} fill="#FFF3DC" /><Path d="M148 96L128 88V182L148 176Z" fill={WOOD} stroke={DARK} strokeWidth={2} />
    {[0, 1].map((i) => <Who key={i} t={t + 300 * i} fur={i ? SAKURA : MINT} x={258 + 32 * i} y={172} s={0.36} happy lift={5 * Math.abs(wave(t, 700, i / 3))} armL={{ a: 70, e: 60 }} armR={{ a: 70, e: 60 }} />)}
    <Who t={t} fur={HONEY} x={you.x} y={190} s={0.56} go={you.go} yaw={0.6} happy={t > 3300} />
    <Who t={t} x={me.x} y={192} s={0.58} go={me.go} yaw={mix(0.7, -0.5, talk)} mouth={talk * (0.4 + 0.3 * wave(t, 300))} />
    <Halo x={268} y={142} r={42} o={hit(t, 500)} /><Halo x={66} y={140} r={52} o={hit(t, 2900)} /><Rect x={150} y={64} width={158} height={110} fill="none" stroke={GOLD} strokeWidth={6} opacity={hit(t, 1700)} />
    <Arrow a={[92, 84]} b={[226, 92]} up={12} k={seg(t, 3800, 4700)} c={BLUE} />
  </>);
} };

// 今天比昨天冷: today, held against yesterday, is colder.
const Thermo = ({ x, y, v, c }: { x: number; y: number; v: number; c: string }) => <G transform={`translate(${x} ${y})`}><Rect x={-9} y={-74} width={18} height={84} rx={9} fill="#FFFFFF" stroke={DARK} strokeWidth={2.5} /><Circle cx={0} cy={12} r={13} fill={c} stroke={DARK} strokeWidth={2.5} /><Rect x={-4} y={-66 * v} width={8} height={66 * v + 10} rx={4} fill={c} />{[0, 1, 2, 3].map((i) => <Line key={i} d={`M9 ${-14 - 15 * i}H14`} c={DARK} w={2} />)}</G>;
const colder: Part = { s: '今天 比 昨天 冷 。', at: [500, 1800, 2700, 4000], key: [1], say: 5100, ms: 8600, bg: '#FFF3DC', draw: (t) => {
  const a = seg(t, 300, 600), b = seg(t, 2500, 2800), cold = seg(t, 3900, 4600), v = mix(0.62, 0.2, cold);
  return (<>
    <Rect x={6} y={8} width={144} height={184} rx={16} fill="#BBD5EA" opacity={0.3 + 0.7 * a} /><Rect x={170} y={8} width={144} height={184} rx={16} fill="#FFE3A6" opacity={0.3 + 0.7 * b} />
    <G opacity={a}><Path d="M6 168H150V176A16 16 0 0 1 134 192H22A16 16 0 0 1 6 176Z" fill="#EEF6FB" /><Snow t={t} x={12} w={132} h={160} n={10} o={cold} /><Thermo x={120} y={132} v={v} c={BLUE} />
      <Who t={t} x={58 + cold * 1.4 * wave(t, 130)} y={184} s={0.68} brow={cold} frown={cold} armL={{ a: 24, e: -112 * cold }} armR={{ a: 24, e: -112 * cold }} /></G>
    <G opacity={b}><Path d="M170 168H314V176A16 16 0 0 1 298 192H186A16 16 0 0 1 170 176Z" fill="#E9C27A" /><Sun x={290} y={36} r={11} t={t} /><Thermo x={200} y={132} v={0.72} c={RED} /><Who t={t + 900} x={264} y={184} s={0.68} happy /></G>
    {t > 1800 && <G transform={`translate(160 46) scale(${pop(t, 1800)})`}><Circle cx={0} cy={0} r={22} fill="#FFFFFF" stroke={GOLD} strokeWidth={5} /><Line d="M-11 0H11M-11 0L-5 -6M-11 0L-5 6M11 0L5 -6M11 0L5 6" c={RED} w={4.4} /></G>}
    {cold > 0 && <Line d={`M134 ${132 - 66 * v}H186`} c={BLUE} w={3} o={0.9 * cold} />}<Line d="M134 84.5H186" c={RED} w={3} o={0.9 * cold} />
    {cold > 0.3 && <Arrow a={[160, 88]} b={[160, 114]} k={seg(t, 4300, 4800)} c={BLUE} w={5} />}
  </>);
} };
// 姐姐比我大两岁: the same, and how much.
const older: Part = { s: '姐姐 比 我 大 两 岁 。', at: [500, 1500, 2300, 3300, 4400, 4700], key: [1, 4, 5], say: 5700, ms: 9400, bg: '#FBE3E6', draw: (t) => {
  const two = seg(t, 4400, 4800);
  const cake = (x: number, n: number, extra: boolean, o: number) => <G opacity={o}><Table x={x - 41} y={150} w={82} h={30} /><Rect x={x - 38} y={124} width={76} height={26} rx={5} fill="#F6DDBB" stroke={DARK} strokeWidth={2} /><Path d={`M${x - 38} 130Q${x - 38} 122 ${x - 30} 122H${x + 30}Q${x + 38} 122 ${x + 38} 130V134Q${x + 28} 142 ${x + 19} 134Q${x + 9} 142 ${x} 134Q${x - 9} 142 ${x - 19} 134Q${x - 28} 142 ${x - 38} 134Z`} fill="#FFFFFF" stroke="#E8C6BA" strokeWidth={1.4} />
    {Array.from({ length: n }, (_, i) => { const more = extra && i >= n - 2, cx = x - 30 + 10 * i, up = more ? 9 * two : 0; return <G key={i} transform={`translate(${cx} ${-up})`}>{more && two > 0 && <Circle cx={0} cy={106} r={10} fill={GOLD} opacity={0.5 * two} />}<Rect x={-2.5} y={106} width={5} height={17} fill={more && two > 0.3 ? RED : BLUE} /><Path d={`M0 ${105}q-4.5 -5 0 ${-10 - wave(t, 240, i / 5)}q4.5 5 0 10Z`} fill="#F28C28" /></G>; })}</G>;
  return (<>
    <Ground y={176} c="#E9C7B0" />
    <G opacity={0.25 + 0.75 * seg(t, 300, 600)}><Who t={t} fur={SAKURA} x={36} y={186} s={mix(0.72, 0.78, hit(t, 3300, 1200))} yaw={0.3} happy={t > 3300} /></G>{cake(118, 7, true, 0.25 + 0.75 * seg(t, 300, 600))}
    <G opacity={0.25 + 0.75 * seg(t, 2100, 2400)}><Who t={t + 700} x={286} y={186} s={0.56} yaw={-0.3} look={t > 3300 ? [-2, -2] : [0, 0]} /></G>{cake(206, 5, false, 0.25 + 0.75 * seg(t, 2100, 2400))}
    <Halo x={44} y={120} r={46} o={hit(t, 500)} /><Halo x={284} y={138} r={38} o={hit(t, 2300)} />
    {t > 1500 && <G transform={`translate(165 46) scale(${pop(t, 1500)})`}><Circle cx={0} cy={0} r={22} fill="#FFFFFF" stroke={GOLD} strokeWidth={5} /><Line d="M-11 0H11M-11 0L-5 -6M-11 0L-5 6M11 0L5 -6M11 0L5 6" c={RED} w={4.4} /></G>}
  </>);
} };

// 着: the clock goes on, and it stays as it is.
const Stays = ({ x, y, t, from, s = 1 }: { x: number; y: number; t: number; from: number; s?: number }) => (t > from ? <G transform={`scale(${1})`}><Clock x={x} y={y} r={20 * s * pop(t, from)} h={Math.max(0, t - from) / 900} /></G> : null);
const openDoor: Part = { s: '房间 的 门 开 着 ， 里面 没有 人 。', at: [500, 800, 1300, 2000, 3000, 4500, 5000, 5500], key: [3, 4], say: 6400, ms: 10200, bg: '#F3E4D2', draw: (t) => {
  const open = seg(t, 2000, 2700);
  return (<>
    <Ground y={176} c="#D9B98C" edge="#C2A072" />
    <Rect x={112} y={40} width={96} height={136} fill="#CFE6F7" /><Path d="M112 176V156H208V176Z" fill="#E9C27A" /><Rect x={126} y={62} width={34} height={28} fill="#8FD0F5" stroke="#FFFFFF" strokeWidth={4} /><Path d="M164 118H168V142H190V168H186V148H168V168H164Z" fill={DARK} />
    <Path d="M112 176V40H208V176" fill="none" stroke={DARK} strokeWidth={7} /><DoorLeaf x={115} y={176} w={90} h={133} open={open} />
    <Halo x={160} y={108} r={62} o={hit(t, 1300)} /><Path d="M112 176V40H208V176Z" fill="none" stroke={GOLD} strokeWidth={9} opacity={hit(t, 500)} />
    <Stays x={56} y={62} t={t} from={3000} s={1.3} />
    {t > 4900 && <><Ghost x={144} y={170} s={0.5 * pop(t, 4900)} o={0.9} /><No x={144} y={132} s={pop(t, 5100)} /></>}
  </>);
} };
const standing: Part = { s: '门口 站 着 两 个 小孩儿 。', at: [500, 1800, 2800, 4000, 4300, 4700], key: [1, 2], say: 5600, ms: 9200, bg: '#CFE6F7', draw: (t) => (<>
  <Cloud x={50} y={34} /><Ground y={170} c="#8CCFA6" /><Room x={94} y={58} w={132} h={114} /><Door x={134} y={172} w={52} h={88} /><Path d="M126 172H194L204 186H116Z" fill="#E9DCC8" stroke="#C2AC86" strokeWidth={2} />
  {[0, 1].map((i) => <Who key={i} t={t + 800 * i} fur={i ? MINT : HONEY} x={way(t, 700, 1800, i ? 340 : -20, i ? 206 : 114)} y={190} s={0.52} go={going(t, 700, 1800)} yaw={(i ? -1 : 1) * 0.7 * (1 - seg(t, 1700, 2000))} happy={t > 4700} />)}
  <Path d="M116 186H204V80H116Z" fill="none" stroke={GOLD} strokeWidth={6} opacity={hit(t, 500)} /><Stays x={272} y={58} t={t} from={2800} s={1.3} />
  {[0, 1].map((i) => t > 4000 + 250 * i && <Circle key={i} cx={i ? 206 : 114} cy={100} r={7 * pop(t, 4000 + 250 * i)} fill={RED} />)}
</>) };

// 过: a page in the album of what one has done.
const Photo = ({ x, y, k, r, children }: { x: number; y: number; k: number; r: number; children?: React.ReactNode }) => (k > 0 ? <G transform={`translate(${x} ${y}) rotate(${r}) scale(${mix(1.7, 1, k)})`} opacity={Math.min(1, k * 2)}><Rect x={-33} y={-38} width={66} height={80} rx={3} fill="#FFFFFF" stroke="#C9BFB4" strokeWidth={1.8} /><Rect x={-27} y={-32} width={54} height={56} fill="#8FD0F5" /><Rect x={-27} y={12} width={54} height={12} fill="#8CCFA6" />{children}</G> : null);
const Album = ({ x }: { x: number }) => <><Rect x={x} y={22} width={176} height={126} rx={8} fill={RED} stroke="#8E1626" strokeWidth={2.5} /><Rect x={x + 7} y={28} width={79} height={114} fill="#FFF8EA" /><Rect x={x + 90} y={28} width={79} height={114} fill="#FFF8EA" /><Line d={`M${x + 88} 24V146`} c="#8E1626" w={3} /></>;
const been: Part = { s: '我 去 过 两 次 中国 。', at: [500, 1400, 2800, 4100, 4500, 5200], key: [2], say: 6100, ms: 9900, bg: '#CDEBDD', draw: (t) => {
  const pic = (fur?: typeof HONEY) => <><Pagoda x={12} y={18} s={0.42} /><G transform="translate(-10 24) scale(0.27) translate(-100 -185)"><Who t={0} fur={fur} x={100} y={185} s={1} happy shadow={false} armR={{ a: 76, e: 100 }} /></G></>, trip = seg(t, 1400, 2700);
  return (<>
    <Ground y={172} c="#8CCFA6" /><Album x={128} />
    <Photo x={174} y={84} k={seg(t, 2800, 3200)} r={-4}>{pic()}</Photo><Photo x={259} y={84} k={seg(t, 4100, 4500)} r={4}>{pic()}</Photo>
    <Who t={t} x={62} y={188} s={0.8} yaw={0.5 * seg(t, 1400, 1700)} happy={t > 3000} look={[0, -1]} />
    {trip > 0 && trip < 1 && <Plane x={mix(70, 210, trip)} y={60 - 34 * bell(trip)} r={-14 + 28 * trip} s={0.5} />}
    <Halo x={62} y={110} r={42} o={hit(t, 500)} />{t > 3000 && <Yes x={200} y={124} s={0.85 * pop(t, 3000)} />}{t > 4300 && <Yes x={286} y={124} s={0.85 * pop(t, 4300)} />}
    {[174, 259].map((x) => <Halo key={x} x={x + 6} y={76} r={26} o={hit(t, 5200)} />)}
  </>);
} };
const never: Part = { s: '我 没 坐 过 飞机 。', at: [500, 1400, 2300, 2800, 3600], key: [1, 3], say: 4600, ms: 8200, bg: '#CFE6F7', draw: (t) => {
  const p = seg(t, 200, 8200), no = seg(t, 1400, 1700);
  return (<>
    <Ground y={172} c="#8CCFA6" /><Album x={128} />
    <G transform="translate(174 84)"><Rect x={-33} y={-38} width={66} height={80} rx={3} fill="none" stroke={DARK} strokeWidth={2.4} strokeDasharray="6 5" /><Plane x={2} y={2} s={0.38} ghost /></G>
    <Who t={t} x={62} y={188} s={0.8} yaw={0.3 * wave(t, 3000) * (1 - no) + 0.5 * no} head={no * (1 - seg(t, 2700, 3000)) * 6 * wave(t, 560)} brow={0.7 * no} frown={no} look={[1, -2 * no]} />
    <G opacity={0.95}><Plane x={mix(-60, 380, p)} y={20} s={0.34} /></G>
    <Halo x={62} y={110} r={42} o={hit(t, 500)} /><No x={174} y={84} s={1.2 * (t > 1400 ? pop(t, 1400) : 0)} /><Halo x={174} y={84} r={36} o={hit(t, 3600)} />
  </>);
} };

export const FILMS_1: Record<string, Part[]> = {
  'zh:三 个 朋友': [friends, kids],
  'zh:我 七 点 起床': [getUp],
  'zh:他 回 家 了': [goHome, notCome],
  'zh:我 在 公司 工作': [office],
  'zh:正在': [watchTv, cooking],
  'zh:坐 飞机 去 中国': [fly],
  'zh:出来，出去': [upHere, comeIn, goIn],
  'zh:今天比昨天冷': [colder, older],
  'zh:门开着': [openDoor, standing],
  'zh:我去过中国': [been, never],
};
