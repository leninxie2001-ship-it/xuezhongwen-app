import { router, Stack } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bear } from '../components/Bear';
import { Quiz } from '../components/Quiz';
import { addChecks, checksOf, LEAST, packCheck, pct, pickWords } from '../lib/memory';
import { makeItems, shuffle } from '../lib/quiz';
import { dayNow } from '../lib/srs';
import { useStore } from '../lib/store';
import { STUDY } from '../lib/studyText';
import { C, S } from '../lib/theme';

/** What is still there of words that were not seen for a week. Every word is asked once. */
export default function MemoryCheck() {
  const { s, lang, t, set, addXP, missed, known } = useStore();
  const x = STUDY[lang], c = s.learn;
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'end'>('intro');
  const words = useMemo(() => pickWords(s.cards, c), [c]); // once: answers change the plan
  const items = useMemo(() => {
    const half = Math.floor(words.length / 2);
    return shuffle([...makeItems(words.slice(0, half), ['mean'], lang), ...makeItems(words.slice(half), ['type'], lang)]);
  }, [words]);
  const n = useRef({ saw: 0, sawOf: 0, wrote: 0, wroteOf: 0 });
  const quit = () => (router.canGoBack() ? router.back() : router.replace('/me'));
  const all = checksOf(s.checks, c), now = all.at(-1), before = all.at(-2);

  if (phase === 'quiz') return (
    <SafeAreaView style={S.screen}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <Quiz items={items} kept onQuit={quit}
        onAnswer={(it, good) => {
          const r = n.current;
          // A word that cannot be typed is picked, and counts as recognised.
          if (it.type === 'type') { r.wroteOf++; if (good) r.wrote++; } else { r.sawOf++; if (good) r.saw++; }
          if (good) { addXP(5); known(it.w.key); } else missed(it.w.key);
          return false;
        }}
        onDone={() => { const r = packCheck({ day: dayNow(), c, ...n.current }); set((y) => ({ ...y, checks: addChecks(y.checks, [r]) })); setPhase('end'); }} />
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={S.pad}>
        <Pressable onPress={quit} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.back} style={{ width: 32 }}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Bear size={120} mood={phase === 'end' && now && pct(now.saw, now.sawOf) >= 70 ? 'party' : 'normal'} />
          <Text style={S.h2}>{x.memT}</Text>
        </View>
        {phase === 'end' && now ? (<>
          <Row label={x.memSaw} a={now.saw} b={now.sawOf} old={before && pct(before.saw, before.sawOf)} />
          <Row label={x.memWrote} a={now.wrote} b={now.wroteOf} old={before && pct(before.wrote, before.wroteOf)} />
          <View style={S.note}><Text style={S.noteT}>{x.memTip(pct(now.saw, now.sawOf), pct(now.wrote, now.wroteOf))}</Text></View>
        </>) : <Text style={[S.sub, { textAlign: 'center' }]}>{words.length >= LEAST ? x.memS(words.length) : x.memFew}</Text>}
      </ScrollView>
      <View style={S.foot}>
        {phase === 'intro' && words.length >= LEAST
          ? <Pressable style={S.btn} accessibilityRole="button" onPress={() => setPhase('quiz')}><Text style={S.btnT}>{x.memGo}</Text></Pressable>
          : <Pressable style={S.btn} accessibilityRole="button" onPress={quit}><Text style={S.btnT}>{t.alDone}</Text></Pressable>}
      </View>
    </SafeAreaView>
  );

  function Row({ label, a, b, old }: { label: string; a: number; b: number; old?: number }) {
    if (!b) return null;
    const p = pct(a, b);
    return (
      <View style={S.panel}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text style={st.label}>{label}</Text><Text style={st.big}>{p}%</Text>
        </View>
        <View style={[S.bar, { height: 8, marginVertical: 8 }]}><View style={[S.barFill, { backgroundColor: C.jade, width: `${p}%` }]} /></View>
        <Text style={{ color: C.mute, fontSize: 14 }}>{x.memOf(a, b)}{old != null ? ` · ${x.memOld(old)}` : ''}</Text>
      </View>
    );
  }
}
const st = StyleSheet.create({ label: { flex: 1, fontWeight: '800', fontSize: 17, color: C.ink }, big: { fontWeight: '900', fontSize: 26, color: C.ink } });
