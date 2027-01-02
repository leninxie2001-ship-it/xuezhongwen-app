import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShieldSaved } from '../../components/Keep';
import { LevelCard } from '../../components/Level';
import { Bear } from '../../components/Bear';
import { NextStep } from '../../components/NextStep';
import { Quiz } from '../../components/Quiz';
import { SaySheet } from '../../components/SayIt';
import { WordPic } from '../../components/WordPic';
import { WriteSheet } from '../../components/WriteSheet';
import { hasPicture } from '../../lib/actions';
import { useEndChime } from '../../lib/chime';
import { UNITS } from '../../lib/data';
import { pairItems, pairMeaning, pairParts, pairPinyin, pairsOf, pairText } from '../../lib/pairs';
import { CHECK, exMeaning, finalTypes, fit, makeItems, meaning, say, unitTitle } from '../../lib/quiz';
import { SPEAK } from '../../lib/speakText';
import { useStore } from '../../lib/store';
import { STUDY } from '../../lib/studyText';
import { C, S } from '../../lib/theme';
import { goBack } from '../../lib/back';

/** Cards come in groups of about five, each with a short check, because ten at once are too many to keep. */
const GROUP = 6;

export default function LessonScreen() {
  const unit = Number(useLocalSearchParams<{ unit: string }>().unit) || 0;
  return UNITS[unit] ? <Lesson key={unit} unit={unit} /> : <Redirect href="/" />; // starts anew when one lesson follows another
}

