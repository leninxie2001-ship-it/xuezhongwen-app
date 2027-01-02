import { useAudioPlayer } from 'expo-audio';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn, Hz, Quit } from '../components/MockQuestion';
import { goBack } from '../lib/back';
import { levelTitle } from '../lib/data';
import { canJudge, hear, Result, warmUp } from '../lib/hear/engine';
import { Take, useMic } from '../lib/hear/useMic';
import { isHeard, partsOf, SPEAK_TEXT, SpeakQ, speakMinutes, speakTestId, speakTests, timesOf } from '../lib/speakTest';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { hush, say } from '../lib/voice';

// A speaking test of HSK 3 to 6: everything is said against the clock and recorded, and looked at together at the end.

const ICON = { R: '🎧', P: '🖼️', T: '🎧', S: '🖼️', Q: '💬' };
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
type Step = 'soon' | 'listen' | 'prep' | 'talk' | 'save';
type Check = Result | 'busy' | 'off';
type Words = (typeof SPEAK_TEXT)['en'];

export default function Speaking() {
  const p = useLocalSearchParams<{ lv: string }>();
  const lv = Number(p.lv) || 3, sets = speakTests('zh', lv);
  const { lang, s } = useStore();
  const x = SPEAK_TEXT[lang];
  // The set that was not done yet comes first.
  const [pick, setPick] = useState<number | null>(null);
  const fresh = sets.findIndex((_, k) => s.best[speakTestId(lv, k)] == null), set = pick ?? Math.max(0, fresh);
  const [round, setRound] = useState(0); // a new one starts with nothing recorded
  if (!sets.length) return <SafeAreaView style={S.screen}><View style={S.pad}><Quit label={x.quit} onPress={() => goBack()} /></View></SafeAreaView>;
  return <Test key={`${set}-${round}`} lv={lv} set={set} qs={sets[set]} n={sets.length} onSet={setPick} onStart={() => setPick(set)} onAgain={() => setRound(round + 1)} />;
}

