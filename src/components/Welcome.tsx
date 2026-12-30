import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COURSES } from '../lib/data';
import { FIRST_LOOK, Look, readLook } from '../lib/look';
import { pkConfigured } from '../lib/room';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { Avatar } from './Avatar';
import { FULL } from './CourseSheet';
import { LangSwitch } from './LangSwitch';

const SNOW = readLook(FIRST_LOOK);
const bear = (b: Look['bear'], bg: Look['bg']): Look => ({ ...SNOW, bear: b, bg });

/** The start screen: pick a course and go. Shown until the learner starts, signs in or has any progress. */
export function Welcome() {
  const { s, t, set } = useStore();
  const { top, bottom } = useSafeAreaInsets();
  const small = useWindowDimensions().height < 700; // the courses have to be in sight
  return (
    <View style={S.screen}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={[st.hero, { paddingTop: top + 12 }, small && { paddingBottom: 14 }]}>
          <View style={[st.lang, small && { marginBottom: -8 }]}>{s.learn === 'zh' && <LangSwitch />}</View>
          <View style={st.bears} aria-hidden>
            <Avatar look={bear('brown', 'honey')} size={small ? 60 : 88} />
            <View style={st.first}><Avatar look={SNOW} size={small ? 88 : 136} /></View>
            <Avatar look={bear('panda', 'mint')} size={small ? 60 : 88} />
          </View>
          <Text style={st.brand} accessibilityRole="header">Aprendoso 学熊</Text>
          <Text style={st.sub}>{t.wcS}</Text>
        </View>
        <View style={[st.col, { paddingTop: 20 }]}>
          <Text style={st.ask}>{t.course}</Text>
          {COURSES.map((c) => {
            const on = c === s.learn;
            return (
              <Pressable key={c} testID={`course-${c}`} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => set((x) => ({ ...x, learn: c }))} style={[st.course, on && { borderColor: C.red, backgroundColor: C.soft }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{FULL[c][0]}</Text>
                  <Text style={{ color: C.mute }}>{FULL[c][1]}</Text>
                </View>
                <View style={[st.dot, on && { backgroundColor: C.red, borderColor: C.red }]}>{on && <Text style={{ color: '#fff', fontWeight: '900' }}>✓</Text>}</View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={[st.col, { paddingTop: 10, paddingBottom: Math.max(12, bottom) }]}>
        <Pressable testID="start" style={S.btn} accessibilityRole="button" onPress={() => set((x) => ({ ...x, begun: true }))}><Text style={[S.btnT, { fontSize: 19 }]}>{t.wcGo}</Text></Pressable>
        {pkConfigured && <Pressable style={st.link} accessibilityRole="button" onPress={() => router.push({ pathname: '/account', params: { from: 'start' } })}><Text style={{ color: C.red, fontWeight: '800', fontSize: 16 }}>{t.wcIn}</Text></Pressable>}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.red, alignItems: 'center', paddingHorizontal: 16, paddingBottom: 24, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  lang: { alignSelf: 'flex-end', minHeight: 44 },
  bears: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginTop: 8 },
  first: { marginHorizontal: -16, zIndex: 1, borderRadius: 72, borderWidth: 4, borderColor: C.red },
  brand: { color: '#fff', fontSize: 32, fontWeight: '900', marginTop: 12, textAlign: 'center' },
  sub: { color: '#fff', fontSize: 16, lineHeight: 23, marginTop: 4, textAlign: 'center' },
  col: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 16 },
  ask: { fontSize: 20, fontWeight: '800', color: C.ink, marginBottom: 12 },
  course: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 16, marginBottom: 10 },
  dot: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
