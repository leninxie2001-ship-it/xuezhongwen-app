import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

export type Mood = 'normal' | 'right' | 'wrong' | 'party';

/** Ears, head, muzzle and nose, without a face. Also used by ActionPic.tsx. */
export const HEAD = (
  <>
    <Circle cx={25} cy={29} r={12.5} fill="#FFFFFF" stroke="#BCCFE0" strokeWidth={2.5} />
    <Circle cx={75} cy={29} r={12.5} fill="#FFFFFF" stroke="#BCCFE0" strokeWidth={2.5} />
    <Circle cx={25} cy={29} r={6.5} fill="#F6C1C4" />
    <Circle cx={75} cy={29} r={6.5} fill="#F6C1C4" />
    <Path d="M50 19C73 19 87 34 87 54C87 75 72 86 50 86C28 86 13 75 13 54C13 34 27 19 50 19Z" fill="#FFFFFF" stroke="#BCCFE0" strokeWidth={2.5} />
    <Ellipse cx={50} cy={68} rx={19} ry={14} fill="#E3EFF9" />
    <Ellipse cx={50} cy={61} rx={7} ry={5} fill="#2B170A" />
  </>
);
const FACE: Record<Mood, React.ReactNode> = {
  normal: (<>
    <Path d="M79 60L88 72" fill="none" stroke="#FFC247" strokeWidth={8} strokeLinecap="round" />
    <Circle cx={69} cy={46} r={14.5} fill="#DDF0FF" stroke="#FFC247" strokeWidth={5.5} />
    <Circle cx={32} cy={49} r={5.5} fill="#2B170A" />
    <Circle cx={69} cy={46} r={8} fill="#2B170A" />
    <Circle cx={72} cy={43} r={2.6} fill="#FFFFFF" />
    <Path d="M50 66V70M42 71Q46 77 50 71Q54 77 58 71" fill="none" stroke="#2B170A" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M25 37Q31 32 37 36" fill="none" stroke="#2B170A" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
  </>),
  right: (<>
    <Path d="M26 51Q32 43 38 51" fill="none" stroke="#2B170A" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M62 51Q68 43 74 51" fill="none" stroke="#2B170A" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M42 70H58A8 9 0 0 1 42 70Z" fill="#2B170A" />
  </>),
  wrong: (<>
    <Circle cx={32} cy={51} r={5} fill="#2B170A" />
    <Circle cx={68} cy={51} r={5} fill="#2B170A" />
    <Path d="M25 43L36 39" fill="none" stroke="#2B170A" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M75 43L64 39" fill="none" stroke="#2B170A" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M43 76Q50 70 57 76" fill="none" stroke="#2B170A" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M86 22Q93 31 86 35Q79 31 86 22Z" fill="#4FA3E0" />
  </>),
  party: (<>
    <Path d="M32.0 40.0L34.6 45.4L40.6 46.2L36.3 50.4L37.3 56.3L32.0 53.5L26.7 56.3L27.7 50.4L23.4 46.2L29.4 45.4Z" fill="#2B170A" />
    <Path d="M68.0 40.0L70.6 45.4L76.6 46.2L72.3 50.4L73.3 56.3L68.0 53.5L62.7 56.3L63.7 50.4L59.4 46.2L65.4 45.4Z" fill="#2B170A" />
    <Path d="M42 70H58A8 9 0 0 1 42 70Z" fill="#2B170A" />
    <Path d="M8.0 13.0L10.1 17.2L14.7 17.8L11.3 21.1L12.1 25.7L8.0 23.5L3.9 25.7L4.7 21.1L1.3 17.8L5.9 17.2Z" fill="#E5383B" />
    <Path d="M93.0 9.0L95.1 13.2L99.7 13.8L96.3 17.1L97.1 21.7L93.0 19.5L88.9 21.7L89.7 17.1L86.3 13.8L90.9 13.2Z" fill="#0C7A58" />
    <Path d="M94.0 78.0L95.8 81.6L99.7 82.1L96.9 84.9L97.5 88.9L94.0 87.0L90.5 88.9L91.1 84.9L88.3 82.1L92.2 81.6Z" fill="#E5383B" />
    <Path d="M7.0 79.0L8.5 82.0L11.8 82.5L9.4 84.8L9.9 88.0L7.0 86.5L4.1 88.0L4.6 84.8L2.2 82.5L5.5 82.0Z" fill="#0C7A58" />
  </>),
};

/** The white bear of Aprendoso (学熊, which sounds like 雪熊, snow bear). Decoration only: the words beside it say the same. */
export const Bear = ({ mood = 'normal', size }: { mood?: Mood; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
    {HEAD}
    {FACE[mood]}
  </Svg>
);
