import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Face } from '../components/Avatar';
import { SocialGate } from '../components/AgeGate';
import { Icon } from '../components/Icon';
import { PartyDraw } from '../components/PartyDraw';
import { PartyQuiz } from '../components/PartyQuiz';
import { PartySpy } from '../components/PartySpy';
import { SafetyBar } from '../components/SafetyBar';
import { Course, levelsOf, levelTitle, UNITS } from '../lib/data';
import type { Strings } from '../lib/i18n';
import { unitTitle } from '../lib/quiz';
import { cleanName, NAME_MAX, packUnits, sharedUnits, wordCount } from '../lib/duel';
import { useFriends } from '../lib/friends';
import { actCount, courseOf, createParty, DRAW_WIN_MIN, drawUpTo, Game, joinParty, lastSeat, leaveParty, pairsUpTo, Party, PARTY_NAME_KEY, PartySeat, removePlayer, SEATS, startDraw, startQuiz, startSpy, watchParty } from '../lib/party';
import { FIRST_LOOK, played } from '../lib/look';
import { pkConfigured, roomError } from '../lib/room';
import { mask, safeParty, useBlocked } from '../lib/safety';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/games'));

const Close = ({ onPress, label }: { onPress: () => void; label: string }) => (
  <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button" accessibilityLabel={label} style={{ alignSelf: 'flex-start' }}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
);
const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={[st.chip, on && { backgroundColor: C.red, borderColor: C.redd }]}>
    <Text style={[st.bold, on && { color: '#fff' }]}>{label}</Text>
  </Pressable>
);

export default function PartyScreen() {
  const { t } = useStore();
  const { setInParty } = useFriends();
  const [seat, setSeat] = useState<PartySeat | null>(null);
  const [notice, setNotice] = useState('');
  const [left, setLeft] = useState(false); // after leaving, the link or invitation must not lead straight back in
  useEffect(() => { setInParty(!!seat); return () => setInParty(false); }, [!!seat]);
  return (
    <SafeAreaView style={S.screen}>
      {seat
        ? <RoomView key={seat.pin} seat={seat} onExit={(closed) => { setNotice(closed ? t.gmClosed : ''); setLeft(true); setSeat(null); }} />
        : <SocialGate close><Entry left={left} notice={notice} setNotice={setNotice} onSeat={setSeat} /></SocialGate>}
    </SafeAreaView>
  );
}

