import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShieldSaved } from '../components/Keep';
import { LevelCard } from '../components/Level';
import { Exam } from '../components/Exam';
import { NextStep } from '../components/NextStep';
import { TalkView } from '../components/TalkView';
import { filmOf, TeachFilm } from '../components/TeachFilm';
import { useEndChime } from '../lib/chime';
import { Course, levelsOf, levelTitle } from '../lib/data';
import { say } from '../lib/quiz';
import { useStore } from '../lib/store';
import { Ask, grammarAsks, isText, levelTest, levelTestId, Line, PASS, pinyin, show, stagesOf, stageTest, Step, stepId, talkAsks, title, tx } from '../lib/teach';
import { C, S } from '../lib/theme';
import { goBack } from '../lib/back';

/** The part of a stage after its words. step: g = grammar, d = conversations, t = stage test, l = test of the whole level. */
type Params = { c: Course; lv: string; k: string; step: Step | 'l' };
export default function StageScreen() {
  const p = useLocalSearchParams<Params>();
  return <StageView key={[p.c, p.lv, p.k, p.step].join()} p={p} />; // starts anew when one step follows another
}

function StageView({ p }: { p: Params }) {
  const { t, lang, set, addXP, missed, known, finish, streakNow } = useStore();
  const c = p.c ?? 'zh', lv = Number(p.lv) || 1, k = Number(p.k) || 0, step = p.step ?? 'g';
  const stage = stagesOf(c, lv)[step === 'l' ? 0 : k]; // the level test belongs to no stage, and its k is one past the last
  const chime = useEndChime();
  const [run, setRun] = useState(0);
  const [part, setPart] = useState(0); // which grammar point or conversation
  const [asking, setAsking] = useState(step === 't' || step === 'l');
  const [tapped, setTapped] = useState(0); // an example read aloud ends the film
  const [end, setEnd] = useState<{ pct: number; gain: number } | null>(null);
  const sum = useRef({ ok: 0, all: 0, gain: 0 });
  const parts = step === 'g' ? stage?.grammar.length : step === 'd' ? stage?.talks.length : 1;
  const asks = useMemo<Ask[]>(() => (!stage ? [] : step === 'g' ? grammarAsks(c, stage.grammar[part], lang, t) : step === 'd' ? talkAsks(stage.talks[part], lang, t)
    : step === 't' ? stageTest(c, lv, k, lang, t) : levelTest(c, lv, lang, t)), [run, part, lang]);
  const quit = () => goBack();
  if (!stage) return null;

  const done = (right: number) => {
    const x = sum.current;
    x.ok += right; x.all += asks.length;
    if (part + 1 < parts) { setPart(part + 1); setTapped(0); setAsking(false); return; }
    const pct = Math.round((x.ok / x.all) * 100);
    const gain = x.gain + finish(step === 'l' ? levelTestId(c, lv) : stepId(c, lv, k, step), pct);
    setEnd({ pct, gain });
    if (pct >= PASS) chime();
  };
  const again = () => { setTapped(0); sum.current = { ok: 0, all: 0, gain: 0 }; setPart(0); setAsking(step === 't' || step === 'l'); setEnd(null); setRun(run + 1); };

  if (end) {
    const pass = end.pct >= PASS;
    const up = step === 'l' && pass && levelsOf(c).includes(lv + 1) ? lv + 1 : 0;
    return (
      <SafeAreaView style={S.screen}>
        <ScrollView contentContainerStyle={[S.pad, { alignItems: 'center' }]}>
          <View style={[st.stamp, !pass && { borderColor: C.mute }]}><Text style={[st.stampT, !pass && { color: C.mute }]}>{pass ? '优' : '练'}</Text></View>
          <Text style={S.h2}>{step === 'l' ? levelTitle(c, lv) : title(stage.title, lang)}</Text>
          <Text style={S.sub}>{{ g: t.gram, d: stage.talks.some(isText) ? t.texts : t.talks, t: t.stTest, l: t.lvTest }[step]}</Text>
          <View style={st.stats}>
            {[[`${end.pct}%`, t.acc], [`+${end.gain}`, t.xpE], [String(streakNow()), t.streak]].map(([b, l]) => <View key={l} style={st.stat}><Text style={st.statB}>{b}</Text><Text style={{ fontSize: 13, color: C.mute }}>{l}</Text></View>)}
          </View>
          <View style={[pass ? S.tip : S.note, { alignSelf: 'stretch' }]}><Text style={pass ? S.tipT : S.noteT}>{!pass ? t.need80st : up ? t.lvPass(levelTitle(c, lv), levelTitle(c, up)) : t.stepOk}</Text></View>
          <LevelCard gain={end.gain} week />
          <ShieldSaved />
        </ScrollView>
        <View style={S.foot}>
          {up > 0 && <Pressable style={[S.btn, { alignSelf: 'stretch' }]} accessibilityRole="button" onPress={() => { set((x) => ({ ...x, levels: { ...x.levels, [c]: up } })); quit(); }}><Text style={S.btnT}>{t.goLevel(levelTitle(c, up))}</Text></Pressable>}
          {pass && !up && <NextStep c={c} lv={lv} />}
          <View style={[S.row, !pass && { marginTop: 0 }]}>
            <Pressable style={[S.btn, pass && S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={again}><Text style={pass ? S.ghostT : S.btnT}>{t.retry}</Text></Pressable>
            <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={quit}><Text style={S.ghostT}>{t.home}</Text></Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (asking) return (
    <SafeAreaView style={S.screen}>
      <Exam key={`${run}-${part}`} c={c} asks={asks} onQuit={quit} onDone={done}
        onAnswer={(a, good) => { if (good) sum.current.gain += addXP(10); else if (a.word) missed(a.word.key); if (a.gram) (good ? known : missed)(a.gram); }} />
    </SafeAreaView>
  );

  const g = step === 'g' ? stage.grammar[part] : undefined, film = g && filmOf(c, g);
  return (
    <SafeAreaView style={S.screen}>
      <View style={st.head}>
        <Pressable onPress={quit} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.goBack}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
        <View style={[S.bar, { flex: 1 }]}><View style={[S.barFill, { width: `${(part / parts) * 100}%` }]} /></View>
        <Text style={{ fontWeight: '800', color: C.ink }}>{part + 1}/{parts}</Text>
      </View>
      {g ? (<>
        <ScrollView contentContainerStyle={S.pad}>
          <Text style={{ color: C.mute, fontWeight: '700' }}>{t.gram}</Text>
          <Text style={S.h2}>{title(g.title, lang)}</Text>
          {film && <TeachFilm key={part} c={c} g={g} parts={film} stop={tapped} />}
          <Text style={st.text}>{tx(g.text, lang)}</Text>
          {g.ex.map((l) => <Example key={l.s} c={c} l={l} onTap={() => setTapped((n) => n + 1)} />)}
        </ScrollView>
        <View style={S.foot}><Pressable style={S.btn} accessibilityRole="button" onPress={() => setAsking(true)}><Text style={S.btnT}>{t.practice}</Text></Pressable></View>
      </>) : <TalkView key={part} c={c} easy={lv <= 3} talk={stage.talks[part]} onDone={() => setAsking(true)} />}
    </SafeAreaView>
  );
}

function Example({ c, l, onTap }: { c: Course; l: Line; onTap: () => void }) {
  const { lang } = useStore();
  return (
    <Pressable style={st.ex} accessibilityRole="button" onPress={() => { onTap(); say(show(c, l.s), c); }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: C.ink }}>{show(c, l.s)}  🔊</Text>
      {c === 'zh' && <Text style={{ color: C.red, fontSize: 16 }}>{pinyin(l.s)}</Text>}
      <Text style={{ color: C.mute, fontSize: 15, marginTop: 2 }}>{tx(l.m, lang)}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 16 },
  text: { fontSize: 17, lineHeight: 26, color: C.ink, marginBottom: 16 },
  ex: { backgroundColor: C.soft, borderRadius: 14, padding: 14, marginBottom: 10 },
  stamp: { width: 130, height: 130, borderWidth: 6, borderColor: C.red, borderRadius: 22, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }], marginVertical: 12 },
  stampT: { fontSize: 72, fontWeight: '900', color: C.red },
  stats: { flexDirection: 'row', gap: 10, marginVertical: 12, alignSelf: 'stretch' },
  stat: { flex: 1, borderWidth: 2, borderColor: C.line, borderRadius: 14, padding: 10, alignItems: 'center' },
  statB: { fontSize: 24, fontWeight: '800', color: C.ink },
});
