import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { readSign } from '../lib/safety';
import { useStore } from '../lib/store';
import { C } from '../lib/theme';
import { Face } from './Avatar';
import { TitleTag } from './TitleTag';

/** sign: as it is in the room, see readSign. */
export type Fighter = { id: string; name: string; look?: string; sign?: string };

const native = Platform.OS !== 'web';
const BLUE = '#1d5c86';

/** Before the first question: who plays, with bear, name and their own words, then 3, 2, 1. The first player is me when there are two. */
export function Versus({ players, left, topic, onQuit, quit }: { players: Fighter[]; /** ms until the first question */ left: number; topic?: string; onQuit: () => void; quit: string }) {
  const { t } = useStore();
  const { width } = useWindowDimensions();
  const [calm, setCalm] = useState(false);
  const enter = useRef(new Animated.Value(0)).current, clash = useRef(new Animated.Value(0)).current, beat = useRef(new Animated.Value(1)).current;
  const sec = Math.max(1, Math.ceil(left / 1000)), count = sec <= 3 ? sec : 0;

  useEffect(() => {
    let run: Animated.CompositeAnimation | undefined, over = false;
    const still = () => { setCalm(true); enter.setValue(1); clash.setValue(1); };
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((less) => {
      if (over) return;
      if (less) { still(); return; }
      run = Animated.sequence([
        Animated.timing(enter, { toValue: 1, duration: 550, easing: Easing.out(Easing.back(1.4)), useNativeDriver: native }),
        Animated.spring(clash, { toValue: 1, friction: 4, tension: 120, useNativeDriver: native }),
      ]);
      run.start();
    });
    return () => { over = true; run?.stop(); };
  }, []);
  useEffect(() => {
    if (!count || calm) return;
    beat.setValue(1.7);
    const a = Animated.timing(beat, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    a.start();
    return () => a.stop();
  }, [count, calm]);

  const from = (dir: number) => ({ transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [dir * width, 0] }) }] });
  const mark = (
    <Animated.View style={[st.mark, { opacity: clash.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }), transform: [{ scale: Animated.multiply(clash.interpolate({ inputRange: [0, 1], outputRange: [2.6, 1] }), beat) }] }]}>
      <Text testID="versus" style={st.markT} accessibilityLiveRegion="polite">{count || (players.length === 2 ? 'VS' : 'PK')}</Text>
    </Animated.View>
  );
  const words = (p: Fighter, align: 'left' | 'center' | 'right') => {
    const sign = readSign(p.sign, t.signs);
    return !!sign && <Text style={[st.sign, { textAlign: align }]} numberOfLines={3}>“{sign}”</Text>;
  };
  const close = <Pressable style={st.close} onPress={onQuit} hitSlop={12} accessibilityRole="button" accessibilityLabel={quit}><Text style={st.x}>×</Text></Pressable>;

  if (players.length !== 2) {
    const few = players.length <= 8;
    return (
      <View style={st.all}>
        {close}
        <View style={{ alignItems: 'center', marginTop: 24 }}>{mark}</View>
        <ScrollView contentContainerStyle={st.crowd}>
          {players.map((p, i) => (
            <Animated.View key={p.id} style={[st.one, few && { width: 160 }, { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [80 + i * 60, 0] }) }] }]}>
              <View style={[st.disc, { marginBottom: 6 }]}><Face look={p.look} name={p.name} id={p.id} size={few ? 84 : 56} /></View>
              <Text style={[st.name, { fontSize: few ? 18 : 14, textAlign: 'center' }]} numberOfLines={1}>{p.name}</Text>
              {few && <View style={{ alignItems: 'center' }}><TitleTag look={p.look} /></View>}
              {few && words(p, 'center')}
            </Animated.View>
          ))}
        </ScrollView>
      </View>
    );
  }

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
      <View style={[StyleSheet.absoluteFill, st.center]}>{mark}</View>
      {!!topic && <Text style={st.topic} numberOfLines={1}>{topic}</Text>}
      {close}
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
  crowd: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16, padding: 16 },
  one: { width: 88, alignItems: 'center' },
});
