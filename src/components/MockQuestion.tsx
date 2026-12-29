import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Course } from '../lib/data';
import { Answer, isListening, isRight, isSpoken, lengthOf, Line, MOCK_TEXT, MockOpt, MockQ } from '../lib/mock';
import { C, S } from '../lib/theme';
import { cut, hasPic, Pic } from './Pic';

// One question of a mock exam: in the exam itself (app/mock.tsx) and when a mistake comes back (app/review-mock.tsx).

const ABC = 'ABCDEFGHIJKLMNO';
type Words = (typeof MOCK_TEXT)['en'];

/** The question with its recording or text and the ways to answer. id = changes with each question, so that a text box starts empty. */
export function AskQ({ q, c, x, id, value, onChange, playing, onPlay }: { q: MockQ; c: Course; x: Words; id: number; value: Answer; onChange: (a: Answer) => void; playing: boolean; onPlay: () => void }) {
  const listening = isListening(q);
  const pics = q.opts.length > 0 && q.opts.every((o) => o.pic || (q.part[0] === 'W' && !o.p)); // pictures and single characters go in a grid
  return (
    <>
      <Text style={[S.sub, { fontWeight: '700' }]}>{x.parts[q.part]}</Text>
      {listening ? (
        <Pressable accessibilityRole="button" disabled={playing} onPress={onPlay} style={[st.audio, playing && { borderColor: C.red }]}>
          <Text style={{ fontSize: 40 }}>🔊</Text><Text style={st.bold}>{playing ? x.playing : x.play}</Text>
        </Pressable>
      ) : q.shape ? <Shape word={q.shape} p={q.lines[0].p!} /> : (
        <View style={[S.panel, { padding: 18 }]}>{q.lines.map((l, n) => <Hz key={n} l={l} big />)}{q.q && <Hz l={q.q} big star />}</View>
      )}
      {listening && c !== 'zh' && q.q && <View style={[S.panel, { padding: 18 }]}><Hz l={q.q} big /></View>}
      {q.typed && (
        <TextInput key={id} value={typeof value === 'string' ? value : ''} onChangeText={(v) => onChange(v.trim() ? v : null)} placeholder={x.type} placeholderTextColor={C.mute}
          accessibilityLabel={x.type} autoCapitalize="none" autoCorrect={false} spellCheck={false} style={[st.input, { fontSize: 20 }]} />
      )}
      {q.open && (isSpoken(q) ? (
        <>
          <Text style={S.sub}>{x.aloud}</Text>
          <Btn ghost={value != null} label={value != null ? x.saidOk : x.said} onPress={() => onChange(value != null ? null : '✓')} />
        </>
      ) : (
        <>
          {q.open.need && <Text style={[st.bold, { marginBottom: 8 }]}>{x.use(q.open.need)}</Text>}
          <TextInput key={id} multiline value={typeof value === 'string' ? value : ''} onChangeText={(v) => onChange(v || null)} placeholder={x.text} placeholderTextColor={C.mute}
            accessibilityLabel={x.text} style={[st.input, st.long, q.open.min > 30 && { minHeight: 220 }]} />
          <Text style={S.sub}>{x.len(lengthOf(String(value ?? ''), c), q.open.min)}</Text>
        </>
      ))}
      {q.part === 'W2' && (
        <>
          <TextInput key={id} value={typeof value === 'string' ? value : ''} onChangeText={(v) => onChange(v.trim() || null)} placeholder={x.write} placeholderTextColor={C.mute}
            accessibilityLabel={x.write} autoCapitalize="none" autoCorrect={false} style={st.input} />
          <Text style={[S.sub, { marginBottom: 8 }]}>{x.noKeys}</Text>
        </>
      )}
      <View style={pics ? st.grid : { gap: 10 }}>
        {q.opts.map((o, k) => {
          const mine = q.part === 'W2' ? o.s! : k, on = value === mine;
          return (
            <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={q.part === 'W2' ? o.s! : `${ABC[k]} ${name(o)}`}
              onPress={() => onChange(mine)} style={[st.opt, pics && st.pic, on && st.on]}>
              {q.part !== 'W2' && <Text style={[st.abc, on && { color: C.red }]}>{ABC[k]}</Text>}
              {o.pic ? <Pic e={o.pic} size={74} /> : pics ? <Text style={{ fontSize: 36, color: C.ink }}>{o.s}</Text> : <View style={{ flex: 1 }}><Hz l={{ s: o.s!, p: o.p }} long={q.opts.some((y) => (y.s?.length ?? 0) > 60)} /></View>}
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

/** The answer that was given, when it is wrong, and the right one. */
export function Solved({ q, a, x }: { q: MockQ; a: Answer; x: Words }) {
  return (
    <>
      {!isRight(q, a) && (
        <View style={st.told}>
          <Text style={{ color: C.bad, fontSize: 15 }}>{x.yours}: {a == null ? x.noAns : typeof a === 'string' ? a : `${ABC[a]} ${q.opts[a].s ?? ''}`}</Text>
          {typeof a === 'number' && q.opts[a].pic && <Pic e={q.opts[a].pic} size={36} />}
        </View>
      )}
      <View style={st.told}>
        <Text style={{ color: C.jade, fontSize: 15, fontWeight: '700' }}>{x.right}: {q.typed ? q.typed.join(' / ') : `${q.part === 'W2' ? '' : `${ABC[q.ok]} `}${q.opts[q.ok].s ?? ''}`}</Text>
        {q.opts[q.ok]?.pic && <Pic e={q.opts[q.ok].pic!} size={36} />}
      </View>
    </>
  );
}

const name = (o: MockOpt) => o.pic?.replace(/:|-/g, ' ').trim() ?? o.s ?? '';
export function Hz({ l, big, star, long = l.s.length > 60 }: { l: Line; big?: boolean; star?: boolean; long?: boolean }) {
  if (hasPic(l.s)) {
    const at = l.s.lastIndexOf('\n') + 1;
    return <View>{at > 0 && <Hz l={{ s: l.s.slice(0, at - 1) }} big={big} />}<Scenes text={l.s.slice(at)} big={big} /></View>;
  }
  return (
    <View style={{ marginBottom: 4 }}>
      {l.p && <Text style={{ color: C.mute, fontSize: big ? 16 : 14 }}>{l.p}</Text>}
      <Text style={{ color: C.ink, fontSize: long ? 18 : big ? 24 : 18, lineHeight: long ? 28 : undefined, fontWeight: long ? '400' : '600' }}>{star ? '★ ' : ''}{l.who ? `${l.who === 'f' ? '女' : '男'}：` : ''}{l.s}</Text>
    </View>
  );
}
/** A writing task with pictures: one alone, or numbered scenes such as "1 🏠👵　2 🍲" on the last line. */
function Scenes({ text, big }: { text: string; big?: boolean }) {
  const all = text.split('　');
  return (
    <View style={[st.grid, { marginVertical: 6 }]}>
      {all.map((one) => {
        const parts = cut(one);
        return (
          <View key={one} style={all.length > 1 ? st.scene : { flex: 1 }}>
            {parts[0].trim() !== '' && <Text style={st.abc}>{parts[0].trim()}</Text>}
            <Pic e={one} size={all.length > 1 ? 96 : big ? 120 : 72} />
          </View>
        );
      })}
    </View>
  );
}
/** A word with one unfinished character: the piece that is given and a gap for the other one. */
function Shape({ word, p }: { word: string[]; p: string }) {
  return (
    <View style={[S.panel, { alignItems: 'center', padding: 18 }]}>
      <Text style={{ color: C.mute, fontSize: 18, marginBottom: 8 }}>{p}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {word.map((w) => {
          const down = w.includes('/');
          return (
            <View key={w} style={[st.cell, down && { flexDirection: 'column' }]}>
              <Text style={{ fontSize: !w.includes('?') ? 56 : 34, color: C.ink }}>{w[0]}</Text>
              {w.includes('?') && <View style={[st.gap, down ? { width: 48, height: 32 } : { width: 34, height: 52 }]} />}
            </View>
          );
        })}
      </View>
    </View>
  );
}
export function Btn({ label, onPress, ghost, flex }: { label: string; onPress: () => void; ghost?: boolean; flex?: boolean }) {
  return <Pressable accessibilityRole="button" style={[S.btn, ghost && S.ghost, flex && { flex: 1 }]} onPress={onPress}><Text style={[ghost ? S.ghostT : S.btnT, { textAlign: 'center' }]}>{label}</Text></Pressable>;
}
export function Quit({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" style={st.link} onPress={onPress}><Text style={{ color: C.mute, fontWeight: '700', fontSize: 15 }}>✕ {label}</Text></Pressable>;
}

const st = StyleSheet.create({
  bold: { fontWeight: '800', fontSize: 16, color: C.ink },
  link: { minHeight: 44, minWidth: 60, justifyContent: 'center', alignSelf: 'flex-start' },
  audio: { alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.soft, borderRadius: 18, borderWidth: 2, borderColor: C.soft, minHeight: 120, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: C.line, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14, minHeight: 60 },
  pic: { width: '30%', flexGrow: 1, flexDirection: 'column', paddingHorizontal: 4, minHeight: 104, justifyContent: 'center', gap: 4 },
  scene: { width: '45%', flexGrow: 1, alignItems: 'center', gap: 4, borderWidth: 2, borderColor: C.line, borderRadius: 14, padding: 8 },
  told: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  on: { borderColor: C.red, backgroundColor: C.soft },
  abc: { fontWeight: '900', fontSize: 16, color: C.mute },
  cell: { width: 88, height: 88, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.line, borderRadius: 12 },
  gap: { borderWidth: 2, borderStyle: 'dashed', borderColor: C.red, borderRadius: 6 },
  input: { borderWidth: 2, borderColor: C.line, borderRadius: 14, minHeight: 60, fontSize: 28, textAlign: 'center', color: C.ink, marginBottom: 14, paddingHorizontal: 12 },
  long: { fontSize: 18, textAlign: 'left', textAlignVertical: 'top', paddingVertical: 12, minHeight: 90 },
});