/** Join with a room number, or open a room. */
function Entry({ left, notice, setNotice, onSeat }: { left: boolean; notice: string; setNotice: (s: string) => void; onSeat: (s: PartySeat) => void }) {
  const { s, t, ready } = useStore();
  const { me } = useFriends();
  const params = useLocalSearchParams<{ pin?: string; join?: string }>();
  const [pin, setPin] = useState((left ? '' : params.pin ?? '').replace(/\D/g, '').slice(0, 6));
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const clean = cleanName(name);
  const off = !clean || busy || !pkConfigured;

  const enter = async (pinNow: string | null, nameNow = clean) => {
    setBusy(true); setNotice('');
    try {
      const who = { name: mask(nameNow), units: packUnits(s.learn, (id) => s.best[id] != null), look: s.look || FIRST_LOOK, sign: s.sign };
      const seat = pinNow ? await joinParty(pinNow, who) : await createParty(who);
      AsyncStorage.setItem(PARTY_NAME_KEY, nameNow).catch(() => {});
      onSeat(seat);
    } catch (e) {
      setNotice({ offline: t.pkNoNet, missing: t.gmNoRoom, full: t.gmFull, version: t.pkVersion }[roomError(e)]);
      setBusy(false);
    }
  };

  // My name from last time or from my friends profile; an accepted invitation goes straight in.
  const asked = useRef(false);
  useEffect(() => {
    if (!ready || asked.current) return;
    const invited = !left && params.join && params.pin;
    if (invited && !me) return; // the profile is still loading
    asked.current = true;
    (async () => {
      const known = await AsyncStorage.getItem(PARTY_NAME_KEY).catch(() => null);
      if (known) setName((n) => n || known);
      if (!pkConfigured || left) return;
      if (invited && me) { enter(invited, me.name); return; }
      const seat = await lastSeat();
      if (seat && (!params.pin || params.pin === seat.pin)) onSeat(seat);
    })();
  }, [ready, me]);
  useEffect(() => { if (me) setName((n) => n || me.name); }, [me?.name]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={S.pad} keyboardShouldPersistTaps="handled">
        <Close onPress={back} label={t.back} />
        <Text style={S.h2}>{t.gmT}</Text>
        <Text style={S.sub}>{t.gmS}</Text>
        {!pkConfigured && <View style={[S.note, st.gap]}><Text style={S.noteT}>{t.frNoServer}</Text></View>}
        {!!notice && <View style={[S.note, st.gap]} accessibilityLiveRegion="polite"><Text style={[S.noteT, { color: C.ink }]}>{notice}</Text></View>}
        <View style={S.panel}>
          <Text style={st.label}>{t.pkName}</Text>
          <TextInput style={st.input} value={name} maxLength={NAME_MAX} autoCorrect={false} placeholder={t.pkNameHint} placeholderTextColor={C.mute} accessibilityLabel={t.pkName} onChangeText={setName} />
        </View>
        <View style={S.panel}>
          <Text style={st.label}>{t.gmJoinT}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput style={[st.input, st.pinIn]} value={pin} maxLength={7} keyboardType="number-pad" placeholder={t.gmPin} placeholderTextColor={C.mute} accessibilityLabel={t.gmPin}
              onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 6))} />
            <Pressable style={[S.btn, (off || pin.length < 6) && st.off]} disabled={off || pin.length < 6} accessibilityRole="button" onPress={() => enter(pin)}><Text style={S.btnT}>{t.gmJoin}</Text></Pressable>
          </View>
        </View>
        <View style={S.panel}>
          <Text style={st.label}>{t.gmNewT}</Text>
          <Text style={S.sub}>{t.gmNewS}</Text>
          <Pressable style={[S.btn, S.ghost, off && st.off]} disabled={off} accessibilityRole="button" onPress={() => enter(null)}><Text style={S.ghostT}>{busy ? t.pkConnecting : t.gmNew}</Text></Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function RoomView({ seat, onExit }: { seat: PartySeat; onExit: (closed: boolean) => void }) {
  const { t, set } = useStore();
  const [raw, setParty] = useState<Party | null>(null);
  const blocked = useBlocked();
  const party = useMemo(() => raw && safeParty(raw, blocked), [raw, blocked]);
  const [online, setOnline] = useState(true);
  const [quitting, setQuitting] = useState(false);
  const last = useRef<Party | null>(null);
  const gone = useRef(false);

  const leave = () => { gone.current = true; leaveParty(seat, last.current?.host === seat.uid); };
  useEffect(() => {
    const stop = watchParty(seat, (p) => {
      if (p?.players?.[seat.uid]) { last.current = p; setParty(p); }
      else if (last.current && !gone.current) { gone.current = true; onExit(true); } // closed, or the host removed me
    }, setOnline);
    return () => { stop(); if (!gone.current) leave(); };
  }, [seat.pin]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setQuitting(true); return true; });
    return () => sub.remove();
  }, []);

  if (!party) return <View style={S.pad}><Close onPress={() => { leave(); onExit(false); }} label={t.gmQuit} /><Text style={S.sub}>{t.pkConnecting}</Text></View>;

  const host = party.host === seat.uid;
  const hostName = party.players[party.host]?.name ?? '';
  // Leaving in the middle of a drawing game loses it, so that a row of wins cannot be kept that way.
  const giveUp = () => {
    const g = party.game;
    if (g?.kind === 'draw' && g.i < g.count && g.order.length >= DRAW_WIN_MIN && g.order.includes(seat.uid)) set((x) => ({ ...x, games: played(x.games, 'draw', `${seat.pin}-${g.n}`, false) }));
  };
  const status = !online ? t.pkOffline : !host && !party.players[party.host]?.here ? t.gmHostGone(hostName) : '';
  const props = { party, seat, status, onQuit: () => setQuitting(true) };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      {quitting && (
        <View style={[S.note, { margin: 16 }]}>
          <Text style={S.noteT}>{host ? t.gmQuitHost : t.gmQuitS}</Text>
          <View style={[S.row, { marginTop: 10 }]}>
            <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={() => { giveUp(); leave(); onExit(false); }}><Text style={S.ghostT}>{t.gmQuit}</Text></Pressable>
            <Pressable style={[S.btn, { flex: 1 }]} accessibilityRole="button" onPress={() => setQuitting(false)}><Text style={S.btnT}>{t.gmStay}</Text></Pressable>
          </View>
        </View>
      )}
      <SafetyBar party={party} raw={raw!} seat={seat} />
      {party.game?.kind === 'quiz' || party.game?.kind === 'act' ? <PartyQuiz key={party.game.n} {...props} game={party.game} />
        : party.game?.kind === 'spy' ? <PartySpy key={party.game.n} {...props} game={party.game} />
        : party.game?.kind === 'draw' ? <PartyDraw key={party.game.n} {...props} game={party.game} />
        : <Lobby {...props} />}
    </KeyboardAvoidingView>
  );
}

