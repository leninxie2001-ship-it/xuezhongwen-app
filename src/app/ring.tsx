import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Text, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fit, Item, meaning, options, QType } from '../lib/quiz';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { goBack } from '../lib/back';

// The alarm screen: no close button, back is blocked, sound loops until enough right answers in a row.
const BEEP = require('../../assets/alarm.wav');

export default function Ring() {
  const { s, lang, t, addXP, missed, learned } = useStore();
  const need = s.alarm.need;
  // A test can be ended at any time; a real alarm cannot.
  const test = useLocalSearchParams<{ test?: string }>().test === '1';
  const pool = useMemo(() => learned(), []);
  const pick = (): Item => { const w = pool[Math.floor(Math.random() * pool.length)]; const type: QType = Math.random() < 0.5 ? 'mean' : 'hanzi'; return { w, type, opts: options(w, type, lang) }; };
  const [it, setIt] = useState<Item>(pick);
  const [run, setRun] = useState(0);
  const [msg, setMsg] = useState('');
  const player = useAudioPlayer(BEEP);
  const nav = useNavigation();
  const done = run >= need;

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    player.loop = true; player.volume = 1; player.play();
    Vibration.vibrate([0, 500, 300], true);
    return () => { Vibration.cancel(); };
  }, []);
  useEffect(() => {
    if (done) { player.pause(); Vibration.cancel(); return; }
    if (test) return;
    const b = BackHandler.addEventListener('hardwareBackPress', () => true);
    const off = (nav as any).addListener('beforeRemove', (e: any) => e.preventDefault());
    return () => { b.remove(); off(); };
  }, [done]);

  const choose = (k: number) => {
    if (it.opts[k].ok) { setRun(run + 1); addXP(5); setMsg('✓'); }
    else { setRun(0); missed(it.w.key); setMsg(`${t.ringBad} ${it.w.h} = ${meaning(it.w, lang)}`); }
    setIt(pick());
  };
  const now = new Date();
  const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.red }}>
      <ScrollView contentContainerStyle={S.pad}>
        {test && !done && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>{t.testMode}</Text>
            <Pressable onPress={() => goBack()} hitSlop={12}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{t.testEnd}</Text></Pressable>
          </View>
        )}
        <Text style={{ fontSize: 72, fontWeight: '800', color: '#fff', textAlign: 'center' }}>{hm}</Text>
        {done ? (
          <View style={{ alignItems: 'center', marginTop: 30 }}>
            <Text style={{ fontSize: 84, color: '#fff', fontWeight: '900' }}>早</Text>
            <Text style={[S.h2, { color: '#fff', textAlign: 'center' }]}>{t.ringDone}</Text>
            <Pressable style={[S.btn, S.ghost, { alignSelf: 'stretch', marginTop: 16 }]} onPress={() => goBack()}><Text style={S.ghostT}>{t.cont}</Text></Pressable>
          </View>
        ) : (<>
          <Text style={[S.h2, { color: '#fff', textAlign: 'center' }]}>{t.ringT}</Text>
          <Text style={{ color: '#fff', textAlign: 'center' }}>{t.ringS(need)}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginVertical: 14 }}>
            {Array.from({ length: need }, (_, k) => <View key={k} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: k < run ? C.gold : 'rgba(255,255,255,.3)' }} />)}
          </View>
          <View style={[S.card, { alignItems: 'stretch' }]}>
            <Text style={{ color: C.mute, textAlign: 'center', fontWeight: '600' }}>{it.type === 'mean' ? t.qMean : t.qHanzi}</Text>
            <Text style={{ fontSize: it.type === 'mean' ? fit(it.w, 72) : 26, fontWeight: '900', textAlign: 'center', color: C.ink, marginVertical: 8 }}>{it.type === 'mean' ? it.w.h : `“${meaning(it.w, lang)}”`}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {it.opts.map((o, k) => (
                <Pressable key={`${it.w.h}${k}`} onPress={() => choose(k)} style={{ width: '48%', flexGrow: 1, minHeight: 72, borderWidth: 2, borderBottomWidth: 5, borderColor: C.line, borderRadius: 16, alignItems: 'center', justifyContent: 'center', padding: 8 }}>
                  <Text style={{ fontSize: it.type === 'hanzi' ? 30 : 17, fontWeight: it.type === 'hanzi' ? '900' : '700', color: C.ink, textAlign: 'center' }}>{o.l}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '700', marginTop: 12, minHeight: 24 }}>{msg}</Text>
        </>)}
      </ScrollView>
    </SafeAreaView>
  );
}
