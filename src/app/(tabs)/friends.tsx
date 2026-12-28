import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SocialGate } from '../../components/AgeGate';
import { AddFriendPanel, NamePanel, PrivacyPanel } from '../../components/FriendPanels';
import { canPlay, Friend, useFriends } from '../../lib/friends';
import { pkConfigured } from '../../lib/room';
import { block, report } from '../../lib/safety';
import { monday, today, useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';
import { useWide } from '../../lib/wide';

const GOAL_EACH = 600; // weekly XP per person, about two full days
const COLORS = ['#0c7a58', '#2f6fd6', '#c2410c', '#7c3aed', '#b45309'];
const colorOf = (uid: string) => COLORS[[...uid].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

export default function FriendsTab() {
  return <SocialGate><Friends /></SocialGate>;
}

function Friends() {
  const { s, t } = useStore();
  const { wide, rail } = useWide();
  const { me, friends, notice, busy, clearNotice, removeFriend, sendInvite } = useFriends();
  const [open, setOpen] = useState(''); // friend whose details are unfolded
  useFocusEffect(useCallback(() => clearNotice, []));

  const myXP = s.week.k === monday() ? s.week.xp : 0;
  const dayXP = s.day.d === today() ? s.day.xp : 0;
  type Row = { key: string; name: string; xp: number; f?: Friend };
  const mine: Row = { key: 'me', name: t.you, xp: myXP };
  const list = [mine, ...friends.map((f): Row => ({ key: f.uid, name: f.name, xp: f.xp, f }))].sort((a, b) => b.xp - a.xp);
  const above = list[list.indexOf(mine) - 1];
  const total = list.reduce((a, x) => a + x.xp, 0);
  const goal = GOAL_EACH * list.length;
  const invite = async (f: Friend) => { if (await sendInvite(f)) router.push('/duel'); };

  return (
    <KeyboardAvoidingView style={S.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[S.pad, wide && S.page]} keyboardShouldPersistTaps="handled">
        <Text style={S.h2}>{t.frT}</Text>
        <Text style={S.sub}>{t.frS}</Text>
        {!pkConfigured && <View style={[S.note, st.gap]}><Text style={S.noteT}>{t.frNoServer}</Text></View>}
        {!!notice && <View style={[S.note, st.gap]} accessibilityLiveRegion="polite"><Text style={[S.noteT, { color: C.ink }]}>{notice}</Text></View>}
        <View style={S.tip}><Text style={S.tipT}>{!friends.length ? t.frAlone : above ? t.beat(above.xp - myXP + 1, above.name) : t.lead}</Text></View>

        <View style={rail && st.cols}><View style={rail && { flex: 3 }}>
        <View style={S.panel}>
          {friends.length > 0 && <Text testID="online" style={[st.name, { paddingHorizontal: 8, marginBottom: 6 }]}>{t.frOnline(friends.filter((f) => f.online).length, friends.length)}</Text>}
          {list.map(({ key, name, xp, f }, k) => (
            <View key={key}>
              <Pressable disabled={!f} accessibilityRole={f ? 'button' : undefined} accessibilityState={f && { expanded: open === key }}
                onPress={() => setOpen(open === key ? '' : key)} style={[st.row, !f && st.me]}>
                <Text style={st.rank}>{k + 1}</Text>
                <View style={[st.face, { backgroundColor: f ? colorOf(f.uid) : C.red }]}><Text style={st.faceT}>{[...name][0]}</Text>
                  {f?.online && <View style={st.on} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.name} numberOfLines={1}>{name}</Text>
                  <Text style={st.small}>{!f ? `${dayXP}/300 XP · ${t.today}` : <><Text style={f.online && { color: C.jade, fontWeight: '800' }}>{f.online ? '●' : '○'} {!f.online ? t.pkAway : f.busy ? t.pkBusy : t.pkOnline}</Text> · {t.pkWins(f.wins)}</>}</Text>
                </View>
                <Text style={st.name}>{xp} XP</Text>
              </Pressable>
              {f && open === key && (
                <View style={st.more}>
                  <Text style={{ color: C.ink }}>{t.frLessons(f.lessons)} · {t.frCommon(f.common)}</Text>
                  <View style={[S.row, { marginTop: 10 }]}>
                    <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={() => { setOpen(''); removeFriend(f.uid); }}>
                      <Text style={[S.ghostT, { color: C.bad, fontSize: 15 }]}>{t.pkRemove}</Text>
                    </Pressable>
                    <Pressable style={[S.btn, { flex: 1 }, (!f.online || f.busy || !canPlay(f) || busy) && { opacity: 0.4 }]} disabled={!f.online || f.busy || !canPlay(f) || busy}
                      accessibilityRole="button" onPress={() => invite(f)}>
                      <Text style={[S.btnT, { fontSize: 15 }]}>PK</Text>
                    </Pressable>
                  </View>
                  <Pressable style={st.report} accessibilityRole="button" onPress={() => { setOpen(''); report(f.uid, f.name); block(f.uid); removeFriend(f.uid); }}>
                    <Text style={{ color: C.mute, fontWeight: '700' }}>{t.sfOne}</Text>
                  </Pressable>
                </View>
              )}
            </View>
          ))}
        </View>

        {friends.length > 0 && (
          <View style={S.panel}>
            <Text style={st.name}>{t.team} · {Math.min(total, goal)}/{goal} XP</Text>
            <Text style={[S.sub, { marginBottom: 8 }]}>{t.teamS}</Text>
            <View style={S.bar}><View style={[S.barFill, { width: `${Math.min(100, (total / goal) * 100)}%` }]} /></View>
          </View>
        )}
        {/* The first time, only the name is asked; after that my friend code exists. */}
        {pkConfigured && (me ? <AddFriendPanel /> : <NamePanel />)}

        </View><View style={rail && { flex: 2 }}>
        <View style={[S.panel, { borderColor: C.red }]}>
          <Text style={{ fontWeight: '800', fontSize: 18, color: C.ink }}>{t.pkT}</Text>
          <Text style={[S.sub, { marginTop: 4 }]}>{t.pkS}</Text>
          <Pressable style={S.btn} accessibilityRole="button" onPress={() => router.push('/duel')}><Text style={S.btnT}>{t.pkGo}</Text></Pressable>
        </View>
        <View style={[S.panel, { borderColor: C.red }]}>
          <Text style={{ fontWeight: '800', fontSize: 18, color: C.ink }}>{t.gmT}</Text>
          <Text style={[S.sub, { marginTop: 4 }]}>{t.gmS} {t.gmQuiz} · {t.gmSpy} · {t.gmDraw}</Text>
          <Pressable style={S.btn} accessibilityRole="button" onPress={() => router.push('/party')}><Text style={S.btnT}>{t.gmGo}</Text></Pressable>
        </View>
        <View style={S.panel}>
          <Text style={[st.name, { marginBottom: 6 }]}>{t.rules}</Text>
          {[t.r1, t.r2, t.r3, t.r4].map((r) => <Text key={r} style={{ color: C.ink, lineHeight: 24 }}>• {r}</Text>)}
        </View>
        <PrivacyPanel />
        </View></View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  gap: { marginTop: 0, marginBottom: 4 },
  cols: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
  me: { backgroundColor: C.soft, borderColor: C.red },
  rank: { minWidth: 22, textAlign: 'center', fontWeight: '800', color: C.mute },
  face: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  faceT: { color: '#fff', fontWeight: '800', fontSize: 18 },
  on: { position: 'absolute', right: -1, bottom: -1, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: C.card, backgroundColor: C.jade },
  report: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  name: { fontWeight: '800', color: C.ink },
  small: { color: C.mute, fontSize: 13 },
  more: { backgroundColor: C.soft, borderRadius: 14, padding: 12, marginTop: 4, marginBottom: 8 },
});
