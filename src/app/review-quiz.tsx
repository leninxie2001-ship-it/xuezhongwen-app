import { router, Stack } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Quiz } from '../components/Quiz';
import { BY } from '../lib/data';
import { makeItems, reviewTypes, shuffle } from '../lib/quiz';
import { useStore } from '../lib/store';
import { S } from '../lib/theme';

export default function ReviewQuiz() {
  const { s, lang, t, addXP, missed, reviewRight } = useStore();
  const items = useMemo(() => makeItems(shuffle(Object.keys(s.wrong).map((k) => BY[k]).filter((w) => w?.c === s.learn)).slice(0, 10), reviewTypes(s.learn), lang), []);
  const stats = useRef({ cleared: 0, gain: 0 });
  const [done, setDone] = useState(false);

  if (!items.length) { router.back(); return null; }
  if (done) return (
    <SafeAreaView style={S.screen}>
      <View style={[S.pad, { alignItems: 'center' }]}>
        <Text style={{ fontSize: 84, fontWeight: '900', color: '#cf3427', marginVertical: 16 }}>复</Text>
        <Text style={S.h2}>{t.revDone}</Text>
        <Text style={S.sub}>{stats.current.cleared} {t.cleared} · +{stats.current.gain} XP</Text>
        <Pressable style={[S.btn, { alignSelf: 'stretch' }]} onPress={() => router.back()}><Text style={S.btnT}>{t.cont}</Text></Pressable>
      </View>
    </SafeAreaView>
  );
  return (
    <SafeAreaView style={S.screen}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <Quiz items={items} onQuit={() => router.back()} onDone={() => setDone(true)}
        onAnswer={(it, good) => {
          if (good) { stats.current.gain += addXP(5); if (reviewRight(it.w.key)) stats.current.cleared++; } else missed(it.w.key);
          return false;
        }} />
    </SafeAreaView>
  );
}