/** Who is here, the room number, and for the host the choice of game. */
function Lobby({ party, seat, status, onQuit }: { party: Party; seat: PartySeat; status: string; onQuit: () => void }) {
  const { t } = useStore();
  const { friends, inviteToParty } = useFriends();
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState<Record<string, boolean>>({});
  const host = party.host === seat.uid;
  const uids = Object.keys(party.players);
  const free = friends.filter((f) => f.online && !f.busy && !party.players[f.uid]);

  const share = async () => {
    const link = Platform.OS === 'web' ? `${window.location.origin}/party?pin=${seat.pin}` : '';
    const message = t.gmShareMsg(seat.pin, link);
    try {
      if (Platform.OS === 'web' && !navigator.share) { await navigator.clipboard.writeText(message); setCopied(true); setTimeout(() => setCopied(false), 2000); }
      else await Share.share({ message });
    } catch { /* closed without sharing */ }
  };

  return (
    <ScrollView contentContainerStyle={S.pad}>
      <Close onPress={onQuit} label={t.gmQuit} />
      <View style={{ alignItems: 'center', marginBottom: 14 }}>
        <Text style={{ color: C.mute, fontWeight: '600' }}>{t.gmPin}</Text>
        <Text testID="pin" style={st.pin} selectable>{seat.pin.slice(0, 3)} {seat.pin.slice(3)}</Text>
        <Pressable style={st.share} accessibilityRole="button" onPress={share}><Text style={{ color: C.red, fontWeight: '800' }}>{copied ? t.gmCopied : t.gmShare}</Text></Pressable>
      </View>

      <View style={S.panel}>
        <Text style={st.label}>{t.gmPlayers(uids.length)}</Text>
        <View style={st.wrap}>
          {uids.map((u) => (
            <View key={u} style={[st.player, u === seat.uid && { borderColor: C.red }, !party.players[u].here && { opacity: 0.4 }]}>
              <Face look={party.players[u].look} name={party.players[u].name} id={u} size={36} />
              <Text style={st.bold}>{party.players[u].name}{u === party.host && <Text style={{ color: C.mute, fontWeight: '400' }}> · {t.gmHost}</Text>}</Text>
              {host && u !== seat.uid && <Pressable hitSlop={12} accessibilityRole="button" accessibilityLabel={t.gmKick(party.players[u].name)} onPress={() => removePlayer(seat.pin, u)}><Text style={{ color: C.mute, fontSize: 18 }}>×</Text></Pressable>}
            </View>
          ))}
        </View>
        {host && free.length > 0 && (<>
          <Text style={[st.label, { marginTop: 14 }]}>{t.gmInvite}</Text>
          <View style={st.wrap}>
            {free.map((f) => <Chip key={f.uid} label={sent[f.uid] ? `${f.name} · ${t.gmSent}` : `+ ${f.name}`} on={false}
              onPress={async () => { if (!sent[f.uid] && await inviteToParty(f, seat.pin)) { setSent((x) => ({ ...x, [f.uid]: true })); setTimeout(() => setSent((x) => ({ ...x, [f.uid]: false })), 30_000); } }} />)}
          </View>
        </>)}
      </View>

      {!!status && <View style={[S.note, st.gap]}><Text style={S.noteT}>{status}</Text></View>}
      {host ? <Choose party={party} seat={seat} /> : (<>
        <Text style={[S.sub, { textAlign: 'center' }]}>{t.gmWaitHost(party.players[party.host]?.name ?? '')}</Text>
        {gamesFor(t, courseOf(party)).map(({ k, name, about }) => <View key={k} style={S.panel}><Text style={st.label}>{name}</Text><Text style={[S.sub, { marginBottom: 0 }]}>{about}</Text></View>)}
      </>)}
    </ScrollView>
  );
}

