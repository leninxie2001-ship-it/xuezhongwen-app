import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bear } from '../components/Bear';
import { Icon } from '../components/Icon';
import { LevelCard } from '../components/Level';
import { Quiz } from '../components/Quiz';
import { SayIt } from '../components/SayIt';
import { goBack } from '../lib/back';
import { DAILY, hasStory, Kind, kindOf, KINDS, readingOf, sayable, saysToday, storyToday, wordsToday } from '../lib/daily';
import { Course, levelsOf } from '../lib/data';
import { exMeaning, hush, makeItems, reviewTypes, say } from '../lib/quiz';
import { stepOf } from '../lib/srs';
import { today, useStore } from '../lib/store';
import { show, Talk, title, tx } from '../lib/teach';
import { C, S } from '../lib/theme';

/** The task of the day: words, sentences or a story. */
export default function Daily() {
  const { ready } = useStore();
  return ready ? <Task /> : null;
}

const ICON = { words: 'review', say: 'speak', story: 'story' } as const;

function Task() {
  const p = useLocalSearchParams<{ lv?: string }>();
  const { s, lang, t, finishTask } = useStore();
  const c = s.learn, all = levelsOf(c), want = Number(p.lv) || s.levels[c], lv = all.includes(want) ? want : 1;
  const x = DAILY[lang], best = kindOf(c, lv);
  const [kind, setKind] = useState<Kind>(best);
  const [phase, setPhase] = useState<'intro' | 'run' | 'end'>('intro');
  const gain = useRef(0);
  useEffect(() => hush, []);
  const done = () => { hush(); gain.current += finishTask(kind); setPhase('end'); };
  const win = (n: number) => { gain.current += n; };
  const lesson = s.last === today();

  if (phase === 'end') return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={[S.pad, { alignItems: 'center' }]}>
        <Bear size={130} mood="party" />
        <Text style={[S.h2, { textAlign: 'center' }]}>{lesson ? x.allDone : x.done}</Text>
        <Text style={S.sub}>+{gain.current} XP</Text>
        <LevelCard gain={gain.current} week />
        <Pressable style={[S.btn, { alignSelf: 'stretch' }]} accessibilityRole="button" onPress={() => goBack()}><Text style={S.btnT}>{lesson ? x.finish : x.lessonNext}</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
  if (phase === 'run') return (
    <SafeAreaView style={S.screen}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      {kind === 'words' ? <Words onGain={win} onDone={done} onQuit={() => setPhase('intro')} />
        : <Say kind={kind} lv={lv} onGain={win} onDone={done} onQuit={() => { hush(); setPhase('intro'); }} onWords={() => { hush(); setKind('words'); }} />}
    </SafeAreaView>
  );
  return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={S.pad}>
        <Close onPress={() => goBack()} label={t.goBack} />
        <Text style={S.h2}>{x.title}</Text>
        <Text style={S.sub}>{x.for}</Text>
        {KINDS.filter((k) => k !== 'story' || hasStory(c)).map((k) => (
          <Pressable key={k} testID={`kind-${k}`} style={[st.kind, kind === k && st.on]} accessibilityRole="radio" accessibilityState={{ checked: kind === k }} onPress={() => setKind(k)}>
            <Icon name={ICON[k]} size={44} /><Text style={{ flex: 1, fontSize: 18, fontWeight: '800', color: C.ink }}>{x.kinds[k]}</Text>{kind === k && <Text style={{ color: C.red, fontSize: 20, fontWeight: '900' }}>✓</Text>}
          </Pressable>
        ))}
      </ScrollView>
      <View style={S.foot}><Pressable testID="start" style={S.btn} accessibilityRole="button" onPress={() => setPhase('run')}><Text style={S.btnT}>{x.other}</Text></Pressable></View>
    </SafeAreaView>
  );
}

const Close = ({ onPress, label }: { onPress: () => void; label: string }) => <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button" accessibilityLabel={label} style={{ width: 32 }}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>;

type Run = { onGain: (n: number) => void; onDone: () => void; onQuit: () => void };

function Words({ onGain, onDone, onQuit }: Run) {
  const { s, lang, learned, addXP, known, missed } = useStore();
  const items = useMemo(() => makeItems(wordsToday(s.cards, s.learn, learned()), (w) => reviewTypes(w.c, stepOf(s.cards[w.key] ?? 0) >= 3), lang), []);
  return <Quiz kept items={items} onQuit={onQuit} onDone={onDone} onAnswer={(it, good) => {
    if (good) { onGain(addXP(5)); known(it.w.key); return false; }
    missed(it.w.key);
    return true;
  }} />;
}

