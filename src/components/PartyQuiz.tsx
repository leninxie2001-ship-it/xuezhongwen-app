import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { questions } from '../lib/duel';
import { Party, PartySeat, QuizGame, quizPoints, quizStart, quizUnits, Rank, ranking, sendQuizPoints, setGame } from '../lib/party';
import { meaning } from '../lib/quiz';
import { serverNow } from '../lib/room';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { QuestionCard } from './QuestionCard';

const GRACE = 1000; // lets an answer from the last second arrive

/** The same question on every phone, a ranking after each one and a podium at the end. The host moves it on. */
export function PartyQuiz({ party, game, seat, status, onQuit }: { party: Party; game: QuizGame; seat: PartySeat; status: string; onQuit: () => void }) {
  const { t, s, addXP, missed } = useStore();
  const [now, setNow] = useState(serverNow);
  const [picks, setPicks] = useState<Record<number, number>>({}); // question -> option, -1 = time ran out
  const host = party.host === seat.uid;
  const qs = useMemo(() => questions(quizUnits(game), game.seed, game.count), [game.n]);
  const rows = ranking(party, game);
  const me = rows.find((r) => r.uid === seat.uid);

  const hostName = party.players[party.host]?.name ?? '';
  const over = game.i >= game.count;
  const q = qs[game.i];
  const pts = party.pts?.[game.n]?.[game.i] ?? {};
  const limit = game.sec * 1000;
  const start = quizStart(game);
  const waiting = !game.show && now < start;
  const left = game.show ? 0 : Math.max(0, Math.min(limit, start + limit - now));
  const pick = picks[game.i];
  const answered = pick != null || pts[seat.uid] != null;
  const here = Object.keys(party.players).filter((u) => party.players[u].here);
  const done = here.filter((u) => pts[u] != null).length;

  const answer = (k: number) => {
    if (over || game.show || answered || serverNow() < start) return;
    const right = k >= 0 && q.opts[k].h === q.w.h;
    setPicks((p) => ({ ...p, [game.i]: k }));
    sendQuizPoints(seat, game, quizPoints(right, start + limit - serverNow(), game.sec));
    if (right) addXP(5); else missed(q.w.h);
  };
  const go = (patch: Partial<QuizGame>) => setGame(seat.pin, { ...game, ...patch });

  const tick = () => {
    if (over || game.show) return;
    setNow(serverNow());
    if (serverNow() >= start + limit) answer(-1);
    if (host && ((here.length > 0 && done === here.length) || serverNow() > start + limit + GRACE)) go({ show: true });
  };
  const live = useRef(tick);
  live.current = tick;
  useEffect(() => { const id = setInterval(() => live.current(), 100); return () => clearInterval(id); }, []);

  if (over) return <Podium rows={rows} me={me} host={host} hostName={hostName} onQuit={onQuit} onBack={() => setGame(seat.pin, null)} status={status} />;

  const right = pick != null && pick >= 0 && q.opts[pick].h === q.w.h;
  const top = rows.slice(0, 5);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[S.pad, { paddingBottom: 8 }]}>
        <View style={st.head}>
          <Pressable onPress={onQuit} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.gmQuit}><Text style={st.x}>×</Text></Pressable>
          <View style={[S.bar, { flex: 1 }]}><View style={[S.barFill, { width: `${(left / limit) * 100}%` }, left <= 3000 && { backgroundColor: C.red }]} /></View>
          <Text style={st.count}>{game.i + 1}/{game.count}</Text>
        </View>
        {waiting && game.i === 0 ? (
          <View style={st.soon}>
            <Text style={{ color: C.mute, fontWeight: '600' }}>{t.pkSoon}</Text>
            <Text style={st.big}>{Math.min(3, Math.max(1, Math.ceil((start - now) / 1000)))}</Text>
          </View>
        ) : (<>
          <QuestionCard q={q} pick={pick} reveal={game.show} disabled={waiting || answered || game.show} onPick={answer} />
          <View style={st.fb} accessibilityLiveRegion="polite">
            {game.show ? (<>
              {pick != null && <Text style={[st.fbT, { color: right ? C.jade : C.bad }]}>{right ? `${t.right} +${me?.last ?? 0}` : pick < 0 ? t.pkTime : t.wrong}</Text>}
              <Text style={{ color: C.ink, fontSize: 16, textAlign: 'center' }}>{q.w.h}  {q.w.p} · {meaning(q.w, s.lang)}</Text>
            </>) : answered && <Text testID="answered" style={{ color: C.mute }}>{t.gmAnswered(done, here.length)}</Text>}
          </View>
          {game.show && (
            <View style={S.panel}>
              {top.map((r) => <Line key={r.uid} r={r} mine={r.uid === seat.uid} />)}
              {me && !top.includes(me) && <Line r={me} mine />}
            </View>
          )}
        </>)}
        {!!status && <Text style={st.status}>{status}</Text>}
      </ScrollView>
      {game.show && (
        <View style={S.foot}>
          {host
            ? <Pressable style={S.btn} accessibilityRole="button" onPress={() => go({ i: game.i + 1, show: game.i + 1 >= game.count })}>
                <Text style={S.btnT}>{game.i + 1 >= game.count ? t.gmPodium : t.gmNext}</Text>
              </Pressable>
            : <Text style={st.status}>{t.pkWaitOpp(hostName)}</Text>}
        </View>
      )}
    </View>
  );
}

