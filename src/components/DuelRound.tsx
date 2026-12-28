import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LIMIT, points, Question, ROUNDS } from '../lib/duel';
import { exMeaning, fit, gapped, label, meaning } from '../lib/quiz';
import { Game, lead, nextQuestion, oppOf, ptsOf, Room, Seat, sendPoints, serverNow, sum, timeUp } from '../lib/room';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

type Props = {
  room: Room; game: Game; qs: Question[]; seat: Seat; online: boolean;
  onAnswer: (key: string, right: boolean) => void;
  /** The last answer has been shown. */
  onDone: () => void;
  onQuit: () => void;
};

/** One live game. Everything shown follows from the room and the server clock, so both phones stay in step. */
export function DuelRound({ room, game, qs, seat, online, onAnswer, onDone, onQuit }: Props) {
  const { t, lang } = useStore();
  const [now, setNow] = useState(serverNow);
  const [picks, setPicks] = useState<Record<number, number>>({}); // question -> option, -1 = time ran out

  const oppId = oppOf(room, seat.uid);
  const opp = oppId ? room.players[oppId] : undefined;
  const mine = ptsOf(room, game.n, seat.uid);
  const theirs = ptsOf(room, game.n, oppId);
  const start = game.at + lead(game.i);
  const waiting = now < start; // countdown, or the previous answer still on screen
  const shown = waiting || game.i >= ROUNDS ? game.i - 1 : game.i;
  const q = qs[shown];
  const pick = picks[shown];
  const answered = pick != null || mine[shown] != null;
  const reveal = answered || shown < game.i;
  const left = waiting ? 0 : Math.max(0, Math.min(LIMIT, start + LIMIT - now));

  const answer = (k: number) => {
    if (waiting || shown !== game.i || answered) return;
    const right = k >= 0 && q.opts[k].h === q.w.h;
    setPicks((p) => ({ ...p, [shown]: k }));
    sendPoints(seat, game, points(right, start + LIMIT - serverNow()));
    onAnswer(q.w.key, right);
  };

  const asked = useRef(0);
  const finished = useRef(false);
  const tick = () => {
    setNow(serverNow());
    if (serverNow() < start) return;
    if (game.i >= ROUNDS) { if (!finished.current) { finished.current = true; onDone(); } return; }
    if (serverNow() >= start + LIMIT) answer(-1);
    const both = mine[game.i] != null && theirs[game.i] != null;
    if ((both || timeUp(game)) && Date.now() - asked.current > 1500) { asked.current = Date.now(); nextQuestion(seat.code, game); }
  };
  const live = useRef(tick);
  live.current = tick;
  useEffect(() => { asked.current = 0; live.current(); }, [game.i, mine[game.i], theirs[game.i]]);
  useEffect(() => { const id = setInterval(() => live.current(), 100); return () => clearInterval(id); }, []);

  const right = q && pick != null && pick >= 0 && q.opts[pick].h === q.w.h;
  const status = !online ? t.pkOffline : opp && !opp.here ? t.pkOppOffline(opp.name)
    : answered && shown === game.i && theirs[game.i] == null ? t.pkWaitOpp(opp?.name ?? '') : '';

  return (
    <ScrollView contentContainerStyle={S.pad}>
      <View style={st.head}>
        <Pressable onPress={onQuit} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.pkQuit}><Text style={st.x}>×</Text></Pressable>
        <View style={[S.bar, { flex: 1 }]}><View style={[S.barFill, { width: `${(left / LIMIT) * 100}%` }, left <= 3000 && { backgroundColor: C.red }]} /></View>
        <Text style={st.count}>{Math.max(shown, 0) + 1}/{ROUNDS}</Text>
      </View>

      <View style={st.scores}>
        <View style={st.score}><Text style={st.who}>{t.you}</Text><Text testID="mine" style={[st.pts, { color: C.red }]}>{sum(mine)}</Text></View>
        <Text style={st.vs}>PK</Text>
        <View style={st.score}><Text style={st.who} numberOfLines={1}>{opp?.name}</Text><Text testID="theirs" style={st.pts}>{sum(theirs)}</Text></View>
      </View>

      {!q ? (
        <View style={[st.prompt, { minHeight: 300 }]}>
          <Text style={st.lbl}>{t.pkSoon}</Text>
          <Text style={[st.big, { color: C.red }]}>{Math.max(1, Math.ceil((start - now) / 1000))}</Text>
        </View>
      ) : (<>
        <View style={st.prompt}>
          <Text style={st.lbl}>{q.type === 'mean' ? t.qMean : q.type === 'py' ? t.qPy : q.type === 'gap' ? t.qGap : t.qHanzi}</Text>
          {q.type === 'hanzi'
            ? <Text style={st.m}>“{meaning(q.w, lang)}”</Text>
            : q.type === 'gap' ? <><Text style={st.m}>{gapped(q.w)}</Text><Text style={[st.lbl, { marginTop: 8 }]}>{exMeaning(q.w, lang)}</Text></>
            : <Text style={[st.big, { fontSize: fit(q.w, 72) }]} adjustsFontSizeToFit numberOfLines={1}>{q.w.h}</Text>}
        </View>
        <View style={st.opts}>
          {q.opts.map((o, k) => {
            const ok = reveal && o.h === q.w.h;
            const no = pick === k && !ok;
            return (
              <Pressable key={o.h} testID={`opt${k}`} onPress={() => answer(k)} disabled={reveal} accessibilityRole="button"
                style={[st.opt, ok && st.ok, no && st.no]}>
                <Text style={[st.optT, q.type === 'hanzi' && o.c === 'zh' && st.optHz, ok && { color: C.jade }, no && { color: C.bad }]}>{label(o, q.type, lang)}</Text>
              </Pressable>
            );
          })}
        </View>
      </>)}

      <View style={st.fb} accessibilityLiveRegion="polite">
        {q && reveal && pick != null && <Text style={[st.fbT, { color: right ? C.jade : C.bad }]}>{right ? `${t.right} +${mine[shown] ?? 0}` : pick < 0 ? t.pkTime : t.wrong}</Text>}
        {q && reveal && !right && <Text style={{ color: C.ink, fontSize: 16, textAlign: 'center' }}>{q.w.h}  {q.w.p} · {meaning(q.w, lang)}</Text>}
        {!!status && <Text style={{ color: C.mute, marginTop: 4 }}>{status}</Text>}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  x: { fontSize: 30, color: C.mute, width: 32 },
  count: { fontWeight: '800', color: C.ink },
  scores: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  score: { flex: 1, alignItems: 'center' },
  who: { color: C.mute, fontWeight: '700' },
  pts: { fontSize: 28, fontWeight: '900', color: C.ink, fontVariant: ['tabular-nums'] },
  vs: { fontSize: 18, fontWeight: '900', color: C.mute },
  prompt: { alignItems: 'center', marginVertical: 8, minHeight: 150, justifyContent: 'center' },
  lbl: { color: C.mute, fontWeight: '600', marginBottom: 6 },
  big: { fontSize: 72, fontWeight: '900', color: C.ink },
  m: { fontSize: 26, fontWeight: '800', color: C.ink, textAlign: 'center' },
  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  opt: { width: '48%', flexGrow: 1, minHeight: 76, borderWidth: 2, borderColor: C.line, borderBottomWidth: 5, borderRadius: 16, alignItems: 'center', justifyContent: 'center', padding: 8, backgroundColor: C.card },
  ok: { borderColor: C.jade, backgroundColor: C.jadebg },
  no: { borderColor: C.bad, backgroundColor: C.badbg },
  optT: { fontSize: 17, fontWeight: '700', color: C.ink, textAlign: 'center' },
  optHz: { fontSize: 30, fontWeight: '900' },
  fb: { minHeight: 80, marginTop: 14, alignItems: 'center' },
  fbT: { fontSize: 19, fontWeight: '800', marginBottom: 2 },
});
