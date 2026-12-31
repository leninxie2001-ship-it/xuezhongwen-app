import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// Small pictures for the places and activities of the app, drawn on 32 x 32. Decoration only: a word is always beside them.

type Paint = { l: string; w: string; gold: string; red: string; blue: string; green: string; wood: string; pink: string; soft: string };
const FULL: Paint = { l: '#532B13', w: '#FFFFFF', gold: '#FFC247', red: '#E5383B', blue: '#4FA3E0', green: '#3FA57C', wood: '#B87443', pink: '#F6C1C4', soft: '#FFF3DC' };
/** For places that are not open, and lessons that are locked. */
const PALE: Paint = { l: '#8A7C74', w: '#FFFFFF', gold: '#E9E1DB', red: '#D3C8C0', blue: '#D3C8C0', green: '#D3C8C0', wood: '#D3C8C0', pink: '#E9E1DB', soft: '#F6F1ED' };

const line = (d: string, c: string, w = 2) => <Path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
const shape = (d: string, f: string, c: string, w = 2) => <Path d={d} fill={f} stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
const bear = (p: Paint, x: number, y: number, s: number, fur: string, muzzle: string) => (
  <G transform={`translate(${x} ${y}) scale(${s})`}>
    {[-7, 7].map((e) => <G key={e}><Circle cx={e} cy={-7} r={4} fill={fur} stroke={p.l} strokeWidth={2} /><Circle cx={e} cy={-7} r={1.5} fill={p.pink} /></G>)}
    <Ellipse cx={0} cy={1} rx={10.5} ry={9.5} fill={fur} stroke={p.l} strokeWidth={2} />
    <Ellipse cx={0} cy={5} rx={4.6} ry={3.4} fill={muzzle} />
    <Circle cx={-4.6} cy={-0.5} r={1.5} fill={p.l} /><Circle cx={4.6} cy={-0.5} r={1.5} fill={p.l} /><Ellipse cx={0} cy={3.4} rx={1.9} ry={1.3} fill={p.l} />
  </G>
);

