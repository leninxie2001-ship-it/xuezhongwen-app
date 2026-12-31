import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { INTRO } from '../lib/room';
import { readSign } from '../lib/safety';
import { useStore } from '../lib/store';
import { C } from '../lib/theme';
import { Face } from './Avatar';
import { TitleTag } from './TitleTag';

/** sign: as it is in the room, see readSign. */
export type Fighter = { id: string; name: string; look?: string; sign?: string };

const native = Platform.OS !== 'web';
const BLUE = '#1d5c86';
const WIDE = 720; // on a computer

type Props = { players: Fighter[]; /** ms until the first question */ left: number; topic?: string; onQuit: () => void; quit: string };

/** Before the first question: who plays, with bear, name and their own words, then 3, 2, 1. The first player is me. */
export function Versus(p: Props) {
  const [many] = useState(p.players.length !== 2); // stays when somebody leaves now
  return many || p.players.length !== 2 ? <Lineup {...p} /> : <Pair {...p} />;
}

/** Runs an animation once on opening; end shows the last picture at once, for people who want less motion. */
function useEntrance(play: () => Animated.CompositeAnimation, end: () => void) {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    let run: Animated.CompositeAnimation | undefined, over = false;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((less) => {
      if (over) return;
      if (less) { setCalm(true); end(); return; }
      run = play();
      run.start();
    });
    return () => { over = true; run?.stop(); };
  }, []);
  return calm;
}
const slam = (v: Animated.Value) => Animated.spring(v, { toValue: 1, friction: 4, tension: 120, useNativeDriver: native });

/** The gold disc in the middle: VS or PK, then the countdown. */
function Mark({ left, word, calm, clash }: { left: number; word: string; calm: boolean; clash: Animated.Value }) {
  const beat = useRef(new Animated.Value(1)).current;
  const sec = Math.max(1, Math.ceil(left / 1000)), count = sec <= 3 ? sec : 0;
  useEffect(() => {
    if (!count || calm) return;
    beat.setValue(1.7);
    const a = Animated.timing(beat, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    a.start();
    return () => a.stop();
  }, [count, calm]);
  return (
    <Animated.View style={[st.mark, { opacity: clash.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }), transform: [{ scale: Animated.multiply(clash.interpolate({ inputRange: [0, 1], outputRange: [2.6, 1] }), beat) }] }]}>
      <Text testID="versus" style={st.markT} accessibilityLiveRegion="polite">{count || word}</Text>
    </Animated.View>
  );
}
const Close = ({ onQuit, quit }: Pick<Props, 'onQuit' | 'quit'>) => <Pressable style={st.close} onPress={onQuit} hitSlop={12} accessibilityRole="button" accessibilityLabel={quit}><Text style={st.x}>×</Text></Pressable>;

/** Two players: one half of the screen each. */
function Pair({ players, left, topic, onQuit, quit }: Props) {
  const { t } = useStore();
  const { width } = useWindowDimensions();
  const enter = useRef(new Animated.Value(0)).current, clash = useRef(new Animated.Value(0)).current;
  const calm = useEntrance(
    () => Animated.sequence([Animated.timing(enter, { toValue: 1, duration: 550, easing: Easing.out(Easing.back(1.4)), useNativeDriver: native }), slam(clash)]),
    () => { enter.setValue(1); clash.setValue(1); },
  );

  const from = (dir: number) => ({ transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [dir * width, 0] }) }] });
  const words = (p: Fighter, align: 'left' | 'right') => {
    const sign = readSign(p.sign, t.signs);
    return !!sign && <Text style={[st.sign, { textAlign: align }]} numberOfLines={3}>“{sign}”</Text>;
  };

  const size = width < 360 ? 100 : 132;
  const side = (p: Fighter, end: boolean) => (
    <Animated.View style={[st.side, end && { flexDirection: 'row-reverse' }, from(end ? 1 : -1)]}>
      <View style={st.disc}><Face look={p.look} name={p.name} id={p.id} size={size} /></View>
      <View style={{ flex: 1, alignItems: end ? 'flex-end' : 'flex-start' }}>
        <Text style={[st.name, end && { textAlign: 'right' }]} numberOfLines={2}>{p.name}</Text>
        <View><TitleTag look={p.look} /></View>
        {words(p, end ? 'right' : 'left')}
      </View>
    </Animated.View>
  );
  return (
    <View style={st.all}>
      <Animated.View style={[st.half, { transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [width * 1.3, 0] }) }, { rotate: width > 700 ? '-4deg' : '-7deg' }] }]} />
      <View style={st.place}>{side(players[0], false)}</View>
      <View style={st.place}>{side(players[1], true)}</View>
      <View style={[StyleSheet.absoluteFill, st.center]}><Mark left={left} word="VS" calm={calm} clash={clash} /></View>
      {!!topic && <Text style={st.topic} numberOfLines={1}>{topic}</Text>}
      <Close onQuit={onQuit} quit={quit} />
    </View>
  );
}

const TILES = ['#7a4321', '#1d5c86', '#0c6b4e', '#5b3a9a', '#a3275f', '#8f4a0c'];
const FLY = 460, LAST = 1900; // ms one card flies; by when the last one takes off

/**
 * A card for each player, two in a row; with an odd number the first card, which is mine, is a wide one on top. They fly
 * in one after another, from above or from their side, and the countdown comes down where the cards meet.
 */
