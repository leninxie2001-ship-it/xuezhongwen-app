import { router, Stack } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bear } from '../components/Bear';
import { LeaveSheet } from '../components/LeaveSheet';
import { AskQ, Btn, Hz, Quit, Solved } from '../components/MockQuestion';
import { ReviewEnd } from '../components/ReviewEnd';
import { allAsks, dueAsks } from '../lib/due';
import type { Mistake } from '../lib/mistakes';
import { Answer, isListening, isRight, MOCK_TEXT, playMock, quiet } from '../lib/mock';
import { shuffle } from '../lib/quiz';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

const ROUND = 10;

/** Mistakes from the mock exams: the ones due today, or any of them when none is due. */
export default function ReviewMock() {
  const { s } = useStore();
  const [run, setRun] = useState(0);
  const start = useMemo(() => {
    const due = dueAsks(s.cards, s.learn);
    return (due.length ? due : shuffle(allAsks(s.cards, s.learn))).slice(0, ROUND);
  }, [run]);
  return <SafeAreaView style={S.screen}><Round key={run} start={start} onMore={() => setRun(run + 1)} /></SafeAreaView>;
}

function Round({ start, onMore }: { start: Mistake[]; onMore: () => void }) {
  const { s, lang, t, addXP, missed, known } = useStore();
  const x = MOCK_TEXT[lang], L = lang === 'es' ? 1 : 0;
  const [items, setItems] = useState(start);
  const [i, setI] = useState(0);
  const [a, setA] = useState<Answer>(null);
  const [shown, setShown] = useState(false); // the solution
  const [playing, setPlaying] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const bad = useRef(new Set<string>());
  const gain = useRef(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const it: Mistake | undefined = items[i], started = !!it && (i > 0 || shown);

  const play = () => { if (!it) return; setPlaying(true); playMock(it.q, it.c, 1, () => setPlaying(false)); };
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (!it || !isListening(it.q)) return;
    const id = setTimeout(play, 600);
    return () => { clearTimeout(id); quiet(); setPlaying(false); };
  }, [i]);
  useEffect(() => {
    if (!started) return;
    const b = BackHandler.addEventListener('hardwareBackPress', () => { setLeaving(true); return true; });
    return () => b.remove();
  }, [started]);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/review'));
  if (!it) return <><Stack.Screen options={{ gestureEnabled: true }} /><ReviewEnd ok={start.length - bad.current.size} all={start.length} gain={gain.current} left={dueAsks(s.cards, s.learn).length} onMore={onMore} /></>;

  const good = isRight(it.q, a);
  const check = () => {
    quiet();
    setPlaying(false);
    setShown(true);
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (good) { gain.current += addXP(5); known(it.key); return; }
    bad.current.add(it.key);
    missed(it.key);
    setItems([...items, it]); // again at the end of the round
  };
  const next = () => { quiet(); setPlaying(false); setA(null); setShown(false); setI(i + 1); };

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ gestureEnabled: !started }} />
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <View style={st.top}>
          <Quit label={x.quit} onPress={() => (started ? setLeaving(true) : leave())} />
          <Text style={st.bold}>{i + 1}/{items.length}</Text>
        </View>
        <View style={S.bar}><View style={[S.barFill, { width: `${(i / items.length) * 100}%` }]} /></View>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={S.pad} keyboardShouldPersistTaps="handled">
        {!shown ? <AskQ q={it.q} c={it.c} x={x} id={i} value={a} onChange={setA} playing={playing} onPlay={play} /> : (<>
          <View style={[st.fb, { backgroundColor: good ? C.jadebg : C.badbg }]}>
            <Bear size={48} mood={good ? 'right' : 'wrong'} />
            <Text style={{ fontSize: 19, fontWeight: '800', color: good ? C.jade : C.bad }}>{good ? t.right : t.wrong}</Text>
          </View>
          <View style={S.panel}>
            {isListening(it.q) && <View style={{ marginBottom: 12 }}><Btn ghost label={`🔊 ${playing ? x.playing : x.play}`} onPress={play} /></View>}
            {it.q.lines.map((l, n) => <Hz key={n} l={l} />)}
            {it.q.q && <Hz l={it.q.q} star />}
            {it.q.m && <Text style={[S.sub, { marginTop: 6 }]}>{it.q.m[L]}</Text>}
            <View style={{ marginTop: 8 }}><Solved q={it.q} a={a} x={x} /></View>
            <View style={S.note}><Text style={[S.noteT, { color: C.ink }]}>{it.q.why[L]}</Text></View>
          </View>
        </>)}
      </ScrollView>
      <View style={S.foot}>
        {shown ? <Btn label={t.cont} onPress={next} /> : <Btn label={a == null ? t.dontKnow : t.check} ghost={a == null} onPress={check} />}
      </View>
      <LeaveSheet kept open={leaving} onStay={() => setLeaving(false)} onLeave={() => { setLeaving(false); leave(); }} />
    </View>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bold: { fontWeight: '800', fontSize: 16, color: C.ink },
  fb: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, padding: 14, marginBottom: 14 },
});
