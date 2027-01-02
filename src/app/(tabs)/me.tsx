import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { CourseSheet, FULL } from '../../components/CourseSheet';
import { Almost, ShieldPanel } from '../../components/Keep';
import { InstallRow } from '../../components/InstallRow';
import { LangSwitch } from '../../components/LangSwitch';
import { SignPanel } from '../../components/SignPanel';
import { TitleTag } from '../../components/TitleTag';
import { useAccount } from '../../lib/account';
import { BY, Course, COURSES, levelsOf, levelTitle, UNITS } from '../../lib/data';
import { LOOK_TEXT, progress, readLook, tally } from '../../lib/look';
import { pkConfigured } from '../../lib/room';
import { today, useStore } from '../../lib/store';
import { checkReady, checksOf, pct } from '../../lib/memory';
import { stepOf } from '../../lib/srs';
import { STUDY } from '../../lib/studyText';
import { C, S } from '../../lib/theme';
import { useWide } from '../../lib/wide';

/** My page: who I am, what I have learned and won, and the way to the settings. */
export default function Me() {
  const { s, lang, t, set, streakNow } = useStore();
  const { login, called, saved, admin } = useAccount();
  const { wide } = useWide();
  const top = useSafeAreaInsets().top;
  const [courses, setCourses] = useState(false);
  const x = LOOK_TEXT[lang];
  const n = useMemo(() => tally(s), [s.best, s.xp, s.streak, s.cards, s.games, s.got, s.duo]);
  const met = useMemo(() => Object.keys(s.cards).filter((k) => BY[k]), [s.cards]), stuck = met.filter((k) => stepOf(s.cards[k]) >= 4).length;
  const lastCheck = checksOf(s.checks, s.learn).at(-1), ready = checkReady(s.cards, s.checks, s.learn);
  const [have, all] = progress(s.got);
  const dayXP = s.day.d === today() ? s.day.xp : 0;

  // The open course, and the others once something is done in them. Each shows the level it is set to.
  const rows = COURSES.filter((c) => c === s.learn || UNITS.some((u) => u.c === c && s.best[u.id] != null)).map((c) => {
    const lv = levelsOf(c).includes(s.levels[c]) ? s.levels[c] : 1;
    const units = UNITS.filter((u) => u.c === c && u.lv === lv);
    return { c, lv, all: units.length, done: units.filter((u) => s.best[u.id] != null).length };
  });
  const open = (c: Course) => { set((y) => ({ ...y, learn: c })); router.navigate('/'); };

  return (
    <ScrollView style={S.screen} contentContainerStyle={wide && { width: '100%', maxWidth: 680, alignSelf: 'center', paddingTop: 24 }}>
      <View style={[st.hero, { paddingTop: top + 20 }, wide && { borderRadius: 28 }]}>
        <View style={st.who}>
          <Pressable style={st.face} accessibilityRole="button" accessibilityLabel={x.change} onPress={() => router.push('/look')}><Avatar look={readLook(s.look)} size={92} /></Pressable>
          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            <Text style={st.name} numberOfLines={2} testID="name">{called || t.meGuest}</Text>
            <View style={{ marginBottom: 4 }}><TitleTag look={s.look} /></View>
            {login && <Text style={{ color: '#fff' }}>{saved ? `✓ ${t.acSaved}` : t.acSaving}</Text>}
            <Pressable style={st.dress} hitSlop={6} accessibilityRole="button" onPress={() => router.push('/look')}><Text style={{ color: '#fff', fontWeight: '800' }}>{x.change} · {have}/{all}</Text></Pressable>
          </View>
        </View>
      </View>

      <View style={S.pad}>
        {pkConfigured && !login && (
          <Pressable style={[S.tip, { minHeight: 48, marginTop: 0, justifyContent: 'center' }]} accessibilityRole="button" onPress={() => router.push('/account')}><Text style={S.tipT}>{t.acKeep} ›</Text></Pressable>
        )}
        {pkConfigured && <SignPanel />}
        <View style={st.grid}>
          {([[`🔥 ${streakNow()}`, t.streak], [String(s.xp), 'XP'], [String(n.words), t.meWords], [String(n.lessons), t.meDone]]).map(([v, l]) => (
            <View key={l} style={st.stat}><Text style={st.num}>{v}</Text><Text style={st.small}>{l}</Text></View>
          ))}
        </View>
        <View style={{ marginBottom: 24 }}>
          <Text style={[st.small, { marginBottom: 6 }]}>{t.meToday(dayXP)}</Text>
          <View style={S.bar}><View style={[S.barFill, { width: `${Math.min(100, dayXP / 3)}%` }]} /></View>
        </View>

        {met.length > 0 && (
          <View style={S.panel} testID="kept">
            <Text style={st.bold}>{STUDY[lang].kept}</Text>
            <View style={[S.bar, { height: 8, marginVertical: 10 }]}><View style={[S.barFill, { backgroundColor: C.jade, width: `${(stuck / met.length) * 100}%` }]} /></View>
            <Text style={st.small}>{STUDY[lang].keptS(stuck, met.length)}</Text>
            <Text style={[st.bold, { marginTop: 14 }]}>{STUDY[lang].memT}</Text>
            <Text style={st.small}>{lastCheck ? STUDY[lang].memLast(pct(lastCheck.saw, lastCheck.sawOf), pct(lastCheck.wrote, lastCheck.wroteOf)) : STUDY[lang].memWhat}</Text>
            {ready && <Pressable style={[S.btn, { marginTop: 12 }]} accessibilityRole="button" onPress={() => router.push('/check')}><Text style={S.btnT}>{STUDY[lang].memGo}</Text></Pressable>}
          </View>
        )}

        <Almost />
        <ShieldPanel />

        <Text style={st.head}>{t.meCourses}</Text>
        {rows.map(({ c, lv, all, done }) => (
          <Pressable key={c} style={S.panel} accessibilityRole="button" onPress={() => open(c)}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text style={[st.bold, { flex: 1 }]}>{FULL[c][0].split(' · ')[lang === 'zh' ? 0 : lang === 'en' ? 1 : 2]} · {levelTitle(c, lv)}</Text>
              <Text style={st.small}>{t.meLessons(done, all)}</Text>
            </View>
            <View style={[S.bar, { height: 8, marginTop: 10 }]}><View style={[S.barFill, { width: `${(done / all) * 100}%` }]} /></View>
          </Pressable>
        ))}

        {pkConfigured && (<>
          <Text style={st.head}>{t.meGames}</Text>
          <View style={[S.panel, { flexDirection: 'row' }]}>
            {([[n.pk, 'PK'], [n.quiz, t.gmQuiz], [n.draw, t.gmDraw]] as const).map(([v, l]) => (
              <View key={l} style={{ flex: 1, alignItems: 'center' }}><Text style={st.num}>{v}</Text><Text style={[st.small, { textAlign: 'center' }]}>{l}</Text></View>
            ))}
          </View>
        </>)}

        <Text style={st.head}>{t.meSet}</Text>
        <View style={[S.panel, { paddingVertical: 4 }]}>
          {pkConfigured && <Row title={t.acT} sub={login?.email} onPress={() => router.push('/account')} />}
          {admin && <Row title={t.adT} sub={t.adS} line onPress={() => router.push('/admin')} />}
          <Row title={t.meCourse} line={pkConfigured} onPress={() => setCourses(true)} />
          <InstallRow />
          {Platform.OS !== 'web' && <Row title={t.alarm} line onPress={() => router.navigate('/alarm')} />}
          <View style={[st.row, st.line]}><Text style={[st.bold, { flex: 1 }]}>{t.meSound}</Text><Switch testID="sounds" accessibilityLabel={t.meSound} value={!s.quiet} onValueChange={(v) => set((y) => ({ ...y, quiet: !v }))} trackColor={{ true: C.jade }} /></View>
          {s.learn === 'zh' && <View style={[st.row, st.line]}><Text style={[st.bold, { flex: 1 }]}>{t.meLang}</Text><LangSwitch /></View>}
        </View>
      </View>
      <CourseSheet open={courses} onClose={() => setCourses(false)} />
    </ScrollView>
  );
}

function Row({ title, sub, line, onPress }: { title: string; sub?: string; line?: boolean; onPress: () => void }) {
  return (
    <Pressable style={[st.row, line && st.line]} accessibilityRole="button" onPress={onPress}>
      <View style={{ flex: 1 }}><Text style={st.bold}>{title}</Text>{!!sub && <Text style={st.small} numberOfLines={1}>{sub}</Text>}</View>
      <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.red, paddingHorizontal: 16, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
  face: { borderRadius: 50, borderWidth: 4, borderColor: '#fff', backgroundColor: '#fff' },
  name: { color: '#fff', fontSize: 26, fontWeight: '900' },
  dress: { minHeight: 36, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,.18)', borderRadius: 99, paddingHorizontal: 14, marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  stat: { flexGrow: 1, flexBasis: '45%', backgroundColor: C.soft, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16 },
  num: { fontSize: 24, fontWeight: '900', color: C.ink },
  small: { color: C.mute, fontSize: 14 },
  bold: { fontWeight: '800', fontSize: 16, color: C.ink },
  head: { fontSize: 20, fontWeight: '800', color: C.ink, marginBottom: 10, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  line: { borderTopWidth: 1, borderTopColor: C.line },
});
