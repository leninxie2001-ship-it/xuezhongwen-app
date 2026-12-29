import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BY, Course } from '../lib/data';
import { aliveIn, clueError, clueMax, cluesOf, courseOf, nextTurn, Party, PartySeat, Secrets, sendClue, sendVote, setGame, spiesIn, SpyGame, verdict, votedOut, votesOf, watchSecret, watchSecrets } from '../lib/party';
import { fit, meaning } from '../lib/quiz';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { Face } from './Avatar';

// Beginnings that help a learner give a clue.
const STARTERS: Record<Course, string[]> = {
  zh: ['它很', '我喜欢', '它是', '每天'], en: ['It is ', 'I like ', 'You can ', 'Every day '], es: ['Es ', 'Me gusta ', 'Tiene ', 'Cada día '],
};

/** "Who is the undercover": one word each, clues in the language of the course, then a vote. The host's phone moves it on. */
export function PartySpy({ party, game, seat, status, onQuit }: { party: Party; game: SpyGame; seat: PartySeat; status: string; onQuit: () => void }) {
  const { t, lang } = useStore();
  const [secret, setSecret] = useState<Secrets[string] | null>(null);
  const [all, setAll] = useState<Secrets>({}); // host only
  const [shown, setShown] = useState(false);
  const [clue, setClue] = useState('');
  const [err, setErr] = useState('');
  const { uid, pin } = seat;
  const host = party.host === uid;
  const name = (u: string) => party.players[u]?.name ?? '—';

  useEffect(() => watchSecret(seat, setSecret), [pin, uid]);
  useEffect(() => (host ? watchSecrets(pin, setAll) : undefined), [pin, host]);
  useEffect(() => { setShown(false); setClue(''); setErr(''); }, [game.n]);

  const alive = aliveIn(party, game);
  const clues = cluesOf(party, game), votes = votesOf(party, game);
  const word = secret?.n === game.n ? BY[secret.w] : undefined;
  const c = word?.c ?? courseOf(party);
  const playing = game.order.includes(uid);
  const inGame = alive.includes(uid);
  const myTurn = game.phase === 'clue' && game.turn === uid && clues[uid] == null;
  const voters = alive.filter((u) => party.players[u].here);

  // ---- the host's phone moves the game on ----
  const deal = host ? spiesIn(game, all) : null;
  const put = (patch: Partial<SpyGame>) => setGame(pin, { ...game, ...patch });
  const end = (win: 'civ' | 'spy', patch: Partial<SpyGame> = {}) => deal && put({
    ...patch, phase: 'end', turn: '', win, words: deal.words, spies: Object.fromEntries(deal.spies.map((u) => [u, true])),
  });
  const closeVote = () => {
    if (!deal) return;
    const last = votedOut(votes, alive);
    const patch = { last, lastSpy: deal.spies.includes(last), out: last ? { ...game.out, [last]: true } : game.out ?? {} };
    const win = verdict(alive.filter((u) => u !== last), deal.spies);
    if (win) end(win, patch); else put({ ...patch, phase: 'out', turn: '' });
  };
  useEffect(() => {
    if (!deal || game.phase === 'end') return;
    const win = verdict(alive, deal.spies); // someone may have left the room
    if (win) { end(win, { last: '', lastSpy: false }); return; }
    if (game.phase === 'clue') {
      const next = nextTurn(party, game);
      if (!next) put({ phase: 'vote', turn: '' });
      else if (next !== game.turn) put({ turn: next });
    }
    if (game.phase === 'vote' && voters.length && voters.every((u) => votes[u])) closeVote();
  }, [party, all]);

  const write = (v: string) => { setClue(v); setErr(''); };
  const send = async (text: string | true) => {
    const say = text === true ? text : text.trim();
    if (!say || !word) return;
    const bad = say !== true && clueError(word, say);
    if (bad) { setErr(bad === 'word' ? t.spNoWord : t.dwScript(c)); return; }
    setErr('');
    if (await sendClue(seat, game, say)) setClue(''); else setErr(t.pkNoNet);
  };

  const wordBox = (label: string, h: string | undefined) => {
    const w = h ? BY[h] : undefined;
    return w && (
      <View style={st.word}>
        <Text style={st.small}>{label}</Text>
        <Text style={[st.hz, { fontSize: fit(w, 44, 130) }]} adjustsFontSizeToFit numberOfLines={1}>{w.h}</Text>
        <Text style={{ color: C.red, fontWeight: '600' }}>{w.p}</Text>
        <Text style={{ color: C.ink, textAlign: 'center' }}>{meaning(w, lang)}</Text>
      </View>
    );
  };
  const voteList = (game.phase === 'out' || game.phase === 'end') && Object.keys(votes).length > 0 && (
    <View style={S.panel}>{Object.entries(votes).map(([by, to]) => <Text key={by} style={{ color: C.ink, lineHeight: 24 }}>{name(by)} → {name(to)}</Text>)}</View>
  );
  const lastLine = game.last == null ? null : game.last === '' ? (game.phase === 'out' ? t.spTie : null)
    : `${t.spOut(name(game.last))} ${game.lastSpy ? t.spWasSpy : t.spWasCiv}`;

  let foot: React.ReactNode = null;
  if (game.phase === 'end') {
    foot = host ? <Btn label={t.gmBack} onPress={() => setGame(pin, null)} /> : <Text style={st.status}>{t.pkWaitOpp(name(party.host))}</Text>;
  } else if (game.phase === 'out' && host) {
    foot = <Btn label={t.spNextRound} onPress={() => { const { skip, last, lastSpy, ...g } = game; setGame(pin, { ...g, round: game.round + 1, phase: 'clue', turn: '' }); }} />;
  } else if (host && game.phase === 'clue' && game.turn && !myTurn) {
    foot = <Btn ghost label={t.spSkip} onPress={() => put({ skip: { ...game.skip, [game.turn]: true } })} />;
  } else if (host && game.phase === 'vote') {
    foot = <Btn ghost label={t.spClose} onPress={closeVote} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[S.pad, { paddingBottom: 8 }]} keyboardShouldPersistTaps="handled">
        <View style={st.head}>
          <Pressable onPress={onQuit} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.gmQuit}><Text style={st.x}>×</Text></Pressable>
          <Text style={[S.h2, { flex: 1, fontSize: 22, marginTop: 0, marginBottom: 0 }]}>{t.gmSpy}</Text>
          <Text style={st.bold}>{t.spRound(game.round)}</Text>
        </View>

        {game.phase === 'end' ? (<>
          <Text style={[st.mark, game.win === 'spy' && { color: C.ink }]}>{game.win === 'civ' ? '破' : '隐'}</Text>
          <Text style={[S.h2, { textAlign: 'center' }]}>{game.win === 'civ' ? t.spCivWin : t.spSpyWin}</Text>
          <Text style={[S.sub, { textAlign: 'center' }]}>{t.spSpies}: <Text style={st.bold}>{Object.keys(game.spies ?? {}).map(name).join(', ')}</Text></Text>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
            {wordBox(t.spCivWord, game.words?.civ)}
            {wordBox(t.spSpyWord, game.words?.spy)}
          </View>
        </>) : !playing ? <View style={[S.note, st.gap]}><Text style={S.noteT}>{t.spWatch}</Text></View> : (<>
          <Pressable testID="secret" style={st.secret} accessibilityRole="button" onPress={() => setShown(!shown)}>
            <Text style={st.small}>{t.spWordT} · {shown ? t.spHide : t.spTap}</Text>
            {shown && word ? (<>
              <Text testID="word" style={[st.hz, { fontSize: fit(word, 44) }]} adjustsFontSizeToFit numberOfLines={1}>{word.h}</Text>
              <Text style={{ color: C.red, fontWeight: '600' }}>{word.p} · <Text style={{ color: C.ink }}>{meaning(word, lang)}</Text></Text>
            </>) : <Text style={[st.hz, { color: C.line }]}>？</Text>}
          </Pressable>
          {!inGame && <View style={[S.note, st.gap]}><Text style={S.noteT}>{t.spOutMe}</Text></View>}
        </>)}

        {lastLine && (game.phase === 'out' || game.phase === 'end') && <View style={[S.tip, { marginTop: 0 }]}><Text style={S.tipT}>{lastLine}</Text></View>}
        {voteList}

        {myTurn && (
          <View style={[S.panel, { borderColor: C.red }]}>
            <Text style={[st.bold, { marginBottom: 10 }]}>{t.spTurnMe(c)}</Text>
            <TextInput style={st.input} value={clue} maxLength={clueMax(c)} placeholder={t.spClue(c)} placeholderTextColor={C.mute} accessibilityLabel={t.spClue(c)}
              autoCorrect={false} onChangeText={write} onSubmitEditing={() => send(clue)} />
            <View style={st.starters}>
              {STARTERS[c].map((x) => <Pressable key={x} style={st.chip} accessibilityRole="button" onPress={() => write(x)}><Text style={st.bold}>{x.trim()}…</Text></Pressable>)}
            </View>
            {!!err && <Text style={{ color: C.bad, marginBottom: 8 }}>{err}</Text>}
            <Btn label={t.spSend} off={!clue.trim()} onPress={() => send(clue)} />
            <Pressable style={st.link} accessibilityRole="button" onPress={() => send(true)}><Text style={{ color: C.red, fontWeight: '700' }}>{t.spSaid}</Text></Pressable>
          </View>
        )}
        {game.phase === 'clue' && !myTurn && !!game.turn && <Text style={st.status}>{t.spTurn(name(game.turn))}</Text>}

        {Object.keys(clues).length > 0 && (
          <View style={S.panel}>
            <Text style={[st.bold, { marginBottom: 6 }]}>{t.spClues}</Text>
            {game.order.filter((u) => clues[u] != null).map((u) => (
              <Text key={u} style={{ color: C.ink, fontSize: 17, lineHeight: 28 }}><Text style={{ color: C.mute, fontSize: 14 }}>{name(u)}: </Text>{clues[u] === true ? <Text style={{ color: C.mute }}>({t.spLoud})</Text> : clues[u]}</Text>
            ))}
          </View>
        )}

        {game.phase === 'vote' && (
          <View style={S.panel}>
            <Text style={[st.bold, { fontSize: 18 }]}>{t.spVoteT}</Text>
            <Text style={S.sub}>{t.spVoteS}</Text>
            {inGame && alive.filter((u) => u !== uid).map((u) => (
              <Pressable key={u} testID={`vote-${name(u)}`} disabled={!!votes[uid]} accessibilityRole="button" accessibilityState={{ selected: votes[uid] === u }}
                onPress={() => sendVote(seat, game, u)} style={[st.vote, votes[uid] === u && { borderColor: C.red, backgroundColor: C.soft }, !!votes[uid] && votes[uid] !== u && { opacity: 0.5 }]}>
                <Face look={party.players[u]?.look} name={name(u)} id={u} size={36} />
                <Text style={st.bold}>{name(u)}</Text>
              </Pressable>
            ))}
            <Text style={st.status}>{t.spVoted(voters.filter((u) => votes[u]).length, voters.length)}</Text>
          </View>
        )}
        {game.phase === 'out' && !host && <Text style={st.status}>{t.pkWaitOpp(name(party.host))}</Text>}
        {!!status && <Text style={st.status}>{status}</Text>}
      </ScrollView>
      {foot && <View style={S.foot}>{foot}</View>}
    </View>
  );
}

