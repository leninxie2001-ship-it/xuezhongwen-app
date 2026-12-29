import { ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Course } from '../lib/data';
import { hush, say } from '../lib/quiz';
import { isDue } from '../lib/srs';
import { useStore } from '../lib/store';
import { Entry, lookUp, Story, Token, tokens } from '../lib/story';
import { show, title, tx } from '../lib/teach';
import { C, S } from '../lib/theme';
import { useWide } from '../lib/wide';
import { Pic } from './Pic';

const BUBBLE = 270;
type Box = ComponentRef<typeof View>;
/** at = the word on screen, id = sentence and word number, held = opened with a tap, so it stays when the mouse leaves. */
type Open = { id: string; e: Entry; at: { x: number; y: number; w: number; h: number }; held: boolean };

/** A story to read and listen to. Resting the mouse on a word, or tapping it, shows what it means. */
export function StoryText({ c, story, onDone }: { c: Course; story: Story; onDone: () => void }) {
  const { t, lang } = useStore();
  const { wide } = useWide();
  const [py, setPy] = useState(c === 'zh');
  const [tr, setTr] = useState(false);
  const [at, setAt] = useState(-1); // the sentence being played
  const [open, setOpen] = useState<Open | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const root = useRef<Box>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => { hush(); clearTimeout(timer.current); }, []);

  const speak = (i: number, onDone?: () => void) => say(show(c, story.lines[i].s), c, { onDone });
  const playFrom = (i: number) => { setAt(i); speak(i, () => (i + 1 < story.lines.length ? playFrom(i + 1) : setAt(-1))); };
  const stop = () => { hush(); setAt(-1); };

  const inside = useRef(false); // the mouse is on the bubble
  const wait = () => clearTimeout(timer.current);
  // A moment to move the mouse from the word to the buttons. The browser can report the bubble before it reports leaving the word.
  const leave = () => { wait(); timer.current = setTimeout(() => { if (!inside.current) setOpen((o) => (o?.held ? o : null)); }, 250); };
  const over = (on: boolean) => { inside.current = on; if (on) wait(); else leave(); };
  const look = (id: string, k: Token, word: Box | null, held: boolean) => {
    wait(); inside.current = false;
    const e = lookUp(c, story, k, lang, t);
    if (held) { setAt(-1); say(e.form, c); }
    const place = () => root.current?.measureInWindow((rx, ry) => word?.measureInWindow((x, y, w, h) => setOpen((o) => ({ id, e, at: { x: x - rx, y: y - ry, w, h }, held: held || (o?.id === id && o.held) }))));
    // On its way to the buttons of an open bubble the mouse may cross other words.
    if (held || !open) place(); else timer.current = setTimeout(place, 120);
  };

  return (
    <View ref={root} style={{ flex: 1 }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <ScrollView onScroll={() => setOpen(null)} scrollEventThrottle={32}>
        <Pressable style={S.pad} accessible={false} tabIndex={-1} onPress={() => setOpen(null)}>
          <View style={st.top}>
            <Pic e={story.pic} size={64} />
            <View style={{ flex: 1 }}>
              <Text style={S.h2}>{story.title[0]}</Text>
              {story.title.length > 1 && <Text style={{ color: C.mute, fontSize: 16 }}>{title(story.title, lang)}</Text>}
            </View>
          </View>
          <View style={S.note}><Text style={S.noteT}>{wide ? t.tipHover : t.tipTap}</Text></View>
          <View style={st.tools}>
            <Pressable style={[st.chip, st.on]} accessibilityRole="button" onPress={() => { setOpen(null); if (at < 0) playFrom(0); else stop(); }}><Text style={{ fontWeight: '800', color: '#fff' }}>{at < 0 ? `🔊 ${t.playAll}` : `■ ${t.stopAll}`}</Text></Pressable>
            {c === 'zh' && <Toggle label={t.pinyin} on={py} onPress={() => { setOpen(null); setPy(!py); }} />}
            <Toggle label={t.translation} on={tr} onPress={() => { setOpen(null); setTr(!tr); }} />
          </View>
          {story.lines.map((l, i) => (
            <View key={i} style={[st.line, i === at && { backgroundColor: C.soft }]}>
              <View style={{ flex: 1 }}>
                <View style={[st.words, { columnGap: c === 'zh' ? 1 : 2 }]}>
                  {tokens(c, l.s).map((k, j) => <WordView key={j} c={c} k={k} p={py ? lookUp(c, story, k, lang, t).p : undefined} on={open?.id === `${i}-${j}`} look={(v, held) => look(`${i}-${j}`, k, v, held)} leave={leave} />)}
                </View>
                {tr && <Text style={{ color: C.mute, fontSize: 15, marginTop: 4 }}>{tx(l.m, lang)}</Text>}
              </View>
              <Pressable style={st.spk} accessibilityRole="button" accessibilityLabel={t.listen} onPress={() => { setOpen(null); setAt(-1); speak(i); }}><Text style={{ fontSize: 18 }}>🔊</Text></Pressable>
            </View>
          ))}
        </Pressable>
      </ScrollView>
      <View style={S.foot}><Pressable style={S.btn} accessibilityRole="button" onPress={() => { hush(); onDone(); }}><Text style={S.btnT}>{t.toQs}</Text></Pressable></View>
      {open && <Bubble c={c} open={open} size={size} over={over} />}
    </View>
  );
}

