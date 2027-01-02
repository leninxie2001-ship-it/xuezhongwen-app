import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Bear } from '../../components/Bear';
import { allAsks, comingWords, useDue } from '../../lib/due';
import { checkReady } from '../../lib/memory';
import { allGrams } from '../../lib/grams';
import { useStore } from '../../lib/store';
import { STUDY } from '../../lib/studyText';
import { C, S } from '../../lib/theme';
import { levelsWithStages } from '../../lib/teach';
import { useWide } from '../../lib/wide';

const SHOWN = 15;

export default function Review() {
  const { s, t, lang } = useStore();
  const x = STUDY[lang];
  const { wide } = useWide();
  const { words, asks, grams } = useDue();
  const points = allGrams(s.cards, s.learn), hasGrammar = levelsWithStages(s.learn).length > 0;
  const soon = comingWords(s.cards, s.learn, 1), week = comingWords(s.cards, s.learn, 7);
  const saved = allAsks(s.cards, s.learn).length;
  const btn = [S.btn, { marginTop: 14 }, wide && st.btnW];
  return (
    <ScrollView style={S.screen} contentContainerStyle={[S.pad, wide && S.page]}>
      <Text style={S.h2}>{t.review}</Text>
      <Text style={S.sub}>{t.revS}</Text>
      {checkReady(s.cards, s.checks, s.learn) && (
        <Pressable testID="check" style={[S.tip, { marginTop: 0, minHeight: 48, justifyContent: 'center' }]} accessibilityRole="button" onPress={() => router.push('/check')}><Text style={S.tipT}>{x.memNow} ›</Text></Pressable>
      )}
      <View style={wide && { flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <View style={[S.panel, wide && { flex: 1, padding: 24 }]}>
          <Text style={st.head}>{t.revWords}</Text>
          {words.length > 0 ? (<>
            <Text style={st.due}>{t.revDue(words.length)}</Text>
            <Pressable accessibilityRole="button" style={[...btn, { marginTop: 0, marginBottom: 14 }]} onPress={() => router.push('/review-quiz')}><Text style={S.btnT}>{t.revStart}</Text></Pressable>
            <View style={st.chips}>
              {words.slice(0, SHOWN).map((w) => <View key={w.key} style={st.chip}><Text style={{ fontSize: s.learn === 'zh' ? 20 : 17, color: C.ink }}>{w.h}</Text></View>)}
              {words.length > SHOWN && <View style={st.chip}><Text style={{ fontSize: 17, color: C.mute }}>+{words.length - SHOWN}</Text></View>}
            </View>
          </>) : (
            <View style={{ alignItems: 'center', paddingVertical: 12, gap: 8 }}>
              <Bear size={96} mood={week ? 'right' : 'normal'} />
              <Text style={{ color: C.mute, fontSize: 16, textAlign: 'center' }}>{week ? t.revNone : t.revFirst}</Text>
            </View>
          )}
          {week > 0 && <Text style={st.info}>{t.revNext(soon, week)}</Text>}
        </View>
        {hasGrammar && (
          <View style={[S.panel, wide && { flex: 1, minWidth: 280, padding: 24 }]}>
            <Text style={st.head}>{x.gramT}</Text>
            {grams.length > 0 && <Text style={st.due}>{x.gramDue(grams.length)}</Text>}
            <Text style={[S.sub, { marginBottom: 0 }]}>{grams.length ? x.gramS : points ? x.gramNone(points) : x.gramFirst}</Text>
            {grams.length > 0 && <Pressable accessibilityRole="button" style={btn} onPress={() => router.push('/review-grammar')}><Text style={S.btnT}>{x.gramGo}</Text></Pressable>}
          </View>
        )}
        <View style={[S.panel, wide && { flex: 1, padding: 24 }]}>
          <Text style={st.head}>{t.mkT}</Text>
          <Text style={[S.sub, { marginBottom: 0 }]}>{saved ? t.mkS : t.mkNone}</Text>
          {saved > 0 && <Text style={st.info}>{t.mkDue(asks.length, saved)}</Text>}
          {saved > 0 && (
            <Pressable accessibilityRole="button" style={[...btn, !asks.length && S.ghost]} onPress={() => router.push('/review-mock')}>
              <Text style={asks.length ? S.btnT : S.ghostT}>{asks.length ? t.mkGo : t.mkAgain}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  head: { fontSize: 15, fontWeight: '800', color: C.mute, marginBottom: 4 },
  due: { fontSize: 24, fontWeight: '800', color: C.ink, marginBottom: 12 },
  info: { fontSize: 15, color: C.mute, marginTop: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: C.soft, borderRadius: 10, paddingVertical: 4, paddingHorizontal: 10, justifyContent: 'center' },
  btnW: { alignSelf: 'flex-start', minWidth: 240 },
});
