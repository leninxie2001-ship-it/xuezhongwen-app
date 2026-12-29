import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Face } from './Avatar';
import { useAccount } from '../lib/account';
import { useFriends } from '../lib/friends';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { useWide } from '../lib/wide';

/** A friend's PK invitation, on top of whatever screen is open. Accept goes straight into the game. */
export function InviteBanner() {
  const { t } = useStore();
  const { invite, accept, decline, busy } = useFriends();
  const { wide } = useWide();
  const { social } = useAccount();
  const path = usePathname();
  const top = useSafeAreaInsets().top;
  if (!invite || !social || path === '/ring') return null; // the alarm comes first
  const yes = async () => {
    if (invite.party) { decline(invite); router.push({ pathname: '/party', params: { pin: invite.party, join: '1' } }); return; }
    await accept(invite);
    if (path !== '/duel') router.push('/duel');
  };
  return (
    <View style={[st.box, { top: top + 8 }, wide && { top: 24, left: 'auto', right: 24, width: 400 }]} accessibilityRole="alert" accessibilityLiveRegion="assertive">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Face look={invite.look} name={invite.name} id={invite.from} size={52} />
      <View style={{ flex: 1 }}>
      <Text style={st.title}>{invite.party ? t.gmInvited(invite.name) : t.pkInvited(invite.name)}</Text>
      {!invite.party && <Text style={{ color: C.mute }}>{t.pkWins(invite.wins)}</Text>}
      </View></View>
      <View style={[S.row, { marginTop: 12 }]}>
        <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={() => decline(invite)}><Text style={S.ghostT}>{t.pkDecline}</Text></Pressable>
        <Pressable style={[S.btn, { flex: 1 }, busy && { opacity: 0.4 }]} disabled={busy} accessibilityRole="button" onPress={yes}><Text style={S.btnT}>{t.pkAccept}</Text></Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  box: { position: 'absolute', left: 12, right: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 2, borderColor: C.red, padding: 16, elevation: 12, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  title: { fontSize: 19, fontWeight: '800', color: C.ink },
});
