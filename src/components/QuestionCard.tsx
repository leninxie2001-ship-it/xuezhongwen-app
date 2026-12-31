import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { gameActionOf } from '../lib/actions';
import { Question } from '../lib/duel';
import { exMeaning, fit, gapped, label, meaning } from '../lib/quiz';
import { useStore } from '../lib/store';
import { C } from '../lib/theme';
import { ActionPic } from './ActionPic';

/** A question with its four answers, for PK and the group quiz. */
export function QuestionCard({ q, pick, reveal, disabled, onPick }: {
  q: Question; pick?: number; reveal: boolean; disabled: boolean; onPick: (k: number) => void;
}) {
  const { t, lang } = useStore();
  const { height } = useWindowDimensions();
  const action = q.type === 'act' && gameActionOf(q.w);
  return (<>
    <View style={st.prompt}>
      <Text style={st.lbl}>{q.type === 'mean' ? t.qMean : q.type === 'py' ? t.qPy : q.type === 'gap' ? t.qGap : q.type === 'act' ? t.gmActQ : t.qHanzi}</Text>
      {action ? <ActionPic key={q.w.key} action={action} size={reveal ? 120 : height < 700 ? 190 : 240} />
        : q.type === 'hanzi'
        ? <Text style={st.m}>“{meaning(q.w, lang)}”</Text>
        : q.type === 'gap' ? <><Text style={st.m}>{gapped(q.w)}</Text><Text style={[st.lbl, { marginTop: 8 }]}>{exMeaning(q.w, lang)}</Text></>
        : <Text style={[st.big, { fontSize: fit(q.w, 72) }]} adjustsFontSizeToFit numberOfLines={1}>{q.w.h}</Text>}
    </View>
    <View style={st.opts}>
      {q.opts.map((o, k) => {
        const ok = reveal && o.h === q.w.h;
        const no = reveal && pick === k && !ok;
        return (
          <Pressable key={o.h} testID={`opt${k}`} onPress={() => onPick(k)} disabled={disabled} accessibilityRole="button" accessibilityState={{ selected: pick === k }}
            style={[st.opt, pick === k && !reveal && st.picked, ok && st.ok, no && st.no]}>
            <Text style={[st.optT, (q.type === 'hanzi' || q.type === 'act') && o.c === 'zh' && st.optHz, ok && { color: C.jade }, no && { color: C.bad }]}>{label(o, q.type === 'act' ? 'hanzi' : q.type, lang)}</Text>
          </Pressable>
        );
      })}
    </View>
  </>);
}

const st = StyleSheet.create({
  prompt: { alignItems: 'center', marginVertical: 8, minHeight: 150, justifyContent: 'center' },
  lbl: { color: C.mute, fontWeight: '600', marginBottom: 6 },
  big: { fontSize: 72, fontWeight: '900', color: C.ink },
  m: { fontSize: 26, fontWeight: '800', color: C.ink, textAlign: 'center' },
  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  opt: { width: '48%', flexGrow: 1, minHeight: 76, borderWidth: 2, borderColor: C.line, borderBottomWidth: 5, borderRadius: 16, alignItems: 'center', justifyContent: 'center', padding: 8, backgroundColor: C.card },
  picked: { borderColor: C.ink, backgroundColor: C.soft },
  ok: { borderColor: C.jade, backgroundColor: C.jadebg },
  no: { borderColor: C.bad, backgroundColor: C.badbg },
  optT: { fontSize: 17, fontWeight: '700', color: C.ink, textAlign: 'center' },
  optHz: { fontSize: 30, fontWeight: '900' },
});
