import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRow } from '../lib/chime';
import { LIMIT, points, Question, ROUNDS } from '../lib/duel';
import { FIRST_LOOK } from '../lib/look';
import { meaning } from '../lib/quiz';
import { Game, lead, nextQuestion, oppOf, ptsOf, Room, Seat, sendPoints, serverNow, sum, timeUp } from '../lib/room';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { Face } from './Avatar';
import { QuestionCard } from './QuestionCard';
import { Versus } from './Versus';

type Props = {
  room: Room; game: Game; qs: Question[]; seat: Seat; online: boolean;
  /** Where the questions come from, for the introduction. */
  topic?: string;
  onAnswer: (key: string, right: boolean) => void;
  /** The last answer has been shown. */
  onDone: () => void;
  onQuit: () => void;
};

/** One live game. Everything shown follows from the room and the server clock, so both phones stay in step. */
export function DuelRound({ room, game, qs, seat, online, topic, onAnswer, onDone, onQuit }: Props) {
  const { s, t, lang } = useStore();
  const [now, setNow] = useState(serverNow);
  const [picks, setPicks] = useState<Record<number, number>>({}); // question -> option, -1 = time ran out

  const { answer: ring } = useRow();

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
    if (k >= 0) ring(right);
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

  if (shown < 0) return (
    <Versus topic={topic} left={start - now} onQuit={onQuit} quit={t.pkQuit} players={[
      { id: seat.uid, name: room.players[seat.uid]?.name ?? t.you, look: s.look || FIRST_LOOK, sign: s.sign },
      { id: oppId ?? '', name: opp?.name ?? '', look: opp?.look, sign: opp?.sign },
    ]} />
  );

  return (
    <ScrollView contentContainerStyle={S.pad}>
      <View style={st.head}>
        <Pressable onPress={onQuit} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.pkQuit}><Text style={st.x}>×</Text></Pressable>
        <View style={[S.bar, { flex: 1 }]}><View style={[S.barFill, { width: `${(left / LIMIT) * 100}%` }, left <= 3000 && { backgroundColor: C.red }]} /></View>
        <Text style={st.count}>{Math.max(shown, 0) + 1}/{ROUNDS}</Text>
      </View>

      <View style={st.scores}>
        <View style={st.score}><Face look={s.look || FIRST_LOOK} name={t.you} id={seat.uid} size={44} /><Text style={st.who}>{t.you}</Text><Text testID="mine" style={[st.pts, { color: C.red }]}>{sum(mine)}</Text></View>
        <Text style={st.vs}>PK</Text>
        <View style={st.score}>{opp && <Face look={opp.look} name={opp.name} id={oppId ?? ''} size={44} />}<Text style={st.who} numberOfLines={1}>{opp?.name}</Text><Text testID="theirs" style={st.pts}>{sum(theirs)}</Text></View>
      </View>

      {q && <QuestionCard q={q} pick={pick} reveal={reveal} disabled={reveal} onPick={answer} />}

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
  fb: { minHeight: 80, marginTop: 14, alignItems: 'center' },
  fbT: { fontSize: 19, fontWeight: '800', marginBottom: 2 },
});