function WordView({ c, k, p, on, look, leave }: { c: Course; k: Token; p?: string; on: boolean; look: (v: Box | null, held: boolean) => void; leave: () => void }) {
  const ref = useRef<Box>(null);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      {!!k.pre && <Text style={st.word}>{k.pre}</Text>}
      <Pressable ref={ref} accessibilityRole="button" onPress={() => look(ref.current, true)} onHoverIn={() => look(ref.current, false)} onHoverOut={leave} style={[st.press, on && { backgroundColor: C.gold }]}>
        {p != null && <Text style={st.py}>{p}</Text>}
        <Text style={[st.word, c === 'zh' && { fontSize: 26, lineHeight: 34 }]}>{k.w}</Text>
      </Pressable>
      {!!k.post && <Text style={[st.word, c === 'zh' && { fontSize: 26, lineHeight: 34 }]}>{k.post}</Text>}
    </View>
  );
}

/** Meaning, sound and "add to review", next to the word: under it, or above it in the lower half of the screen. */
function Bubble({ c, open, size, over }: { c: Course; open: Open; size: { w: number; h: number }; over: (on: boolean) => void }) {
  const { s, t, missed } = useStore();
  const { e, at } = open;
  const left = Math.max(8, Math.min(at.x + at.w / 2 - BUBBLE / 2, size.w - BUBBLE - 8));
  const low = at.y + at.h / 2 > size.h / 2;
  const card = e.word && s.cards[e.word.key];
  const saved = card != null && isDue(card);
  return (
    <View testID="bubble" onPointerEnter={() => over(true)} onPointerLeave={() => over(false)} style={[st.bubble, { left }, low ? { bottom: size.h - at.y + 4 } : { top: at.y + at.h + 4 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: C.ink }}>{e.form}</Text>
          {!!e.p && <Text style={{ color: C.red, fontSize: 16 }}>{e.p}</Text>}
        </View>
        <Pressable style={st.spk} accessibilityRole="button" accessibilityLabel={t.listen} onPress={() => say(e.form, c)}><Text style={{ fontSize: 20 }}>🔊</Text></Pressable>
      </View>
      <Text accessibilityLiveRegion="polite" style={{ fontSize: 18, color: C.ink, marginTop: 4 }}>{e.mean}</Text>
      {!!e.base && <Text style={{ fontSize: 14, color: C.mute, marginTop: 4 }}>{t.baseW}: {e.base}</Text>}
      {e.word && (saved ? <Text style={st.saved}>✓ {t.savedW}</Text>
        : <Pressable style={st.save} accessibilityRole="button" onPress={() => missed(e.word!.key)}><Text style={{ fontWeight: '800', color: C.red }}>+ {t.saveW}</Text></Pressable>)}
    </View>
  );
}

const Toggle = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
  <Pressable style={[st.chip, on && { borderColor: C.red, backgroundColor: C.soft }]} accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={onPress}><Text style={{ fontWeight: '700', color: on ? C.red : C.mute }}>{label}</Text></Pressable>
);

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 14 },
  chip: { minHeight: 44, borderWidth: 2, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center' },
  on: { backgroundColor: C.red, borderColor: C.redd },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 8, marginHorizontal: -8 },
  words: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', rowGap: 6 },
  press: { alignItems: 'center', borderRadius: 8, paddingHorizontal: 2 },
  word: { fontSize: 21, lineHeight: 30, fontWeight: '600', color: C.ink },
  py: { fontSize: 13, lineHeight: 17, color: C.red },
  spk: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bubble: { position: 'absolute', width: BUBBLE, backgroundColor: C.card, borderWidth: 2, borderColor: C.red, borderRadius: 16, padding: 12, boxShadow: '0 6px 20px rgba(43,23,10,.18)' },
  save: { minHeight: 44, borderWidth: 2, borderColor: C.line, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  saved: { color: C.jade, fontWeight: '700', marginTop: 10 },
});
