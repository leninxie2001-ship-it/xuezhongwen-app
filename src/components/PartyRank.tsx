import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Face } from './Avatar';
import { NextPiece } from './NewPiece';
import { Rank } from '../lib/party';
import { played } from '../lib/look';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

/** One player in a ranking. */
export const RankLine = ({ r, mine }: { r: Rank; mine: boolean }) => (
  <View style={[st.line, mine && st.mine]}>
    <Text style={st.place}>{r.place}</Text>
    <Face look={r.look} name={r.name} id={r.uid} size={32} />
    <Text style={[st.name, { flex: 1 }]} numberOfLines={1}>{r.name}</Text>
    {r.last > 0 && <Text style={{ color: C.jade, fontWeight: '700' }}>+{r.last}</Text>}
    <Text style={[st.name, st.num]}>{r.total}</Text>
  </View>
);

/** The end of a game: the best three, then everyone else. */
export function Podium({ kind, id, joined, counts = true, rows, me, host, hostName, status, onQuit, onBack }: { kind: 'quiz' | 'draw'; id: string; joined: boolean; /** Whether a win here counts for the bear. */ counts?: boolean; rows: Rank[]; me?: Rank; host: boolean; hostName: string; status: string; onQuit: () => void; onBack: () => void }) {
  const { t, set } = useStore();
  // Counted at once: the ranking changes when players leave the room afterwards.
  const won = !!me && me.total > 0 && me.place === 1 && rows.length > 1 && rows.filter((r) => r.place === 1).length === 1;
  useEffect(() => { if (counts && (joined || won)) set((x) => ({ ...x, games: played(x.games, kind, id, won) })); }, [id]);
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
                <Face look={r.look} name={r.name} id={r.uid} size={56} />
                <Text style={[st.name, { textAlign: 'center', marginTop: 6 }]} numberOfLines={2}>{r.name}</Text>
                <Text style={{ color: C.mute, marginBottom: 6 }}>{r.total}</Text>
                <View style={[st.step, { height: look[k].h, backgroundColor: look[k].c }]}><Text style={st.stepT}>{r.place}</Text></View>
              </>)}
            </View>
          ))}
        </View>
        {rows.length > 3 && <View style={S.panel}>{rows.slice(3).map((r) => <RankLine key={r.uid} r={{ ...r, last: 0 }} mine={r === me} />)}</View>}
        <NextPiece kinds={kind === 'draw' ? ['draw', 'run'] : ['quiz']} />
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
  x: { fontSize: 30, color: C.mute, width: 32 },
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
