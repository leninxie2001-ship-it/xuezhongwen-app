import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Exam } from '../components/Exam';
import { TalkView } from '../components/TalkView';
import { useEndChime } from '../lib/chime';
import { Course, levelTitle } from '../lib/data';
import { listenId, listensOf } from '../lib/listen';
import { useStore } from '../lib/store';
import { STUDY } from '../lib/studyText';
import { PASS, talkAsks, title } from '../lib/teach';
import { C, S } from '../lib/theme';

/** The long conversations of a level: listen without the text, answer questions, then read along and take a part. */
export default function Listen() {
  const p = useLocalSearchParams<{ c: Course; lv: string }>();
  const { s, lang, t, addXP, finish } = useStore();
  const x = STUDY[lang], chime = useEndChime();
  const c = p.c ?? s.learn, lv = Number(p.lv) || 1, all = listensOf(c, lv);
  const [k, setK] = useState<number | null>(null);
  const [phase, setPhase] = useState<'hear' | 'ask' | 'end' | 'read'>('hear');
  const [run, setRun] = useState(0);
  const [pct, setPct] = useState(0);
  const gain = useRef(0);
  const talk = k != null ? all[k] : undefined;
  const asks = useMemo(() => (talk ? talkAsks(talk, lang, t) : []), [talk, run, lang]);
  const list = () => setK(null);
  const open = (n: number) => { gain.current = 0; setRun(run + 1); setPhase('hear'); setK(n); };

  if (!talk || k == null) return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={S.pad}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.back} style={{ width: 32 }}><Text style={st.x}>×</Text></Pressable>
        <Text style={{ color: C.mute, fontWeight: '700', marginTop: 8 }}>{levelTitle(c, lv)}</Text>
        <Text style={S.h2}>{x.lisT}</Text>
        <Text style={S.sub}>{x.lisHow}</Text>
        {all.map((d, n) => {
          const best = s.best[listenId(c, lv, n)];
          return (
            <Pressable key={n} testID={`talk${n}`} accessibilityRole="button" style={[st.card, best != null && { backgroundColor: C.jadebg, borderColor: C.jadebg }]} onPress={() => open(n)}>
              <Text style={{ fontSize: 30 }}>🎧</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', fontSize: 18, color: C.ink }}>{title(d.title, lang)}</Text>
                <Text style={{ fontSize: 14, color: best != null ? C.jade : C.mute }}>{best != null ? `✓ ${best}%` : x.lisLines(d.lines.length, d.qs.length)}</Text>
              </View>
              <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );

  if (phase === 'ask') return (
    <SafeAreaView style={S.screen}>
      <Exam key={run} c={c} asks={asks} onQuit={list} onAnswer={(_, good) => { if (good) gain.current += addXP(10); }}
        onDone={(right) => {
          const n = Math.round((right / asks.length) * 100);
          gain.current += finish(listenId(c, lv, k), n);
          setPct(n); setPhase('end');
          if (n >= PASS) chime();
        }} />
    </SafeAreaView>
  );

  if (phase === 'end') return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={[S.pad, { alignItems: 'center', gap: 8 }]}>
        <Text style={{ fontSize: 72 }}>🎧</Text>
        <Text style={S.h2}>{title(talk.title, lang)}</Text>
        <Text style={S.sub}>{t.acc} {pct}% · +{gain.current} XP</Text>
        <View style={[pct >= 75 ? S.tip : S.note, { alignSelf: 'stretch' }]}><Text style={pct >= 75 ? S.tipT : S.noteT}>{x.lisRead}</Text></View>
        <Pressable style={[S.btn, { alignSelf: 'stretch' }]} accessibilityRole="button" onPress={() => setPhase('read')}><Text style={S.btnT}>{x.lisOpen}</Text></Pressable>
        <Pressable style={[S.btn, S.ghost, { alignSelf: 'stretch' }]} accessibilityRole="button" onPress={() => open(k)}><Text style={S.ghostT}>{x.lisAgain}</Text></Pressable>
        <Pressable style={[S.btn, S.ghost, { alignSelf: 'stretch' }]} accessibilityRole="button" onPress={list}><Text style={S.ghostT}>{t.alDone}</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={S.screen}>
      <Pressable onPress={list} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.back} style={{ width: 32, marginLeft: 16, marginTop: 12 }}><Text style={st.x}>×</Text></Pressable>
      <TalkView key={`${run}-${phase}`} c={c} easy={lv <= 3} talk={talk} open={phase === 'read'} last={phase === 'read' ? t.alDone : undefined} onDone={() => (phase === 'read' ? list() : setPhase('ask'))} />
    </SafeAreaView>
  );
}
const st = StyleSheet.create({
  x: { fontSize: 30, color: C.mute },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 18, padding: 14, marginBottom: 12 },
});
