import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioStream } from 'expo-audio';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { assess, PronResult, scoringEnabled } from '../../lib/pron';
import { exMeaning, fit, meaning, say, shuffle } from '../../lib/quiz';
import { useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';

type Mode = 'word' | 'sentence';
const STREAM_OPTS = { sampleRate: 16000, channels: 1, encoding: 'int16' } as const;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const color = (n: number) => (n >= 80 ? C.jade : n >= 60 ? '#b7791f' : C.bad);

export default function Speak() {
  const { s, lang, t, learned, addXP, missed } = useStore();
  const [mode, setMode] = useState<Mode>('word');
  const deck = useMemo(() => shuffle(learned()), [s.best, s.learn]);
  const [i, setI] = useState(0);
  const w = deck[i % deck.length];
  const text = mode === 'word' ? w.h : w.ex;
  const sub = mode === 'word' ? `${w.p} · ${meaning(w, lang)}` : exMeaning(w, lang);

  const { stream } = useAudioStream(STREAM_OPTS);
  const player = useAudioPlayer(null);
  const [state, setState] = useState<'idle' | 'rec' | 'scoring'>('idle');
  const [res, setRes] = useState<PronResult | null>(null);
  const [mine, setMine] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const recording = useRef(false);

  const start = async () => {
    setErr(''); setRes(null);
    const p = await requestRecordingPermissionsAsync();
    if (!p.granted) { setErr(t.spMic); return; }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await stream.start();
      // The microphone can take a moment to really start; file recording needs it running.
      for (let k = 0; k < 40 && !stream.isStreaming; k++) await wait(50);
      let ok = false;
      for (let k = 0; k < 5 && !ok; k++) {
        try { await stream.startFileRecordingAsync({ format: 'wav' }); ok = true; } catch (e) { if (k === 4) throw e; await wait(150); }
      }
      recording.current = true;
      setState('rec');
    } catch (e) {
      try { stream.stop(); } catch {}
      setErr(`${t.spErr} (${String((e as Error)?.message ?? e).slice(0, 120)})`);
      setState('idle');
    }
  };
  const stop = async () => {
    if (!recording.current) return;
    recording.current = false;
    let file;
    try {
      file = await stream.stopFileRecordingAsync();
    } catch (e) {
      setErr(`${t.spErr} (${String((e as Error)?.message ?? e).slice(0, 120)})`);
      setState('idle');
      return;
    } finally {
      try { stream.stop(); } catch {}
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    }
    setMine(file.uri);
    if (!scoringEnabled) { setState('idle'); return; }
    setState('scoring');
    try {
      const r = await assess(file.uri, text, w.c);
      setRes(r);
      if (r.overall >= 80) addXP(5); else if (mode === 'word') missed(w.key);
    } catch {
      setErr(t.spErr);
    }
    setState('idle');
  };
  const playMine = () => { if (!mine) return; player.replace({ uri: mine }); player.play(); };
  const next = () => { setI(i + 1); setRes(null); setMine(null); setErr(''); };

  return (
    <View style={S.screen}>
    <ScrollView contentContainerStyle={[S.pad, { flexGrow: 1, paddingBottom: 8 }]}>
      <Text style={S.h2}>{t.spT}</Text>
      <Text style={S.sub}>{scoringEnabled ? t.spS : t.spS0}</Text>

      <View style={st.seg}>
        {(['word', 'sentence'] as Mode[]).map((m) => (
          <Pressable key={m} onPress={() => { setMode(m); setRes(null); setMine(null); }} style={[st.segB, mode === m && st.segOn]}>
            <Text style={[st.segT, mode === m && { color: '#fff' }]}>{m === 'word' ? t.spWord : t.spSentence}</Text>
          </Pressable>
        ))}
      </View>

      <View style={[S.card, { flexGrow: 1, justifyContent: 'center' }]}>
        {res ? (
          <View style={st.chars}>
            {res.chars.map((c, k) => <Text key={k} style={[st.text, { color: color(c.score) }, w.c !== 'zh' && { fontSize: 32, marginHorizontal: 5 }]}>{c.ch}</Text>)}
          </View>
        ) : <Text style={[st.text, { fontSize: mode === 'sentence' ? 32 : fit(w, 64) }]}>{text}</Text>}
        <Text style={[S.sub, { textAlign: 'center', marginBottom: 10 }]}>{sub}</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable style={st.spk} onPress={() => say(text, w.c)}><Text style={{ fontWeight: '700' }}>🔊 {t.listen}</Text></Pressable>
          {mine && <Pressable style={st.spk} onPress={playMine}><Text style={{ fontWeight: '700' }}>▶ {t.spMine}</Text></Pressable>}
        </View>
      </View>

      {res && (
        <View style={st.scores}>
          {[[t.spOverall, res.overall], [t.spAccuracy, res.accuracy], [t.spFluency, res.fluency], [t.spComplete, res.completeness]].map(([l, n]) => (
            <View key={String(l)} style={st.score}>
              <Text style={[st.scoreN, { color: color(Number(n)) }]}>{n}</Text>
              <Text style={st.scoreL}>{l}</Text>
            </View>
          ))}
        </View>
      )}

      {!!err && <View style={S.note}><Text style={[S.noteT, { color: C.bad }]}>{err}</Text></View>}
    </ScrollView>
      <View style={S.foot}>
      <Pressable onPressIn={start} onPressOut={stop} disabled={state === 'scoring'}
        style={[st.mic, state === 'rec' && { backgroundColor: C.redd, transform: [{ scale: 1.04 }] }]}>
        <Text style={st.micT}>{state === 'rec' ? t.spRec : state === 'scoring' ? t.spScoring : `🎤 ${t.spHold}`}</Text>
      </Pressable>
      <Pressable style={[S.btn, S.ghost, { marginTop: 12 }]} onPress={next}><Text style={S.ghostT}>{mode === 'word' ? t.spNextW : t.spNext}</Text></Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: C.soft, borderRadius: 14, padding: 4, marginBottom: 14 },
  segB: { flex: 1, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: C.red },
  segT: { fontWeight: '800', color: C.ink },
  text: { fontSize: 64, fontWeight: '900', color: C.ink, textAlign: 'center' },
  chars: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  spk: { borderWidth: 2, borderColor: C.line, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 14 },
  scores: { flexDirection: 'row', gap: 8, marginTop: 14 },
  score: { flex: 1, borderWidth: 2, borderColor: C.line, borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  scoreN: { fontSize: 24, fontWeight: '800' },
  scoreL: { fontSize: 12, color: C.mute, textAlign: 'center' },
  mic: { minHeight: 84, borderRadius: 42, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 5, borderBottomColor: C.redd },
  micT: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
