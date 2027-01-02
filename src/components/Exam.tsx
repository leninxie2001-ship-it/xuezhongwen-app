import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRow } from '../lib/chime';
import { Course } from '../lib/data';
import { say } from '../lib/quiz';
import { useStore } from '../lib/store';
import { Ask } from '../lib/teach';
import { C, S } from '../lib/theme';
import { CheerBear, RowBadge } from './Cheer';
import { LeaveSheet } from './LeaveSheet';

type Props = {
  c: Course; asks: Ask[];
  onAnswer?: (a: Ask, good: boolean) => void;
  onDone: (right: number) => void;
  onQuit: () => void;
  /** Adds an "I don't know" button, so that nobody has to guess. */
  dontKnow?: boolean;
};

const isRight = (a: Ask, x: string) => x === a.ok || (a.kind === 'order' && a.also.includes(x));

/** Questions one after the other: pick an answer, or put words in order. Every question is asked once. */
export function Exam({ c, asks, onAnswer, onDone, onQuit, dontKnow }: Props) {
  const { t } = useStore();
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null); // the answer given; '' = I don't know
  const [built, setBuilt] = useState<number[]>([]); // order: indexes into words
  const [right, setRight] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const { row, answer: ring } = useRow();
  const a = asks[i];
  const started = i > 0 || pick != null;

  useEffect(() => { if (a.kind === 'choice' && a.say) { const text = a.say; const id = setTimeout(() => say(text, c), 250); return () => clearTimeout(id); } }, [i]);
  useEffect(() => {
    const b = BackHandler.addEventListener('hardwareBackPress', () => { if (started) setLeaving(true); else onQuit(); return true; });
    return () => b.remove();
  }, [started]);

  const answer = (x: string) => {
    if (pick != null) return;
    setPick(x);
    const good = isRight(a, x);
    ring(good);
    if (good) setRight(right + 1);
    onAnswer?.(a, good);
  };
  const next = () => {
    if (i + 1 >= asks.length) { onDone(right); return; }
    setPick(null); setBuilt([]); setI(i + 1);
  };
  const good = pick != null && isRight(a, pick);
  const long = a.kind === 'choice' && a.opts.some((o) => o.length > (/[\u4e00-\u9fff]/.test(o) ? 9 : 22));

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[S.pad, { flexGrow: 1, paddingBottom: 8 }]}>
        <View style={st.head}>
          <Pressable onPress={() => (started ? setLeaving(true) : onQuit())} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.quitGo}><Text style={st.x}>×</Text></Pressable>
          <View style={[S.bar, { flex: 1 }]}><View style={[S.barFill, { width: `${(i / asks.length) * 100}%` }]} /></View>
          <Text style={st.count}>{i + 1}/{asks.length}</Text>
        </View>

        <View style={st.prompt}>
          <Text style={st.lbl}>{a.lbl}</Text>
          {a.kind === 'choice' && a.big && <Text style={[st.big, { fontSize: a.big.length <= 4 ? 64 : a.big.length <= 14 ? 34 : 26 }]}>{a.big}</Text>}
          {a.kind === 'choice' && a.say && <Pressable style={st.spk} accessibilityRole="button" onPress={() => say(a.say!, c)}><Text style={st.spkT}>🔊 {t.play}</Text></Pressable>}
          {!!a.note && <Text style={st.note}>{a.note}</Text>}
        </View>

        {a.kind === 'choice' ? (
          <View style={st.opts}>
            {a.opts.map((o) => {
              const ok = pick != null && o === a.ok, no = pick === o && !ok;
              return (
                <Pressable key={o} testID={o === a.ok ? 'right' : undefined} onPress={() => answer(o)} disabled={pick != null} accessibilityRole="button" style={[st.opt, long && { width: '100%', minHeight: 56 }, ok && st.ok, no && st.no]}>
                  <Text style={[st.optT, ok && { color: C.jade }, no && { color: C.bad }]}>{o}</Text>
                </Pressable>
              );
            })}
            {dontKnow && pick == null && <Pressable style={st.skip} accessibilityRole="button" onPress={() => answer('')}><Text style={{ color: C.mute, fontWeight: '700' }}>{t.dontKnow}</Text></Pressable>}
          </View>
        ) : (<>
          <View style={[st.line, pick != null && { borderColor: good ? C.jade : C.bad }]}>
            {built.map((k) => <Tile key={k} text={a.words[k]} off={pick != null} onPress={() => setBuilt(built.filter((x) => x !== k))} />)}
          </View>
          <View style={st.tiles}>
            {a.words.map((w, k) => (built.includes(k) ? null : <Tile key={k} text={w} off={pick != null} onPress={() => setBuilt([...built, k])} />))}
          </View>
          {pick == null && (
            <Pressable style={[S.btn, { marginTop: 16 }, built.length < a.words.length && { opacity: 0.4 }]} disabled={built.length < a.words.length} accessibilityRole="button"
              onPress={() => answer(built.map((k) => a.words[k]).join(' '))}><Text style={S.btnT}>{t.check}</Text></Pressable>
          )}
        </>)}
      </ScrollView>
      <View style={st.foot}>
        {pick != null && (
          <View style={[st.fb, { backgroundColor: good ? C.jadebg : C.badbg }]} accessibilityLiveRegion="polite">
            <View style={st.fbHead}><CheerBear good={good} row={row} /><Text style={[st.fbT, { color: good ? C.jade : C.bad }]}>{good ? t.right : t.wrong}</Text><RowBadge row={row} /></View>
            <Text style={{ color: good ? C.jade : C.bad, fontSize: 16 }}>{a.after}</Text>
            {!good && !!a.tip && <ScrollView style={st.tip}><Text style={{ color: C.ink, fontSize: 14, lineHeight: 20 }}>{a.tip}</Text></ScrollView>}
            <Pressable style={[S.btn, { marginTop: 12 }, good && { backgroundColor: C.jade, borderBottomColor: '#08553e' }]} accessibilityRole="button" onPress={next}><Text style={S.btnT}>{t.cont}</Text></Pressable>
          </View>
        )}
      </View>
      <LeaveSheet open={leaving} onStay={() => setLeaving(false)} onLeave={() => { setLeaving(false); onQuit(); }} />
    </View>
  );
}

