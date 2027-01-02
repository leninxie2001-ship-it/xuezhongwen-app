import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, GestureResponderEvent, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';
import type { Word } from '../lib/data';
import { meaning, say } from '../lib/quiz';
import { useStore } from '../lib/store';
import { hanOf, isStroke, lengthOf, loadStrokes, Pt, Strokes } from '../lib/strokes';
import { STUDY } from '../lib/studyText';
import { C, S } from '../lib/theme';
import { useWide } from '../lib/wide';

type Mode = 'watch' | 'trace' | 'memory';
const SPEED = 1.1; // units of the character per ms
const REST = 260; // ms between two strokes
const lineOf = (p: Pt[]) => `M${p.map((q) => q.join(' ')).join('L')}`;

/** The strokes of a word: watch them in order, trace them, then write from memory. */
export function WriteSheet({ w, onClose }: { w: Word; onClose: () => void }) {
  const { lang } = useStore();
  const { wide } = useWide();
  const win = useWindowDimensions();
  const x = STUDY[lang];
  const chars = useMemo(() => hanOf(w.h), [w]);
  const [at, setAt] = useState(0);
  const [data, setData] = useState<Strokes | null>(null);
  const [bad, setBad] = useState(false);
  const [go, setGo] = useState(0); // starts again
  const [mode, setMode] = useState<Mode>('watch');
  const [end, setEnd] = useState<number | null>(null); // slips, when the character is written
  const size = Math.min(320, win.width - 64, win.height - 380);

  useEffect(() => {
    let on = true;
    setData(null); setBad(false);
    loadStrokes(chars[at]).then((v) => { if (on) setData(v); }).catch(() => { if (on) setBad(true); });
    return () => { on = false; };
  }, [at, go, chars]);
  const pick = (m: Mode) => { setMode(m); setEnd(null); setGo(go + 1); };
  const goTo = (k: number) => { setAt(k); setMode('watch'); setEnd(null); };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={st.shade}>
        <View style={[st.sheet, wide && { margin: 'auto', width: 440, borderRadius: 24 }]} testID="write">
          <ScrollView contentContainerStyle={{ padding: 20, alignItems: 'center' }} scrollEnabled={mode === 'watch' || end != null}>
            <View style={st.head}>
              <View style={{ flex: 1 }}><Text style={st.word}>{w.h}  <Text style={{ color: C.red, fontSize: 18 }}>{w.p}</Text></Text><Text style={{ color: C.mute, fontSize: 15 }}>{meaning(w, lang)}</Text></View>
              <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel={x.close}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
            </View>
            {chars.length > 1 && (
              <View style={st.tabs}>
                {chars.map((ch, k) => <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: k === at }} onPress={() => goTo(k)} style={[st.char, k === at && st.on]}><Text style={{ fontSize: 24, color: C.ink, fontWeight: '700' }}>{ch}</Text></Pressable>)}
              </View>
            )}
            <View style={[st.board, { width: size, height: size }]}>
              {bad ? <Text style={st.bad}>{x.noStrokes}</Text> : !data ? <ActivityIndicator color={C.red} />
                : mode === 'watch' ? <Show key={`${at}-${go}`} data={data} size={size} /> : <Draw key={`${at}-${go}-${mode}`} data={data} size={size} ghost={mode === 'trace'} onEnd={(n) => { setEnd(n); say(w.h, 'zh'); }} />}
            </View>
            {bad ? <Pressable style={[S.btn, { alignSelf: 'stretch', marginTop: 12 }]} accessibilityRole="button" onPress={() => setGo(go + 1)}><Text style={S.btnT}>{x.retry}</Text></Pressable> : (<>
              <Text style={[st.note, end != null && { color: C.jade }]} accessibilityLiveRegion="polite" testID="wrote">{end != null ? (end ? x.wrote(end) : x.wroteOk) : data ? x.strokes(data.strokes.length) : ' '}</Text>
              <View style={st.tabs}>
                {(['watch', 'trace', 'memory'] as const).map((m) => (
                  <Pressable key={m} testID={`mode-${m}`} accessibilityRole="button" accessibilityState={{ selected: m === mode }} onPress={() => pick(m)} style={[st.mode, m === mode && st.on]}><Text style={{ fontWeight: '800', color: C.ink, textAlign: 'center' }}>{x[m]}</Text></Pressable>
                ))}
              </View>
              {end != null && at + 1 < chars.length && <Pressable style={[S.btn, { alignSelf: 'stretch', marginTop: 12 }]} accessibilityRole="button" onPress={() => goTo(at + 1)}><Text style={S.btnT}>{x.nextChar}</Text></Pressable>}
            </>)}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** The square with its help lines; what is inside uses the units of the character. */
const Paper = ({ size, children }: { size: number; children: React.ReactNode }) => (
  <Svg width={size} height={size} viewBox="0 0 1024 1024">
    <Path d="M512 0V1024M0 512H1024M0 0L1024 1024M1024 0L0 1024" stroke={C.line} strokeWidth={4} strokeDasharray="24 20" />
    <G transform="translate(0 900) scale(1 -1)">{children}</G>
  </Svg>
);

