import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { daysLeft, LEVEL_TEXT, levelNow, levelOf, WEEK_DAYS, WEEK_GIFTS, weekDays } from '../lib/level';
import { LOOK_TEXT, readLook, ROAD } from '../lib/look';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { Avatar } from './Avatar';

// How far somebody is, as lines: the level of the bear, and the days of this week. The rules are in lib/level.ts.

const STAR = 'M20 2.5L25.6 13.6L38 15.4L29 24.1L31.2 36.5L20 30.6L8.8 36.5L11 24.1L2 15.4L14.4 13.6Z';
/** A star with the number of the level. pale = not reached yet. */
const Star = ({ lv, size, pale }: { lv: number; size: number; pale?: boolean }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} aria-hidden>
    <Svg style={StyleSheet.absoluteFill} width={size} height={size} viewBox="0 0 40 40"><Path d={STAR} fill={pale ? '#F4ECE4' : C.gold} stroke={pale ? '#CDBFB3' : '#D9963A'} strokeWidth={2.5} strokeLinejoin="round" /></Svg>
    <Text allowFontScaling={false} style={{ fontSize: size * (lv > 99 ? 0.28 : 0.38), marginTop: size * 0.06, fontWeight: '900', color: pale ? C.mute : C.ink }}>{lv}</Text>
  </View>
);

