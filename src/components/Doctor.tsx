import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { Course } from '../lib/data';
import { useStore } from '../lib/store';
import { C } from '../lib/theme';
import { hush, say } from '../lib/voice';
import { EYES, HAT } from './Avatar';
import { Bear, bell, blink, GOLD, Line, mix, seeded, seg, wave } from './filmKit';

/** The greeting, in the language being learned. The text is a word of the course, so it has a recording (voice f). */
const HI: Record<Course, [string, string]> = { zh: ['你好！', '你好'], en: ['Hello!', 'hello'], es: ['¡Hola!', 'hola'] };

const GOWN = { f: '#3F4E80', o: '#2F3A5F' };
const ROBE = (<>
  <Path d="M80 97Q100 108 120 97Q133 118 139 164Q100 178 61 164Q67 118 80 97Z" fill={GOWN.f} stroke={GOWN.o} strokeWidth={2.4} strokeLinejoin="round" />
  <Path d="M83 97L100 128L117 97Q100 107 83 97Z" fill="#FFFFFF" />
  <Path d="M80 97L100 132L120 97L126 105L102 146V171H98V146L74 105Z" fill={GOLD} />
</>);
const CAP = <>{EYES.round}{HAT.grad}</>;
const BOOK = <G transform="rotate(-8)"><Rect x={-15} y={-20} width={28} height={34} rx={3} fill="#E5383B" stroke="#B3261E" strokeWidth={2} /><Rect x={-10} y={-14} width={18} height={10} rx={2} fill="#FFF3DC" /><Line d="M-15 10H13" c="#FFFFFF" w={3} /></G>;

const AGAIN = 6500; // waves again after this many ms
const HOP = 450;
/** t = ms since the greeting began. */
function Scene({ t, talk }: { t: number; talk: boolean }) {
  const u = t % AGAIN, up = seg(u, 100, 420) - seg(u, 2500, 2900), hop = t < HOP ? bell(t / HOP) : 0;
  const mouth = talk ? 0.45 + 0.35 * wave(t, 260) : u < 1300 ? Math.max(0, 0.35 + 0.35 * wave(u, 320)) * up : 0;
  return (
    <Bear x={100} y={188} s={0.98} lift={16 * hop} sy={1 + 0.012 * wave(t, 2600) + 0.05 * hop} lean={2.5 * up * wave(u, 1100)} yaw={0.22 * up} head={4 * up + 1.5 * wave(t, 3900)}
      wear={ROBE} sleeve={GOWN} hat={CAP} mouth={mouth} blush={0.8} happy={up > 0.6 && u > 700 && u < 2100} lid={blink(u, [3400, 5200])}
      armR={{ a: mix(24, 118, up), e: mix(10, 40 + 24 * wave(u, 520), up), r: 1.1 }} armL={{ a: 34 + 2 * wave(t, 2600), e: -62 }} holdL={BOOK} />
  );
}
const Snow = ({ t }: { t: number }) => (<>
  {Array.from({ length: 16 }, (_, i) => {
    const p = (t / (6000 + 5000 * seeded(i, 1)) + seeded(i, 2)) % 1;
    return <Circle key={i} cx={390 * seeded(i) + 9 * wave(t, 4200, seeded(i, 3))} cy={-8 + 230 * p} r={1.8 + 2.4 * seeded(i, 4)} fill="#FFFFFF" />;
  })}
</>);

const FPS = 25;
/** Dr. Snow Bear greets whoever is new, again after each tap and each time another course is picked. */
export function Doctor({ course, small }: { course: Course; small: boolean }) {
  const { t } = useStore();
  const [now, setNow] = useState(0);
  const [calm, setCalm] = useState(false); // the phone asks for less motion
  const [talk, setTalk] = useState(false);
  const from = useRef(0), spoke = useRef(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setCalm, () => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setCalm);
    return () => { sub.remove(); if (spoke.current) hush(); };
  }, []);
  useEffect(() => {
    if (calm) return;
    from.current ||= Date.now();
    const id = setInterval(() => setNow(Date.now() - from.current), 1000 / FPS);
    return () => clearInterval(id);
  }, [calm]);
  const greet = () => { from.current = Date.now(); setNow(0); };
  useEffect(() => {
    greet(); setTalk(false);
    if (spoke.current) hush(); // the greeting of the course before
  }, [course]);

  const speak = () => {
    greet(); setTalk(true); spoke.current = true;
    const end = () => setTalk(false);
    say(HI[course][1], course, { onDone: end, onError: end });
  };
  const time = calm ? 900 : now, size = small ? 146 : 248;
  return (
    <Pressable testID="doctor" onPress={speak} accessibilityRole="button" accessibilityLabel={`${HI[course][0]} ${t.wcHi(course)} ${t.wcHear}`} style={st.scene}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 390 216" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <Ellipse cx={330} cy={232} rx={190} ry={76} fill="#E3EFF9" /><Ellipse cx={70} cy={240} rx={210} ry={66} fill="#FFFFFF" />
        <Snow t={time} />
      </Svg>
      <View style={st.row}>
        <Svg width={size * 0.78} height={size} viewBox="22 0 156 200" aria-hidden><Scene t={time} talk={talk && !calm} /></Svg>
        <View style={[st.bubble, small && { marginBottom: 24, padding: 10 }]}>
          <View style={st.tail} />
          <Text style={[st.hi, small && { fontSize: 22 }]}>{HI[course][0]} <Text style={{ fontSize: 18 }}>🔊</Text></Text>
          <Text style={[st.text, small && { fontSize: 14, lineHeight: 19 }]}>{t.wcHi(course)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  scene: { backgroundColor: '#BFE0F7', overflow: 'hidden', userSelect: 'none' },
  row: { flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: 480, alignSelf: 'center', paddingLeft: 4, paddingRight: 16, paddingTop: 8 },
  bubble: { flex: 1, backgroundColor: '#fff', borderRadius: 20, padding: 14, marginLeft: 6, marginBottom: 48 },
  tail: { position: 'absolute', left: -7, top: '50%', marginTop: -8, width: 16, height: 16, borderRadius: 3, backgroundColor: '#fff', transform: [{ rotate: '45deg' }] },
  hi: { fontSize: 28, fontWeight: '900', color: C.red },
  text: { fontSize: 16, lineHeight: 23, color: C.ink, marginTop: 2 },
});
