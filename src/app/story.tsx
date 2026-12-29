import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bear } from '../components/Bear';
import { Exam } from '../components/Exam';
import { StoryText } from '../components/StoryText';
import { Course } from '../lib/data';
import { useStore } from '../lib/store';
import { storiesOf, storyAsks, storyId } from '../lib/story';
import { title } from '../lib/teach';
import { C, S } from '../lib/theme';

/** One story: read it, then three questions. */
export default function StoryScreen() {
  const p = useLocalSearchParams<{ c: Course; lv: string; k: string }>();
  const { t, lang, addXP, finish } = useStore();
  const c = p.c ?? 'zh', lv = Number(p.lv) || 1, k = Number(p.k) || 0;
  const story = storiesOf(c, lv)[k];
  const [asking, setAsking] = useState(false);
  const [end, setEnd] = useState<{ pct: number; gain: number } | null>(null);
  const gain = useRef(0);
  const asks = useMemo(() => (story ? storyAsks(story, lang, t) : []), [asking]);
  const quit = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (!story) return null;

  if (end) return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={[S.pad, { alignItems: 'center' }]}>
        <Bear size={150} mood={end.pct >= 60 ? 'right' : 'wrong'} />
        <Text style={S.h2}>{t.storyDone}</Text>
        <Text style={S.sub}>{title(story.title, lang)}</Text>
        <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>{t.acc} {end.pct}% · +{end.gain} XP</Text>
        <View style={[S.row, { alignSelf: 'stretch' }]}>
          <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={() => { gain.current = 0; setAsking(false); setEnd(null); }}><Text style={S.ghostT}>{t.storyAgain}</Text></Pressable>
          <Pressable style={[S.btn, { flex: 1 }]} accessibilityRole="button" onPress={quit}><Text style={S.btnT}>{t.cont}</Text></Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={S.screen}>
      {asking ? (
        <Exam c={c} asks={asks} onQuit={() => setAsking(false)} onAnswer={(_, good) => { if (good) gain.current += addXP(10); }}
          onDone={(right) => { const pct = Math.round((right / asks.length) * 100); setEnd({ pct, gain: gain.current + finish(storyId(c, lv, k), pct) }); }} />
      ) : (<>
        <Pressable onPress={quit} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.back} style={{ width: 32, marginLeft: 16, marginTop: 12 }}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
        <StoryText c={c} story={story} onDone={() => setAsking(true)} />
      </>)}
    </SafeAreaView>
  );
}