function Lineup({ players, left, onQuit, quit }: Props) {
  const { t } = useStore();
  const { width, height } = useWindowDimensions();
  const [first] = useState(() => players.map((p) => p.id)); // cards keep their place when somebody leaves now
  const shown = first.map((id) => players.find((p) => p.id === id));
  const n = first.length, odd = n % 2, rows = Math.ceil(n / 2);
  const land = useRef(first.map(() => new Animated.Value(0))).current, clash = useRef(new Animated.Value(0)).current;
  const calm = useEntrance(() => {
    const gap = Math.min(520, LAST / Math.max(1, n - 1)), late = Math.max(0, INTRO - left); // who comes in late sees the rest of it
    return Animated.parallel([
      ...land.map((v, i) => Animated.timing(v, { toValue: 1, duration: FLY, delay: Math.max(0, i * gap - late), easing: Easing.out(Easing.back(1.3)), useNativeDriver: native })),
      Animated.sequence([Animated.delay(Math.max(0, (n - 1) * gap + FLY - late)), slam(clash)]),
    ]);
  }, () => { land.forEach((v) => v.setValue(1)); clash.setValue(1); });

  const wide = Math.min(width, WIDE), high = (height - 50) / rows;
  const card = (i: number) => {
    const p = shown[i], v = land[i], top = !!odd && i === 0, row = odd ? Math.ceil(i / 2) : i >> 1, side = (i + odd) % 2 ? 1 : -1;
    const flat = top && rows > 2; // a low wide card: the bear beside the name
    const middle = !odd && rows % 2 === 1 && n > 1 && row === (rows - 1) / 2; // the countdown is between these two
    const size = Math.round(Math.min(132, high * (flat ? 0.6 : 0.42), (top ? wide : wide / 2) * 0.55));
    const sign = p && readSign(p.sign, t.signs);
    const far = Math.max(wide, height);
    const x = top ? 0 : side * far, y = top ? -far : n === 4 || n === 5 ? (row === rows - 1 ? far : n === 4 ? -far : 0) : 0;
    return (
      <Animated.View key={first[i]} testID={`card${i}`} style={[st.card, { backgroundColor: TILES[i % TILES.length] }, flat && { flexDirection: 'row', gap: 16 }, middle && (side < 0 ? { paddingRight: 44 } : { paddingLeft: 44 }), {
        opacity: v.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
        transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [x, 0] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [y, 0] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: [`${side * 14}deg`, '0deg'] }) }],
      }]}>
        {p && (<>
          <View style={st.disc}><Face look={p.look} name={p.name} id={p.id} size={size} /></View>
          <View style={[{ alignItems: 'center', maxWidth: '100%' }, flat && { alignItems: 'flex-start', flexShrink: 1 }]}>
            <Text style={[st.name, { fontSize: rows > 2 ? 19 : 23, lineHeight: rows > 2 ? 25 : 29, marginTop: flat ? 0 : 4 }]} numberOfLines={1}>{p.name}</Text>
            <View><TitleTag look={p.look} /></View>
            {!!sign && <Text style={[st.sign, { textAlign: flat ? 'left' : 'center', fontSize: 14, lineHeight: 18, marginTop: 4 }]} numberOfLines={high < 220 ? 2 : 3}>“{sign}”</Text>}
          </View>
        </>)}
      </Animated.View>
    );
  };
  const lines = Array.from({ length: rows }, (_, k) => first.map((_, i) => i).filter((i) => (odd ? Math.ceil(i / 2) : i >> 1) === k));
  return (
    <View style={[st.all, { backgroundColor: C.redd }]}>
      <View style={st.grid}>
        {lines.map((l) => <View key={l[0]} style={st.line}>{l.map(card)}</View>)}
        <View style={[st.center, { position: 'absolute', left: 0, right: 0, top: `${(n === 1 ? 50 : odd ? 100 * (rows > 2 ? 2 : 1) / rows : 50)}%`, height: 0 }]}><Mark left={left} word="PK" calm={calm} clash={clash} /></View>
      </View>
      <Close onQuit={onQuit} quit={quit} />
    </View>
  );
}

const st = StyleSheet.create({
  all: { flex: 1, minHeight: 460, backgroundColor: C.red, overflow: 'hidden' },
  half: { position: 'absolute', top: '50%', left: '-20%', width: '140%', height: '90%', backgroundColor: BLUE, borderTopWidth: 8, borderTopColor: C.gold },
  place: { flex: 1, justifyContent: 'center', paddingHorizontal: 20, width: '100%', maxWidth: 640, alignSelf: 'center' },
  side: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  disc: { backgroundColor: '#fff', borderRadius: 99, padding: 3 },
  name: { color: '#fff', fontSize: 26, fontWeight: '900' },
  sign: { color: '#fff', fontSize: 16, lineHeight: 22, marginTop: 6 },
  center: { alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  mark: { width: 96, height: 96, borderRadius: 48, backgroundColor: C.gold, borderWidth: 5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  markT: { fontSize: 40, fontWeight: '900', color: C.ink },
  topic: { position: 'absolute', top: 18, left: 56, right: 56, textAlign: 'center', color: '#fff', fontWeight: '800', fontSize: 15 },
  close: { position: 'absolute', top: 8, left: 14, width: 44, height: 44, justifyContent: 'center', zIndex: 1 },
  x: { fontSize: 30, color: '#fff' },
  grid: { flex: 1, width: '100%', maxWidth: WIDE, alignSelf: 'center', padding: 6, gap: 6 },
  line: { flex: 1, flexDirection: 'row', gap: 6 },
  card: { flex: 1, minWidth: 0, borderRadius: 20, borderWidth: 3, borderColor: C.gold, alignItems: 'center', justifyContent: 'center', padding: 8, overflow: 'hidden' },
});
