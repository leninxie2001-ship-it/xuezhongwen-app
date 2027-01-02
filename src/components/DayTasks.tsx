import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DAILY, Kind, kindOf } from '../lib/daily';
import { TASK_XP, today, useStore } from '../lib/store';
import { C } from '../lib/theme';
import { WeekLine } from './Level';

/** What to do today, as a short list, and the week under it: a lesson, and one task that fits the level. */
export function DayTasks({ lv }: { lv: number }) {
  const { s, lang } = useStore();
  const x = DAILY[lang], lesson = s.last === today(), task = s.day.d === today() ? (s.day.task as Kind | undefined) : undefined;
  return (
    <View testID="daily">
      <Text style={[st.title, lesson && task && { color: C.jade }]}>{lesson && task ? x.allDone : x.title}</Text>
      <View style={st.row} accessible accessibilityLabel={`${lesson ? '✓ ' : ''}${x.lesson}`}><Check on={lesson} /><Text style={[st.text, lesson && st.past]}>{x.lesson}</Text>{!lesson && <Text style={st.plus}>+{TASK_XP} XP</Text>}</View>
      <Pressable testID="task" style={[st.row, st.go, task && { borderColor: 'transparent', backgroundColor: 'transparent' }]} disabled={!!task} accessibilityRole="button" onPress={() => router.push({ pathname: '/daily', params: { lv } })}>
        <Check on={!!task} /><Text style={[st.text, task && st.past]}>{x.kinds[task ?? kindOf(s.learn, lv)]}</Text>{!task && <Text style={st.plus}>+{TASK_XP} XP  ›</Text>}
      </Pressable>
      <WeekLine small />
    </View>
  );
}
const Check = ({ on }: { on: boolean }) => <View style={[st.check, on && { backgroundColor: C.jade, borderColor: C.jade }]}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 14 }}>{on ? '✓' : ''}</Text></View>;

const st = StyleSheet.create({
  title: { fontWeight: '800', fontSize: 16, color: C.ink, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40, paddingHorizontal: 10, borderWidth: 2, borderColor: 'transparent', borderRadius: 12 },
  go: { minHeight: 46, backgroundColor: C.card, borderColor: C.line },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.mute, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, fontSize: 16, fontWeight: '700', color: C.ink },
  past: { color: C.mute, fontWeight: '600' },
  plus: { color: C.jade, fontWeight: '800', fontSize: 14 },
});
