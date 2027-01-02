import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { Course } from '../lib/data';
import { hush, say } from '../lib/quiz';
import { useStore } from '../lib/store';
import { Grammar, show, tx, Tx, wordPinyin } from '../lib/teach';
import { C } from '../lib/theme';
import { seg } from './filmKit';
import { Part } from './teachKit';
import { TEACH_FILMS } from './TeachFilms';

const FPS = 24;
const SIGN = /^[。，？！、：；…“”]+$/;

export const filmOf = (c: Course, g: Grammar): Part[] | undefined => (Object.hasOwn(TEACH_FILMS, `${c}:${g.title[0]}`) ? TEACH_FILMS[`${c}:${g.title[0]}`] : undefined);
/** What a sentence of the film means: it is one of the examples or questions of the grammar point. */
export const filmMeaning = (g: Grammar, s: string): Tx | undefined => [...g.ex, g.order, ...g.fill.map((f) => ({ s: f.s.replace('____', f.opts[0]), m: f.m }))].find((l) => l.s === s)?.m;
/** The words of a sentence, each with the sign that follows it. */
export const filmWords = (s: string) => s.split(' ').reduce<{ w: string; sign: string }[]>((a, x) => { if (SIGN.test(x) && a.length) a[a.length - 1].sign = x; else a.push({ w: x, sign: '' }); return a; }, []);

/** Plays the sentences of a grammar point one after the other, then stands still on the last picture.
 * Each word lights up when the picture shows what it means. Raise `stop` to end the film when something else is read aloud. */
export function TeachFilm({ c, g, parts, stop = 0 }: { c: Course; g: Grammar; parts: Part[]; stop?: number }) {
  const { t, lang } = useStore();
  const [run, setRun] = useState({ i: 0, n: 0, asked: false }); // n: counts up, to start the same part again
  const [ms, setMs] = useState(0);
  const [on, setOn] = useState(true);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const p = parts[run.i];

  useEffect(() => {
    let gone = false;
    const start = (calm: boolean) => {
      if (gone) return;
      if (calm) { // less motion: only the last picture, and the sentence when it was asked for
        setMs(p.ms); setOn(false);
        if (run.asked) say(show(c, p.s), c);
        return;
      }
      const from = Date.now();
      let said = false;
      setMs(0); setOn(true);
      timer.current = setInterval(() => {
        const now = Date.now() - from;
        setMs(Math.min(now, p.ms));
        if (now >= p.say && !said) { said = true; say(show(c, p.s), c); }
        if (now < p.ms) return;
        clearInterval(timer.current);
        if (run.i + 1 < parts.length) setRun({ i: run.i + 1, n: 0, asked: false }); else setOn(false);
      }, 1000 / FPS);
    };
    AccessibilityInfo.isReduceMotionEnabled().then(start, () => start(false));
    return () => { gone = true; clearInterval(timer.current); };
  }, [run]);
  useEffect(() => { if (stop) { clearInterval(timer.current); setMs(p.ms); setOn(false); } }, [stop]);
  useEffect(() => hush, []);

  const play = (i: number) => { hush(); setRun({ i, n: run.n + 1, asked: true }); };
  return (
    <View style={st.box}>
      <FilmFrame c={c} p={p} ms={ms} high={parts.some((x) => show(c, x.s).length > (c === 'zh' ? 9 : 24))} />
      <Text style={st.mean}>{tx(filmMeaning(g, p.s) ?? [''], lang)}</Text>
      <View style={st.bar}>
        {parts.length > 1 && parts.map((x, i) => (
          <Pressable key={x.s} accessibilityRole="button" accessibilityLabel={t.filmPart(i + 1)} accessibilityState={{ selected: i === run.i }} onPress={() => play(i)} style={[st.no, i === run.i && { backgroundColor: C.red, borderColor: C.redd }]}>
            <Text style={[st.noT, i === run.i && { color: '#fff' }]}>{i + 1}</Text>
          </Pressable>
        ))}
        <View style={{ flex: 1 }} />
        <Pressable testID="film-again" accessibilityRole="button" onPress={() => play(on ? run.i : 0)} style={st.again}><Text style={st.againT}>↻ {t.filmAgain}</Text></Pressable>
      </View>
    </View>
  );
}

/** One moment of a film: the picture and the sentence under it. */
export function FilmFrame({ c, p, ms, high }: { c: Course; p: Part; ms: number; /** Room for two lines of words, so that nothing below moves when the sentence changes. */ high: boolean }) {
  const ws = filmWords(p.s), veil = 1 - seg(ms, 0, 260);
  return (<>
    <View style={{ width: '100%', aspectRatio: 1.6, backgroundColor: p.bg }}>
      <Svg width="100%" height="100%" viewBox="0 0 320 200" aria-hidden>
        {p.draw(ms)}
        {veil > 0.01 && <Rect x={0} y={0} width={320} height={200} fill={p.bg} opacity={veil} />}
      </Svg>
    </View>
    <View style={[st.words, high && { minHeight: 122 }]} accessible accessibilityLabel={show(c, p.s)}>
      {ws.map(({ w, sign }, i) => {
        const k = seg(ms, p.at[i], p.at[i] + 200), key = p.key.includes(i), up = k * (1 - seg(ms, p.at[i] + 200, p.at[i] + 520));
        return (
          <View key={i} style={[st.word, key && { backgroundColor: C.gold }, { opacity: 0.22 + 0.78 * k, transform: [{ translateY: -5 * up }, { scale: 1 + 0.1 * up }] }]}>
            {c === 'zh' && <Text style={st.py}>{wordPinyin(w, ws[i].sign ? undefined : ws[i + 1]?.w, i && !ws[i - 1].sign ? ws[i - 1].w : undefined)}</Text>}
            <Text style={[st.w, c !== 'zh' && { fontSize: 20 }]}>{w}{sign}</Text>
          </View>
        );
      })}
    </View>
  </>);
}

const st = StyleSheet.create({
  box: { width: '100%', maxWidth: 440, alignSelf: 'center', marginTop: 6, borderWidth: 2, borderColor: C.line, borderRadius: 18, overflow: 'hidden', marginBottom: 16, backgroundColor: C.card },
  words: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-end', alignContent: 'center', gap: 4, rowGap: 6, paddingHorizontal: 8, paddingTop: 12 },
  word: { alignItems: 'center', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 9 },
  py: { fontSize: 13, color: C.red },
  w: { fontSize: 25, fontWeight: '800', color: C.ink },
  mean: { color: C.mute, fontSize: 15, textAlign: 'center', paddingHorizontal: 14, paddingTop: 6, paddingBottom: 12, minHeight: 40 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 12 },
  no: { width: 44, height: 44, borderRadius: 12, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  noT: { fontWeight: '800', fontSize: 16, color: C.ink },
  again: { minHeight: 44, borderRadius: 12, borderWidth: 2, borderColor: C.line, paddingHorizontal: 14, justifyContent: 'center' },
  againT: { fontWeight: '800', color: C.ink, fontSize: 15 },
});
