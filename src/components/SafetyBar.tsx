import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Party, PartySeat, removePlayer } from '../lib/party';
import { block, report, useBlocked } from '../lib/safety';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

/** On every screen of a game room: report and block a player. raw is the room with nothing hidden, for the report. */
export function SafetyBar({ party, raw, seat }: { party: Party; raw: Party; seat: PartySeat }) {
  const { t } = useStore();
  const blocked = useBlocked();
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState('');
  const [note, setNote] = useState('');
  const others = Object.keys(party.players).filter((u) => u !== seat.uid && !blocked.has(u));
  if (!others.length && !note) return null;

  /** Everything this player has written in the room. */
  const wrote = (u: string) => [raw.clues, raw.tries].flatMap((all) => Object.values(all ?? {}))
    .flatMap((rounds) => Object.values(rounds as Record<number, Record<string, string | true>>)).map((by) => by[u]).filter((x) => typeof x === 'string').join(' | ');
  const send = async (u: string) => {
    setOpen(false); setWho('');
    const text = `${wrote(u)}${raw.game?.kind === 'draw' && raw.game.turn === u ? ' [drawing]' : ''}${raw.players[u]?.sign ? ` [sign] ${raw.players[u].sign}` : ''}`;
    const sent = report(u, raw.players[u]?.name ?? '', text);
    block(u);
    if (party.host === seat.uid) removePlayer(seat.pin, u);
    setNote((await sent) ? t.sfDone : t.sfFail);
    setTimeout(() => setNote(''), 4000);
  };

  if (!open) return (
    <Pressable style={st.bar} disabled={!!note} accessibilityRole="button" onPress={() => setOpen(true)}><Text style={st.barT} accessibilityLiveRegion="polite">{note || t.sfReport}</Text></Pressable>
  );
  return (
    <View style={[S.note, { marginHorizontal: 16 }]}>
      <Text style={S.noteT}>{who ? t.sfSure(party.players[who]?.name ?? '') : t.sfReport}</Text>
      {who ? (
        <Pressable style={[S.btn, { marginTop: 10 }]} accessibilityRole="button" onPress={() => send(who)}><Text style={S.btnT}>{t.sfOne}</Text></Pressable>
      ) : (
        <View style={st.names}>{others.map((u) => <Pressable key={u} style={st.name} accessibilityRole="button" onPress={() => setWho(u)}><Text style={{ fontWeight: '800', color: C.ink }}>{party.players[u].name}</Text></Pressable>)}</View>
      )}
      <Pressable style={st.bar} accessibilityRole="button" onPress={() => { setOpen(false); setWho(''); }}><Text style={st.barT}>{t.sfClose}</Text></Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  bar: { minHeight: 36, paddingHorizontal: 16, alignSelf: 'flex-end', justifyContent: 'center' },
  barT: { color: C.mute, fontSize: 13, fontWeight: '600' },
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  name: { borderWidth: 2, borderColor: C.line, backgroundColor: C.card, borderRadius: 12, minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' },
});
