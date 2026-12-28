import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Course, levelTitle } from '../lib/data';
import { examOf, maxOf, minutesOf, MOCK_TEXT, mockId } from '../lib/mock';
import { useStore } from '../lib/store';
import { C } from '../lib/theme';

/** Button that opens the mock exam of a level. Shows nothing for a level without one. */
export function MockEntry({ c, lv }: { c: Course; lv: number }) {
  const { s, lang } = useStore();
  const x = MOCK_TEXT[lang], exam = examOf(c, lv), best = s.best[mockId(c, lv)];
  if (!exam) return null;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/mock', params: { c, lv } })}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 16, padding: 14, marginBottom: 18 }}>
      <Text style={{ fontSize: 30 }}>📝</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{x.title(levelTitle(c, lv))}</Text>
        <Text style={{ color: C.mute, fontSize: 14 }}>{best != null ? x.best(Math.round((best * maxOf(exam)) / 100), maxOf(exam)) : x.entryS(exam.qs.length, minutesOf(exam))}</Text>
      </View>
      <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
    </Pressable>
  );
}