const Line = ({ r, mine }: { r: Rank; mine: boolean }) => (
  <View style={[st.line, mine && st.mine]}>
    <Text style={st.place}>{r.place}</Text>
    <Text style={[st.name, { flex: 1 }]} numberOfLines={1}>{r.name}</Text>
    {r.last > 0 && <Text style={{ color: C.jade, fontWeight: '700' }}>+{r.last}</Text>}
    <Text style={[st.name, st.num]}>{r.total}</Text>
  </View>
);

function Podium({ rows, me, host, hostName, status, onQuit, onBack }: { rows: Rank[]; me?: Rank; host: boolean; hostName: string; status: string; onQuit: () => void; onBack: () => void }) {
  const { t } = useStore();
  const steps = [rows[1], rows[0], rows[2]]; // second, first, third
  const look = [{ h: 92, c: C.mute }, { h: 128, c: C.red }, { h: 64, c: '#b45309' }];
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={S.pad}>
        <Pressable onPress={onQuit} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.gmQuit} style={{ alignSelf: 'flex-start' }}><Text style={st.x}>×</Text></Pressable>
        <Text style={[S.h2, { textAlign: 'center' }]}>{t.gmFinal}</Text>
        {me && <Text style={[S.sub, { textAlign: 'center' }]}>{t.gmPlace(me.place)}</Text>}
        <View style={st.podium}>
          {steps.map((r, k) => (
            <View key={k} style={{ flex: 1, alignItems: 'center' }}>
              {r && (<>
                <Text style={[st.name, { textAlign: 'center' }]} numberOfLines={2}>{r.name}</Text>
                <Text style={{ color: C.mute, marginBottom: 6 }}>{r.total}</Text>
                <View style={[st.step, { height: look[k].h, backgroundColor: look[k].c }]}><Text style={st.stepT}>{r.place}</Text></View>
              </>)}
            </View>
          ))}
        </View>
        {rows.length > 3 && <View style={S.panel}>{rows.slice(3).map((r) => <Line key={r.uid} r={{ ...r, last: 0 }} mine={r === me} />)}</View>}
        {!!status && <Text style={st.status}>{status}</Text>}
      </ScrollView>
      <View style={S.foot}>
        {host ? <Pressable style={S.btn} accessibilityRole="button" onPress={onBack}><Text style={S.btnT}>{t.gmBack}</Text></Pressable>
          : <Text style={st.status}>{t.pkWaitOpp(hostName)}</Text>}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  x: { fontSize: 30, color: C.mute, width: 32 },
  count: { fontWeight: '800', color: C.ink },
  soon: { minHeight: 320, alignItems: 'center', justifyContent: 'center' },
  big: { fontSize: 84, fontWeight: '900', color: C.red },
  fb: { minHeight: 56, marginTop: 12, alignItems: 'center' },
  fbT: { fontSize: 19, fontWeight: '800', marginBottom: 2 },
  status: { color: C.mute, textAlign: 'center', paddingVertical: 8 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 12, borderWidth: 2, borderColor: 'transparent' },
  mine: { backgroundColor: C.soft, borderColor: C.red },
  place: { minWidth: 22, textAlign: 'center', fontWeight: '800', color: C.mute },
  name: { fontWeight: '800', color: C.ink },
  num: { minWidth: 48, textAlign: 'right', fontVariant: ['tabular-nums'] },
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginVertical: 20 },
  step: { alignSelf: 'stretch', borderTopLeftRadius: 14, borderTopRightRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepT: { color: '#fff', fontSize: 34, fontWeight: '900' },
});
