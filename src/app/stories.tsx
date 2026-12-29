import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pic } from '../components/Pic';
import { Course, levelTitle } from '../lib/data';
import { useStore } from '../lib/store';
import { storiesOf, storyId } from '../lib/story';
import { title } from '../lib/teach';
import { C, S } from '../lib/theme';

/** The stories of a level. */
export default function Stories() {
  const p = useLocalSearchParams<{ c: Course; lv: string }>();
  const { s, t, lang } = useStore();
  const c = p.c ?? s.learn, lv = Number(p.lv) || 1;
  const quit = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={S.pad}>
        <Pressable onPress={quit} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.back} style={{ width: 32 }}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
        <Text style={{ color: C.mute, fontWeight: '700', marginTop: 8 }}>{levelTitle(c, lv)}</Text>
        <Text style={S.h2}>{t.stories}</Text>
        <Text style={S.sub}>{t.storyS}</Text>
        {storiesOf(c, lv).map((x, k) => {
          const best = s.best[storyId(c, lv, k)];
          return (
            <Pressable key={k} accessibilityRole="button" style={[st.card, best != null && { backgroundColor: C.jadebg, borderColor: C.jadebg }]} onPress={() => router.push({ pathname: '/story', params: { c, lv, k } })}>
              <Pic e={x.pic} size={48} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', fontSize: 18, color: C.ink }}>{title(x.title, lang)}</Text>
                {c === 'zh' && <Text style={{ fontSize: 16, color: C.ink }}>{x.title[0]}</Text>}
                <Text style={{ fontSize: 14, color: best != null ? C.jade : C.mute, fontWeight: best != null ? '700' : '400' }}>{best != null ? `✓ ${t.storyRead} · ${best}%` : t.storyAfter(x.after)}</Text>
              </View>
              <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 18, padding: 14, marginBottom: 12 },
});