function Test({ lv, set: at, qs, n, onSet, onStart, onAgain }: { lv: number; set: number; qs: SpeakQ[]; n: number; onSet: (k: number) => void; onStart: () => void; onAgain: () => void }) {
  const { lang, s, set, addXP } = useStore();
  const x = SPEAK_TEXT[lang], id = speakTestId(lv, at);
  const [phase, setPhase] = useState<'intro' | 'run' | 'end'>('intro');
  const [denied, setDenied] = useState(false);
  const [rec, setRec] = useState(true); // false: the learner goes on without the microphone
  const [i, setI] = useState(0);
  const [step, setStep] = useState<Step>('soon');
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(0);
  const [asking, setAsking] = useState(false);
  const [takes, setTakes] = useState<(Take | null)[]>([]);
  const [gain, setGain] = useState(0);
  const turn = useRef(0), soon = useRef<ReturnType<typeof setTimeout>>(undefined), scroll = useRef<ScrollViewInstance>(null);
  const mic = useMic(() => {});
  const q = qs[i], [prep, talk] = timesOf(lv, q), busy = phase === 'run';

  useEffect(() => () => { turn.current++; clearTimeout(soon.current); hush(); }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (!busy) return false; setAsking(true); return true; });
    return () => sub.remove();
  }, [busy]);

  const timer = (sec: number) => { const t = Date.now(); setNow(t); setUntil(t + sec * 1000); };
  /** Starts question k: first what is heard, then the time to prepare, then the recording. */
  const open = (k: number, withMic: boolean) => {
    const my = ++turn.current, y = qs[k];
    setI(k);
    setStep('soon');
    scroll.current?.scrollTo({ y: 0, animated: false });
    clearTimeout(soon.current);
    soon.current = setTimeout(() => {
      if (my !== turn.current) return;
      const then = () => { if (my === turn.current) speak(k, withMic); };
      if (isHeard(y)) { setStep('listen'); say(y.s, 'zh', { onDone: then, onError: then }); }
      else if (timesOf(lv, y)[0]) { timer(timesOf(lv, y)[0]); setStep('prep'); }
      else then();
    }, 1500);
  };
  const speak = async (k: number, withMic: boolean) => {
    const my = ++turn.current;
    clearTimeout(soon.current);
    hush();
    if (withMic) try { await mic.start(true); } catch { /* this answer has no recording */ }
    if (my !== turn.current) return;
    timer(timesOf(lv, qs[k])[1]);
    setStep('talk');
  };
  const done = async () => {
    const my = ++turn.current;
    setStep('save');
    const take = await mic.stop().catch(() => null);
    if (my !== turn.current) return;
    const all = [...takes];
    all[i] = take && { uri: take.uri, ...(q.part === 'R' && { pcm: take.pcm }) };
    setTakes(all);
    if (i + 1 < qs.length) { open(i + 1, rec); return; }
    setGain(addXP(5 * all.filter(Boolean).length));
    setPhase('end');
  };

  const timed = busy && (step === 'prep' || step === 'talk'), secs = Math.max(0, Math.ceil((until - now) / 1000));
  useEffect(() => {
    if (!timed) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [timed, i, step]);
  useEffect(() => { if (timed && secs === 0) { if (step === 'prep') speak(i, rec); else done(); } }, [timed, secs]);

  const go = (withMic: boolean) => { onStart(); setRec(withMic); setTakes([]); setPhase('run'); open(0, withMic); };
  const begin = async () => {
    setDenied(false);
    try {
      await mic.start(true); // asks for the microphone during the tap
      await mic.stop().catch(() => null);
    } catch { setDenied(true); return; }
    if (lv === 3) warmUp('zh').catch(() => {});
    go(true);
  };
  const head = <Stack.Screen options={{ gestureEnabled: !busy }} />;

  if (phase === 'intro') return (
    <SafeAreaView style={S.screen}>{head}
      <ScrollView contentContainerStyle={S.pad}>
        <Quit label={x.quit} onPress={() => goBack()} />
        <Text style={S.h2}>{x.title(levelTitle('zh', lv))}</Text>
        <Text style={S.sub}>{x.intro}</Text>
        {n > 1 && (
          <View style={[S.row, { marginTop: 0, marginBottom: 14 }]}>
            {Array.from({ length: n }, (_, k) => {
              const best = s.best[speakTestId(lv, k)], on = k === at;
              return (
                <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onSet(k)} style={[st.tab, on && { backgroundColor: C.red, borderColor: C.redd }]}>
                  <Text style={[st.bold, on && { color: '#fff' }]}>{x.set(k + 1)}</Text>
                  {best != null && <Text style={{ fontSize: 13, color: on ? '#fff' : C.mute }}>{x.done(Math.round(best))}</Text>}
                </Pressable>
              );
            })}
          </View>
        )}
        {partsOf(lv, qs).map(({ part, n: k, times }) => (
          <View key={part} style={[S.panel, st.part]}>
            <Text style={{ fontSize: 30 }}>{ICON[part]}</Text>
            <View style={{ flex: 1 }}><Text style={st.bold}>{x.parts[part]}</Text><Text style={[S.sub, { marginBottom: 0 }]}>{x.partS(k, times[0] ? x.sec(times[0]) : '', x.sec(times[1]))}</Text></View>
          </View>
        ))}
        <View style={[S.note, { marginTop: 0, marginBottom: 16, gap: 8 }]}><Text style={S.noteT}>{qs.some((q) => q.part === 'R') ? x.note : x.noteFree}</Text><Text style={S.noteT}>{x.quiet} {x.safe}</Text></View>
        {denied && <Text accessibilityLiveRegion="polite" style={{ color: C.bad, fontSize: 15, lineHeight: 22, marginBottom: 12 }}>{x.noMic}</Text>}
        <Btn label={denied ? x.retry : `${x.start} · ${x.tileS(speakMinutes(lv, qs))}`} onPress={begin} />
        {denied && <View style={{ marginTop: 10 }}><Btn ghost label={x.without} onPress={() => go(false)} /></View>}
      </ScrollView>
    </SafeAreaView>
  );

  if (phase === 'end') return (
    <SafeAreaView style={S.screen}>{head}
      <ScrollView contentContainerStyle={S.pad}>
        <Text style={S.h2}>{x.endT}</Text>
        <Text style={S.sub}>{x.endS}{gain > 0 ? ` ${x.xp(gain)}` : ''}</Text>
        <Look qs={qs} takes={takes} x={x} L={lang === 'es' ? 1 : 0} onScore={(pct) => set((y) => ({ ...y, best: { ...y.best, [id]: Math.max(y.best[id] ?? 0, pct) } }))} />
        <View style={[S.row, { marginTop: 0 }]}>
          <Btn ghost flex label={x.again} onPress={onAgain} />
          <Btn flex label={x.save} onPress={() => goBack()} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );

  const whole = step === 'prep' ? prep : talk;
  return (
    <SafeAreaView style={S.screen}>{head}
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <View style={st.top}><Quit label={x.quit} onPress={() => setAsking(true)} /><Text style={st.bold}>{i + 1}/{qs.length}</Text></View>
        <View style={S.bar}><View style={[S.barFill, { width: `${((i + 1) / qs.length) * 100}%` }]} /></View>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={S.pad}>
        <Text style={[S.sub, { fontWeight: '700' }]}>{x.parts[q.part]}</Text>
        {!isHeard(q) && <View style={[S.panel, { padding: 18 }]}><Hz l={{ s: q.s }} big /></View>}
        <View testID={`step-${step}`} style={[st.stage, step === 'talk' && { backgroundColor: C.badbg, borderColor: C.bad }]}>
          <Text style={{ fontSize: 44 }}>{step === 'listen' ? '🔊' : step === 'prep' ? '💭' : step === 'talk' ? '🎤' : '⏳'}</Text>
          <Text accessibilityLiveRegion="assertive" style={st.say}>{step === 'soon' ? x.soon : step === 'save' ? x.saving : x[step]}</Text>
          {timed && <>
            <Text style={[st.clock, step === 'talk' && { color: C.bad }]}>{clock(secs)}</Text>
            <View style={[S.bar, { alignSelf: 'stretch' }]}><View style={[S.barFill, { width: `${(secs / whole) * 100}%` }, step === 'talk' && { backgroundColor: C.bad }]} /></View>
            {step === 'talk' && <Text style={{ color: C.mute, fontSize: 14 }}>{mic.on ? `● ${x.rec}` : x.noRec}</Text>}
          </>}
        </View>
      </ScrollView>
      {timed && <View style={st.foot}><Btn label={step === 'prep' ? x.ready : x.stop} onPress={() => (step === 'prep' ? speak(i, rec) : done())} /></View>}
      {asking && (
        <View style={st.ask}>
          <Text style={[st.bold, { marginBottom: 12 }]}>{x.quitQ}</Text>
          <View style={[S.row, { marginTop: 0 }]}><Btn ghost flex label={x.quit} onPress={() => goBack()} /><Btn flex label={x.stay} onPress={() => setAsking(false)} /></View>
        </View>
      )}
    </SafeAreaView>
  );
}

