import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DRAW_WIN_MIN, checkGuess, clearInk, drawChoices, DrawGame, drawOptions, dropInk, Ink, nextDrawing, Party, PartySeat, PICK_MS, quizPoints, ranking, sendInk, sendPick, sendQuizPoints, sendTry, setGame, size, TRY_MAX, watchInk, wipeInk } from '../lib/party';
import { fit, meaning } from '../lib/quiz';
import { serverNow } from '../lib/room';
import { useBlocked } from '../lib/safety';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { DrawBoard, ERASER, PENS } from './DrawBoard';
import { Podium, RankLine } from './PartyRank';

const NO_INK: Ink = {};
const GRACE = 1000; // lets a guess from the last second arrive

/** One player draws a word, the others write it in the language of the course. The host's phone moves it on. */
export function PartyDraw({ party, game, seat, status, onQuit }: { party: Party; game: DrawGame; seat: PartySeat; status: string; onQuit: () => void }) {
  const { t, lang, addXP } = useStore();
  const { uid, pin } = seat;
  const host = party.host === uid;
  const name = (u: string) => party.players[u]?.name ?? '—';
  const [now, setNow] = useState(serverNow);
  const [box, setBox] = useState({ w: 0, h: 0 }); // the whole screen, smaller while the keyboard is open
  const [area, setArea] = useState({ w: 0, h: 0 }); // the space for the board
  const [drawn, setInk] = useState<Ink>({});
  const ink = useBlocked().has(game.turn) ? NO_INK : drawn;
  const [pen, setPen] = useState(0);
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [helped, setHelped] = useState(''); // the option I tried

  const over = game.i >= game.count;
  const words = useMemo(() => (over ? [] : drawChoices(game)), [game.n, game.i]);
  const pick = party.picks?.[game.n]?.[game.i];
  const word = pick && words[pick.k];
  const opts = useMemo(() => (word ? drawOptions(game, word) : []), [word]);
  const pts = party.pts?.[game.n]?.[game.i] ?? {}, tries = party.tries?.[game.n]?.[game.i] ?? {};
  const mine = game.turn === uid;
  const guessers = Object.keys(party.players).filter((u) => u !== game.turn && party.players[u].here);
  const done = guessers.filter((u) => pts[u] != null).length;
  const limit = pick ? game.sec * 1000 : PICK_MS, start = pick ? pick.at : game.at;
  const left = game.show ? 0 : Math.max(0, Math.min(limit, start + limit - now));
  const got = pts[uid];

  useEffect(() => {
    setInk({}); setPen(0); setText(''); setNote(''); setHelped('');
    return over ? undefined : watchInk(pin, game, setInk);
  }, [game.n, game.i]);
  useEffect(() => { if (game.show) Keyboard.dismiss(); }, [game.show]);

  const next = () => { clearInk(pin); setGame(pin, nextDrawing(party, game)); };
  const tick = () => {
    if (over || game.show) return;
    const at = serverNow();
    setNow(at);
    if (mine && !pick && at > start + PICK_MS) sendPick(pin, game, 0);
    if (!host) return;
    if (!party.players[game.turn] || (!pick && at > start + PICK_MS + 4000)) next(); // whoever draws has left, or is not there
    else if (pick && ((guessers.length > 0 && done === guessers.length) || at > start + limit + GRACE)) setGame(pin, { ...game, show: true });
  };
  const live = useRef(tick);
  live.current = tick;
  useEffect(() => { const id = setInterval(() => live.current(), 200); return () => clearInterval(id); }, []);

  const guess = (x: string) => {
    const g = x.trim();
    if (!g || !word || mine || game.show || got != null) return;
    setText('');
    const c = checkGuess(word, g);
    if (c === 'right') { sendQuizPoints(seat, game, quizPoints(true, start + limit - serverNow(), game.sec)); addXP(5); setNote(''); }
    else if (c === 'wrong') { sendTry(seat, game, g); setNote(t.dwNo); }
    else setNote(c === 'sound' ? t.dwSound : c === 'accent' ? t.dwAccent : c === 'meaning' ? t.dwInZh(game.c) : t.dwScript(game.c)); // not shown to the others: it could give the word away
  };
  const undo = () => { const ids = Object.keys(ink).sort(), line = ids.at(-1)?.slice(0, 4); if (line) dropInk(pin, game, ids.filter((k) => k.startsWith(line))); };

  if (over) {
    const rows = ranking(party, game);
    return <Podium kind="draw" id={`${pin}-${game.n}`} joined={game.order.includes(uid)} counts={game.order.length >= DRAW_WIN_MIN} rows={rows} me={rows.find((r) => r.uid === uid)} host={host} hostName={name(party.host)} status={status} onQuit={onQuit} onBack={() => setGame(pin, null)} />;
  }

  const small = box.h > 0 && box.h < 470; // the keyboard is open
  const side = Math.floor(Math.min(area.w, area.h));
  const help = !!word && !mine && got == null && !game.show && now > start + limit / 2;
  const away = !party.players[game.turn]?.here;
  return (
    <View style={{ flex: 1 }} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <View style={st.head}>
        <Pressable onPress={onQuit} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.gmQuit}><Text style={st.x}>×</Text></Pressable>
        <View style={[S.bar, { flex: 1 }]}><View style={[S.barFill, { width: `${(left / limit) * 100}%` }, left <= 10_000 && { backgroundColor: C.red }]} /></View>
        <Text style={st.bold}>{game.i + 1}/{game.count}</Text>
      </View>

      {!word ? (
        <ScrollView contentContainerStyle={S.pad}>
          {mine ? (<>
            <Text style={S.h2}>{t.dwPick}</Text>
            <Text style={S.sub}>{t.dwRule}</Text>
            {words.map((w, k) => (
              <Pressable key={w.h} testID={`word${k}`} style={st.choice} accessibilityRole="button" onPress={() => sendPick(pin, game, k)}>
                <Text style={[st.hz, { fontSize: fit(w, 34) }]}>{w.h}</Text>
                <View style={{ flex: 1 }}><Text style={st.py}>{w.p}</Text><Text style={{ color: C.ink }}>{meaning(w, lang)}</Text></View>
              </Pressable>
            ))}
          </>) : <Text style={[S.sub, { textAlign: 'center', marginTop: 80 }]}>{t.dwPicking(name(game.turn))}</Text>}
          {!!status && <Text style={st.status}>{status}</Text>}
        </ScrollView>
      ) : (<>
        <View style={st.top}>
          {mine || game.show ? (<>
            {!mine && <Text style={st.status}>{t.dwWord}</Text>}
            <Text testID="drawn" style={[st.word, { fontSize: fit(word, 28) }]}>{word.h}</Text>
            <Text style={{ flexShrink: 1 }} numberOfLines={2}><Text style={st.py}>{word.p}</Text><Text style={{ color: C.ink }}> · {meaning(word, lang)}</Text></Text>
          </>) : <Text style={st.bold} numberOfLines={1}>{t.dwDraws(name(game.turn))}<Text style={{ color: C.mute, fontWeight: '400' }}> · {t.dwChars(size(word), game.c)}</Text></Text>}
        </View>
        <View style={[st.area, { maxHeight: box.w }, game.show && { flex: 1.5 }]} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {side > 0 && (mine && !game.show
            ? <DrawBoard ink={ink} size={side} pen={pen} onPiece={(id, piece) => sendInk(pin, game, id, piece)} />
            : <Pressable onPress={Keyboard.dismiss} accessible={false}><DrawBoard ink={ink} size={side} /></Pressable>)}
        </View>

        {mine && !game.show && (
          <View style={st.tools}>
            {[...PENS, C.card].map((c, k) => (
              <Pressable key={k} testID={`pen${k}`} onPress={() => setPen(k)} accessibilityRole="button" accessibilityState={{ selected: pen === k }} accessibilityLabel={k === ERASER ? t.dwErase : t.dwPens[k]}
                style={[st.pen, pen === k && { borderColor: C.ink }]}>
                <View style={[st.dot, { backgroundColor: c }, k === ERASER && st.eraser]} />
              </Pressable>
            ))}
            <View style={st.edit}>
              <Pressable style={st.tool} accessibilityRole="button" onPress={undo}><Text style={st.bold}>{t.dwUndo}</Text></Pressable>
              <Pressable style={st.tool} accessibilityRole="button" onPress={() => wipeInk(pin, game)}><Text style={st.bold}>{t.dwClear}</Text></Pressable>
            </View>
          </View>
        )}

        {!small && (
          <ScrollView style={st.log} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8 }}>
            {!!status && <Text style={st.status}>{status}</Text>}
            {game.show ? ranking(party, game).map((r) => <RankLine key={r.uid} r={r} mine={r.uid === uid} />) : (<>
              <Text style={{ color: C.mute, marginBottom: 6 }}>{t.dwCount(done, guessers.length)}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {Object.keys(party.players).filter((u) => pts[u] != null || tries[u] != null).map((u) => (
                  <Text key={u} style={[st.try, pts[u] != null && { backgroundColor: C.jadebg, color: C.jade, fontWeight: '800' }]}>{name(u)}: {pts[u] != null ? `+${pts[u]}` : tries[u]}</Text>
                ))}
              </View>
            </>)}
          </ScrollView>
        )}

        <View style={S.foot}>
          {game.show ? (
            host ? <Pressable style={S.btn} accessibilityRole="button" onPress={next}><Text style={S.btnT}>{game.i + 1 >= game.count ? t.gmPodium : t.dwNext}</Text></Pressable>
              : <Text style={st.status}>{t.pkWaitOpp(name(party.host))}</Text>
          ) : (<>
            {host && away && <Pressable style={[S.btn, S.ghost, { marginBottom: 8 }]} accessibilityRole="button" onPress={next}><Text style={S.ghostT}>{t.spSkip}</Text></Pressable>}
            {!mine && got != null && <Text testID="got" style={st.got}>{t.dwGot} +{got}</Text>}
            {!mine && got == null && (<>
              {help && small && !helped && <Pressable style={st.link} accessibilityRole="button" onPress={Keyboard.dismiss}><Text style={{ color: C.red, fontWeight: '700' }}>{t.dwHelp}</Text></Pressable>}
              {help && !small && (<>
                <Text style={{ color: C.mute, marginBottom: 6 }}>{t.dwOpts}</Text>
                <View style={st.opts}>
                  {opts.map((o, k) => (
                    <Pressable key={o.h} testID={`help${k}`} disabled={!!helped} accessibilityRole="button" onPress={() => { setHelped(o.h); guess(o.h); }}
                      style={[st.opt, !!helped && { opacity: 0.5 }, helped === o.h && { borderColor: C.bad, backgroundColor: C.badbg, opacity: 1 }]}><Text style={[st.optT, { fontSize: fit(o, 22) }]}>{o.h}</Text></Pressable>
                  ))}
                </View>
              </>)}
              {!!note && <Text style={[st.note, [t.dwInZh(game.c), t.dwSound, t.dwAccent].includes(note) && { color: C.jade }]} accessibilityLiveRegion="polite">{note}</Text>}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput style={st.input} value={text} maxLength={TRY_MAX} placeholder={t.dwGuess(game.c)} placeholderTextColor={C.mute} accessibilityLabel={t.dwGuess(game.c)} autoCorrect={false} autoCapitalize="none"
                  returnKeyType="send" submitBehavior="submit" onChangeText={setText} onSubmitEditing={() => guess(text)} />
                <Pressable style={[S.btn, !text.trim() && { opacity: 0.4 }]} disabled={!text.trim()} accessibilityRole="button" onPress={() => guess(text)}><Text style={S.btnT}>{t.spSend}</Text></Pressable>
              </View>
            </>)}
          </>)}
        </View>
      </>)}
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 12 },
  x: { fontSize: 30, color: C.mute, width: 32 },
  bold: { fontWeight: '800', color: C.ink },
  status: { color: C.mute, textAlign: 'center', paddingVertical: 4 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 2, borderColor: C.line, borderBottomWidth: 5, borderRadius: 16, padding: 14, marginBottom: 12, minHeight: 80 },
  hz: { fontSize: 34, fontWeight: '900', color: C.ink },
  py: { color: C.red, fontWeight: '600' },
  top: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  word: { fontSize: 28, fontWeight: '900', color: C.ink },
  area: { flex: 4, marginHorizontal: 18, marginVertical: 2, alignItems: 'center', justifyContent: 'center' },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 16, paddingTop: 10, justifyContent: 'center' },
  pen: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  dot: { width: 28, height: 28, borderRadius: 14 },
  eraser: { borderWidth: 2, borderColor: C.mute, borderStyle: 'dashed' },
  edit: { flexDirection: 'row', gap: 6 },
  tool: { minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 2, borderColor: C.line, justifyContent: 'center' },
  log: { flex: 1, minHeight: 60 },
  try: { backgroundColor: C.soft, color: C.ink, borderRadius: 10, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 6 },
  got: { color: C.jade, fontWeight: '800', fontSize: 19, textAlign: 'center', paddingVertical: 12 },
  note: { color: C.bad, fontWeight: '700', marginBottom: 6 },
  link: { minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  opt: { width: '47%', flexGrow: 1, minHeight: 46, borderWidth: 2, borderColor: C.line, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  optT: { fontSize: 20, fontWeight: '800', color: C.ink },
  input: { flex: 1, minWidth: 0, borderWidth: 2, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, fontSize: 18, color: C.ink },
});
