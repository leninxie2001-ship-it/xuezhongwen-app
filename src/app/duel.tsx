import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Face } from '../components/Avatar';
import { DuelRound } from '../components/DuelRound';
import { SocialGate } from '../components/AgeGate';
import { pointsText, PkPoints } from '../components/PkPoints';
import { ShieldPanel } from '../components/Keep';
import { NextPiece } from '../components/NewPiece';
import type { PkResult } from '../components/PkCard';
import { ShareSheet } from '../components/ShareSheet';
import { AddFriendPanel, NamePanel } from '../components/FriendPanels';
import { LIMIT, packUnits, questions, ROUNDS, sharedUnits, wordCount } from '../lib/duel';
import { useAccount } from '../lib/account';
import { canPlay, PkSeat, useFriends } from '../lib/friends';
import { INVITE_TEXT } from '../lib/invite';
import { cardsLeft, pkBegan, pkEnded } from '../lib/keep';
import { FIRST_LOOK, PkRecord, readLook } from '../lib/look';
import { began, leftGame, pauseLeft, playedOut, QUIT_COST, rivalUnits, stageName } from '../lib/match';
import { addWin, dropOpen, keepOpen, leaveRoom, oppOf, pkConfigured, ptsOf, Room, setReady, startGame, sum, watchRoom } from '../lib/room';
import { block, mask, readSign, report } from '../lib/safety';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { goBack } from '../lib/back';

const Close = ({ onPress, label }: { onPress: () => void; label: string }) => (
  <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button" accessibilityLabel={label} style={{ alignSelf: 'flex-start' }}>
    <Text style={{ fontSize: 30, color: C.mute }}>×</Text>
  </Pressable>
);

export default function DuelScreen() {
  const { seat, leave, matching, stopMatch, clearNotice } = useFriends();
  useEffect(() => () => { stopMatch(); clearNotice(); }, []);
  return (
    <SafeAreaView style={S.screen}>
      {seat ? <RoomView key={seat.code} seat={seat} onExit={() => leave(seat.code)} /> : <SocialGate close>{matching ? <Searching /> : <Lobby />}</SocialGate>}
    </SafeAreaView>
  );
}

/** Looking for an opponent. Leaving the screen stops it. */
function Searching() {
  const { s, lang, t } = useStore();
  const { stopMatch, score, rank, whyNot } = useFriends();
  const [sec, setSec] = useState(0);
  const stage = useMemo(() => stageName(packUnits(s.learn, (id) => s.best[id] != null), t), [s.best, s.learn, t]);
  useEffect(() => { const from = Date.now(), id = setInterval(() => setSec(Math.floor((Date.now() - from) / 1000)), 500); return () => clearInterval(id); }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { stopMatch(); return true; });
    return () => sub.remove();
  }, []);
  return (
    <View style={[S.pad, { flex: 1, justifyContent: 'center', alignItems: 'center' }]}>
      <Face look={s.look || FIRST_LOOK} name={t.you} id="me" size={120} />
      <Text style={[S.h2, { textAlign: 'center', marginTop: 16 }]} accessibilityLiveRegion="polite">{t.mtLook}</Text>
      <Text style={[S.sub, { textAlign: 'center' }]}>{t.mtStage(stage)}</Text>
      <Text style={[S.sub, { textAlign: 'center' }]}>{t.mtScore(pointsText(rank, score, lang))} · {sec} s</Text>
      <Text style={[S.sub, { textAlign: 'center' }]}>{whyNot ? t.mtWhy[whyNot] : t.mtLookS}</Text>
      <Text style={[S.sub, { textAlign: 'center' }]}>{t.mtBoth}</Text>
      <Pressable style={[S.btn, S.ghost, { marginTop: 16, alignSelf: 'stretch' }]} accessibilityRole="button" onPress={stopMatch}><Text style={S.ghostT}>{t.pkCancel}</Text></Pressable>
    </View>
  );
}

