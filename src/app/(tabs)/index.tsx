import { router } from 'expo-router';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LEVELS, levelName, UNITS } from '../../lib/data';
import { LISTENING_MIN, MAX, MOCK_TEXT, mockId, mockOf, READING_MIN } from '../../lib/mock';
import { today, useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';

export default function Learn() {
  const { s, t, set, unlocked, bestOf } = useStore();
  const lv = LEVELS.includes(s.level) ? s.level : 1;
  const idx = UNITS.map((u, i) => (u.lv === lv ? i : -1)).filter((i) => i >= 0);
  const doneIn = idx.filter((i) => bestOf(i) != null).length;
  const wordsIn = idx.reduce((a, i) => a + UNITS[i].words.length, 0);
  const doneToday = s.last === today();
  const nextI = idx.find((i) => unlocked(i) && bestOf(i) == null) ?? -1;
  const mock = mockOf(lv), mockBest = s.best[mockId(lv)], mt = MOCK_TEXT[s.lang];
  const dayXP = s.day.d === today() ? s.day.xp : 0;

  const header = (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
        {LEVELS.map((l) => (
          <Pressable key={l} onPress={() => set((x) => ({ ...x, level: l }))}
            style={[st.lv, l === lv && { backgroundColor: C.red, borderColor: C.redd }]}>
            <Text style={[st.lvT, l === lv && { color: '#fff' }]}>HSK {levelName(l)}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Text style={S.h2}>{t.pathT(lv)}</Text>
      <Text style={S.sub}>{t.pathS(wordsIn, idx.length, doneIn)}</Text>

      <View style={st.today}>
        <View style={[st.seal, st.small, doneToday && st.open]}><Text style={[st.sealT, { fontSize: 24 }, doneToday && { color: '#fff' }]}>{doneToday ? '印' : '今'}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{t.today} · {dayXP}/300 XP</Text>
          <Text style={[S.sub, { marginBottom: 6, marginTop: 2 }]}>{doneToday ? t.goalDone : t.goalTodo}</Text>
          <View style={S.bar}><View style={[S.barFill, { width: `${dayXP / 3}%` }]} /></View>
        </View>
      </View>

      {mock && (
        <Pressable accessibilityRole="button" style={st.mock} onPress={() => router.push(`/mock?lv=${lv}`)}>
          <Text style={{ fontSize: 30 }}>📝</Text>
          <View style={{ flex: 1 }}>
            <Text style={st.nt}>{mt.entry} HSK {levelName(lv)}</Text>
            <Text style={st.nd}>{mockBest != null ? mt.best(Math.round((mockBest * MAX) / 100)) : mt.entryS(mock.length, LISTENING_MIN + READING_MIN)}</Text>
          </View>
          <Text style={[st.nt, { color: C.red }]}>›</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <FlatList
      style={S.screen}
      contentContainerStyle={S.pad}
      data={idx}
      keyExtractor={(i) => String(i)}
      ListHeaderComponent={header}
      initialNumToRender={12}
      windowSize={7}
      renderItem={({ item: i }) => {
        const u = UNITS[i];
        const open = unlocked(i), done = bestOf(i) != null;
        const off = Math.round((Math.sin(i * 1.1) + 1) * 14);
        return (
          <Pressable disabled={!open} onPress={() => router.push(`/lesson/${i}`)} style={[st.node, { marginLeft: `${off}%` }]}>
            <View style={[st.seal, open && !done && st.open, done && st.done, i === nextI && { transform: [{ scale: 1.06 }] }]}>
              <Text style={[st.sealT, open && !done && { color: '#fff' }, done && { color: C.red }]}>{u.lv === 1 ? u.words[0].h.slice(0, 1) : u.n + 1}</Text>
            </View>
            <View style={{ flexShrink: 1 }}>
              <Text style={st.nt}>{u.zh} · {s.lang === 'en' ? u.en : u.es}</Text>
              {u.lv > 1 && <Text style={st.nd} numberOfLines={1}>{u.words.slice(0, 5).map((w) => w.h).join(' ')}…</Text>}
              <Text style={st.nd}>{done ? `${t.best} ${bestOf(i)}%` : open ? `${u.words.length} ${t.words}` : t.locked}</Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  today: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: C.soft, borderRadius: 16, padding: 14, marginBottom: 18 },
  mock: { flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 16, padding: 14, marginBottom: 18 },
  node: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  seal: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 3, borderColor: C.line, borderBottomWidth: 7 },
  small: { width: 52, height: 52, borderRadius: 26, borderBottomWidth: 3 },
  open: { backgroundColor: C.red, borderColor: C.redd },
  done: { borderColor: C.red, borderRadius: 14, transform: [{ rotate: '-6deg' }] },
  sealT: { fontSize: 34, fontWeight: '900', color: C.mute },
  lv: { borderWidth: 2, borderColor: C.line, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 14, minHeight: 44, justifyContent: 'center' },
  lvT: { fontWeight: '800', color: C.ink },
  nt: { fontWeight: '800', fontSize: 17, color: C.ink },
  nd: { color: C.mute, fontSize: 14 },
});
