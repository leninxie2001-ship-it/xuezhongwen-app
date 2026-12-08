import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { UNITS } from '../../lib/data';
import { today, useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';

export default function Learn() {
  const { s, t, unlocked } = useStore();
  const doneToday = s.last === today();
  const nextI = UNITS.findIndex((_, i) => unlocked(i) && s.best[i] == null);
  const dayXP = s.day.d === today() ? s.day.xp : 0;

  return (
    <ScrollView style={S.screen} contentContainerStyle={S.pad}>
      <Text style={S.h2}>{t.pathT}</Text>
      <Text style={S.sub}>{t.pathS}</Text>

      <View style={st.today}>
        <View style={[st.seal, st.small, doneToday && st.open]}><Text style={[st.sealT, { fontSize: 24 }, doneToday && { color: '#fff' }]}>{doneToday ? '印' : '今'}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{t.today} · {dayXP}/300 XP</Text>
          <Text style={[S.sub, { marginBottom: 6, marginTop: 2 }]}>{doneToday ? t.goalDone : t.goalTodo}</Text>
          <View style={S.bar}><View style={[S.barFill, { width: `${dayXP / 3}%` }]} /></View>
        </View>
      </View>

      {UNITS.map((u, i) => {
        const open = unlocked(i), done = s.best[i] != null;
        const off = Math.round((Math.sin(i * 1.1) + 1) * 14);
        return (
          <Pressable key={i} disabled={!open} onPress={() => router.push(`/lesson/${i}`)} style={[st.node, { marginLeft: `${off}%` }]}>
            <View style={[st.seal, open && !done && st.open, done && st.done, i === nextI && { transform: [{ scale: 1.06 }] }]}>
              <Text style={[st.sealT, open && !done && { color: '#fff' }, done && { color: C.red }]}>{u.words[0].h.slice(0, 1)}</Text>
            </View>
            <View style={{ flexShrink: 1 }}>
              <Text style={st.nt}>{u.zh} · {s.lang === 'en' ? u.en : u.es}</Text>
              <Text style={st.nd}>{done ? `${t.best} ${s.best[i]}%` : open ? `10 ${t.words}` : t.locked}</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  today: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: C.soft, borderRadius: 16, padding: 14, marginBottom: 18 },
  node: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  seal: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 3, borderColor: C.line, borderBottomWidth: 7 },
  small: { width: 52, height: 52, borderRadius: 26, borderBottomWidth: 3 },
  open: { backgroundColor: C.red, borderColor: C.redd },
  done: { borderColor: C.red, borderRadius: 14, transform: [{ rotate: '-6deg' }] },
  sealT: { fontSize: 34, fontWeight: '900', color: C.mute },
  nt: { fontWeight: '800', fontSize: 17, color: C.ink },
  nd: { color: C.mute, fontSize: 14 },
});
