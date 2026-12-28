import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isListening, Line, MAX, MOCK_TEXT, mockId, MockOpt, mockOf, MockQ, Part, PASS, playMock, quiet, READING_MIN, score } from '../lib/mock';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

const ABC = 'ABCDEF';
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
type Result = ReturnType<typeof score> & { gain: number; words: number; late: boolean };

export default function MockScreen() {
  const lv = Number(useLocalSearchParams<{ lv: string }>().lv) || 1;
  const qs = mockOf(lv);
  return qs ? <Mock lv={lv} qs={qs} /> : null;
}

function Mock({ lv, qs }: { lv: number; qs: MockQ[] }) {
  const { s, set, addXP, missed } = useStore();
  const x = MOCK_TEXT[s.lang], L = s.lang === 'en' ? 0 : 1;
  const firstR = qs.findIndex((q) => !isListening(q));
  const [phase, setPhase] = useState<'intro' | 'run' | 'half' | 'end'>('intro');
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<(number | null)[]>(() => qs.map(() => null));
  const [playing, setPlaying] = useState(false);
  const [asking, setAsking] = useState(false); // "leave the exam?"
  const [until, setUntil] = useState(0); // end of the reading part, as a timestamp
  const [now, setNow] = useState(0);
  const [res, setRes] = useState<Result | null>(null);
  const [all, setAll] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const q = qs[i], listening = isListening(q);
  const busy = phase === 'run' || phase === 'half';

  const play = (times: number) => { setPlaying(true); playMock(q, times, () => setPlaying(false)); };
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (phase !== 'run' || !listening) return;
    const id = setTimeout(() => play(2), 600);
    return () => { clearTimeout(id); quiet(); setPlaying(false); };
  }, [i, phase]);
  useEffect(() => quiet, []);

  const finish = (late: boolean) => {
    const r = score(qs, ans);
    const wrong = [...new Set(qs.filter((y, k) => ans[k] !== y.ok).map((y) => y.word))];
    wrong.forEach(missed);
    const gain = addXP(5 * qs.filter((y, k) => ans[k] === y.ok).length);
    const pct = (r.total / MAX) * 100, id = mockId(lv);
    set((y) => ({ ...y, best: { ...y.best, [id]: Math.max(y.best[id] ?? 0, pct) } }));
    setRes({ ...r, gain, words: wrong.length, late });
    setAll(false);
    setAsking(false);
    setPhase('end');
  };

  const reading = phase === 'run' && !listening;
  useEffect(() => {
    if (!reading) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [reading]);
  const secs = Math.max(0, Math.ceil((until - now) / 1000));
  useEffect(() => { if (reading && now && secs === 0) finish(true); }, [reading, now, secs]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (!busy) return false; setAsking(true); return true; });
    return () => sub.remove();
  }, [busy]);

  const begin = () => { setAns(qs.map(() => null)); setI(0); setRes(null); setPhase('run'); };
  const beginReading = () => { const t = Date.now(); setNow(t); setUntil(t + READING_MIN * 60000); setI(firstR); setPhase('run'); };
  const head = <Stack.Screen options={{ gestureEnabled: !busy }} />;

  if (phase === 'intro') return (
    <SafeAreaView style={S.screen}>{head}
      <ScrollView contentContainerStyle={S.pad}>
        <Quit label={x.quit} onPress={() => router.back()} />
        <Text style={S.h2}>{x.title(`HSK ${lv}`)}</Text>
        <Text style={S.sub}>{x.intro}</Text>
        {[['🎧', x.lT, x.lS], ['📖', x.rT, x.rS]].map(([e, a, b]) => (
          <View key={a} style={[S.panel, st.sect]}>
            <Text style={{ fontSize: 34 }}>{e}</Text>
            <View style={{ flex: 1 }}><Text style={st.bold}>{a}</Text><Text style={[S.sub, { marginBottom: 0 }]}>{b}</Text></View>
          </View>
        ))}
        <View style={[S.note, { marginTop: 0, marginBottom: 16, gap: 8 }]}><Text style={S.noteT}>{x.note}</Text><Text style={S.noteT}>{x.own}</Text></View>
        <Btn label={x.start} onPress={begin} />
      </ScrollView>
    </SafeAreaView>
  );

  if (phase === 'end' && res) {
    const pass = res.total >= PASS;
    const rows = qs.map((y, k) => ({ y, k })).filter(({ y, k }) => all || ans[k] !== y.ok);
    return (
      <SafeAreaView style={S.screen}>{head}
        <ScrollView ref={scroll} contentContainerStyle={S.pad}>
          <Text style={[S.sub, { textAlign: 'center', marginBottom: 0, marginTop: 8 }]}>{res.late ? `${x.up} · ` : ''}{x.title(`HSK ${lv}`)}</Text>
          <Text style={[st.total, pass && { color: C.jade }]}>{res.total}<Text style={st.of}>/{MAX}</Text></Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[[x.lT, res.l], [x.rT, res.r]].map(([a, b]) => <View key={a} style={st.stat}><Text style={st.statB}>{b}/100</Text><Text style={st.statL}>{a}</Text></View>)}
          </View>
          <View style={pass ? S.tip : [S.note, { marginBottom: 12 }]}>
            <Text style={pass ? S.tipT : S.noteT}>{pass ? x.pass : x.fail}</Text>
            <Text style={pass ? S.tipT : S.noteT}>{x.xp(res.gain)}{res.words ? ` · ${x.saved(res.words)}` : ''}</Text>
          </View>
          <View style={[S.row, { marginTop: 0 }]}>
            <Btn ghost flex label={x.again} onPress={begin} />
            <Btn flex label={x.home} onPress={() => router.back()} />
          </View>
          <Text style={[S.h2, { fontSize: 22, marginTop: 24 }]}>{x.answers}</Text>
          <View style={[S.row, { marginTop: 4, marginBottom: 14 }]}>
            {[false, true].map((v) => (
              <Pressable key={String(v)} accessibilityRole="button" accessibilityState={{ selected: all === v }} onPress={() => setAll(v)} style={[st.tab, all === v && { backgroundColor: C.red, borderColor: C.redd }]}>
                <Text style={[st.bold, all === v && { color: '#fff' }]}>{v ? x.all : x.wrongOnly}</Text>
              </Pressable>
            ))}
          </View>
          {!rows.length && <Text style={S.sub}>{x.none}</Text>}
          {rows.map(({ y, k }) => {
            const a = ans[k], good = a === y.ok;
            return (
              <View key={k} style={S.panel}>
                <View style={st.top}>
                  <Text style={[st.bold, { color: good ? C.jade : C.bad }]}>{good ? '✓' : '✗'} {k + 1}</Text>
                  {isListening(y) && <Pressable accessibilityRole="button" accessibilityLabel={`${x.play} ${k + 1}`} style={st.spk} onPress={() => playMock(y, 1, () => {})}><Text>🔊</Text></Pressable>}
                </View>
                {y.lines.map((l, n) => <Hz key={n} l={l} />)}
                {y.q && <Hz l={y.q} star />}
                <Text style={[S.sub, { marginTop: 6, marginBottom: 8 }]}>{y.m[L]}</Text>
                {!good && <Text style={{ color: C.bad, fontSize: 15 }}>{x.yours}: {a == null ? x.noAns : `${ABC[a]} ${name(y.opts[a])}`}</Text>}
                <Text style={{ color: C.jade, fontSize: 15, fontWeight: '700' }}>{x.right}: {ABC[y.ok]} {name(y.opts[y.ok])}</Text>
                <View style={S.note}><Text style={[S.noteT, { color: C.ink }]}>{y.why[L]}</Text></View>
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const leave = asking && (
    <View style={st.ask}>
      <Text style={[st.bold, { marginBottom: 12 }]}>{x.quitQ}</Text>
      <View style={[S.row, { marginTop: 0 }]}>
        <Btn ghost flex label={x.quit} onPress={() => router.back()} />
        <Btn flex label={x.stay} onPress={() => setAsking(false)} />
      </View>
    </View>
  );

  if (phase === 'half') return (
    <SafeAreaView style={S.screen}>{head}
      <View style={[S.pad, { flex: 1 }]}>
        <Quit label={x.quit} onPress={() => setAsking(true)} />
        <Text style={{ fontSize: 64, textAlign: 'center', marginVertical: 20 }}>📖</Text>
        <Text style={S.h2}>{x.half}</Text>
        <Text style={S.sub}>{x.rT}: {x.rS}</Text>
        <Btn label={x.startR} onPress={beginReading} />
      </View>
      {leave}
    </SafeAreaView>
  );

  const from = listening ? 0 : firstR, last = listening ? firstR - 1 : qs.length - 1;
  const open = ans.findIndex((a, k) => a == null && k >= firstR);
  const missing = ans.filter((a, k) => a == null && k >= firstR).length;
  const pics = q.opts[0].pic != null;
  return (
    <SafeAreaView style={S.screen}>{head}
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <View style={st.top}>
          <Quit label={x.quit} onPress={() => setAsking(true)} />
          <Text style={st.bold}>{i + 1}/{qs.length}</Text>
          <Text style={[st.bold, { minWidth: 60, textAlign: 'right' }, !listening && secs < 120 && { color: C.bad }]}>{listening ? '🎧' : clock(secs)}</Text>
        </View>
        <View style={S.bar}><View style={[S.barFill, { width: `${((i + 1) / qs.length) * 100}%` }]} /></View>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={S.pad}>
        <Text style={[S.sub, { fontWeight: '700' }]}>{x.parts[q.part as Part]}</Text>
        {listening ? (
          <Pressable accessibilityRole="button" disabled={playing} onPress={() => play(1)} style={[st.audio, playing && { borderColor: C.red }]}>
            <Text style={{ fontSize: 40 }}>🔊</Text><Text style={st.bold}>{playing ? x.playing : x.play}</Text>
          </Pressable>
        ) : (
          <View style={[S.panel, { padding: 18 }]}>{q.lines.map((l, n) => <Hz key={n} l={l} big />)}{q.q && <Hz l={q.q} big star />}</View>
        )}
        <View style={pics ? st.grid : { gap: 10 }}>
          {q.opts.map((o, k) => {
            const on = ans[i] === k;
            return (
              <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${ABC[k]} ${name(o)}`}
                onPress={() => setAns(ans.map((a, n) => (n === i ? k : a)))} style={[st.opt, pics && st.pic, on && st.on]}>
                <Text style={[st.abc, on && { color: C.red }]}>{ABC[k]}</Text>
                {o.pic ? <Text style={{ fontSize: /^(.)\1/u.test(o.pic) ? 28 : 46, textAlign: 'center' }}>{o.pic}</Text> : <View style={{ flex: 1 }}><Hz l={{ s: o.s!, p: o.p! }} /></View>}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={st.foot}>
        {i === last && !listening && missing > 0 && (
          <View style={[st.top, { marginBottom: 8 }]}>
            <Text style={{ color: C.bad, fontSize: 15, flex: 1 }}>{x.left(missing)}</Text>
            {open !== i && <Pressable accessibilityRole="button" style={st.link} onPress={() => setI(open)}><Text style={{ color: C.red, fontWeight: '800' }}>{x.go1}</Text></Pressable>}
          </View>
        )}
        <View style={[S.row, { marginTop: 0 }]}>
          {i > from && <Btn ghost label={x.back} onPress={() => setI(i - 1)} />}
          <Btn flex label={i === last && !listening ? x.end : x.next} onPress={() => (i < last ? setI(i + 1) : listening ? setPhase('half') : finish(false))} />
        </View>
      </View>
      {leave}
    </SafeAreaView>
  );
}

const name = (o: MockOpt) => o.pic ?? o.s ?? '';
function Hz({ l, big, star }: { l: Line; big?: boolean; star?: boolean }) {
  return (
    <View style={{ marginBottom: 4 }}>
      <Text style={{ color: C.mute, fontSize: big ? 16 : 14 }}>{l.p}</Text>
      <Text style={{ color: C.ink, fontSize: big ? 24 : 20, fontWeight: '600' }}>{star ? '★ ' : ''}{l.who ? `${l.who === 'f' ? '女' : '男'}：` : ''}{l.s}</Text>
    </View>
  );
}
function Btn({ label, onPress, ghost, flex }: { label: string; onPress: () => void; ghost?: boolean; flex?: boolean }) {
  return <Pressable accessibilityRole="button" style={[S.btn, ghost && S.ghost, flex && { flex: 1 }]} onPress={onPress}><Text style={[ghost ? S.ghostT : S.btnT, { textAlign: 'center' }]}>{label}</Text></Pressable>;
}
function Quit({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" style={st.link} onPress={onPress}><Text style={{ color: C.mute, fontWeight: '700', fontSize: 15 }}>✕ {label}</Text></Pressable>;
}

const st = StyleSheet.create({
  bold: { fontWeight: '800', fontSize: 16, color: C.ink },
  sect: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  link: { minHeight: 44, minWidth: 60, justifyContent: 'center', alignSelf: 'flex-start' },
  audio: { alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.soft, borderRadius: 18, borderWidth: 2, borderColor: C.soft, minHeight: 120, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: C.line, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14, minHeight: 60 },
  pic: { width: '30%', flexGrow: 1, flexDirection: 'column', paddingHorizontal: 4, minHeight: 104, justifyContent: 'center', gap: 4 },
  on: { borderColor: C.red, backgroundColor: C.soft },
  abc: { fontWeight: '900', fontSize: 16, color: C.mute },
  foot: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, borderTopWidth: 1, borderTopColor: C.line },
  ask: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.card, borderTopWidth: 2, borderTopColor: C.line, padding: 16, paddingBottom: 28 },
  total: { fontSize: 72, fontWeight: '900', color: C.red, textAlign: 'center' },
  of: { fontSize: 28, color: C.mute },
  stat: { flex: 1, borderWidth: 2, borderColor: C.line, borderRadius: 14, padding: 12, alignItems: 'center' },
  statB: { fontSize: 22, fontWeight: '900', color: C.ink },
  statL: { fontSize: 13, color: C.mute, textAlign: 'center' },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.line, borderRadius: 12 },
  spk: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: C.soft, borderRadius: 12 },
});