const Btn = ({ label, onPress, ghost, off }: { label: string; onPress: () => void; ghost?: boolean; off?: boolean }) => (
  <Pressable style={[S.btn, ghost && S.ghost, off && { opacity: 0.4 }]} disabled={off} accessibilityRole="button" onPress={onPress}><Text style={ghost ? S.ghostT : S.btnT}>{label}</Text></Pressable>
);

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  x: { fontSize: 30, color: C.mute, width: 32 },
  bold: { fontWeight: '800', color: C.ink },
  small: { color: C.mute, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  gap: { marginTop: 0, marginBottom: 14 },
  secret: { borderWidth: 2, borderColor: C.line, borderRadius: 20, minHeight: 132, padding: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  hz: { fontSize: 44, fontWeight: '900', color: C.ink },
  mark: { fontSize: 84, fontWeight: '900', color: C.red, textAlign: 'center' },
  word: { flex: 1, borderWidth: 2, borderColor: C.line, borderRadius: 18, padding: 12, alignItems: 'center' },
  input: { borderWidth: 2, borderColor: C.line, borderRadius: 12, padding: 12, fontSize: 18, color: C.ink },
  starters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 10 },
  chip: { borderWidth: 2, borderColor: C.line, borderRadius: 12, minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  vote: { borderWidth: 2, borderColor: C.line, borderRadius: 14, minHeight: 52, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  status: { color: C.mute, textAlign: 'center', paddingVertical: 8 },
});
