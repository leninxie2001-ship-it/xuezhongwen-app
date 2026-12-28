import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { today, useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';

// Sample friends until accounts exist. Their weekly XP grows with the day of the week.
const FR: [string, string, number][] = [['Ana', '#0c7a58', 0.9], ['Leo', '#2f6fd6', 0.55], ['Mei', '#c2410c', 1.25], ['Sofía', '#7c3aed', 0.35], ['Diego', '#b45309', 0.7]];
const TEAM_GOAL = 4000;

export default function Friends() {
  const { s, t } = useStore();
  const dayN = ((new Date().getDay() + 6) % 7) + 1;
  const list = FR.map(([n, c, r], k) => ({ n, c, xp: Math.round(r * dayN * 110 + k * 7), me: false }));
  list.push({ n: t.you, c: C.red, xp: s.week.xp, me: true });
  list.sort((a, b) => b.xp - a.xp);
  const mi = list.findIndex((x) => x.me);
  const above = list[mi - 1];
  const total = list.reduce((a, x) => a + x.xp, 0);
  const dayXP = s.day.d === today() ? s.day.xp : 0;

  return (
    <ScrollView style={S.screen} contentContainerStyle={S.pad}>
      <View style={[S.panel, { borderColor: C.red }]}>
        <Text style={{ fontWeight: '800', fontSize: 18, color: C.ink }}>{t.pkT}</Text>
        <Text style={[S.sub, { marginTop: 4 }]}>{t.pkS}</Text>
        <Pressable style={S.btn} accessibilityRole="button" onPress={() => router.push('/duel')}><Text style={S.btnT}>{t.pkGo}</Text></Pressable>
      </View>
      <Text style={S.h2}>{t.frT}</Text>
      <Text style={S.sub}>{t.frS}</Text>
      <View style={S.tip}><Text style={S.tipT}>{above ? t.beat(above.xp - s.week.xp + 1, above.n) : t.lead}</Text></View>
      <View style={S.panel}>
        {list.map((x, k) => (k < 3 || Math.abs(k - mi) <= 1) && (
          <View key={x.n} style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 14 }, x.me && { backgroundColor: C.soft, borderWidth: 2, borderColor: C.red }]}>
            <Text style={{ width: 22, textAlign: 'center', fontWeight: '800', color: C.mute }}>{k < 3 || x.me ? k + 1 : ''}</Text>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: x.c, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 }}>{x.n[0]}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: C.ink }}>{x.n}</Text>
              {x.me && <Text style={{ color: C.mute, fontSize: 13 }}>{dayXP}/300 XP · {t.today}</Text>}
            </View>
            <Text style={{ fontWeight: '800', color: C.ink }}>{x.xp} XP</Text>
          </View>
        ))}
        <Text style={{ color: C.mute, fontSize: 13, marginTop: 8 }}>{t.sample}</Text>
      </View>
      <View style={S.panel}>
        <Text style={{ fontWeight: '800', color: C.ink }}>{t.team} · {Math.min(total, TEAM_GOAL)}/{TEAM_GOAL} XP</Text>
        <Text style={[S.sub, { marginBottom: 8 }]}>{t.teamS}</Text>
        <View style={S.bar}><View style={[S.barFill, { width: `${Math.min(100, (total / TEAM_GOAL) * 100)}%` }]} /></View>
      </View>
      <View style={S.panel}>
        <Text style={{ fontWeight: '800', color: C.ink, marginBottom: 6 }}>{t.rules}</Text>
        {[t.r1, t.r2, t.r3, t.r4].map((r) => <Text key={r} style={{ color: C.ink, lineHeight: 24 }}>• {r}</Text>)}
      </View>
    </ScrollView>
  );
}
