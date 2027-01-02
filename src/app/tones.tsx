import { Stack } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bear } from '../components/Bear';
import { CheerBear } from '../components/Cheer';
import { LeaveSheet } from '../components/LeaveSheet';
import { NextStep } from '../components/NextStep';
import { ToneLine } from '../components/ToneLine';
import { useEndChime, useRow } from '../lib/chime';
import { meaning, say } from '../lib/quiz';
import { useStore } from '../lib/store';
import { STUDY } from '../lib/studyText';
import { C, S } from '../lib/theme';
import { toneAsks, TONES_ID } from '../lib/tones';
import { goBack } from '../lib/back';

const QI = [['七', 'qī'], ['骑', 'qí'], ['起', 'qǐ'], ['气', 'qì']];
const COLORS = ['#b3261e', '#9a5b00', '#0c7a58', '#1d5fb8']; // one for each tone, dark enough to read

/** Tones: what they are, then listening to single words, pairs and sounds that are easy to mix up. */
export default function Tones() {
  const { lang, t, addXP, finish } = useStore();
  const x = STUDY[lang];
  const chime = useEndChime();
  const { row, answer } = useRow();
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'end'>('intro');
  const [play, setPlay] = useState([0, 0, 0, 0]);
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const sum = useRef({ ok: 0, gain: 0 });
  const [res, setRes] = useState({ pct: 0, gain: 0 });
  const asks = useMemo(() => (['one', 'two', 'sound'] as const).flatMap((k) => toneAsks(k, 8).map((a) => ({ ...a, lbl: k === 'one' ? x.qTone : k === 'two' ? x.qTwo : x.qSound }))), [run]);
  const a = asks[i];

  useEffect(() => { if (phase !== 'quiz') return; const id = setTimeout(() => say(a.w.h, 'zh'), 250); return () => clearTimeout(id); }, [i, phase, run]);
  const choose = (k: number) => {
    if (ans != null) return;
    setAns(k);
    const good = k === a.ok;
    answer(good, true);
    if (good) { sum.current.ok++; sum.current.gain += addXP(5); } else say(a.w.h, 'zh');
  };
  const next = () => {
    setAns(null);
    if (i + 1 < asks.length) { setI(i + 1); return; }
    const pct = Math.round((sum.current.ok / asks.length) * 100), gain = sum.current.gain + finish(TONES_ID, pct);
    setRes({ pct, gain }); setPhase('end');
    if (pct >= 80) chime();
  };
  const start = () => { sum.current = { ok: 0, gain: 0 }; setI(0); setAns(null); setRun(run + 1); setPhase('quiz'); };
  const good = ans === a?.ok;

  if (phase === 'end') return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={[S.pad, { alignItems: 'center' }]}>
        <Bear size={130} mood={res.pct >= 80 ? 'party' : 'normal'} />
        <Text style={S.h2}>{x.toneT}</Text>
        <Text style={S.sub}>{t.acc} {res.pct}% · +{res.gain} XP</Text>
        <View style={[S.tip, { alignSelf: 'stretch' }]}><Text style={S.tipT}>{x.toneEnd}</Text></View>
        <NextStep c="zh" lv={1} />
        <View style={[S.row, { alignSelf: 'stretch' }]}>
          <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={start}><Text style={S.ghostT}>{t.retry}</Text></Pressable>
          <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={() => goBack()}><Text style={S.ghostT}>{t.home}</Text></Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );

  if (phase === 'quiz') return (
    <SafeAreaView style={S.screen}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <ScrollView contentContainerStyle={[S.pad, { flexGrow: 1 }]}>
        <View style={st.head}>
          <Pressable onPress={() => setLeaving(true)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.quitGo}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
          <View style={[S.bar, { flex: 1 }]}><View style={[S.barFill, { width: `${(i / asks.length) * 100}%` }]} /></View>
          <Text style={{ fontWeight: '800', color: C.ink }}>{i + 1}/{asks.length}</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 150 }}>
          <Text style={{ color: C.mute, fontWeight: '600', marginBottom: 8 }}>{a.lbl}</Text>
          <Pressable style={st.spk} accessibilityRole="button" onPress={() => say(a.w.h, 'zh')}><Text style={{ fontWeight: '700', color: C.ink, fontSize: 18 }}>🔊 {t.play}</Text></Pressable>
        </View>
        <View style={st.opts}>
          {a.opts.map((o, k) => {
            const ok = ans != null && k === a.ok, no = ans === k && !ok;
            return (
              <Pressable key={k} testID={k === a.ok ? 'right' : undefined} disabled={ans != null} onPress={() => choose(k)} accessibilityRole="button" accessibilityLabel={typeof o === 'string' ? o : o.join(' + ')}
                style={[st.opt, ok && { borderColor: C.jade, backgroundColor: C.jadebg }, no && { borderColor: C.bad, backgroundColor: C.badbg }]}>
                {typeof o === 'string' ? <Text style={{ fontSize: 26, fontWeight: '800', color: C.ink }}>{o}</Text>
                  : <View style={{ alignItems: 'center' }}><View style={{ flexDirection: 'row', gap: 6 }}>{o.map((n, j) => <ToneLine key={j} tone={n} size={o.length > 1 ? 54 : 60} color={COLORS[n - 1]} play={ok ? 1 : 0} />)}</View><Text style={{ fontWeight: '800', color: C.mute }}>{o.join(' + ')}</Text></View>}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={{ minHeight: 150, justifyContent: 'flex-end', padding: 16 }}>
        {ans != null && (
          <View style={{ borderRadius: 16, padding: 14, backgroundColor: good ? C.jadebg : C.badbg }} accessibilityLiveRegion="polite">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><CheerBear good={good} row={row} /><Text style={{ fontSize: 17, fontWeight: '800', color: good ? C.jade : C.bad, flexShrink: 1 }}>{a.w.h}  {a.w.p} · {meaning(a.w, lang)}</Text></View>
            <Pressable style={[S.btn, { marginTop: 12 }, good && { backgroundColor: C.jade, borderBottomColor: '#08553e' }]} accessibilityRole="button" onPress={next}><Text style={S.btnT}>{t.cont}</Text></Pressable>
          </View>
        )}
      </View>
      <LeaveSheet open={leaving} onStay={() => setLeaving(false)} onLeave={() => { setLeaving(false); goBack(); }} />
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={S.pad}>
        <Pressable onPress={() => goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.goBack} style={{ alignSelf: 'flex-start' }}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
        <Text style={S.h2}>{x.toneH}</Text>
        <Text style={S.sub}>{x.toneI}</Text>
        {QI.map(([h, p], k) => (
          <Pressable key={h} testID={`tone${k + 1}`} style={st.tone} accessibilityRole="button" onPress={() => { say(h, 'zh'); setPlay(play.map((n, j) => (j === k ? n + 1 : n))); }}>
            <ToneLine tone={k + 1} size={84} color={COLORS[k]} play={play[k]} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 24, fontWeight: '900', color: COLORS[k] }}>{p}  <Text style={{ color: C.ink }}>{h}</Text>  <Text style={{ fontSize: 16 }}>🔊</Text></Text>
              <Text style={{ color: C.mute, fontSize: 15 }}>{x.toneW[k]}</Text>
              <Text style={{ color: C.ink, fontSize: 15, lineHeight: 21, marginTop: 2 }}>{x.tones[k]}</Text>
            </View>
          </Pressable>
        ))}
        <Text style={{ color: C.mute, fontSize: 15, lineHeight: 22 }}>{x.light}</Text>
        <Text style={st.rule}>{x.ruleT}</Text>
        {[['你好', x.rule1], ['不是', x.rule2]].map(([h, text]) => <Pressable key={h} style={st.note} accessibilityRole="button" onPress={() => say(h, 'zh')}><Text style={{ color: C.ink, fontSize: 15, lineHeight: 22 }}>🔊 {text}</Text></Pressable>)}
      </ScrollView>
      <View style={S.foot}><Pressable style={S.btn} accessibilityRole="button" onPress={start}><Text style={S.btnT}>{t.practice}</Text></Pressable></View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  tone: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 2, borderColor: C.line, borderBottomWidth: 4, borderRadius: 16, padding: 12, marginBottom: 12 },
  rule: { fontSize: 18, fontWeight: '800', color: C.ink, marginTop: 18, marginBottom: 8 },
  note: { backgroundColor: C.soft, borderRadius: 14, padding: 14, marginBottom: 10 },
  spk: { borderWidth: 2, borderColor: C.line, borderRadius: 12, paddingVertical: 20, paddingHorizontal: 28 },
  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  opt: { width: '48%', flexGrow: 1, minHeight: 92, borderWidth: 2, borderColor: C.line, borderBottomWidth: 5, borderRadius: 16, alignItems: 'center', justifyContent: 'center', padding: 8, backgroundColor: C.card },
});
