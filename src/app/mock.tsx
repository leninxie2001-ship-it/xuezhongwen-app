import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cut, hasPic, Pic } from '../components/Pic';
import { Course, levelTitle } from '../lib/data';
import { Answer, Exam, examOf, isListening, isRight, isSpoken, lengthOf, Line, maxOf, MOCK_TEXT, mockId, MockOpt, MockQ, openOk, passOf, playMock, quiet, Rates, score, sectionOf, sectionsOf } from '../lib/mock';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

const ABC = 'ABCDEFGHIJKLMNO';
const ICON = { L: '🎧', R: '📖', W: '✍️', T: '🔁', S: '🗣️' };
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
type Result = { gain: number; words: number; late: boolean };

export default function MockScreen() {
  const p = useLocalSearchParams<{ c: Course; lv: string }>();
  const c = p.c ?? 'zh', lv = Number(p.lv) || 1;
  const exam = examOf(c, lv);
  return exam ? <Mock c={c} lv={lv} exam={exam} /> : null;
}

function Mock({ c, lv, exam }: { c: Course; lv: number; exam: Exam }) {
  const { lang, set, addXP, missed } = useStore();
  const x = MOCK_TEXT[lang], L = lang === 'es' ? 1 : 0, name0 = levelTitle(c, lv), qs = exam.qs;
  const max = maxOf(exam), goal = passOf(exam), sections = sectionsOf(exam);
  const [phase, setPhase] = useState<'intro' | 'run' | 'half' | 'end'>('intro');
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<Answer[]>(() => qs.map(() => null));
  const [playing, setPlaying] = useState(false);
  const [asking, setAsking] = useState(false); // "leave the exam?"
  const [until, setUntil] = useState(0); // end of the open part, as a timestamp
  const [now, setNow] = useState(0);
  const [rates, setRates] = useState<Rates>({});
  const [res, setRes] = useState<Result | null>(null);
  const [all, setAll] = useState(false);
  const shown = useRef<Line[] | null>(null);
  const record = useRef(''); // the recording that is on
  const soon = useRef<ReturnType<typeof setTimeout>>(undefined);
  const scroll = useRef<ScrollViewInstance>(null);
  const q = qs[i], listening = isListening(q);
  const at = sections.findIndex((y) => y.k === sectionOf(q)), sect = sections[at], after = sections[at + 1];
  const from = qs.findIndex((y) => sectionOf(y) === sect.k), last = from + sect.n - 1;
  const busy = phase === 'run' || phase === 'half';

  const play = (times: number) => { setPlaying(true); playMock(q, c, times, () => setPlaying(false)); };
  useEffect(() => {
    // Questions about the same long text keep their place, so that the learner need not scroll past it again.
    const text = phase === 'run' ? q.lines : null;
    if (!text || text !== shown.current) scroll.current?.scrollTo({ y: 0, animated: false });
    shown.current = text;
    // Outside Chinese, the questions about one recording are on the screen, so it plays on from one to the next.
    const id = phase !== 'run' || !listening ? '' : c === 'zh' ? String(i) : q.lines.map((l) => l.s).join();
    if (id === record.current) return;
    record.current = id;
    clearTimeout(soon.current);
    quiet();
    setPlaying(false);
    if (id) soon.current = setTimeout(() => play(exam.plays), 600);
  }, [i, phase]);
  useEffect(() => () => { clearTimeout(soon.current); quiet(); }, []);

  const save = (r: Rates) => {
    const pct = (score(exam, c, ans, r).total / max) * 100, id = mockId(c, lv);
    set((y) => ({ ...y, best: { ...y.best, [id]: Math.max(y.best[id] ?? 0, pct) } }));
  };
  const rate = (k: number, v: number) => { const r = { ...rates, [k]: v }; setRates(r); save(r); };
  const finish = (late: boolean) => {
    const wrong = [...new Set(qs.filter((y, k) => !y.open && !isRight(y, ans[k])).map((y) => y.word).filter(Boolean))];
    wrong.forEach(missed);
    const gain = addXP(5 * qs.filter((y, k) => (y.open ? openOk(y, ans[k], c) : isRight(y, ans[k]))).length);
    save({});
    setRates({});
    setRes({ gain, words: wrong.length, late });
    setAll(false);
    setAsking(false);
    setPhase('end');
  };

  /** Ends the open part. `late` = its time ran out. */
  const endSection = (late: boolean) => { if (after) { setAsking(false); setPhase('half'); } else finish(late); };

  const timed = phase === 'run' && !listening;
  useEffect(() => {
    if (!timed) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [timed]);
  const secs = Math.max(0, Math.ceil((until - now) / 1000));
  useEffect(() => { if (timed && now && secs === 0) endSection(true); }, [timed, now, secs]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (!busy) return false; setAsking(true); return true; });
    return () => sub.remove();
  }, [busy]);

  const clockFor = (min: number) => { const t = Date.now(); setNow(t); setUntil(t + min * 60000); };
  const begin = () => { setAns(qs.map(() => null)); setI(0); setRes(null); setPhase('run'); clockFor(sections[0].min); };
  const beginNext = () => { clockFor(after.min); setI(last + 1); setPhase('run'); };
  const answer = (a: Answer) => setAns(ans.map((y, n) => (n === i ? a : y)));
  const head = <Stack.Screen options={{ gestureEnabled: !busy }} />;

  if (phase === 'intro') return (
    <SafeAreaView style={S.screen}>{head}
      <ScrollView contentContainerStyle={S.pad}>
        <Quit label={x.quit} onPress={() => router.back()} />
        <Text style={S.h2}>{x.title(name0)}</Text>
        <Text style={S.sub}>{x.intro}</Text>
        {sections.map(({ k, n, min }) => (
          <View key={k} style={[S.panel, st.sect]}>
            <Text style={{ fontSize: 34 }}>{ICON[k]}</Text>
            <View style={{ flex: 1 }}><Text style={st.bold}>{x.sect[k]}</Text><Text style={[S.sub, { marginBottom: 0 }]}>{x.sectS(k, n, min, exam.plays)}</Text></View>
          </View>
        ))}
        <View style={[S.note, { marginTop: 0, marginBottom: 16, gap: 8 }]}><Text style={S.noteT}>{x.note(goal, max)}</Text>{qs.some((y) => y.open) && <Text style={S.noteT}>{x.self}</Text>}<Text style={S.noteT}>{x.own}</Text></View>
        <Btn label={x.start} onPress={begin} />
      </ScrollView>
    </SafeAreaView>
  );

  if (phase === 'end' && res) {
    const got = score(exam, c, ans, rates), pass = got.total >= goal;
    const unrated = qs.some((y, k) => y.open && openOk(y, ans[k], c) && rates[k] == null);
    const rows = qs.map((y, k) => ({ y, k })).filter(({ y, k }) => all || y.open || !isRight(y, ans[k]));
    return (
      <SafeAreaView style={S.screen}>{head}
        <ScrollView ref={scroll} contentContainerStyle={S.pad}>
          <Text style={[S.sub, { textAlign: 'center', marginBottom: 0, marginTop: 8 }]}>{res.late ? `${x.up} · ` : ''}{x.title(name0)}</Text>
          <Text style={[st.total, pass && { color: C.jade }]}>{got.total}<Text style={st.of}>/{max}</Text></Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {got.parts.map(({ k, pts }) => <View key={k} style={st.stat}><Text style={st.statB}>{pts}/100</Text><Text style={st.statL}>{x.sect[k]}</Text></View>)}
          </View>
          <View style={pass ? S.tip : [S.note, { marginBottom: 12 }]}>
            <Text style={pass ? S.tipT : S.noteT}>{pass ? x.pass : unrated ? x.rateAll : x.fail(goal)}</Text>
            <Text style={pass ? S.tipT : S.noteT}>{x.xp(res.gain)}{res.words ? ` · ${x.saved(res.words)}` : ''}</Text>
          </View>
          <View style={[S.row, { marginTop: 0 }]}>
            <Btn ghost flex label={x.again} onPress={begin} />
            <Btn flex label={x.home} onPress={() => router.back()} />
          </View>
          <Text style={[S.h2, { fontSize: 22, marginTop: 24 }]}>{x.answers}</Text>
          <View style={[S.row, { marginTop: 4, marginBottom: 14 }]}>
            {[false, true].map((v) => (
              <Pressable key={String(v)} accessibilityRole="button" accessibilityState={{ selected: all === v }} onPress={() => setAll(v)} style={[st.tab, all === v && { backgroundColor: C.red, borderColor: C.redd }]}>
                <Text style={[st.bold, all === v && { color: '#fff' }]}>{v ? x.all : x.wrongOnly}</Text>
              </Pressable>
            ))}
          </View>
          {!rows.length && <Text style={S.sub}>{x.none}</Text>}
          {rows.map(({ y, k }) => {
            const a = ans[k], good = isRight(y, a);
            return (
              <View key={k} style={S.panel}>
                <View style={st.top}>
                  <Text style={[st.bold, { color: y.open ? C.ink : good ? C.jade : C.bad }]}>{y.open ? '✍️' : good ? '✓' : '✗'} {k + 1}</Text>
                  {isListening(y) && <Pressable accessibilityRole="button" accessibilityLabel={`${x.play} ${k + 1}`} style={st.spk} onPress={() => playMock(y, c, 1, () => {})}><Text>🔊</Text></Pressable>}
                </View>
                {y.lines.map((l, n) => <Hz key={n} l={l} />)}
                {y.q && <Hz l={y.q} star />}
                {y.m ? <Text style={[S.sub, { marginTop: 6, marginBottom: 8 }]}>{y.m[L]}</Text> : <View style={{ height: 8 }} />}
                {y.open && <OpenResult y={y} a={a} ok={openOk(y, a, c)} x={x} rate={rates[k]} onRate={(v) => rate(k, v)} />}
                {!y.open && !good && (
                  <View style={st.told}>
                    <Text style={{ color: C.bad, fontSize: 15 }}>{x.yours}: {a == null ? x.noAns : typeof a === 'string' ? a : `${ABC[a]} ${y.opts[a].s ?? ''}`}</Text>
                    {typeof a === 'number' && y.opts[a].pic && <Pic e={y.opts[a].pic} size={36} />}
                  </View>
                )}
                {!y.open && (
                  <View style={st.told}>
                    <Text style={{ color: C.jade, fontSize: 15, fontWeight: '700' }}>{x.right}: {y.typed ? y.typed.join(' / ') : `${y.part === 'W2' ? '' : `${ABC[y.ok]} `}${y.opts[y.ok].s ?? ''}`}</Text>
                    {y.opts[y.ok]?.pic && <Pic e={y.opts[y.ok].pic!} size={36} />}
                  </View>
                )}
                <View style={S.note}><Text style={[S.noteT, { color: C.ink }]}>{y.why[L]}</Text></View>
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const leave = asking && (
    <View style={st.ask}>
      <Text style={[st.bold, { marginBottom: 12 }]}>{x.quitQ}</Text>
      <View style={[S.row, { marginTop: 0 }]}>
        <Btn ghost flex label={x.quit} onPress={() => router.back()} />
        <Btn flex label={x.stay} onPress={() => setAsking(false)} />
      </View>
    </View>
  );

  if (phase === 'half') return (
    <SafeAreaView style={S.screen}>{head}
      <View style={[S.pad, { flex: 1 }]}>
        <Quit label={x.quit} onPress={() => setAsking(true)} />
        <Text style={{ fontSize: 64, textAlign: 'center', marginVertical: 20 }}>{ICON[after.k]}</Text>
        <Text style={S.h2}>{x.half}</Text>
        <Text style={S.sub}>{x.sect[after.k]}: {x.sectS(after.k, after.n, after.min, exam.plays)}</Text>
        <Btn label={x.startS[after.k]} onPress={beginNext} />
      </View>
      {leave}
    </SafeAreaView>
  );

  const empty = (a: Answer, k: number) => a == null && k >= from && k <= last;
  const open = ans.findIndex(empty), missing = ans.filter(empty).length;
  const pics = q.opts.length > 0 && q.opts.every((o) => o.pic || (q.part[0] === 'W' && !o.p)); // pictures and single characters go in a grid
  return (
    <SafeAreaView style={S.screen}>{head}
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <View style={st.top}>
          <Quit label={x.quit} onPress={() => setAsking(true)} />
          <Text style={st.bold}>{i + 1}/{qs.length}</Text>
          <Text style={[st.bold, { minWidth: 60, textAlign: 'right' }, !listening && secs < 120 && { color: C.bad }]}>{listening ? '🎧' : clock(secs)}</Text>
        </View>
        <View style={S.bar}><View style={[S.barFill, { width: `${((i + 1) / qs.length) * 100}%` }]} /></View>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={S.pad} keyboardShouldPersistTaps="handled">
        <Text style={[S.sub, { fontWeight: '700' }]}>{x.parts[q.part]}</Text>
        {listening ? (
          <Pressable accessibilityRole="button" disabled={playing} onPress={() => { clearTimeout(soon.current); play(1); }} style={[st.audio, playing && { borderColor: C.red }]}>
            <Text style={{ fontSize: 40 }}>🔊</Text><Text style={st.bold}>{playing ? x.playing : x.play}</Text>
          </Pressable>
        ) : q.shape ? <Shape word={q.shape} p={q.lines[0].p!} /> : (
          <View style={[S.panel, { padding: 18 }]}>{q.lines.map((l, n) => <Hz key={n} l={l} big />)}{q.q && <Hz l={q.q} big star />}</View>
        )}
        {listening && c !== 'zh' && q.q && <View style={[S.panel, { padding: 18 }]}><Hz l={q.q} big /></View>}
        {q.typed && (
          <TextInput key={i} value={typeof ans[i] === 'string' ? ans[i] : ''} onChangeText={(v) => answer(v.trim() ? v : null)} placeholder={x.type} placeholderTextColor={C.mute}
            accessibilityLabel={x.type} autoCapitalize="none" autoCorrect={false} spellCheck={false} style={[st.input, { fontSize: 20 }]} />
        )}
        {q.open && (isSpoken(q) ? (
          <>
            <Text style={S.sub}>{x.aloud}</Text>
            <Btn ghost={ans[i] != null} label={ans[i] != null ? x.saidOk : x.said} onPress={() => answer(ans[i] != null ? null : '✓')} />
          </>
        ) : (
          <>
            {q.open.need && <Text style={[st.bold, { marginBottom: 8 }]}>{x.use(q.open.need)}</Text>}
            <TextInput key={i} multiline value={typeof ans[i] === 'string' ? ans[i] : ''} onChangeText={(v) => answer(v || null)} placeholder={x.text} placeholderTextColor={C.mute}
              accessibilityLabel={x.text} style={[st.input, st.long, q.open.min > 30 && { minHeight: 220 }]} />
            <Text style={S.sub}>{x.len(lengthOf(String(ans[i] ?? ''), c), q.open.min)}</Text>
          </>
        ))}
        {q.part === 'W2' && (
          <>
            <TextInput key={i} value={typeof ans[i] === 'string' ? ans[i] : ''} onChangeText={(v) => answer(v.trim() || null)} placeholder={x.write} placeholderTextColor={C.mute}
              accessibilityLabel={x.write} autoCapitalize="none" autoCorrect={false} style={st.input} />
            <Text style={[S.sub, { marginBottom: 8 }]}>{x.noKeys}</Text>
          </>
        )}
        <View style={pics ? st.grid : { gap: 10 }}>
          {q.opts.map((o, k) => {
            const mine = q.part === 'W2' ? o.s! : k, on = ans[i] === mine;
            return (
              <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={q.part === 'W2' ? o.s! : `${ABC[k]} ${name(o)}`}
                onPress={() => answer(mine)} style={[st.opt, pics && st.pic, on && st.on]}>
                {q.part !== 'W2' && <Text style={[st.abc, on && { color: C.red }]}>{ABC[k]}</Text>}
                {o.pic ? <Pic e={o.pic} size={74} /> : pics ? <Text style={{ fontSize: 36, color: C.ink }}>{o.s}</Text> : <View style={{ flex: 1 }}><Hz l={{ s: o.s!, p: o.p }} long={q.opts.some((y) => (y.s?.length ?? 0) > 60)} /></View>}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={st.foot}>
        {i === last && !listening && missing > 0 && (
          <View style={[st.top, { marginBottom: 8 }]}>
            <Text style={{ color: C.bad, fontSize: 15, flex: 1 }}>{x.left(missing)}</Text>
            {open !== i && <Pressable accessibilityRole="button" style={st.link} onPress={() => setI(open)}><Text style={{ color: C.red, fontWeight: '800' }}>{x.go1}</Text></Pressable>}
          </View>
        )}
        <View style={[S.row, { marginTop: 0 }]}>
          {i > from && <Btn ghost label={x.back} onPress={() => setI(i - 1)} />}
          <Btn flex label={i < last || listening ? x.next : after ? x.endS : x.end} onPress={() => (i < last ? setI(i + 1) : endSection(false))} />
        </View>
      </View>
      {leave}
    </SafeAreaView>
  );
}

const name = (o: MockOpt) => o.pic?.replace(/:|-/g, ' ').trim() ?? o.s ?? '';
function Hz({ l, big, star, long = l.s.length > 60 }: { l: Line; big?: boolean; star?: boolean; long?: boolean }) {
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
/** An open answer next to the example, with the learner's own rating. */
function OpenResult({ y, a, ok, x, rate, onRate }: { y: MockQ; a: Answer; ok: boolean; x: (typeof MOCK_TEXT)['en']; rate?: number; onRate: (v: number) => void }) {
  return (
    <View style={{ gap: 8 }}>
      {!isSpoken(y) && <Text style={{ color: C.ink, fontSize: 16, lineHeight: 24 }}><Text style={{ fontWeight: '700' }}>{x.yours}: </Text>{a ?? x.noAns}</Text>}
      <Text style={{ color: C.jade, fontSize: 16, lineHeight: 24 }}><Text style={{ fontWeight: '700' }}>{x.sample}: </Text>{y.open!.sample}</Text>
      {!ok ? <Text style={{ color: C.bad, fontSize: 15 }}>{a == null ? x.noAns : x.short}</Text> : (
        <>
          <Text style={st.bold}>{x.rateT}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {x.rate.map((r, n) => (
              <Pressable key={r} accessibilityRole="radio" accessibilityState={{ checked: rate === n / 2 }} onPress={() => onRate(n / 2)} style={[st.tab, rate === n / 2 && { backgroundColor: C.jade, borderColor: C.jade }]}>
                <Text style={{ fontWeight: '700', fontSize: 14, textAlign: 'center', color: rate === n / 2 ? '#fff' : C.ink }}>{r}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </View>
  );
}
function Btn({ label, onPress, ghost, flex }: { label: string; onPress: () => void; ghost?: boolean; flex?: boolean }) {
  return <Pressable accessibilityRole="button" style={[S.btn, ghost && S.ghost, flex && { flex: 1 }]} onPress={onPress}><Text style={[ghost ? S.ghostT : S.btnT, { textAlign: 'center' }]}>{label}</Text></Pressable>;
}
function Quit({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" style={st.link} onPress={onPress}><Text style={{ color: C.mute, fontWeight: '700', fontSize: 15 }}>✕ {label}</Text></Pressable>;
}

const st = StyleSheet.create({
  bold: { fontWeight: '800', fontSize: 16, color: C.ink },
  sect: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
  foot: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, borderTopWidth: 1, borderTopColor: C.line },
  ask: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.card, borderTopWidth: 2, borderTopColor: C.line, padding: 16, paddingBottom: 28 },
  total: { fontSize: 72, fontWeight: '900', color: C.red, textAlign: 'center' },
  of: { fontSize: 28, color: C.mute },
  stat: { flexGrow: 1, flexBasis: '28%', borderWidth: 2, borderColor: C.line, borderRadius: 14, padding: 12, alignItems: 'center' },
  statB: { fontSize: 22, fontWeight: '900', color: C.ink },
  statL: { fontSize: 13, color: C.mute, textAlign: 'center' },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.line, borderRadius: 12 },
  spk: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: C.soft, borderRadius: 12 },
});