function Lesson({ unit }: { unit: number }) {
  const u = UNITS[unit];
  const high = useWindowDimensions().height;
  const { lang, t, addXP, missed, known, finishLesson, streakNow } = useStore();
  const chime = useEndChime();
  const [phase, setPhase] = useState<'cards' | 'check' | 'final' | 'result'>('cards');
  const [part, setPart] = useState(0); // which group of cards
  const [writing, setWriting] = useState(false);
  const [saying, setSaying] = useState(false);
  const spoken = useRef(new Set<string>());
  const [i, setI] = useState(0);
  const [run, setRun] = useState(0);
  const [res, setRes] = useState({ ok: 0, gain: 0, pct: 0, newUnlock: false });
  const sum = useRef({ ok: 0, all: 0, gain: 0, missed: new Set<string>() });
  const parts = Math.ceil(u.words.length / GROUP), size = Math.ceil(u.words.length / parts);
  const from = part * size, group = u.words.slice(from, from + size);
  const items = useMemo(() => (phase === 'check' ? makeItems(group, CHECK, lang)
    : phase === 'final' ? [...makeItems(u.words, finalTypes(u.c), lang), ...pairItems(u.words)] : []), [run, unit, part, phase]);
  const w = u.words[i], x = STUDY[lang];

  useEffect(() => { if (phase === 'cards') say(w.h, u.c); }, [i, phase]);

  if (phase === 'check' || phase === 'final') return (
    <SafeAreaView style={S.screen}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <Quiz key={`${run}-${part}-${phase}`} items={items} onQuit={() => goBack()}
        onAnswer={(it, good) => {
          const id = `${phase}${part} ${it.type === 'pair' ? 'pair ' : ''}${it.w.key}`, z = sum.current; // a word has more than one question
          if (good) { if (!z.missed.has(id)) z.ok++; z.gain += addXP(phase === 'check' ? 5 : 10); known(it.w.key); return false; }
          z.missed.add(id); missed(it.w.key); return true;
        }}
        onDone={() => {
          const z = sum.current;
          z.all += items.length;
          if (phase === 'check') {
            if (part + 1 < parts) { setPart(part + 1); setI(from + size); setPhase('cards'); } else setPhase('final');
            return;
          }
          const pct = Math.round((z.ok / z.all) * 100);
          const f = finishLesson(unit, pct);
          setRes({ ok: z.ok, gain: z.gain + f.gain, pct, newUnlock: f.newUnlock });
          setPhase('result');
          if (pct >= 80) chime();
        }} />
    </SafeAreaView>
  );

  if (phase === 'result') {
    const pass = res.pct >= 80;
    return (
      <SafeAreaView style={S.screen}>
        <Stack.Screen options={{ gestureEnabled: true }} />
        <ScrollView contentContainerStyle={[S.pad, { alignItems: 'center' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
            <Bear size={130} mood={pass ? 'party' : 'normal'} />
            <View style={[st.stamp, !pass && { borderColor: C.mute }]}><Text style={[st.stampT, !pass && { color: C.mute }]}>{u.c === 'zh' ? u.words[0].h.slice(0, 1) : pass ? '优' : '练'}</Text></View>
          </View>
          <Text style={S.h2}>{t.done}</Text>
          <Text style={S.sub}>{unitTitle(u, lang)}</Text>
          <View style={st.stats}>
            {[[`${res.pct}%`, t.acc], [`+${res.gain}`, t.xpE], [String(streakNow()), t.streak]].map(([b, l]) => (
              <View key={l} style={st.stat}><Text style={st.statB}>{b}</Text><Text style={st.statL}>{l}</Text></View>
            ))}
          </View>
          <View style={[pass ? S.tip : S.note, { alignSelf: 'stretch' }]}><Text style={pass ? S.tipT : S.noteT}>{res.newUnlock ? t.unlock : pass ? t.goalDone : t.need80}</Text></View>
          <LevelCard gain={res.gain} week />
          <ShieldSaved />
        </ScrollView>
        <View style={S.foot}>
          {pass && <NextStep c={u.c} lv={u.lv} />}
          <View style={[S.row, !pass && { marginTop: 0 }]}>
            <Pressable style={[S.btn, pass && S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={() => { sum.current = { ok: 0, all: 0, gain: 0, missed: new Set() }; setRun(run + 1); setPhase('final'); }}><Text style={pass ? S.ghostT : S.btnT}>{t.retry}</Text></Pressable>
            <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={() => goBack()}><Text style={S.ghostT}>{t.home}</Text></Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={[S.pad, { flexGrow: 1, paddingBottom: 8 }]}>
        <View style={st.head}>
          <Pressable onPress={() => goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.goBack}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
          <View style={[S.bar, { flex: 1 }]}><View style={[S.barFill, { width: `${((i + 1) / u.words.length) * 100}%` }]} /></View>
          <Text style={{ fontWeight: '800' }}>{i + 1}/{u.words.length}</Text>
        </View>
        <View style={[S.card, { flexGrow: 1, justifyContent: 'center' }]}>
          <Text style={S.sub}>{unitTitle(u, lang)}</Text>
          <WordPic w={w} size={high < 700 ? 128 : 168} />
          <Text style={[st.big, { fontSize: fit(w, hasPicture(w) ? 72 : 96) }]}>{w.h}</Text>
          <Text style={st.py}>{w.p}</Text>
          <Text style={st.mean}>{meaning(w, lang)}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
            <Pressable style={st.spk} accessibilityRole="button" onPress={() => say(w.h, u.c)}><Text style={st.spkT}>🔊 {t.listen}</Text></Pressable>
            {u.c === 'zh' && <Pressable style={st.spk} accessibilityRole="button" onPress={() => setWriting(true)}><Text style={st.spkT}>✍️ {x.write}</Text></Pressable>}
            <Pressable style={st.spk} accessibilityRole="button" onPress={() => setSaying(true)}><Text style={st.spkT}>🎤 {SPEAK[lang].say}</Text></Pressable>
          </View>
          <Pressable style={st.ex} onPress={() => say(w.ex, u.c)}>
            <Text style={{ fontSize: 20, color: C.ink }}>{w.ex}  🔊</Text>
            <Text style={{ color: C.mute, marginTop: 2 }}>{exMeaning(w, lang)}</Text>
          </Pressable>
          {pairsOf(w).length > 0 && (
            <View style={st.pairs}>
              <Text style={st.pairT}>{t.pairs}</Text>
              {pairsOf(w).map((p) => {
                const [a, partner, b] = pairParts(u.c, p);
                return (
                  <Pressable key={p.s} style={st.pair} accessibilityRole="button" onPress={() => say(pairText(u.c, p), u.c)}>
                    <View style={{ flexShrink: 1 }}>
                      <Text style={{ fontSize: 18, color: C.ink }}>{a}<Text style={{ fontWeight: '800', color: C.red }}>{partner}</Text>{b}  🔊</Text>
                      {u.c === 'zh' && <Text style={{ fontSize: 14, color: C.red }}>{pairPinyin(p)}</Text>}
                    </View>
                    <Text style={st.pairM}>{pairMeaning(p, lang)}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
      <View style={S.foot}>
        <View style={[S.row, { marginTop: 0 }]}>
          <Pressable style={[S.btn, S.ghost, { flex: 1 }, i === from && { opacity: 0.4 }]} disabled={i === from} onPress={() => setI(i - 1)}><Text style={S.ghostT}>{t.back}</Text></Pressable>
          {i < from + group.length - 1
            ? <Pressable style={[S.btn, { flex: 1 }]} onPress={() => setI(i + 1)}><Text style={S.btnT}>{t.next}</Text></Pressable>
            : <Pressable style={[S.btn, { flex: 1, backgroundColor: C.jade, borderBottomColor: '#08553e' }]} onPress={() => setPhase('check')}><Text style={S.btnT}>{x.check(group.length)}</Text></Pressable>}
        </View>
      </View>
      {writing && <WriteSheet w={w} onClose={() => setWriting(false)} />}
      {saying && <SaySheet w={w} onClose={() => setSaying(false)} onGood={() => { if (!spoken.current.has(w.key)) { spoken.current.add(w.key); addXP(5); } }} />}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  big: { fontSize: 96, fontWeight: '900', color: C.ink },
  py: { fontSize: 22, color: C.red, fontWeight: '600' },
  mean: { fontSize: 20, fontWeight: '800', color: C.ink, marginTop: 6, marginBottom: 14, textAlign: 'center' },
  spk: { borderWidth: 2, borderColor: C.line, borderRadius: 12, minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  spkT: { fontWeight: '700', color: C.ink },
  ex: { backgroundColor: C.soft, borderRadius: 14, padding: 12, marginTop: 16, alignSelf: 'stretch' },
  pairs: { alignSelf: 'stretch', marginTop: 14 },
  pairT: { color: C.mute, fontWeight: '700', marginBottom: 2 },
  pair: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44, paddingVertical: 6, borderTopWidth: 1, borderColor: C.line },
  pairM: { color: C.mute, fontSize: 15, flexShrink: 1, textAlign: 'right' },
  stamp: { width: 110, height: 110, borderWidth: 6, borderColor: C.red, borderRadius: 22, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }], marginVertical: 12 },
  stampT: { fontSize: 60, fontWeight: '900', color: C.red },
  stats: { flexDirection: 'row', gap: 10, marginVertical: 12, alignSelf: 'stretch' },
  stat: { flex: 1, borderWidth: 2, borderColor: C.line, borderRadius: 14, padding: 10, alignItems: 'center' },
  statB: { fontSize: 24, fontWeight: '800', color: C.ink },
  statL: { fontSize: 13, color: C.mute },
});