/** Friends, who is online, and the invite button. */
function Lobby() {
  const { s, t } = useStore();
  const { me, friends, notice, busy, removeFriend, sendInvite, startMatch } = useFriends();
  const { kid } = useAccount();
  const friendOnly = useLocalSearchParams<{ with?: string }>().with === 'friend'; // chose to play with a friend
  const [open, setOpen] = useState(''); // friend whose row is unfolded
  const [, redraw] = useState(0);
  const pause = Math.ceil(pauseLeft(s.games.rec, Date.now()) / 1000);
  useEffect(() => { if (!pause) return; const id = setTimeout(() => redraw((n) => n + 1), 1000); return () => clearTimeout(id); }, [pause]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={S.pad} keyboardShouldPersistTaps="handled">
        <Close onPress={() => goBack('/games')} label={t.goBack} />
        <Text style={S.h2}>{t.pkT}</Text>
        <Text style={S.sub}>{t.pkRules(ROUNDS, LIMIT / 1000)} {t.pkShared}</Text>
        {!pkConfigured && <View style={[S.note, { marginTop: 0, marginBottom: 14 }]}><Text style={S.noteT}>{t.pkNoServer}</Text></View>}
        {!!notice && <View style={[S.note, { marginTop: 0, marginBottom: 14 }]} accessibilityLiveRegion="polite"><Text style={[S.noteT, { color: C.ink }]}>{notice}</Text></View>}

        {me && !kid && !friendOnly && (
          <View style={[S.panel, { borderColor: C.red }]}>
            <Text style={st.label}>{t.mtGo}</Text>
            <Text style={[S.sub, { marginBottom: 6 }]}>{t.mtHow}</Text>
            <PkPoints />
            <Pressable style={[S.btn, (busy || pause > 0) && st.off]} disabled={busy || pause > 0} accessibilityRole="button" onPress={startMatch}><Text style={S.btnT}>{pause ? t.mtPauseIn(`${Math.floor(pause / 60)}:${String(pause % 60).padStart(2, '0')}`) : t.mtStart}</Text></Pressable>
          </View>
        )}
        {me && (
          <View style={S.panel}>
            <Text style={st.label}>{t.friends}</Text>
            {!friends.length && <Text style={[S.sub, { marginBottom: 0 }]}>{t.pkNoFriends}</Text>}
            {friends.map((f) => {
              const ok = f.online && !f.busy && canPlay(f);
              return (
                <View key={f.uid}>
                  <View style={st.item}>
                    <View><Face look={f.look} name={f.name} id={f.uid} size={44} /><View style={[st.on, { backgroundColor: f.online ? C.jade : C.line }]} /></View>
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

        <AddFriendPanel />
        <NamePanel />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Waiting for the answer, then game and result. */
function RoomView({ seat, onExit }: { seat: PkSeat; onExit: () => void }) {
  const [sharing, setSharing] = useState<PkResult | null>(null);
  const { s, lang, t, addXP, missed, set } = useStore();
  const { startMatch, score, rank } = useFriends();
  const [room, setRoom] = useState<Room | null>(null);
  const [online, setOnline] = useState(true);
  const [quitting, setQuitting] = useState(false);
  const [doneN, setDoneN] = useState(0); // last game whose result is on screen
  const last = useRef<Room | null>(null);
  const gone = useRef(false);
  const gain = useRef({ n: 0, xp: 0 });

  useEffect(() => {
    const stop = watchRoom(seat, (raw) => {
      const r = raw?.players ? { ...raw, players: Object.fromEntries(Object.entries(raw.players).map(([u, p]) => [u, { ...p, name: mask(p.name ?? '') }])) } : raw;
      if (r?.players?.[seat.uid]) { last.current = r; setRoom(r); }
      else if (last.current) { gone.current = true; onExit(); } // the room is gone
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
  // A friend is asked about everything both have finished, a matched opponent about the stage both are in.
  const { units, at } = useMemo(() => (!mineU || !oppU ? { units: [], at: -1 } : seat.rival || seat.bot ? rivalUnits(mineU, oppU) : { units: sharedUnits(mineU, oppU), at: -1 }), [mineU, oppU, seat.rival, seat.bot]);
  const enough = wordCount(units) >= ROUNDS;
  const qs = useMemo(() => (game && enough ? questions(units, game.seed) : []), [units, enough, game?.seed]);
  const canStart = enough && iAmReady && oppReady && !opp?.left && (!game || over);
  useEffect(() => { if (canStart) startGame(seat.code, nextN); }, [canStart, nextN]);

  const diff = room && game ? sum(ptsOf(room, game.n, seat.uid)) - sum(ptsOf(room, game.n, oppId)) : 0;
  const finished = !!game && (over ? doneN >= game.n || !!opp?.left : !!opp?.left);
  const won = finished && ((!!opp?.left && !over) || diff > 0); // leaving in the middle gives the game away
  useEffect(() => { if (won && room && game && !seat.bot) addWin(seat, room, game.n).then((pk) => set((x) => ({ ...x, games: { ...x.games, pk: Math.max(pk, x.games.pk) } }))); }, [won, game?.n]);

  // For matching: a game counts from its start, so leaving in the middle is a loss.
  const counted = useRef({ n: seat.back ?? 0, done: false });
  const tied = finished && !won && diff === 0;
  const rec = (f: (r?: PkRecord) => PkRecord) => set((x) => ({ ...x, games: { ...x.games, rec: f(x.games.rec) } }));
  const cards = useRef(0), before = useRef(0); // before this game ended
  useEffect(() => {
    if (!game || seat.bot) return;
    if (counted.current.n !== game.n) { counted.current = { n: game.n, done: false }; rec((r) => began(r, mineU ?? '')); set((x) => ({ ...x, shield: pkBegan(x.shield) })); if (seat.rival) keepOpen({ code: seat.code, uid: seat.uid, n: game.n }); }
    if (finished && !counted.current.done) { counted.current.done = true; dropOpen(); before.current = score; rec((r) => playedOut(r, won ? 1 : tied ? 0.5 : 0, mineU ?? '')); set((x) => { cards.current = cardsLeft(x.shield); return { ...x, shield: pkEnded(x.shield, won) }; }); }
  }, [game?.n, finished]);
  // Whoever leaves a matched game before the last question, also with the back button, pays for it.
  const running = useRef(false), unitsNow = useRef('');
  unitsNow.current = mineU ?? unitsNow.current;
  running.current = !!seat.rival && !!game && !over && !opp?.left;
  useEffect(() => () => { if (running.current && !gone.current) { dropOpen(); rec((r) => leftGame(r, unitsNow.current)); } }, []);
  const [told, setTold] = useState(false);
  const tellOn = () => { if (oppId && opp) { report(oppId, opp.name, readSign(opp.sign, t.signs) && opp.sign); block(oppId); setTold(true); onExit(); } };

  if (!room) return <View style={S.pad}><Close onPress={onExit} label={t.pkQuit} /><Text style={S.sub}>{t.pkConnecting}</Text></View>;

  const quitBox = quitting && (
    <View style={[S.note, { margin: 16 }]}>
      <Text style={S.noteT}>{running.current ? t.mtQuitS(QUIT_COST) : t.pkQuitS}</Text>
      <View style={[S.row, { marginTop: 10 }]}>
        <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={onExit}><Text style={S.ghostT}>{t.pkQuit}</Text></Pressable>
        <Pressable style={[S.btn, { flex: 1 }]} accessibilityRole="button" onPress={() => setQuitting(false)}><Text style={S.btnT}>{t.pkKeep}</Text></Pressable>
      </View>
    </View>
  );

  if (game && doneN < game.n && !opp?.left) return (<>
    {quitBox}
    <DuelRound key={game.n} room={room} game={game} qs={qs} seat={seat} online={online} topic={mineU && at >= 0 ? stageName(mineU, t, at) + (seat.bot ? ` · ${t.mtPractice}` : '') : undefined}
      onAnswer={(h, right) => {
        if (gain.current.n !== game.n) gain.current = { n: game.n, xp: 0 };
        if (right) gain.current.xp += addXP(5); else missed(h);
      }}
      onDone={() => setDoneN(game.n)} onQuit={() => setQuitting(true)} />
  </>);

  if (game) {
    const sides = [{ id: seat.uid, look: s.look || FIRST_LOOK, name: t.you, wins: room.players[seat.uid].wins, pts: ptsOf(room, game.n, seat.uid) }, { id: oppId ?? '', look: opp?.look, name: opp?.name ?? '', wins: opp?.wins ?? 0, pts: ptsOf(room, game.n, oppId) }];
    const tie = !won && diff === 0;
    return (<>
      <ScrollView contentContainerStyle={S.pad}>
        <Close onPress={onExit} label={t.pkQuit} />
        <Text style={[st.mark, !won && { color: C.mute }]}>{won ? '胜' : tie ? '平' : '负'}</Text>
        <Text style={[S.h2, { textAlign: 'center', marginBottom: 14 }]}>{won ? t.pkWin : tie ? t.pkTie : t.pkLose}</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {sides.map((p, k) => (
            <View key={k} style={[st.side, k === 0 && { borderColor: C.red }]}>
              <Face look={p.look} name={p.name} id={p.id} size={64} />
              <Text style={[st.label, { marginTop: 8 }]} numberOfLines={1}>{p.name}</Text>
              <Text style={st.total}>{sum(p.pts)}</Text>
              <Text style={{ color: C.mute }}>{t.pkRight(p.pts.filter((x) => x).length, ROUNDS)}</Text>
              {!seat.bot && <Text style={{ color: C.mute }}>{t.pkWins(p.wins)}</Text>}
              <View style={st.dots}>{p.pts.map((x, i) => <View key={i} style={[st.dot, { backgroundColor: x ? C.jade : C.line }]} />)}</View>
            </View>
          ))}
        </View>
        {!seat.bot && <View style={[S.panel, { marginTop: 12 }]}><PkPoints change={counted.current.done ? score - before.current : undefined} /></View>}
        {!seat.bot && <NextPiece kinds={['pk']} />}
        {!seat.bot && <ShieldPanel fresh={counted.current.done && cardsLeft(s.shield) > cards.current} />}
        {over && <Pressable testID="share" style={[S.btn, S.ghost, { marginTop: 12 }]} accessibilityRole="button" onPress={() => setSharing({ end: won ? 'won' : tie ? 'tied' : 'lost', look: readLook(s.look), mine: sides[0].pts.map((p) => p ?? 0), theirs: sum(sides[1].pts), rank: seat.bot ? '' : pointsText(rank, score, lang), bot: !!seat.bot })}><Text style={S.ghostT}>{INVITE_TEXT[lang].share}</Text></Pressable>}
        {sharing && <ShareSheet result={sharing} onClose={() => setSharing(null)} />}
        {gain.current.n === game.n && gain.current.xp > 0 && <View style={S.tip}><Text style={S.tipT}>+{gain.current.xp} XP</Text></View>}
        {seat.bot && <Text style={[S.sub, { textAlign: 'center', marginTop: 12, marginBottom: 0 }]}>{t.mtBotS}</Text>}
        {seat.bot && <Pressable style={[S.btn, { marginTop: 10 }]} accessibilityRole="button" onPress={startMatch}><Text style={S.btnT}>{t.mtReal}</Text></Pressable>}
        {seat.rival && opp && <Pressable style={st.report} disabled={told} accessibilityRole="button" onPress={tellOn}><Text style={{ color: C.mute, fontWeight: '700' }}>{t.sfOne}</Text></Pressable>}
      </ScrollView>
      <View style={S.foot}>
        {(opp?.left || (oppReady && !iAmReady)) && <View style={[S.note, { marginTop: 0, marginBottom: 10 }]} accessibilityLiveRegion="polite"><Text style={S.noteT}>{opp?.left ? t.pkLeft(opp.name) : t.pkOppAgain(opp?.name ?? '')}</Text></View>}
        <View style={[S.row, { marginTop: 0 }]}>
          <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={onExit}><Text style={S.ghostT}>{t.pkQuit}</Text></Pressable>
          {!opp?.left && <Pressable style={[S.btn, { flex: 1 }, iAmReady && st.off]} disabled={iAmReady} accessibilityRole="button" onPress={() => setReady(seat, nextN)}><Text style={[S.btnT, { textAlign: 'center' }]}>{iAmReady ? t.pkWaitOpp(opp?.name ?? '') : t.pkAgain}</Text></Pressable>}
        </View>
      </View>
    </>);
  }

  // No game yet: waiting for the answer. Both are ready as soon as the friend accepts.
  return (
    <View style={[S.pad, { flex: 1, justifyContent: 'center', alignItems: 'center' }]}>
      <Text style={st.mark}>战</Text>
      <Text style={[S.h2, { textAlign: 'center' }]}>{opp ? t.pkSoon : seat.rival ? t.pkConnecting : t.pkWaitAccept(seat.to?.name ?? '')}</Text>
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
  on: { position: 'absolute', right: -1, bottom: -1, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: C.card },
  off: { opacity: 0.4 },
  side: { flex: 1, borderWidth: 2, borderColor: C.line, borderRadius: 18, padding: 14, alignItems: 'center' },
  total: { fontSize: 38, fontWeight: '900', color: C.ink },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4, marginTop: 10 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  report: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60 },
});