/** All answers with the recording, the example and the learner's own check. Repeated sentences are checked by the app, and the learner can change that. */
function Look({ qs, takes, x, L, onScore }: { qs: SpeakQ[]; takes: (Take | null)[]; x: Words; L: number; onScore: (pct: number) => void }) {
  const [checks, setChecks] = useState<Record<number, Check>>({});
  const [rates, setRates] = useState<Record<number, number>>({});
  const [ticks, setTicks] = useState<Record<number, number[]>>({});
  const player = useAudioPlayer(null);

  useEffect(() => {
    let here = true;
    (async () => {
      for (let k = 0; k < qs.length && here; k++) {
        const pcm = takes[k]?.pcm;
        if (qs[k].part !== 'R' || !pcm || !canJudge('zh', qs[k].s)) continue;
        setChecks((y) => ({ ...y, [k]: 'busy' }));
        const r = await hear('zh', pcm, qs[k].s).catch(() => 'off' as const);
        if (!here) return;
        setChecks((y) => ({ ...y, [k]: r }));
        if (r === 'off') continue;
        const part = r.quiet ? 0 : r.chars.filter((z) => z.mark === 'ok').length / r.chars.length;
        setRates((y) => ({ [k]: part >= 0.9 ? 1 : part >= 0.5 ? 0.5 : 0, ...y }));
      }
    })();
    return () => { here = false; };
  }, []);

  const got = (q: SpeakQ, k: number) => (q.points ? (ticks[k]?.length ?? 0) / q.points[0].length : rates[k] ?? 0);
  const pct = Math.round((qs.reduce((a, q, k) => a + got(q, k), 0) / qs.length) * 100);
  const open = qs.filter((q, k) => (q.points ? !ticks[k] : rates[k] == null)).length;
  useEffect(() => { onScore(pct); }, [pct]);
  const mine = (uri: string) => { hush(); player.replace({ uri }); player.play(); };
  const model = (s: string) => { try { player.pause(); } catch { /* nothing is loaded */ } say(s, 'zh'); };

  return (<>
    {qs.map((q, k) => {
      const c = checks[k], take = takes[k], text = q.sample ?? q.s, r = typeof c === 'object' ? c : null;
      return (
        <View key={k} style={S.panel}>
          <Text style={[S.sub, { fontWeight: '700', marginBottom: 6 }]}>{k + 1} · {x.parts[q.part]}</Text>
          {q.sample && <Hz l={{ s: q.s }} />}
          {q.part === 'Q' && <Text style={[S.sub, { marginBottom: 6 }]}>{q.m[L]}</Text>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 }}>
            {take ? <Pressable accessibilityRole="button" style={st.spk} onPress={() => mine(take.uri)}><Text style={st.spkT}>▶ {x.mine}</Text></Pressable> : <Text style={[S.sub, { marginBottom: 0, alignSelf: 'center' }]}>{x.none}</Text>}
            <Pressable accessibilityRole="button" style={st.spk} onPress={() => model(text)}><Text style={st.spkT}>🔊 {x.model}</Text></Pressable>
          </View>
          <Text style={{ fontWeight: '700', color: C.jade, fontSize: 15 }}>{q.sample ? x.sample : x.text}</Text>
          {r && !r.quiet ? <Marked text={text} r={r} /> : <Text style={{ color: C.ink, fontSize: 18, lineHeight: 29 }}>{text}</Text>}
          {q.part !== 'Q' && <Text style={[S.sub, { marginTop: 6, marginBottom: 0 }]}>{q.m[L]}</Text>}
          {c === 'busy' && <Text style={[S.sub, { marginTop: 8, marginBottom: 0 }]}>{x.check}</Text>}
          {r && <Text testID="heard" style={[st.bold, { marginTop: 8 }]}>{r.quiet ? x.silent : x.heard(r.chars.filter((z) => z.mark === 'ok').length, r.chars.length)}<Text style={{ fontWeight: '400', fontSize: 13, color: C.mute }}>{'  '}{x.guess}</Text></Text>}
          {q.points ? (
            <View style={{ marginTop: 12 }}>
              <Text style={st.bold}>{x.tick}</Text>
              {q.points[L].map((p, m) => {
                const on = !!ticks[k]?.includes(m);
                return (
                  <Pressable key={m} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={st.tick} onPress={() => setTicks({ ...ticks, [k]: on ? ticks[k].filter((z) => z !== m) : [...(ticks[k] ?? []), m] })}>
                    <View style={[st.box, on && { backgroundColor: C.jade, borderColor: C.jade }]}><Text style={{ color: '#fff', fontWeight: '900' }}>{on ? '✓' : ''}</Text></View>
                    <Text style={{ flex: 1, color: C.ink, fontSize: 16, lineHeight: 22 }}>{p}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={{ marginTop: 12, gap: 8 }}>
              <Text style={st.bold}>{x.rateT}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {x.rate.map((y, m) => (
                  <Pressable key={y} accessibilityRole="radio" accessibilityState={{ checked: rates[k] === m / 2 }} onPress={() => setRates({ ...rates, [k]: m / 2 })} style={[st.tab, rates[k] === m / 2 && { backgroundColor: C.jade, borderColor: C.jade }]}>
                    <Text style={{ fontWeight: '700', fontSize: 14, textAlign: 'center', color: rates[k] === m / 2 ? '#fff' : C.ink }}>{y}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>
      );
    })}
    <View testID="own" style={[S.note, { marginTop: 0, marginBottom: 16 }]}>
      <Text style={st.bold}>{x.own}: {x.ownS(pct)}</Text>
      <Text style={S.noteT}>{open > 0 ? x.left(open) : x.ownN}</Text>
    </View>
  </>);
}

/** The sentence with every character as it was heard. */
function Marked({ text, r }: { text: string; r: Result }) {
  let n = 0;
  return (
    <Text style={{ fontSize: 22, lineHeight: 32, color: C.ink }}>
      {[...text].map((ch, k) => {
        const mark = /\p{Script=Han}/u.test(ch) ? r.chars[n++]?.mark : undefined;
        return <Text key={k} style={mark && (mark === 'ok' ? { color: C.jade } : { color: mark === 'tone' ? '#9a5b00' : C.bad, textDecorationLine: 'underline' })}>{ch}</Text>;
      })}
    </Text>
  );
}

const st = StyleSheet.create({
  bold: { fontWeight: '800', fontSize: 16, color: C.ink },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  part: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.line, borderRadius: 12, padding: 4 },
  stage: { alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.soft, borderWidth: 2, borderColor: C.soft, borderRadius: 18, padding: 18, minHeight: 190 },
  say: { fontSize: 20, fontWeight: '800', color: C.ink, textAlign: 'center' },
  clock: { fontSize: 44, fontWeight: '900', color: C.red, fontVariant: ['tabular-nums'] },
  foot: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, borderTopWidth: 1, borderTopColor: C.line },
  ask: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.card, borderTopWidth: 2, borderTopColor: C.line, padding: 16, paddingBottom: 28 },
  spk: { borderWidth: 2, borderColor: C.line, borderRadius: 12, minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  spkT: { fontWeight: '700', color: C.ink },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  box: { width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: C.mute, alignItems: 'center', justifyContent: 'center' },
});
