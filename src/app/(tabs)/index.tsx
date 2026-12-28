import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { LEVELS, levelName, UNITS } from '../../lib/data';
import { useAccount } from '../../lib/account';
import { pkConfigured } from '../../lib/room';
import { today, useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';

export default function Learn() {
  const { s, t, set, unlocked, bestOf } = useStore();
  const { login, ready } = useAccount();
  const lv = LEVELS.includes(s.level) ? s.level : 1;
  const idx = UNITS.map((u, i) => (u.lv === lv ? i : -1)).filter((i) => i >= 0);
  const doneIn = idx.filter((i) => bestOf(i) != null).length;
  const wordsIn = idx.reduce((a, i) => a + UNITS[i].words.length, 0);
  const doneToday = s.last === today();
  // The lesson to do now: not tried yet, or tried but below the 80% that opens the next one.
  const nextI = idx.find((i) => unlocked(i) && (bestOf(i) ?? 0) < 80) ?? -1;
  const dayXP = s.day.d === today() ? s.day.xp : 0;

  const header = (
    <View>
      <View style={st.lvRow}>
        <Text style={st.lvL}>HSK</Text>
        {LEVELS.map((l) => (
          <Pressable key={l} onPress={() => set((x) => ({ ...x, level: l }))} accessibilityLabel={`HSK ${levelName(l)}`}
            style={[st.lv, l === lv && { backgroundColor: C.red, borderColor: C.redd }]}>
            <Text style={[st.lvT, l === lv && { color: '#fff' }]}>{levelName(l)}</Text>
          </Pressable>
        ))}
      </View>

      {nextI >= 0 && (
        <View style={st.next}>
          <View style={st.nextTop}>
            <Text style={st.nextHz}>{UNITS[nextI].words[0].h.slice(0, 1)}</Text>
            <View style={{ flex: 1 }}>
              <Text style={st.nextT}>{UNITS[nextI].zh} · {s.lang === 'en' ? UNITS[nextI].en : UNITS[nextI].es}</Text>
              <Text style={st.nd}>{UNITS[nextI].words.length} {t.words}</Text>
              <Text style={[st.goal, doneToday && { color: C.jade }]}>{doneToday ? `✓ ${t.goalOk} · ${dayXP} XP` : t.goalLeft}</Text>
            </View>
          </View>
          <Pressable style={S.btn} onPress={() => router.push(`/lesson/${nextI}`)}>
            <Text style={S.btnT}>{doneIn ? t.contL : t.startL}</Text>
          </Pressable>
        </View>
      )}
      {pkConfigured && ready && !login && (
        <Pressable style={[S.tip, { minHeight: 44, marginTop: 0 }]} accessibilityRole="button" onPress={() => router.push('/account')}>
          <Text style={S.tipT}>{t.acKeep} ›</Text>
        </Pressable>
      )}
      <Text style={S.h2}>{t.pathT(lv)}</Text>
      <Text style={S.sub}>{t.pathS(wordsIn, idx.length, doneIn)}</Text>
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
  lvRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  lvL: { fontWeight: '800', color: C.mute, marginRight: 4 },
  next: { backgroundColor: C.soft, borderRadius: 20, padding: 16, gap: 14, marginBottom: 20 },
  nextTop: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  nextHz: { fontSize: 60, fontWeight: '900', color: C.red },
  nextT: { fontWeight: '800', fontSize: 19, color: C.ink },
  goal: { fontWeight: '700', fontSize: 14, color: C.redd, marginTop: 6 },
  node: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  seal: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 3, borderColor: C.line, borderBottomWidth: 7 },
  open: { backgroundColor: C.red, borderColor: C.redd },
  done: { borderColor: C.red, borderRadius: 14, transform: [{ rotate: '-6deg' }] },
  sealT: { fontSize: 34, fontWeight: '900', color: C.mute },
  lv: { borderWidth: 2, borderColor: C.line, borderRadius: 12, flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  lvT: { fontWeight: '800', color: C.ink },
  nt: { fontWeight: '800', fontSize: 17, color: C.ink },
  nd: { color: C.mute, fontSize: 14 },
});
