import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pkConfigured } from '../lib/room';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { coursesFor, FULL } from './CourseSheet';
import { Doctor } from './Doctor';
import { InvitedHello } from './Gift';
import { LangSwitch } from './LangSwitch';

/** The start screen: pick a course and go. Shown until the learner starts, signs in or has any progress. */
export function Welcome() {
  const { s, t, set } = useStore();
  const { top, bottom } = useSafeAreaInsets();
  const small = useWindowDimensions().height < 700; // the courses have to be in sight
  useEffect(() => { if (s.learn === 'en') set((x) => ({ ...x, learn: 'es' })); }, [s.learn]); // saved by a phone in Chinese before the English course was paused
  const begin = () => set((x) => ({ ...x, begun: true }));
  return (
    <View style={S.screen}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={[st.top, { paddingTop: top + 8 }]}>
          <Text style={[st.brand, small && { fontSize: 18 }]} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{small ? 'Aprendoso' : 'Aprendoso 学熊'}</Text>
          {s.learn === 'zh' && <LangSwitch />}
        </View>
        <Doctor course={s.learn} small={small} />
        <View style={[st.col, { paddingTop: 20 }]}>
          <InvitedHello />
          <Text style={st.ask}>{t.course}</Text>
          {coursesFor(s).map((c) => {
            const on = c === s.learn;
            return (
              <Pressable key={c} testID={`course-${c}`} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => set((x) => ({ ...x, learn: c }))} style={[st.course, on && { borderColor: C.red, backgroundColor: C.soft }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{FULL[c][0]}</Text>
                  <Text style={{ color: C.mute }}>{FULL[c][1]}{c !== 'zh' && ` · ${t.forZh}`}</Text>
                </View>
                <View style={[st.dot, on && { backgroundColor: C.red, borderColor: C.red }]}>{on && <Text style={{ color: '#fff', fontWeight: '900' }}>✓</Text>}</View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={[st.col, { paddingTop: 10, paddingBottom: Math.max(12, bottom) }]}>
        <Pressable testID="start" style={S.btn} accessibilityRole="button" onPress={begin}><Text style={[S.btnT, { fontSize: 19 }]}>{t.wcGo}</Text></Pressable>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 12 }}>
        <Pressable testID="some" style={st.link} accessibilityRole="button" onPress={() => { begin(); router.push('/place'); }}><Text style={{ color: C.red, fontWeight: '800', fontSize: 16 }}>{t.wcSome}</Text></Pressable>
        {pkConfigured && <Pressable style={st.link} accessibilityRole="button" onPress={() => router.push({ pathname: '/account', params: { from: 'start' } })}><Text style={{ color: C.red, fontWeight: '800', fontSize: 16 }}>{t.wcIn}</Text></Pressable>}
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  top: { backgroundColor: C.red, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 60, paddingHorizontal: 16, paddingBottom: 8 },
  brand: { color: '#fff', fontSize: 22, fontWeight: '900', flexShrink: 1 },
  col: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 16 },
  ask: { fontSize: 20, fontWeight: '800', color: C.ink, marginBottom: 12 },
  course: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 16, marginBottom: 10 },
  dot: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