const Tile = ({ text, off, onPress }: { text: string; off: boolean; onPress: () => void }) => (
  <Pressable style={st.tile} disabled={off} accessibilityRole="button" testID="tile" onPress={onPress}><Text style={st.tileT}>{text}</Text></Pressable>
);

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  x: { fontSize: 30, color: C.mute, width: 32 },
  count: { fontWeight: '800', color: C.ink },
  prompt: { alignItems: 'center', marginVertical: 12, minHeight: 130, flex: 1, justifyContent: 'center' },
  lbl: { color: C.mute, fontWeight: '600', marginBottom: 6 },
  big: { fontWeight: '900', color: C.ink, textAlign: 'center' },
  note: { color: C.mute, fontSize: 16, marginTop: 8, textAlign: 'center' },
  spk: { borderWidth: 2, borderColor: C.line, borderRadius: 12, paddingVertical: 20, paddingHorizontal: 28, marginTop: 6 },
  spkT: { fontWeight: '700', color: C.ink, fontSize: 18 },
  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  opt: { width: '48%', flexGrow: 1, minHeight: 68, borderWidth: 2, borderColor: C.line, borderBottomWidth: 5, borderRadius: 16, alignItems: 'center', justifyContent: 'center', padding: 8, backgroundColor: C.card },
  ok: { borderColor: C.jade, backgroundColor: C.jadebg },
  no: { borderColor: C.bad, backgroundColor: C.badbg },
  optT: { fontSize: 18, fontWeight: '700', color: C.ink, textAlign: 'center' },
  skip: { width: '100%', minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, minHeight: 68, borderBottomWidth: 2, borderColor: C.line, paddingBottom: 10, marginBottom: 14 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', minHeight: 56 },
  tile: { minHeight: 48, minWidth: 48, borderWidth: 2, borderColor: C.line, borderBottomWidth: 4, borderRadius: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
  tileT: { fontSize: 20, fontWeight: '700', color: C.ink },
  foot: { minHeight: 150, paddingHorizontal: 16, paddingBottom: 16, justifyContent: 'flex-end' },
  fb: { borderRadius: 16, padding: 14 },
  tip: { maxHeight: 104, marginTop: 8 },
  fbHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 4 },
  fbT: { fontSize: 19, fontWeight: '800', marginBottom: 2 },
});