/** Sentences one after another: listen, say, see what was right. A story is heard whole before and told freely at the end. */
function Say({ kind, lv, onGain, onDone, onQuit, onWords }: Run & { kind: Kind; lv: number; onWords: () => void }) {
  const { s, lang, t, learned, addXP } = useStore();
  const c = s.learn, x = DAILY[lang];
  const talk = useMemo(() => (kind === 'story' ? storyToday(c, lv, s.best) : undefined), []);
  const list = useMemo(() => (talk ? talk.lines.map((l) => ({ text: show(c, l.s), py: readingOf(c, l), mean: tx(l.m, lang), can: sayable(c, l) }))
    : saysToday(c, lv, learned()).map((w) => ({ text: w.ex, py: undefined, mean: exMeaning(w, lang), can: true }))), []);
  const [i, setI] = useState(talk ? -1 : 0); // -1: the whole story; list.length: telling it
  const [tried, setTried] = useState(false);
  const row = list[i];
  const next = () => { hush(); setTried(false); if (i + 1 < list.length + (talk ? 1 : 0)) setI(i + 1); else onDone(); };
  const spoke = () => { if (!tried) { setTried(true); onGain(addXP(5)); } };
  const go = !row || tried || !row.can;

  return (<>
    <ScrollView key={i} contentContainerStyle={[S.pad, { flexGrow: 1 }]}>
      <View style={st.head}>
        <Close onPress={onQuit} label={t.goBack} />
        <View style={[S.bar, { flex: 1 }]}><View style={[S.barFill, { width: `${(Math.max(0, i) / (list.length + (talk ? 1 : 0))) * 100}%` }]} /></View>
      </View>
      {talk && !row ? <Story c={c} talk={talk} tell={i >= 0} /> : row && (<>
        <Text style={[S.sub, { textAlign: 'center' }]}>{x.line(i + 1, list.length)}</Text>
        <View style={{ flexGrow: 1, justifyContent: 'center' }}>
          {row.can ? <SayIt c={c} text={row.text} pinyin={row.py} sub={row.mean} size={row.text.length > (c === 'zh' ? 16 : 50) ? 24 : 32} onTry={spoke} />
            : (<View style={{ alignItems: 'center', gap: 12 }}>
              <Text style={{ fontSize: 24, fontWeight: '800', color: C.ink, textAlign: 'center' }}>{row.text}</Text><Text style={[S.sub, { textAlign: 'center' }]}>{row.mean}</Text>
              <Pressable style={st.listen} accessibilityRole="button" onPress={() => say(row.text, c)}><Text style={{ fontWeight: '700', color: C.ink }}>🔊 {t.listen}</Text></Pressable>
              <Text style={S.sub}>{x.long}</Text>
            </View>)}
        </View>
      </>)}
    </ScrollView>
    <View style={S.foot}>
      {go ? <Pressable testID="next" style={S.btn} accessibilityRole="button" onPress={next}><Text style={S.btnT}>{i < 0 ? x.toSay : !row ? x.told : i + 1 < list.length || talk ? x.next : x.finish}</Text></Pressable>
        : <Pressable testID="skip" style={[S.btn, S.ghost]} accessibilityRole="button" onPress={onWords}><Text style={[S.ghostT, { textAlign: 'center' }]}>{x.skip} · {x.kinds.words}</Text></Pressable>}
    </View>
  </>);
}

/** tell: only the meaning is there, and the learner tells the story. */
function Story({ c, talk, tell }: { c: Course; talk: Talk; tell: boolean }) {
  const { lang, t } = useStore();
  const x = DAILY[lang];
  const [at, setAt] = useState(-1), [open, setOpen] = useState(!tell);
  const play = (i: number) => { setAt(i); say(show(c, talk.lines[i].s), c, { onDone: () => (i + 1 < talk.lines.length ? play(i + 1) : setAt(-1)) }); };
  return (<>
    <Text style={S.h2}>{tell ? x.tell : title(talk.title, lang)}</Text>
    <Text style={S.sub}>{tell ? x.tellS : x.listen}</Text>
    <Pressable style={[st.listen, { alignSelf: 'flex-start', marginBottom: 12 }]} accessibilityRole="button" onPress={() => (tell ? setOpen(!open) : play(0))}><Text style={{ fontWeight: '700', color: C.ink }}>{tell ? (open ? x.hide : x.peek) : `🔊 ${t.playAll}`}</Text></Pressable>
    {talk.lines.map((l, i) => (
      <Pressable key={i} style={[st.line, i === at && { borderColor: C.red }]} accessibilityRole="button" onPress={() => { setAt(-1); say(show(c, l.s), c); }} disabled={!open}>
        {open && <Text style={{ fontSize: 19, lineHeight: 27, fontWeight: '700', color: C.ink }}>{show(c, l.s)}</Text>}
        <Text style={{ color: open ? C.mute : C.ink, fontSize: open ? 15 : 17, lineHeight: 23 }}>{tx(l.m, lang)}</Text>
      </Pressable>
    ))}
  </>);
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 16, padding: 14, marginBottom: 12, minHeight: 76 },
  on: { borderColor: C.red, backgroundColor: C.soft },
  listen: { borderWidth: 2, borderColor: C.line, borderRadius: 12, minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  line: { backgroundColor: C.soft, borderWidth: 2, borderColor: 'transparent', borderRadius: 14, padding: 12, marginBottom: 8 },
});
