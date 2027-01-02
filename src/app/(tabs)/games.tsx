import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { pointsText } from '../../components/PkPoints';
import { Icon, type IconName } from '../../components/Icon';
import { useAccount } from '../../lib/account';
import { useFriends } from '../../lib/friends';
import { readLook } from '../../lib/look';
import { pauseLeft } from '../../lib/match';
import { pkConfigured } from '../../lib/room';
import { useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';
import { useWide } from '../../lib/wide';

/** All games: find an opponent, play with a friend, or open a room. The screens behind ask for age and name where they need them. */
export default function Games() {
  const { s, lang, t } = useStore();
  const { wide } = useWide();
  const { age, kid, social } = useAccount();
  const { me, friends, notice, busy, clearNotice, startMatch, score, rank } = useFriends();
  const [, redraw] = useState(0);
  useFocusEffect(useCallback(() => clearNotice, []));
  const pause = Math.ceil(pauseLeft(s.games.rec, Date.now()) / 1000);
  useEffect(() => { if (!pause) return; const id = setTimeout(() => redraw((n) => n + 1), 1000); return () => clearTimeout(id); }, [pause]);

  const child = age === 'kid' || !!kid; // children only play with people they know
  const off = !pkConfigured || busy || pause > 0;
  const match = () => { if (!social || !me || startMatch()) router.push('/duel'); };

  return (
    <ScrollView style={S.screen} contentContainerStyle={[S.pad, wide && { width: '100%', maxWidth: 680, alignSelf: 'center', paddingTop: 40 }]}>
      {!pkConfigured && <View style={[S.note, st.gap]}><Text style={S.noteT}>{t.pkNoServer}</Text></View>}
      {!!notice && <View style={[S.note, st.gap]} accessibilityLiveRegion="polite"><Text style={[S.noteT, { color: C.ink }]}>{notice}</Text></View>}
      {!child && (
        <View style={st.hero}>
          <View style={st.vs} aria-hidden>
            <View style={st.face}><Avatar look={readLook(s.look)} size={92} /></View>
            <Text style={st.vsT}>VS</Text>
            <View style={[st.face, st.who]}><Text style={st.q}>?</Text></View>
          </View>
          <Text style={st.lead}>{t.gaS}</Text>
          {me && <Text style={{ color: '#fff', textAlign: 'center' }}>{t.mtScore(pointsText(rank, score, lang))}</Text>}
          <Pressable testID="match" style={[st.go, off && { opacity: 0.5 }]} disabled={off} accessibilityRole="button" onPress={match}>
            <Text style={st.goT}>{pause ? t.mtPauseIn(`${Math.floor(pause / 60)}:${String(pause % 60).padStart(2, '0')}`) : t.mtStart}</Text>
          </Pressable>
        </View>
      )}
      <Choice id="with-friend" icon="friends" title={t.gaFriend} text={t.pkS} more={friends.length ? t.frOnline(friends.filter((f) => f.online).length, friends.length) : ''}
        onPress={() => router.push({ pathname: '/duel', params: { with: 'friend' } })} />
      <Choice id="room" icon="room" title={t.gaRoom} text={t.gaRoomS} more={[t.gmQuiz, t.gmAct, t.gmSpy, t.gmDraw].join(' · ')} onPress={() => router.push('/party')} />
    </ScrollView>
  );
}

function Choice({ id, icon, title, text, more, onPress }: { id: string; icon: IconName; title: string; text: string; more: string; onPress: () => void }) {
  return (
    <Pressable testID={id} style={st.choice} accessibilityRole="button" onPress={onPress}>
      <View style={st.mark} aria-hidden><Icon name={icon} size={38} /></View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800', fontSize: 19, color: C.ink }}>{title}</Text>
        <Text style={{ color: C.mute, lineHeight: 20 }}>{text}</Text>
        {!!more && <Text style={{ color: C.red, fontWeight: '700', marginTop: 4 }}>{more}</Text>}
      </View>
      <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  gap: { marginTop: 0, marginBottom: 14 },
  hero: { backgroundColor: C.red, borderRadius: 24, padding: 20, gap: 12, marginBottom: 16 },
  vs: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  vsT: { color: C.gold, fontSize: 30, fontWeight: '900' },
  face: { borderRadius: 50, borderWidth: 4, borderColor: '#fff', backgroundColor: '#fff' },
  who: { width: 100, height: 100, alignItems: 'center', justifyContent: 'center', backgroundColor: C.redd },
  q: { color: '#fff', fontSize: 48, fontWeight: '900' },
  lead: { color: '#fff', fontSize: 16, lineHeight: 23, textAlign: 'center' },
  go: { backgroundColor: C.gold, borderRadius: 16, minHeight: 60, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, borderBottomColor: '#d9963a' },
  goT: { color: C.ink, fontWeight: '900', fontSize: 21 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 18, padding: 16, marginBottom: 14 },
  mark: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: C.soft },
});
