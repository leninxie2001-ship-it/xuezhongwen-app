import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DuelRound } from '../components/DuelRound';
import { cleanName, LIMIT, NAME_MAX, packUnits, questions, ROUNDS, sharedUnits, wordCount } from '../lib/duel';
import { addWin, createRoom, joinRoom, leaveRoom, loadWins, Me, oppOf, pkConfigured, ptsOf, Room, roomError, Seat, setReady, startGame, sum, watchRoom } from '../lib/room';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

const NAME_KEY = 'xuezhongwen-pk-name';

const Close = ({ onPress, label }: { onPress: () => void; label: string }) => (
  <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button" accessibilityLabel={label} style={{ alignSelf: 'flex-start' }}>
    <Text style={{ fontSize: 30, color: C.mute }}>×</Text>
  </Pressable>
);

export default function DuelScreen() {
  const [seat, setSeat] = useState<Seat | null>(null);
  return (
    <SafeAreaView style={S.screen}>
      {seat ? <RoomView seat={seat} onExit={() => setSeat(null)} /> : <Entry onSeat={setSeat} />}
    </SafeAreaView>
  );
}

/** Create a room or join one. */
function Entry({ onSeat }: { onSeat: (s: Seat) => void }) {
  const { s, t } = useStore();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const alive = useRef(true);
  const me = cleanName(name);
  const off = !me || busy || !pkConfigured;

  useEffect(() => {
    AsyncStorage.getItem(NAME_KEY).then((v) => { if (v) setName((x) => x || v); }).catch(() => {});
    return () => { alive.current = false; };
  }, []);

  const go = async (work: (me: Me) => Promise<Seat>) => {
    setBusy(true); setErr('');
    AsyncStorage.setItem(NAME_KEY, me).catch(() => {});
    try {
      const seat = await work({ name: me, units: packUnits((id) => s.best[id] != null), wins: await loadWins() });
      if (alive.current) onSeat(seat); else leaveRoom(seat, null);
    } catch (e) {
      setErr({ offline: t.pkNoNet, missing: t.pkMissing, full: t.pkFull, version: t.pkVersion }[roomError(e)]);
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={S.pad} keyboardShouldPersistTaps="handled">
        <Close onPress={() => router.back()} label={t.back} />
        <Text style={S.h2}>{t.pkT}</Text>
        <Text style={S.sub}>{t.pkS} {t.pkRules(ROUNDS, LIMIT / 1000)}</Text>
        {!pkConfigured && <View style={[S.note, { marginTop: 0, marginBottom: 14 }]}><Text style={S.noteT}>{t.pkNoServer}</Text></View>}
        {!!err && <View style={[S.note, { marginTop: 0, marginBottom: 14, backgroundColor: C.badbg }]} accessibilityLiveRegion="polite"><Text style={[S.noteT, { color: C.bad }]}>{err}</Text></View>}

        <View style={S.panel}>
          <Text style={st.label}>{t.pkName}</Text>
          <TextInput style={st.input} value={name} maxLength={NAME_MAX} autoCorrect={false} placeholder={t.pkNameHint} placeholderTextColor={C.mute}
            accessibilityLabel={t.pkName} onChangeText={setName} />
        </View>

        <View style={S.panel}>
          <Text style={st.label}>{t.pkCreateT}</Text>
          <Text style={[S.sub, { marginBottom: 0 }]}>{t.pkShared}</Text>
          <Pressable style={[S.btn, { marginTop: 14 }, off && st.off]} disabled={off} accessibilityRole="button" onPress={() => go(createRoom)}>
            <Text style={S.btnT}>{busy ? t.pkConnecting : t.pkCreate}</Text>
          </Pressable>
        </View>

        <View style={S.panel}>
          <Text style={st.label}>{t.pkJoinT}</Text>
          <TextInput style={[st.input, st.codeIn]} value={code} maxLength={6} keyboardType="number-pad" placeholder="000000" placeholderTextColor={C.line}
            accessibilityLabel={t.pkJoinT} onChangeText={(v) => setCode(v.replace(/\D/g, ''))} />
          <Pressable style={[S.btn, S.ghost, { marginTop: 14 }, (off || code.length < 6) && st.off]} disabled={off || code.length < 6} accessibilityRole="button" onPress={() => go((m) => joinRoom(code, m))}>
            <Text style={S.ghostT}>{t.pkJoin}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Lobby, game and result for one room. */
function RoomView({ seat, onExit }: { seat: Seat; onExit: () => void }) {
  const { t, addXP, missed } = useStore();
  const [room, setRoom] = useState<Room | null>(null);
  const [online, setOnline] = useState(true);
  const [quitting, setQuitting] = useState(false);
  const [doneN, setDoneN] = useState(0); // last game whose result is on screen
  const last = useRef<Room | null>(null);
  const gain = useRef({ n: 0, xp: 0 });

  useEffect(() => {
    const stop = watchRoom(seat, (r) => {
      if (r?.players?.[seat.uid]) { last.current = r; setRoom(r); }
      else if (last.current) onExit(); // the room is gone
    }, setOnline);
    return () => { stop(); leaveRoom(seat, last.current); };
  }, [seat]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setQuitting(true); return true; });
    return () => sub.remove();
  }, []);

  const oppId = room ? oppOf(room, seat.uid) : undefined;
  const opp = room && oppId ? room.players[oppId] : undefined;
  const game = room?.game;
  const over = !!game && game.i >= ROUNDS;
  const nextN = (game?.n ?? 0) + 1;
  const iAmReady = room?.ready?.[seat.uid] === nextN;
  const oppReady = !!oppId && room?.ready?.[oppId] === nextN;
  const mineU = room?.players[seat.uid]?.units, oppU = opp?.units;
  const units = useMemo(() => (mineU && oppU ? sharedUnits(mineU, oppU) : []), [mineU, oppU]);
  const enough = wordCount(units) >= ROUNDS;
  const qs = useMemo(() => (game && enough ? questions(units, game.seed) : []), [units, enough, game?.seed]);
  const canStart = enough && iAmReady && oppReady && !opp?.left && (!game || over);
  useEffect(() => { if (canStart) startGame(seat.code, nextN); }, [canStart, nextN]);

  const diff = room && game ? sum(ptsOf(room, game.n, seat.uid)) - sum(ptsOf(room, game.n, oppId)) : 0;
  const finished = !!game && (over ? doneN >= game.n || !!opp?.left : !!opp?.left);
  const won = finished && ((!!opp?.left && !over) || diff > 0); // leaving in the middle gives the game away
  useEffect(() => { if (won && room && game) addWin(seat, room, game.n); }, [won, game?.n]);

  if (!room) return <View style={S.pad}><Close onPress={onExit} label={t.pkQuit} /><Text style={S.sub}>{t.pkConnecting}</Text></View>;

  const quitBox = quitting && (
    <View style={[S.note, { margin: 16 }]}>
      <Text style={S.noteT}>{t.pkQuitS}</Text>
      <View style={[S.row, { marginTop: 10 }]}>
        <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={onExit}><Text style={S.ghostT}>{t.pkQuit}</Text></Pressable>
        <Pressable style={[S.btn, { flex: 1 }]} accessibilityRole="button" onPress={() => setQuitting(false)}><Text style={S.btnT}>{t.pkKeep}</Text></Pressable>
      </View>
    </View>
  );

  if (game && doneN < game.n && !opp?.left) return (<>
    {quitBox}
    <DuelRound key={game.n} room={room} game={game} qs={qs} seat={seat} online={online}
      onAnswer={(h, right) => {
        if (gain.current.n !== game.n) gain.current = { n: game.n, xp: 0 };
        if (right) gain.current.xp += addXP(5); else missed(h);
      }}
      onDone={() => setDoneN(game.n)} onQuit={() => setQuitting(true)} />
  </>);

  const readyBtn = (label: string) => (
    <Pressable style={[S.btn, { marginTop: 16 }, iAmReady && st.off]} disabled={iAmReady} accessibilityRole="button" onPress={() => setReady(seat, nextN)}>
      <Text style={S.btnT}>{iAmReady ? t.pkWaitOpp(opp?.name ?? '') : label}</Text>
    </Pressable>
  );

  if (game) {
    const sides = [{ name: t.you, wins: room.players[seat.uid].wins, pts: ptsOf(room, game.n, seat.uid) }, { name: opp?.name ?? '', wins: opp?.wins ?? 0, pts: ptsOf(room, game.n, oppId) }];
    const tie = !won && diff === 0;
    return (
      <ScrollView contentContainerStyle={S.pad}>
        <Close onPress={onExit} label={t.pkQuit} />
        <Text style={[st.mark, !won && { color: C.mute }]}>{won ? '胜' : tie ? '平' : '负'}</Text>
        <Text style={[S.h2, { textAlign: 'center', marginBottom: 14 }]}>{won ? t.pkWin : tie ? t.pkTie : t.pkLose}</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {sides.map((p, k) => (
            <View key={k} style={[st.side, k === 0 && { borderColor: C.red }]}>
              <Text style={st.label} numberOfLines={1}>{p.name}</Text>
              <Text style={st.total}>{sum(p.pts)}</Text>
              <Text style={{ color: C.mute }}>{t.pkRight(p.pts.filter((x) => x).length, ROUNDS)}</Text>
              <Text style={{ color: C.mute }}>{t.pkWins(p.wins)}</Text>
              <View style={st.dots}>{p.pts.map((x, i) => <View key={i} style={[st.dot, { backgroundColor: x ? C.jade : C.line }]} />)}</View>
            </View>
          ))}
        </View>
        {gain.current.n === game.n && gain.current.xp > 0 && <View style={S.tip}><Text style={S.tipT}>+{gain.current.xp} XP</Text></View>}
        {opp?.left ? <View style={S.note}><Text style={S.noteT}>{t.pkLeft(opp.name)}</Text></View> : (<>
          {oppReady && !iAmReady && <View style={S.note}><Text style={S.noteT}>{t.pkOppAgain(opp?.name ?? '')}</Text></View>}
          {readyBtn(t.pkAgain)}
        </>)}
        <Pressable style={[S.btn, S.ghost, { marginTop: 10 }]} accessibilityRole="button" onPress={onExit}><Text style={S.ghostT}>{t.pkQuit}</Text></Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={S.pad}>
      <Close onPress={onExit} label={t.pkQuit} />
      <View style={[S.card, { marginTop: 8 }]}>
        <Text style={S.sub}>{t.pkCode}</Text>
        <Text testID="code" style={st.code} selectable>{seat.code}</Text>
        {!opp && (
          <Pressable style={[S.btn, { alignSelf: 'stretch', marginTop: 12 }]} accessibilityRole="button"
            onPress={() => { Share.share({ message: t.pkInvite(seat.code) }).catch(() => {}); }}><Text style={S.btnT}>{t.pkShare}</Text></Pressable>
        )}
      </View>
      <View style={[S.panel, { marginTop: 14 }]}>
        {[{ p: room.players[seat.uid], r: iAmReady, me: true }, { p: opp, r: oppReady, me: false }].map(({ p, r, me }) => (
          <View key={String(me)} style={st.item}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: p ? C.ink : C.mute }} numberOfLines={1}>{p ? p.name : t.pkWaitJoin}{me ? ` (${t.you})` : ''}</Text>
              {p && <Text style={{ color: C.mute, fontSize: 13 }}>{t.pkWins(p.wins)}</Text>}
            </View>
            {p && <Text style={{ fontWeight: '700', color: r && !p.left ? C.jade : C.mute }}>{p.left ? t.pkGone : !p.here ? t.pkAway : r ? t.pkReady : t.pkNotReady}</Text>}
          </View>
        ))}
      </View>
      {!online && <Text style={S.sub}>{t.pkOffline}</Text>}
      {opp && !opp.left && <View style={enough ? S.tip : S.note}><Text style={enough ? S.tipT : S.noteT}>{enough ? t.pkCommon(units.length, wordCount(units)) : t.pkNoCommon}</Text></View>}
      {opp && !opp.left && enough && readyBtn(t.pkGoReady)}
      {opp?.left && <View style={S.note}><Text style={S.noteT}>{t.pkLeft(opp.name)}</Text></View>}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  mark: { fontSize: 84, fontWeight: '900', color: C.red, textAlign: 'center' },
  label: { fontWeight: '800', color: C.ink, marginBottom: 8 },
  input: { borderWidth: 2, borderColor: C.line, borderRadius: 12, padding: 12, fontSize: 16, color: C.ink },
  codeIn: { fontSize: 26, fontWeight: '800', letterSpacing: 6, textAlign: 'center' },
  code: { fontSize: 48, fontWeight: '900', letterSpacing: 6, color: C.red },
  off: { opacity: 0.4 },
  side: { flex: 1, borderWidth: 2, borderColor: C.line, borderRadius: 18, padding: 14, alignItems: 'center' },
  total: { fontSize: 38, fontWeight: '900', color: C.ink },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4, marginTop: 10 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 },
});
