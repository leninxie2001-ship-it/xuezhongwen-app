import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DuelRound } from '../components/DuelRound';
import { cleanName, LIMIT, NAME_MAX, questions, ROUNDS, sharedUnits, wordCount } from '../lib/duel';
import { canPlay, PkSeat, useFriends } from '../lib/friends';
import { addWin, leaveRoom, oppOf, pkConfigured, ptsOf, Room, setReady, startGame, sum, watchRoom } from '../lib/room';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

const Close = ({ onPress, label }: { onPress: () => void; label: string }) => (
  <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button" accessibilityLabel={label} style={{ alignSelf: 'flex-start' }}>
    <Text style={{ fontSize: 30, color: C.mute }}>×</Text>
  </Pressable>
);

export default function DuelScreen() {
  const { seat, leave } = useFriends();
  return (
    <SafeAreaView style={S.screen}>
      {seat ? <RoomView key={seat.code} seat={seat} onExit={() => leave(seat.code)} /> : <Lobby />}
    </SafeAreaView>
  );
}

/** Friends, who is online, and the invite button. */
function Lobby() {
  const { t } = useStore();
  const { me, friends, notice, busy, clearNotice, saveName, addFriend, removeFriend, sendInvite } = useFriends();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [open, setOpen] = useState(''); // friend whose row is unfolded
  const clean = cleanName(name);
  useEffect(() => { if (me) setName(me.name); }, [me]);
  useEffect(() => clearNotice, []);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={S.pad} keyboardShouldPersistTaps="handled">
        <Close onPress={() => router.back()} label={t.back} />
        <Text style={S.h2}>{t.pkT}</Text>
        <Text style={S.sub}>{t.pkRules(ROUNDS, LIMIT / 1000)} {t.pkShared}</Text>
        {!pkConfigured && <View style={[S.note, { marginTop: 0, marginBottom: 14 }]}><Text style={S.noteT}>{t.pkNoServer}</Text></View>}
        {!!notice && <View style={[S.note, { marginTop: 0, marginBottom: 14 }]} accessibilityLiveRegion="polite"><Text style={[S.noteT, { color: C.ink }]}>{notice}</Text></View>}

        {me && (
          <View style={S.panel}>
            <Text style={st.label}>{t.friends}</Text>
            {!friends.length && <Text style={[S.sub, { marginBottom: 0 }]}>{t.pkNoFriends}</Text>}
            {friends.map((f) => {
              const ok = f.online && !f.busy && canPlay(f);
              return (
                <View key={f.uid}>
                  <View style={st.item}>
                    <View style={[st.on, { backgroundColor: f.online ? C.jade : C.line }]} />
                    <Pressable style={{ flex: 1 }} accessibilityRole="button" onPress={() => setOpen(open === f.uid ? '' : f.uid)}>
                      <Text style={{ fontWeight: '800', color: C.ink }} numberOfLines={1}>{f.name}</Text>
                      <Text style={{ color: C.mute, fontSize: 13 }}>{t.pkWins(f.wins)} · {!f.online ? t.pkAway : f.busy ? t.pkBusy : canPlay(f) ? t.pkOnline : t.pkNoCommon}</Text>
                    </Pressable>
                    <Pressable style={[S.btn, { minHeight: 44 }, (!ok || busy) && st.off]} disabled={!ok || busy} accessibilityRole="button" accessibilityLabel={`${t.pkInvite} ${f.name}`} onPress={() => sendInvite(f)}>
                      <Text style={[S.btnT, { fontSize: 15 }]}>{t.pkInvite}</Text>
                    </Pressable>
                  </View>
                  {open === f.uid && <Pressable style={{ paddingVertical: 10, paddingLeft: 20 }} accessibilityRole="button" onPress={() => removeFriend(f.uid)}><Text style={{ color: C.bad, fontWeight: '700' }}>{t.pkRemove}</Text></Pressable>}
                </View>
              );
            })}
          </View>
        )}

        {me && (
          <View style={S.panel}>
            <Text style={st.label}>{t.pkAdd}</Text>
            <Text style={S.sub}>{t.pkAddS}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput style={[st.input, { flex: 1, minWidth: 0 }]} value={code} maxLength={9} keyboardType="number-pad" placeholder={t.pkTheirCode} placeholderTextColor={C.mute}
                accessibilityLabel={t.pkTheirCode} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 8))} />
              <Pressable style={[S.btn, S.ghost, (code.length < 8 || busy) && st.off]} disabled={code.length < 8 || busy} accessibilityRole="button"
                onPress={async () => { if (await addFriend(code)) setCode(''); }}><Text style={S.ghostT}>{t.pkAddBtn}</Text></Pressable>
            </View>
            <View style={[st.item, { marginTop: 10 }]}>
              <Text style={{ flex: 1, color: C.ink }}>{t.pkMyCode} <Text testID="mycode" style={{ fontWeight: '900' }} selectable>{me.code}</Text></Text>
              <Pressable hitSlop={10} accessibilityRole="button" onPress={() => { Share.share({ message: t.pkShareMsg(me.code) }).catch(() => {}); }}><Text style={{ color: C.red, fontWeight: '800' }}>{t.pkShare}</Text></Pressable>
            </View>
          </View>
        )}

        <View style={S.panel}>
          <Text style={st.label}>{t.pkName}</Text>
          <TextInput style={st.input} value={name} maxLength={NAME_MAX} autoCorrect={false} placeholder={t.pkNameHint} placeholderTextColor={C.mute}
            accessibilityLabel={t.pkName} onChangeText={setName} />
          {clean !== (me?.name ?? '') && (
            <Pressable style={[S.btn, { marginTop: 12 }, (!clean || busy || !pkConfigured) && st.off]} disabled={!clean || busy || !pkConfigured} accessibilityRole="button" onPress={() => saveName(clean)}>
              <Text style={S.btnT}>{busy ? t.pkConnecting : me ? t.pkSave : t.pkJoinIn}</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Waiting for the answer, then game and result. */
function RoomView({ seat, onExit }: { seat: PkSeat; onExit: () => void }) {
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
    return () => { stop(); leaveRoom(seat, last.current); onExit(); };
  }, [seat.code]);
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

  // No game yet: waiting for the answer. Both are ready as soon as the friend accepts.
  return (
    <View style={[S.pad, { flex: 1, justifyContent: 'center', alignItems: 'center' }]}>
      <Text style={st.mark}>战</Text>
      <Text style={[S.h2, { textAlign: 'center' }]}>{opp ? t.pkSoon : t.pkWaitAccept(seat.to?.name ?? '')}</Text>
      {!online && <Text style={S.sub}>{t.pkOffline}</Text>}
      {(!opp || opp.left || !enough) && (<>
        {opp && <Text style={[S.sub, { textAlign: 'center' }]}>{opp.left ? t.pkLeft(opp.name) : t.pkNoCommon}</Text>}
        <Pressable style={[S.btn, S.ghost, { marginTop: 16, alignSelf: 'stretch' }]} accessibilityRole="button" onPress={onExit}><Text style={S.ghostT}>{t.pkCancel}</Text></Pressable>
      </>)}
    </View>
  );
}

const st = StyleSheet.create({
  mark: { fontSize: 84, fontWeight: '900', color: C.red, textAlign: 'center' },
  label: { fontWeight: '800', color: C.ink, marginBottom: 8 },
  input: { borderWidth: 2, borderColor: C.line, borderRadius: 12, padding: 12, fontSize: 16, color: C.ink },
  on: { width: 10, height: 10, borderRadius: 5 },
  off: { opacity: 0.4 },
  side: { flex: 1, borderWidth: 2, borderColor: C.line, borderRadius: 18, padding: 14, alignItems: 'center' },
  total: { fontSize: 38, fontWeight: '900', color: C.ink },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4, marginTop: 10 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60 },
});