const DRAW = {
  learn: (p: Paint) => (<>
    {shape('M16 9Q9 5 2.5 7V26Q9 24.5 16 28Q23 24.5 29.5 26V7Q23 5 16 9Z', p.red, p.l)}
    {shape('M16 8Q11 3.5 5.5 4.5V22.5Q11 21.5 16 25.5Q21 21.5 26.5 22.5V4.5Q21 3.5 16 8Z', p.w, p.l)}
    {line('M16 8V25', p.l)}{line('M9 9.5L12.5 11M9 14L12.5 15.5M23 9.5L19.5 11M23 14L19.5 15.5', p.blue)}
  </>),
  review: (p: Paint) => (<>
    <G transform="rotate(-12 12 16)"><Rect x={4} y={5} width={17} height={21} rx={3} fill={p.gold} stroke={p.l} strokeWidth={2} /></G>
    <Rect x={10} y={6} width={18.5} height={22} rx={3} fill={p.w} stroke={p.l} strokeWidth={2} />
    {line('M23.9 15A5.2 5.2 0 1 0 24.4 18.5', p.green, 2.6)}{line('M24.6 11.4V15.4H20.6', p.green, 2.6)}
  </>),
  games: (p: Paint) => (<>
    {shape('M10 9H22Q27 9 28.6 16L30 22.5Q30.4 26.5 27 26.5Q24.8 26.5 23 23.5L22 22H10L9 23.5Q7.2 26.5 5 26.5Q1.6 26.5 2 22.5L3.4 16Q5 9 10 9Z', p.blue, p.l)}
    {line('M10.5 12.5V18.5M7.5 15.5H13.5', p.w, 2.8)}
    <Circle cx={23.6} cy={13.2} r={2} fill={p.gold} /><Circle cx={20} cy={17.4} r={2} fill={p.red} />
  </>),
  friends: (p: Paint) => <>{bear(p, 21.5, 13, 0.8, p.wood, p.soft)}{bear(p, 11, 19, 0.92, p.w, p.soft)}</>,
  room: (p: Paint) => (<>
    <Rect x={6} y={13} width={20} height={15} rx={1.5} fill={p.soft} stroke={p.l} strokeWidth={2} />
    {shape('M3 15L16 4L29 15Z', p.red, p.l)}
    {shape('M12.5 28V21.5Q12.5 18.5 16 18.5Q19.5 18.5 19.5 21.5V28Z', p.wood, p.l)}<Circle cx={17.5} cy={24} r={0.9} fill={p.gold} />
  </>),
  speak: (p: Paint) => (<>
    {line('M7.5 15Q7.5 23 16 23Q24.5 23 24.5 15M16 23V28M11 28.5H21', p.l, 2.4)}
    <Rect x={11} y={3} width={10} height={16.5} rx={5} fill={p.red} stroke={p.l} strokeWidth={2} />{line('M14.5 8H17.5M14.5 12H17.5', p.w)}
  </>),
  // The steps after the words of a stage.
  grammar: (p: Paint) => (
    shape('M5 11H11.2Q9.6 4 14.5 4Q19.4 4 17.8 11H24V16.7Q30 15.2 30 19.8Q30 24.4 24 22.9V28H17.6Q19 22.6 14.5 22.6Q10 22.6 11.4 28H5Z', p.green, p.l)
  ),
  talks: (p: Paint) => (<>
    {shape('M13 12H27Q30 12 30 15V21Q30 24 27 24H26L26.5 28.5L21 24H15Q12 24 12 21Z', p.gold, p.l)}
    {shape('M5 4H18Q21 4 21 7V13Q21 16 18 16H11L6 20.5L6.5 16H5Q2 16 2 13V7Q2 4 5 4Z', p.w, p.l)}
    {[7.5, 11.5, 15.5].map((x) => <Circle key={x} cx={x} cy={10} r={1.4} fill={p.blue} />)}
  </>),
  story: (p: Paint) => (<>
    {shape('M8 3.5H26V28.5H8Q5 28.5 5 25.5V6.5Q5 3.5 8 3.5Z', p.blue, p.l)}{shape('M26 23.5H8Q5 23.5 5 26Q5 28.5 8 28.5H26Z', p.w, p.l)}
    <Path d="M16 7.2L17.9 11.1L22.2 11.7L19.1 14.7L19.8 19L16 17L12.2 19L12.9 14.7L9.8 11.7L14.1 11.1Z" fill={p.gold} />
  </>),
  test: (p: Paint) => (<>
    <Rect x={4} y={3.5} width={19} height={25} rx={2.5} fill={p.w} stroke={p.l} strokeWidth={2} />
    {line('M8 10L9.6 11.8L12.6 8.2M8 17L9.6 18.8L12.6 15.2', p.green, 2.2)}{line('M15.5 10H19M8.5 23.5H13', p.l, 1.8)}
    {shape('M26.5 9.5L30 12.5L20 24.5L15.8 26L16.6 21.5Z', p.gold, p.l)}
  </>),
  level: (p: Paint) => (<>
    {line('M9 7H4.5Q4.5 14.5 11 15.5M23 7H27.5Q27.5 14.5 21 15.5', p.l, 2.4)}
    {shape('M8.5 4H23.5V11Q23.5 19 16 19Q8.5 19 8.5 11Z', p.gold, p.l)}{line('M16 19V24', p.l, 3)}
    <Rect x={9.5} y={24} width={13} height={4.5} rx={1.5} fill={p.wood} stroke={p.l} strokeWidth={2} /><Path d="M16 6.6L17.3 9.3L20.2 9.7L18.1 11.7L18.6 14.6L16 13.2L13.4 14.6L13.9 11.7L11.8 9.7L14.7 9.3Z" fill={p.w} />
  </>),
  shield: (p: Paint) => (<>
    {shape('M16 2.5L27.5 6.5V15Q27.5 25 16 29.5Q4.5 25 4.5 15V6.5Z', p.blue, p.l)}
    <Path d="M16 8Q17 12 20.5 14.5Q22.5 17 21.5 20Q20 24 16 24Q12 24 10.5 20Q9.7 17 12 14.5Q12.8 16 14 16Q13.5 11 16 8Z" fill={p.gold} /><Path d="M16 17.5Q18.8 20 16 22.6Q13.2 20 16 17.5Z" fill={p.w} />
  </>),
  // The games of a room.
  quiz: (p: Paint) => shape('M18.5 2.5L6 18H14.5L12.5 29.5L26 13H17Z', p.gold, p.l),
  act: (p: Paint) => (<>
    <Rect x={3} y={12} width={26} height={16.5} rx={2.5} fill={p.blue} stroke={p.l} strokeWidth={2} />
    <G transform="rotate(-9 4 12)"><Rect x={3} y={5.5} width={26} height={6.5} rx={1.6} fill={p.w} stroke={p.l} strokeWidth={2} />{line('M10.5 6.2L7.6 11.4M17 6.2L14.1 11.4M23.5 6.2L20.6 11.4', p.l, 2.4)}</G>
    {shape('M13 16V24.6L20.6 20.3Z', p.gold, p.l)}
  </>),
  spy: (p: Paint) => (<>
    {shape('M9 13.5L10.5 5.5Q11 3.5 13.5 4.5L16 5.5L18.5 4.5Q21 3.5 21.5 5.5L23 13.5Z', p.wood, p.l)}{line('M9.6 11H22.4', p.red, 2.6)}
    {line('M3 14.5Q16 18 29 14.5', p.l, 3)}
    <Circle cx={10} cy={22.5} r={4.8} fill={p.blue} stroke={p.l} strokeWidth={2} /><Circle cx={22} cy={22.5} r={4.8} fill={p.blue} stroke={p.l} strokeWidth={2} />{line('M14.8 22Q16 20.8 17.2 22', p.l)}
  </>),
  draw: (p: Paint) => (<>
    {shape('M15 5Q28 5 28 15Q28 20.5 22 20Q17.5 19.6 18.5 23.5Q19.4 28 14 28Q3 27 3 16.5Q3 5 15 5Z', p.soft, p.l)}
    <Circle cx={9} cy={13} r={2.3} fill={p.red} /><Circle cx={15.5} cy={9.8} r={2.3} fill={p.gold} /><Circle cx={22} cy={13} r={2.3} fill={p.blue} /><Circle cx={9} cy={20.5} r={2.3} fill={p.green} />
  </>),
};
export type IconName = keyof typeof DRAW;

export const Icon = ({ name, size, pale }: { name: IconName; size: number; pale?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>{DRAW[name](pale ? PALE : FULL)}</Svg>
);
