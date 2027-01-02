import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bear } from '../components/Bear';
import { Exam } from '../components/Exam';
import { levelsOf, levelTitle } from '../lib/data';
import { useStore } from '../lib/store';
import { PLACE_NEED, placeAsks } from '../lib/teach';
import { C, S } from '../lib/theme';
import { goBack } from '../lib/back';

/** Finds the level to start at: a few words of each level, up to the first level that is too hard. */
export default function Place() {
  const { s, t, lang, set } = useStore();
  const c = s.learn;
  const levels = levelsOf(c);
  const [i, setI] = useState(-1); // level being asked, -1 = introduction
  const [found, setFound] = useState<number | null>(null);
  const asks = useMemo(() => (i < 0 ? [] : placeAsks(c, levels[i], lang, t)), [i]);

  if (i >= 0 && found == null) return (
    <SafeAreaView style={S.screen}>
      <Exam key={i} c={c} asks={asks} dontKnow onQuit={() => goBack()}
        onDone={(right) => { if (right >= PLACE_NEED && i + 1 < levels.length) setI(i + 1); else setFound(levels[i]); }} />
    </SafeAreaView>
  );
  return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={[S.pad, { flexGrow: 1, justifyContent: 'center' }]}>
        <View style={{ alignItems: 'center', marginBottom: 12 }}><Bear size={130} mood={found == null ? 'normal' : 'party'} /></View>
        <Text style={[S.h2, { textAlign: 'center' }]}>{found == null ? t.place : t.placeRes(levelTitle(c, found))}</Text>
        <Text style={[S.sub, { textAlign: 'center' }]}>{found == null ? t.placeS : t.placeResS}</Text>
        <Pressable style={S.btn} accessibilityRole="button" onPress={() => { if (found == null) setI(0); else { set((x) => ({ ...x, levels: { ...x.levels, [c]: found } })); goBack(); } }}>
          <Text style={S.btnT}>{found == null ? t.placeGo : t.goLevel(levelTitle(c, found))}</Text>
        </Pressable>
        <Pressable style={[S.btn, S.ghost, { marginTop: 10 }]} accessibilityRole="button" onPress={() => goBack()}><Text style={S.ghostT}>{t.goBack}</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
