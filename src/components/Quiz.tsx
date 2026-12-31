import React, { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRow } from '../lib/chime';
import { pairMeaning, pairParts, pairPinyin, pairText } from '../lib/pairs';
import { exMeaning, fit, gapped, Item, meaning, options, say, shuffle } from '../lib/quiz';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { CheerBear, RowBadge } from './Cheer';
import { LeaveSheet } from './LeaveSheet';
import { WordPic } from './WordPic';

type Props = {
  items: Item[];
  /** Called once per answer. Return true to put the item again at the end. */
  onAnswer: (it: Item, good: boolean) => boolean;
  onDone: () => void;
  onQuit: () => void;
  /** Answers so far count even when the learner leaves. */
  kept?: boolean;
};

export function Quiz({ items: start, onAnswer, onDone, onQuit, kept }: Props) {
  const { t, lang } = useStore();
  const high = useWindowDimensions().height;
  const [items, setItems] = useState(start);
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const { row, answer } = useRow();
  const it = items[i];
  const started = i > 0 || ans != null;
  const quit = () => { if (started) setLeaving(true); else onQuit(); };

  useEffect(() => { if (it?.type === 'listen') { const id = setTimeout(() => say(it.w.h, it.w.c), 250); return () => clearTimeout(id); } }, [i, it]);
  // The Android back button asks too, like the × button.
  useEffect(() => {
    if (!started) return;
    const b = BackHandler.addEventListener('hardwareBackPress', () => { setLeaving(true); return true; });
    return () => b.remove();
  }, [started]);
  if (!it) return null;

  const hz = it.w.c === 'zh' && (it.type === 'hanzi' || it.type === 'listen' || it.type === 'pair');
  const choose = (k: number) => {
    if (ans != null) return;
    setAns(k);
    const good = it.opts[k].ok;
    answer(good, !!it.pair);
    if (it.pair) say(pairText(it.w.c, it.pair), it.w.c);
    if (onAnswer(it, good)) {
      if (it.type === 'pair') { setItems((a) => [...a, { ...it, opts: shuffle(it.opts) }]); return; }
      const type = it.type === 'listen' ? 'mean' : it.type;
      setItems((a) => [...a, { w: it.w, type, opts: options(it.w, type, lang) }]);
    }
  };
  const next = () => { setAns(null); if (i + 1 >= items.length) onDone(); else setI(i + 1); };
  const good = ans != null && it.opts[ans].ok;

  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={[S.pad, { flexGrow: 1, paddingBottom: 8 }]}>
      <View style={st.head}>
        <Pressable onPress={quit} hitSlop={12} accessibilityLabel="Close"><Text style={st.x}>×</Text></Pressable>
        <View style={[S.bar, { flex: 1 }]}><View style={[S.barFill, { width: `${(i / items.length) * 100}%` }]} /></View>
        <Text style={st.count}>{i + 1}/{items.length}</Text>
      </View>

      <View style={st.prompt}>
        {it.type === 'mean' && (<>
          <Text style={st.lbl}>{t.qMean}</Text>
          <Text style={[st.big, { fontSize: fit(it.w, 80) }]}>{it.w.h}</Text>
          <Pressable style={st.spk} onPress={() => say(it.w.h, it.w.c)}><Text style={st.spkT}>🔊 {t.listen}</Text></Pressable>
        </>)}
        {it.type === 'hanzi' && (<><Text style={st.lbl}>{t.qHanzi}</Text><Text style={st.m}>“{meaning(it.w, lang)}”</Text></>)}
        {it.type === 'listen' && (<>
          <Text style={st.lbl}>{t.qListen}</Text>
          <Pressable style={[st.spk, { paddingVertical: 24, paddingHorizontal: 32 }]} onPress={() => say(it.w.h, it.w.c)}><Text style={[st.spkT, { fontSize: 18 }]}>🔊 {t.play}</Text></Pressable>
        </>)}
        {it.type === 'gap' && (<><Text style={st.lbl}>{t.qGap}</Text><Text style={st.m}>{gapped(it.w)}</Text><Text style={[st.lbl, { marginTop: 8 }]}>{exMeaning(it.w, lang)}</Text></>)}
        {it.type === 'pair' && (<><Text style={st.lbl}>{t.qPair}</Text><Text style={[st.m, it.w.c === 'zh' && { fontSize: 48 }]}>{pairParts(it.w.c, it.pair).map((x, k) => (k === 1 ? '____' : x)).join('')}</Text><Text style={[st.lbl, { marginTop: 8 }]}>{pairMeaning(it.pair, lang)}</Text></>)}
        {it.type === 'py' && (<><Text style={st.lbl}>{t.qPy}</Text><Text style={[st.big, { fontSize: fit(it.w, 80) }]}>{it.w.h}</Text></>)}
      </View>

      <View style={st.opts}>
        {it.opts.map((o, k) => {
          const state = ans == null ? '' : o.ok ? 'ok' : k === ans ? 'no' : '';
          return (
            <Pressable key={k} onPress={() => choose(k)} disabled={ans != null}
              style={[st.opt, state === 'ok' && st.ok, state === 'no' && st.no]}>
              <Text style={[st.optT, hz && st.optHz, state === 'ok' && { color: C.jade }, state === 'no' && { color: C.bad }]}>{o.l}</Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
    <View style={st.foot}>
      {ans != null && (
        <View style={[st.fb, { backgroundColor: good ? C.jadebg : C.badbg }]}>
          <View style={st.fbRow}>
            <View style={{ flex: 1 }}>
              <View style={st.fbHead}><CheerBear good={good} row={row} /><Text style={[st.fbT, { color: good ? C.jade : C.bad }]}>{good ? t.right : t.wrong}</Text><RowBadge row={row} /></View>
              <Text style={{ color: good ? C.jade : C.bad, fontSize: 16 }}>{it.pair
                ? `${pairText(it.w.c, it.pair)}${it.w.c === 'zh' ? `  ${pairPinyin(it.pair)}` : ''} · ${pairMeaning(it.pair, lang)}`
                : `${it.w.h}  ${it.w.p} · ${meaning(it.w, lang)}`}</Text>
            </View>
            {/* Only here, after the answer: the picture gives it away. */}
            <WordPic w={it.w} size={high < 700 ? 88 : 112} />
          </View>
          <Pressable style={[S.btn, { marginTop: 12 }, good && { backgroundColor: C.jade, borderBottomColor: '#08553e' }]} onPress={next}>
            <Text style={S.btnT}>{t.cont}</Text>
          </Pressable>
        </View>
      )}
    </View>
      <LeaveSheet open={leaving} kept={kept} onStay={() => setLeaving(false)} onLeave={() => { setLeaving(false); onQuit(); }} />
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  x: { fontSize: 30, color: C.mute, width: 32 },
  count: { fontWeight: '800', color: C.ink },
  prompt: { alignItems: 'center', marginVertical: 12, minHeight: 170, flex: 1, justifyContent: 'center' },
  lbl: { color: C.mute, fontWeight: '600', marginBottom: 6 },
  big: { fontSize: 80, fontWeight: '900', color: C.ink },
  m: { fontSize: 26, fontWeight: '800', color: C.ink, textAlign: 'center' },
  spk: { borderWidth: 2, borderColor: C.line, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 14, marginTop: 6 },
  spkT: { fontWeight: '700', color: C.ink },
  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  opt: { width: '48%', flexGrow: 1, minHeight: 76, borderWidth: 2, borderColor: C.line, borderBottomWidth: 5, borderRadius: 16, alignItems: 'center', justifyContent: 'center', padding: 8, backgroundColor: C.card },
  ok: { borderColor: C.jade, backgroundColor: C.jadebg },
  no: { borderColor: C.bad, backgroundColor: C.badbg },
  optT: { fontSize: 17, fontWeight: '700', color: C.ink, textAlign: 'center' },
  optHz: { fontSize: 30, fontWeight: '900' },
  foot: { minHeight: 162, paddingHorizontal: 16, paddingBottom: 16, justifyContent: 'flex-end' },
  fb: { borderRadius: 16, padding: 14 },
  fbRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fbHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 4 },
  fbT: { fontSize: 19, fontWeight: '800', marginBottom: 2 },
});
