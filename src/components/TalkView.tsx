import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Course } from '../lib/data';
import { hush, say } from '../lib/quiz';
import { useStore } from '../lib/store';
import { isText, pinyin, show, Talk, title, tx } from '../lib/teach';
import { C, S } from '../lib/theme';

const WHO: Record<string, 'f' | 'm'> = { A: 'f', B: 'm' }; // two voices

/** A conversation: listen to it, then take the part of B. Or a text: listen and read. */
export function TalkView({ c, talk, easy, onDone }: { c: Course; talk: Talk; /** Pinyin is on at the start. */ easy: boolean; onDone: () => void }) {
  const { t, lang } = useStore();
  const [py, setPy] = useState(c === 'zh' && easy);
  const [tr, setTr] = useState(true);
  const [role, setRole] = useState(false);
  const [at, setAt] = useState(-1); // the line being played, or in the role play the last line on screen
  const [shown, setShown] = useState(false); // role play: B's line is uncovered
  useEffect(() => hush, []);

  const lines = talk.lines, text = isText(talk);
  const voice = (i: number, onDone?: () => void) => say(show(c, lines[i].s), c, { who: WHO[lines[i].who], onDone });
  const playFrom = (i: number) => { setAt(i); voice(i, () => (i + 1 < lines.length ? playFrom(i + 1) : setAt(-1))); };
  const goRole = (i: number) => { setAt(i); setShown(false); if (lines[i].who === 'A') voice(i); };
  const mine = role && lines[at]?.who === 'B' && !shown;

  return (<>
    <ScrollView contentContainerStyle={S.pad}>
      <Text style={{ color: C.mute, fontWeight: '700' }}>{text ? t.texts : t.talks}</Text>
      <Text style={S.h2}>{title(talk.title, lang)}</Text>
      <Text style={S.sub}>{role ? t.roleS : text ? t.textS : t.talkS}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {!role && <Pressable style={[st.chip, st.on]} accessibilityRole="button" onPress={() => playFrom(0)}><Text style={{ fontWeight: '800', color: '#fff' }}>🔊 {t.playAll}</Text></Pressable>}
        {c === 'zh' && <Toggle label={t.pinyin} on={py} onPress={() => setPy(!py)} />}
        <Toggle label={t.translation} on={tr} onPress={() => setTr(!tr)} />
      </View>
      {(role ? lines.slice(0, at + 1) : lines).map((l, i) => {
        const b = l.who === 'B', cover = i === at && mine;
        return (
          <Pressable key={i} disabled={cover} accessibilityRole="button" onPress={() => voice(i)} style={[st.say, b && st.b, text && st.text, !role && i === at && { borderColor: C.red }]}>
            {cover ? <Text style={{ color: C.red, fontWeight: '800' }}>{t.yourTurn}</Text> : (<>
              <Text style={{ fontSize: 20, fontWeight: '700', color: C.ink }}>{show(c, l.s)}</Text>
              {py && <Text style={{ color: C.red, fontSize: 15 }}>{pinyin(l.s)}</Text>}
            </>)}
            {(tr || cover) && <Text style={{ color: C.mute, fontSize: 15, marginTop: 2 }}>{tx(l.m, lang)}</Text>}
          </Pressable>
        );
      })}
    </ScrollView>
    <View style={S.foot}>
      {!role ? (
        <View style={[S.row, { marginTop: 0 }]}>
          <Pressable style={[S.btn, !text && S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={() => { hush(); onDone(); }}><Text style={text ? S.btnT : S.ghostT}>{t.toQs}</Text></Pressable>
          {!text && <Pressable style={[S.btn, { flex: 1 }]} accessibilityRole="button" onPress={() => { setRole(true); goRole(0); }}><Text style={S.btnT}>{t.role}</Text></Pressable>}
        </View>
      ) : mine ? <Pressable style={S.btn} accessibilityRole="button" onPress={() => { setShown(true); voice(at); }}><Text style={S.btnT}>{t.showIt}</Text></Pressable>
        : <Pressable style={S.btn} accessibilityRole="button" onPress={() => { if (at + 1 < lines.length) goRole(at + 1); else { hush(); onDone(); } }}><Text style={S.btnT}>{at + 1 < lines.length ? t.cont : t.toQs}</Text></Pressable>}
    </View>
  </>);
}

const Toggle = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
  <Pressable style={[st.chip, on && { borderColor: C.red, backgroundColor: C.soft }]} accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={onPress}><Text style={{ fontWeight: '700', color: on ? C.red : C.mute }}>{label}</Text></Pressable>
);

const st = StyleSheet.create({
  chip: { minHeight: 44, borderWidth: 2, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center' },
  on: { backgroundColor: C.red, borderColor: C.redd },
  say: { alignSelf: 'flex-start', maxWidth: '88%', backgroundColor: C.soft, borderWidth: 2, borderColor: 'transparent', borderRadius: 16, borderBottomLeftRadius: 4, padding: 12, marginBottom: 10 },
  text: { alignSelf: 'stretch', maxWidth: '100%', borderRadius: 14, borderBottomLeftRadius: 14 },
  b: { alignSelf: 'flex-end', backgroundColor: C.jadebg, borderBottomLeftRadius: 16, borderBottomRightRadius: 4 },
});