const gamesFor = (t: Strings, c: Course) => ([
  { k: 'quiz', name: t.gmQuiz, about: t.gmQuizS },
  { k: 'act', name: t.gmAct, about: t.gmActS },
  { k: 'spy', name: t.gmSpy, about: t.gmSpyS(c) },
  { k: 'draw', name: t.gmDraw, about: t.gmDrawS(c) },
] as const).map((g) => ({ ...g, about: `${g.about} ${t.gmSize(...SEATS[g.k])}` }));
const ACT_MIN = 5; // different pictures, for a game about learned words only

function Choose({ party, seat }: { party: Party; seat: PartySeat }) {
  const { s, lang, t } = useStore();
  const c = s.learn, level = s.levels[c]; // the games use the course the host has open
  const LEVELS = levelsOf(c);
  const unitsOf = (l: number) => UNITS.filter((u) => u.c === c && u.lv === l);
  const [kind, setKind] = useState<Game['kind']>('quiz');
  const [lv, setLv] = useState(0); // 0 = what everyone has learned
  const [picked, setPicked] = useState<string[]>([]); // lesson ids; none = the whole level
  const [count, setCount] = useState(10);
  const [sec, setSec] = useState(20);
  const spyLevels = useMemo(() => LEVELS.filter((l) => pairsUpTo(c, l).length > pairsUpTo(c, l - 1).length), [c]);
  const drawLevels = useMemo(() => LEVELS.filter((l) => drawUpTo(c, l).length > drawUpTo(c, l - 1).length), [c]);
  const [drawLv, setDrawLv] = useState(() => (drawLevels.includes(level) ? level : drawLevels[0]));
  const [laps, setLaps] = useState(1);
  const [drawSec, setDrawSec] = useState(90);
  const upTo = (l: number) => UNITS.filter((u) => u.c === c && u.lv <= l);
  const actLevels = useMemo(() => LEVELS.filter((l) => actCount(upTo(l)) > actCount(upTo(l - 1))), [c]);
  const [actLv, setActLv] = useState(0); // 0 = what everyone has learned
  const [spyLv, setSpyLv] = useState(() => (spyLevels.includes(level) ? level : spyLevels[0]));

  const here = Object.keys(party.players).filter((u) => party.players[u].here);
  const packs = here.map((u) => party.players[u].units).join();
  const shared = useMemo(() => packs.split(',').reduce<typeof UNITS>((a, p) => { const x = sharedUnits(p, p); return a.filter((u) => x.includes(u)); }, UNITS), [packs]);
  const canShare = wordCount(shared) >= 10, canAct = actCount(shared) >= ACT_MIN;
  const actNow = actLv || (canAct ? 0 : actLevels.findLast((l) => l <= level) ?? actLevels[0]);
  const units = lv === 0 && canShare ? shared : unitsOf(lv || level).filter((u) => !picked.length || picked.includes(u.id));
  const [min, max] = SEATS[kind];
  const why = here.length < min ? t.gmNeed(min - here.length) : here.length > max ? t.gmTooMany(max) : '';
  const start = () => {
    if (kind === 'spy') { startSpy(seat.pin, here, c, spyLv).catch(() => {}); return; }
    if (kind === 'draw') { startDraw(seat.pin, here, c, drawLv, laps, drawSec).catch(() => {}); return; }
    const from = kind === 'act' ? (actNow ? upTo(actNow) : shared) : units, ids = new Set(from.map((u) => u.id));
    startQuiz(seat.pin, kind, packUnits(c, (id) => ids.has(id)), Math.min(count, kind === 'act' ? actCount(from) : wordCount(from)), sec);
  };

  const games = gamesFor(t, c);
  return (
    <View style={S.panel}>
      <View style={[st.wrap, { marginBottom: 12 }]}>
        {games.map(({ k, name }) => (
          <Pressable key={k} onPress={() => setKind(k)} accessibilityRole="button" accessibilityState={{ selected: kind === k }} style={[st.game, kind === k && { borderColor: C.red, backgroundColor: C.soft }]}>
            <View style={{ marginBottom: 6 }}><Icon name={k} size={42} /></View>
            <Text style={[st.bold, { textAlign: 'center' }]}>{name}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={S.sub}>{games.find((g) => g.k === kind)?.about}</Text>

      {(kind === 'quiz' || kind === 'act') && <Text style={st.label}>{t.gmFrom}</Text>}
      {kind === 'quiz' && (<>
        <View style={st.wrap}>
          {canShare && <Chip label={t.gmShared} on={lv === 0} onPress={() => setLv(0)} />}
          {levelsOf(c).map((l) => <Chip key={l} label={levelTitle(c, l)} on={lv === l || (lv === 0 && !canShare && l === level)} onPress={() => { setLv(l); setPicked([]); }} />)}
        </View>
        {(lv > 0 || !canShare) && (
          <FlatList horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }} contentContainerStyle={{ gap: 8 }} data={unitsOf(lv || level)} keyExtractor={(u) => u.id} extraData={picked}
            ListHeaderComponent={<Chip label={t.gmAllOf} on={!picked.length} onPress={() => setPicked([])} />}
            renderItem={({ item: u }) => <Chip label={u.lv === 1 ? unitTitle(u, lang) : t.gmLesson(u.n + 1)} on={picked.includes(u.id)}
              onPress={() => { setLv(lv || level); setPicked((p) => (p.includes(u.id) ? p.filter((x) => x !== u.id) : [...p, u.id])); }} />} />
        )}
      </>)}
      {kind === 'act' && (
        <View style={st.wrap}>
          {canAct && <Chip label={t.gmShared} on={actNow === 0} onPress={() => setActLv(0)} />}
          {actLevels.map((l, i) => <Chip key={l} label={i ? t.gmTo(levelTitle(c, l)) : levelTitle(c, l)} on={actNow === l} onPress={() => setActLv(l)} />)}
        </View>
      )}
      {kind === 'quiz' || kind === 'act' ? (<>
        <Text style={[st.label, st.up]}>{t.gmCount}</Text>
        <View style={st.wrap}>{[5, 10, 20].map((n) => <Chip key={n} label={String(n)} on={count === n} onPress={() => setCount(n)} />)}</View>
        <Text style={[st.label, st.up]}>{t.gmSec}</Text>
        <View style={st.wrap}>{[10, 20, 30].map((n) => <Chip key={n} label={`${n} s`} on={sec === n} onPress={() => setSec(n)} />)}</View>
      </>) : kind === 'draw' ? (<>
        <Text style={st.label}>{t.gmLevel}</Text>
        <View style={st.wrap}>{drawLevels.map((l) => <Chip key={l} label={levelTitle(c, l)} on={drawLv === l} onPress={() => setDrawLv(l)} />)}</View>
        <Text style={[st.label, st.up]}>{t.dwLaps}</Text>
        <View style={st.wrap}>{[1, 2, 3].map((n) => <Chip key={n} label={String(n)} on={laps === n} onPress={() => setLaps(n)} />)}</View>
        <Text style={[st.label, st.up]}>{t.dwSec}</Text>
        <View style={st.wrap}>{[60, 90, 120].map((n) => <Chip key={n} label={`${n} s`} on={drawSec === n} onPress={() => setDrawSec(n)} />)}</View>
      </>) : (<>
        <Text style={st.label}>{t.gmLevel}</Text>
        <View style={st.wrap}>{spyLevels.map((l) => <Chip key={l} label={levelTitle(c, l)} on={spyLv === l} onPress={() => setSpyLv(l)} />)}</View>
      </>)}
      <Pressable style={[S.btn, { marginTop: 18 }, !!why && st.off]} disabled={!!why} accessibilityRole="button" onPress={start}><Text style={S.btnT}>{why || t.gmStart}</Text></Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  bold: { fontWeight: '800', color: C.ink },
  label: { fontWeight: '800', color: C.ink, marginBottom: 8 },
  up: { marginTop: 16 },
  gap: { marginTop: 0, marginBottom: 14 },
  off: { opacity: 0.4 },
  input: { borderWidth: 2, borderColor: C.line, borderRadius: 12, padding: 12, fontSize: 16, color: C.ink },
  pinIn: { flex: 1, minWidth: 0, fontSize: 20, fontWeight: '700' },
  pin: { fontSize: 52, fontWeight: '900', color: C.ink, fontVariant: ['tabular-nums'] },
  share: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  player: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 2, borderColor: C.line, borderRadius: 12, minHeight: 44, paddingHorizontal: 12 },
  chip: { borderWidth: 2, borderColor: C.line, borderRadius: 12, minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' },
  game: { width: '47%', flexGrow: 1, borderWidth: 2, borderColor: C.line, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center' },
});