function Show({ data, size }: { data: Strokes; size: number }) {
  // A wide line along the middle, cut to the outline of the stroke, looks like a brush.
  const plan = useMemo(() => {
    let t = 300;
    return data.medians.map((m) => { const long = lengthOf(m) + 200, from = t, ms = Math.max(260, long / SPEED); t += ms + REST; return { d: lineOf(m), long, from, ms }; });
  }, [data]);
  const last = plan[plan.length - 1], all = last.from + last.ms;
  const [t, setT] = useState(0);
  useEffect(() => {
    let id = 0, off = false;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((less) => {
      if (off) return;
      if (less) { setT(all); return; }
      const start = Date.now();
      const tick = () => { const now = Date.now() - start; setT(now); if (now < all) id = requestAnimationFrame(tick); };
      tick();
    });
    return () => { off = true; cancelAnimationFrame(id); };
  }, [all]);
  return (
    <Paper size={size}>
      <Defs>{data.strokes.map((d, i) => <ClipPath key={i} id={`cut${i}`}><Path d={d} /></ClipPath>)}</Defs>
      {data.strokes.map((d, i) => <Path key={i} d={d} fill={C.line} />)}
      {plan.map((p, i) => {
        const k = Math.min(1, Math.max(0, (t - p.from) / p.ms));
        if (k <= 0) return null;
        if (k >= 1) return <Path key={`f${i}`} d={data.strokes[i]} fill={C.ink} />;
        return <G key={`a${i}`} clipPath={`url(#cut${i})`}><Path d={p.d} fill="none" stroke={C.red} strokeWidth={200} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${p.long} ${p.long}`} strokeDashoffset={p.long * (1 - k)} /></G>;
      })}
    </Paper>
  );
}

function Draw({ data, size, ghost, onEnd }: { data: Strokes; size: number; ghost: boolean; onEnd: (slips: number) => void }) {
  const { lang } = useStore();
  const x = STUDY[lang];
  const [n, setN] = useState(0); // strokes written
  const [miss, setMiss] = useState(0); // in a row, at this stroke
  const slips = useRef(0);
  const pts = useRef<Pt[]>([]);
  const [live, setLive] = useState('');
  const done = n >= data.strokes.length;

  const where = (e: GestureResponderEvent): Pt => [(e.nativeEvent.locationX / size) * 1024, 900 - (e.nativeEvent.locationY / size) * 1024];
  const move = (e: GestureResponderEvent) => { pts.current.push(where(e)); setLive(lineOf(pts.current)); };
  const up = () => {
    const mine = pts.current;
    pts.current = []; setLive('');
    if (mine.length < 2) return;
    if (!isStroke(mine, data.medians[n])) { if (!miss) slips.current++; setMiss(miss + 1); return; }
    setMiss(0); setN(n + 1);
    if (n + 1 === data.strokes.length) onEnd(slips.current);
  };
  return (
    <View testID="pad" style={[{ width: size, height: size }, touch]} onStartShouldSetResponder={() => !done} onMoveShouldSetResponder={() => !done} onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => { pts.current = []; move(e); }} onResponderMove={move} onResponderRelease={up} onResponderTerminate={() => { pts.current = []; setLive(''); }}>
      <View pointerEvents="none">
        <Paper size={size}>
          {ghost && data.strokes.map((d, i) => <Path key={i} d={d} fill={C.line} />)}
          {data.strokes.slice(0, n).map((d, i) => <Path key={`d${i}`} d={d} fill={done ? C.jade : C.ink} />)}
          {!done && miss > 0 && <Hint m={data.medians[n]} />}
          {!!live && <Path d={live} fill="none" stroke={C.red} strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" />}
        </Paper>
        {!done && <Text style={st.count}>{miss ? x.missed : x.at(n + 1, data.strokes.length)}</Text>}
      </View>
    </View>
  );
}
/** The middle of the stroke, with a dot where it starts. */
const Hint = ({ m }: { m: Pt[] }) => <><Path d={lineOf(m)} fill="none" stroke={C.gold} strokeWidth={36} strokeLinecap="round" strokeLinejoin="round" /><Path d={`M${m[0].join(' ')}h1`} stroke={C.red} strokeWidth={70} strokeLinecap="round" /></>;

const touch = Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'crosshair', userSelect: 'none' } as unknown as ViewStyle) : {};
const st = StyleSheet.create({
  shade: { flex: 1, backgroundColor: 'rgba(43,23,10,.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '100%' },
  head: { flexDirection: 'row', alignItems: 'flex-start', alignSelf: 'stretch', marginBottom: 12 },
  word: { fontSize: 28, fontWeight: '900', color: C.ink },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  char: { width: 48, height: 48, borderRadius: 12, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  mode: { minHeight: 48, flex: 1, borderRadius: 12, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  on: { borderColor: C.red, backgroundColor: C.soft },
  board: { borderRadius: 16, outlineWidth: 2, outlineColor: C.line, outlineStyle: 'solid', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  bad: { color: C.mute, fontSize: 16, textAlign: 'center', padding: 24 },
  note: { color: C.mute, fontSize: 16, fontWeight: '700', marginVertical: 12 },
  count: { position: 'absolute', left: 10, right: 10, bottom: 6, textAlign: 'center', color: C.mute, fontSize: 14, fontWeight: '700' },
});