/** The number in the header, with its line. A tap explains it. */
export function LevelChip({ side }: { side?: boolean }) {
  const { s, lang } = useStore();
  const [open, setOpen] = useState(false);
  const narrow = useWindowDimensions().width < 380; // the name of the course needs the room
  const x = LEVEL_TEXT[lang], { lv, part, left, lessons } = levelNow(s.xp);
  return (
    <Pressable testID="level" style={side ? { flex: 1 } : st.chip} hitSlop={{ top: 10, bottom: 10 }} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${x.name}: ${x.lv(lv)}. ${x.to(left, lv + 1, lessons)}`}>
      <Star lv={lv} size={side ? 30 : 26} />
      {(side || !narrow) && <View style={[st.mini, side ? { alignSelf: 'stretch', marginTop: 5, backgroundColor: C.line } : { width: 34 }]}><View style={[S.barFill, { width: `${Math.max(6, part * 100)}%` }]} /></View>}
      <LevelSheet open={open} onClose={() => setOpen(false)} />
    </Pressable>
  );
}

/** Level, line, what is missing and what comes next. gain = XP won just now: the line grows from where it was. week = with the days of the week. */
export function LevelCard({ gain = 0, week, plain }: { gain?: number; week?: boolean; plain?: boolean }) {
  const { s, lang } = useStore();
  const [open, setOpen] = useState(false);
  const x = LEVEL_TEXT[lang], { lv, left, part, lessons } = levelNow(s.xp);
  const was = levelNow(Math.max(0, s.xp - gain)), up = lv > was.lv;
  const grow = useRef(new Animated.Value(gain ? (up ? 0 : was.part) : part)).current;
  useEffect(() => { Animated.timing(grow, { toValue: part, duration: gain ? 900 : 0, delay: gain ? 300 : 0, useNativeDriver: false }).start(); }, [part]);
  const names = LOOK_TEXT[lang].names, won = up ? ROAD.filter((r) => r.lv > was.lv && r.lv <= lv).at(-1) : undefined;
  const prize = won ?? ROAD.find((r) => r.lv > lv);
  const body = (<>
    <Text style={[st.title, up && { color: C.jade }]}>{up ? x.up(lv) : `${x.name} · ${x.lv(lv)}`}</Text>
    <View style={st.line}>
      <Star lv={lv} size={46} />
      <View style={st.track}><Animated.View style={[S.barFill, { width: grow.interpolate({ inputRange: [0, 1], outputRange: ['5%', '100%'] }) }]} /></View>
      <Star lv={lv + 1} size={40} pale />
    </View>
    <Text style={st.text}>{x.to(left, lv + 1, lessons)}</Text>
    {prize && (
      <View style={st.prize}>
        <Piece id={prize.id} size={44} />
        <Text style={[st.text, { flex: 1, marginTop: 0, fontWeight: '700' }, won && { color: C.jade }]}>{won ? x.got(names[won.id]) : x.at(prize.lv, names[prize.id])}</Text>
      </View>
    )}
    {week && <View style={st.week}><WeekLine /></View>}
  </>);
  if (plain) return <View testID="levelcard">{body}</View>;
  return (
    <Pressable testID="levelcard" style={[S.panel, { alignSelf: 'stretch' }, up && { borderColor: C.jade }]} accessibilityRole="button" onPress={() => setOpen(true)}>
      {body}
      <LevelSheet open={open} onClose={() => setOpen(false)} />
    </Pressable>
  );
}
function Piece({ id, size }: { id: string; size: number }) {
  const { s } = useStore();
  const [part, v] = id.split(':');
  return <Avatar look={{ ...readLook(s.look), frame: 'none', [part]: v }} size={size} />;
}

/** Five steps for five days of study, with a present on the third and the last. Which days does not matter. */
export function WeekLine({ small }: { small?: boolean }) {
  const { s, lang } = useStore();
  const x = LEVEL_TEXT[lang], days = weekDays(s), n = days.length;
  const next = Object.keys(WEEK_GIFTS).map(Number).find((d) => d > n);
  const text = !next ? x.weekDone : next - n > daysLeft(days) ? x.weekOver : x.weekTo(next - n, WEEK_GIFTS[next]);
  const size = small ? 20 : 36;
  return (
    <View testID="week" accessible accessibilityLabel={`${x.week(n)}. ${text}`} style={small && { marginTop: 8 }}>
      {!small && <Text style={st.title}>{x.week(n)}</Text>}
      <View style={[st.steps, !small && { marginTop: 10 }]}>
        {Array.from({ length: WEEK_DAYS }, (_, i) => {
          const on = i < n, gift = WEEK_GIFTS[i + 1];
          return (
            <View key={i} style={[st.step, i > 0 && { flex: 1 }]}>
              {i > 0 && <View style={[st.link, { height: small ? 4 : 6 }, on && { backgroundColor: C.gold }]} />}
              <View style={[st.dot, { width: size, height: size, borderRadius: size / 2 }, on && { backgroundColor: C.gold, borderColor: '#D9963A' }]}>
                <Text style={{ fontSize: size * 0.45, fontWeight: '900', color: on ? C.ink : C.mute }}>{on ? '✓' : gift ? '🎁' : i + 1}</Text>
              </View>
            </View>
          );
        })}
      </View>
      <Text style={[small ? { color: C.mute, fontSize: 13, marginTop: 4 } : st.text, !next && { color: C.jade, fontWeight: '700' }]}>{text}</Text>
    </View>
  );
}

/** Everything about levels on one page: where I am, what comes, and how to get there. */
function LevelSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, lang, t } = useStore();
  const x = LEVEL_TEXT[lang], lv = levelOf(s.xp), names = LOOK_TEXT[lang].names;
  const first = Math.max(0, ROAD.findIndex((r) => r.lv > lv) - 1); // the last one earned, then what is ahead
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={st.back}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t.sfClose} />
        <ScrollView style={st.box} contentContainerStyle={{ padding: 20 }} testID="levelsheet">
          <LevelCard plain />
          <Text style={st.head}>{x.road}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20 }}>
            {ROAD.slice(ROAD.at(-1)!.lv <= lv ? 0 : first).map((r, i, all) => {
              const on = r.lv <= lv, then = !!all[i + 1] && all[i + 1].lv <= lv;
              return (
                <View key={r.id} style={st.node}>
                  <View style={st.rail}>
                    <View style={[st.link, { height: 6 }, i === 0 && { opacity: 0 }, on && { backgroundColor: C.gold }]} />
                    <Star lv={r.lv} size={36} pale={!on} />
                    <View style={[st.link, { height: 6 }, !all[i + 1] && { opacity: 0 }, then && { backgroundColor: C.gold }]} />
                  </View>
                  <Piece id={r.id} size={60} />
                  <Text style={[st.small, { textAlign: 'center' }, on && { color: C.jade, fontWeight: '800' }]}>{on ? '✓ ' : ''}{names[r.id]}</Text>
                </View>
              );
            })}
          </ScrollView>
          <Text style={st.head}>{x.how}</Text>
          {x.rules.map(([what, n]) => <View key={what} style={st.rule}><Text style={{ flex: 1, color: C.ink, fontSize: 15 }}>{what}</Text><Text style={st.plus}>{n}</Text></View>)}
          <Text style={[st.small, { marginTop: 10 }]}>{x.cap} {x.why}</Text>
          <View style={st.week}><WeekLine /><Text style={[st.small, { marginTop: 4 }]}>{x.weekHow}</Text></View>
          <Pressable style={[S.btn, { marginTop: 18 }]} accessibilityRole="button" onPress={onClose}><Text style={S.btnT}>{x.ok}</Text></Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}
/** A line that opens the explanation, for pages that only mention XP. */
export function LevelMore() {
  const { lang } = useStore();
  const [open, setOpen] = useState(false);
  return (
    <Pressable style={[S.panel, { flexDirection: 'row', alignItems: 'center', minHeight: 56 }]} accessibilityRole="button" onPress={() => setOpen(true)}>
      <Text style={{ flex: 1, fontWeight: '800', fontSize: 16, color: C.ink }}>{LEVEL_TEXT[lang].more}</Text>
      <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
      <LevelSheet open={open} onClose={() => setOpen(false)} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(0,0,0,.18)', borderRadius: 99, paddingVertical: 2, paddingHorizontal: 7 },
  mini: { height: 7, borderRadius: 99, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,.3)' },
  title: { fontSize: 18, fontWeight: '800', color: C.ink },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  track: { flex: 1, height: 18, borderRadius: 99, overflow: 'hidden', backgroundColor: C.line },
  text: { color: C.ink, fontSize: 15, lineHeight: 21, marginTop: 6 },
  small: { color: C.mute, fontSize: 13, lineHeight: 18 },
  prize: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  week: { borderTopWidth: 1, borderTopColor: C.line, marginTop: 16, paddingTop: 14 },
  steps: { flexDirection: 'row', alignItems: 'center' },
  step: { flexDirection: 'row', alignItems: 'center' },
  link: { flex: 1, backgroundColor: C.line },
  dot: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 2, borderColor: C.line },
  back: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: 'rgba(43,23,10,.5)' },
  box: { width: '100%', maxWidth: 420, maxHeight: '100%', flexGrow: 0, backgroundColor: C.bg, borderRadius: 24 },
  head: { fontSize: 16, fontWeight: '800', color: C.ink, marginTop: 18, marginBottom: 8 },
  node: { width: 92, alignItems: 'center', gap: 6 },
  rail: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  rule: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  plus: { fontWeight: '900', fontSize: 16, color: C.jade },
});
