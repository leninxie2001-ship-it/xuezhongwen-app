import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SayIt } from '../../components/SayIt';
import { canHear } from '../../lib/hear/engine';
import { scoringEnabled } from '../../lib/pron';
import { exMeaning, fit, meaning, shuffle } from '../../lib/quiz';
import { SPEAK } from '../../lib/speakText';
import { useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';
import { useWide } from '../../lib/wide';

type Mode = 'word' | 'sentence';

/** Saying the words of finished lessons and their sentences. */
export default function Speak() {
  const { s, lang, t, learned, addXP } = useStore();
  const { wide } = useWide();
  const x = SPEAK[lang];
  const [mode, setMode] = useState<Mode>('word');
  const deck = useMemo(() => shuffle(learned()), [s.best, s.learn]);
  const [i, setI] = useState(0);
  const won = useRef(new Set<string>());
  const w = deck[i % deck.length], word = mode === 'word';
  const text = word ? w.h : w.ex;

  return (
    <View style={S.screen}>
      <ScrollView contentContainerStyle={[S.pad, { flexGrow: 1, paddingBottom: 8 }, wide && { width: '100%', maxWidth: 620, alignSelf: 'center' }]}>
        <Text style={S.h2}>{t.spT}</Text>
        <Text style={S.sub}>{canHear(s.learn) ? x.intro : scoringEnabled ? t.spS : t.spS0}</Text>
        <View style={st.seg} accessibilityRole="tablist">
          {(['word', 'sentence'] as Mode[]).map((m) => (
            <Pressable key={m} accessibilityRole="tab" accessibilityState={{ selected: mode === m }} onPress={() => setMode(m)} style={[st.segB, mode === m && st.segOn]}>
              <Text style={[st.segT, mode === m && { color: '#fff' }]}>{m === 'word' ? t.spWord : t.spSentence}</Text>
            </Pressable>
          ))}
        </View>
        <View style={[S.card, { flexGrow: 1, justifyContent: 'center' }]}>
          <SayIt c={w.c} text={text} pinyin={word && w.c === 'zh' ? w.p : undefined} sub={word ? `${w.p} · ${meaning(w, lang)}` : exMeaning(w, lang)}
            size={word ? fit(w, 64) : 32} onGood={() => { const id = `${mode} ${w.key}`; if (!won.current.has(id)) { won.current.add(id); addXP(5); } }} />
        </View>
      </ScrollView>
      <View style={[S.foot, wide && { width: '100%', maxWidth: 620, alignSelf: 'center' }]}>
        <Pressable style={[S.btn, S.ghost]} accessibilityRole="button" onPress={() => setI(i + 1)}><Text style={S.ghostT}>{word ? t.spNextW : t.spNext}</Text></Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: C.soft, borderRadius: 14, padding: 4, marginBottom: 14 },
  segB: { flex: 1, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: C.red },
  segT: { fontWeight: '800', color: C.ink },
});
