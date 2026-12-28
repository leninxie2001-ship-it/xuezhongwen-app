import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { LISTENING_MIN, MAX, MOCK_TEXT, mockId, mockOf, READING_MIN } from '../lib/mock';
import { useStore } from '../lib/store';
import { C } from '../lib/theme';

/** Button that opens the mock exam of an HSK level. Shows nothing for a level without one. */
export function MockEntry({ lv }: { lv: number }) {
  const { s } = useStore();
  const x = MOCK_TEXT[s.lang], mock = mockOf(lv), best = s.best[mockId(lv)];
  if (!mock) return null;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/mock?lv=${lv}`)}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 16, padding: 14, marginBottom: 18 }}>
      <Text style={{ fontSize: 30 }}>📝</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{x.entry} HSK {lv}</Text>
        <Text style={{ color: C.mute, fontSize: 14 }}>{best != null ? x.best(Math.round((best * MAX) / 100)) : x.entryS(mock.length, LISTENING_MIN + READING_MIN)}</Text>
      </View>
      <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
    </Pressable>
  );
}
