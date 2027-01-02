import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { Course } from '../lib/data';
import { canJudge } from '../lib/hear/engine';
import { hush, say } from '../lib/quiz';
import { SPEAK } from '../lib/speakText';
import { useStore } from '../lib/store';
import { STUDY } from '../lib/studyText';
import { isText, pinyin, show, Talk, title, tx } from '../lib/teach';
import { C, S } from '../lib/theme';
import { SayIt } from './SayIt';

const WHO: Record<string, 'f' | 'm'> = { A: 'f', B: 'm' }; // two voices

/** A conversation: listen to it without the text, read along, then take the part of B. Or a text: listen and read. */
export function TalkView({ c, talk, easy, open, last, onDone }: { /** The text is there from the start. */ open?: boolean; /** Another name for the button that ends it. */ last?: string; c: Course; talk: Talk; /** Pinyin is on at the start. */ easy: boolean; onDone: () => void }) {
  const { t, lang } = useStore();
  const [py, setPy] = useState(c === 'zh' && easy);
  const [tr, setTr] = useState(true);
  const [seen, setSeen] = useState(!!open || isText(talk)); // the text is uncovered
  const [role, setRole] = useState(false);
  const [at, setAt] = useState(-1); // the line being played, or in the role play the last line on screen
  const [shown, setShown] = useState(false); // role play: B's line is uncovered
  const view = useRef<ScrollViewInstance>(null);
  useEffect(() => hush, []);

  const lines = talk.lines, text = isText(talk), x = STUDY[lang];
  const voice = (i: number, onDone?: () => void) => say(show(c, lines[i].s), c, { who: WHO[lines[i].who], onDone });
  const playFrom = (i: number) => { setAt(i); voice(i, () => (i + 1 < lines.length ? playFrom(i + 1) : setAt(-1))); };
  const goRole = (i: number) => { setAt(i); setShown(false); if (lines[i].who === 'A') voice(i); };
  // In the role play the learner says the covered line, and it is checked where that is possible.
  const line = role && lines[at]?.who === 'B' ? show(c, lines[at].s) : '', read = c === 'zh' && line ? pinyin(lines[at].s) : undefined;
  const checked = !!line && canJudge(c, line, read);
  const mine = role && lines[at]?.who === 'B' && !shown;

  return (<>
    <ScrollView ref={view} contentContainerStyle={S.pad} onContentSizeChange={() => { if (role) view.current?.scrollToEnd({ animated: true }); /* the newest line stays in sight */ }}>
      <Text style={{ color: C.mute, fontWeight: '700' }}>{text ? t.texts : t.talks}</Text>
      <Text style={S.h2}>{title(talk.title, lang)}</Text>
      <Text style={S.sub}>{role ? (lines.some((l) => l.who === 'B' && canJudge(c, show(c, l.s), c === 'zh' ? pinyin(l.s) : undefined)) ? SPEAK[lang].role : t.roleS) : text ? t.textS : seen ? t.talkS : x.hearS}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {!role && <Pressable style={[st.chip, st.on]} accessibilityRole="button" onPress={() => playFrom(0)}><Text style={{ fontWeight: '800', color: '#fff' }}>🔊 {t.playAll}</Text></Pressable>}
        {!text && !role && <Toggle label={x.showText} on={seen} onPress={() => setSeen(!seen)} />}
        {(seen || role) && c === 'zh' && <Toggle label={t.pinyin} on={py} onPress={() => setPy(!py)} />}
        {(seen || role) && <Toggle label={t.translation} on={tr} onPress={() => setTr(!tr)} />}
      </View>
      {(role ? lines.slice(0, at + 1) : lines).map((l, i) => {
        const b = l.who === 'B', cover = i === at && mine;
        if (!seen && !role) return <Pressable key={i} testID="covered" accessibilityRole="button" accessibilityLabel={x.hearLine(i + 1)} onPress={() => voice(i)} style={[st.say, b && st.b, { minWidth: '45%' }, i === at && { borderColor: C.red }]}><Text style={{ fontSize: 17, color: C.mute, letterSpacing: 2 }}>🔊 {'· '.repeat(5 + (l.s.length % 6))}</Text></Pressable>;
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
      {checked && <View style={{ marginTop: 10 }}><SayIt key={at} c={c} text={line} pinyin={read} size={30} blind={!shown} onResult={() => setShown(true)} /></View>}
    </ScrollView>
    <View style={S.foot}>
      {!role ? (
        <View style={[S.row, { marginTop: 0 }]}>
          <Pressable style={[S.btn, !text && seen && S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={() => { hush(); onDone(); }}><Text style={text || !seen ? S.btnT : S.ghostT}>{last ?? t.toQs}</Text></Pressable>
          {!text && seen && <Pressable style={[S.btn, { flex: 1 }]} accessibilityRole="button" onPress={() => { setRole(true); goRole(0); }}><Text style={S.btnT}>{t.role}</Text></Pressable>}
        </View>
      ) : mine ? <Pressable style={S.btn} accessibilityRole="button" onPress={() => { setShown(true); voice(at); }}><Text style={S.btnT}>{t.showIt}</Text></Pressable>
        : <Pressable style={S.btn} accessibilityRole="button" onPress={() => { if (at + 1 < lines.length) goRole(at + 1); else { hush(); onDone(); } }}><Text style={S.btnT}>{at + 1 < lines.length ? t.cont : last ?? t.toQs}</Text></Pressable>}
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
