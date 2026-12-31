import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAccount } from '../lib/account';
import { useFriends } from '../lib/friends';
import { GIFT, INVITE_TEXT, useJoined } from '../lib/invite';
import { gain, Look, readLook } from '../lib/look';
import { pkConfigured } from '../lib/room';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { Avatar } from './Avatar';

/** A look with the two presents on. */
export const dressed = (look: string): Look => ({ ...readLook(look), hat: 'posy', frame: 'pair' });

/** Looks after the presents while the app is open. True when somebody new can collect theirs. */
export function useGift() {
  const { s, set, ready } = useStore();
  const { me } = useFriends();
  const { age, social } = useAccount();
  const has = GIFT.every((id) => s.got.includes(id));
  const joined = useJoined(ready && !has ? me?.uid : undefined);
  const learned = !!s.came && Object.keys(s.best).length > 0;
  // Somebody came with my link. Or: a child without permission to meet others came with a link. That child gets the presents, and nothing leaves the phone.
  const give = joined > 0 || (learned && age === 'kid' && !social);
  useEffect(() => { if (ready && give && !has) set((x) => gain(x, GIFT)); }, [ready, give, has]);
  return pkConfigured && ready && learned && (age === 'unknown' || (age !== 'loading' && social));
}

/** On the Friends tab: the way to my link. */
export function InviteEntry() {
  const { s, lang } = useStore();
  const x = INVITE_TEXT[lang];
  return (
    <Pressable testID="invite" style={[S.panel, st.row]} accessibilityRole="button" onPress={() => router.push('/invite')}>
      <Avatar look={dressed(s.look)} size={64} />
      <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{x.entry}</Text><Text style={{ color: C.mute }}>{x.entryS}</Text></View>
      <Text style={{ fontWeight: '800', fontSize: 20, color: C.red }}>›</Text>
    </Pressable>
  );
}

/** On the start screen of somebody who opened a link. */
export function InvitedHello() {
  const { s, lang } = useStore();
  const x = INVITE_TEXT[lang];
  if (!s.came) return null;
  return (
    <View testID="hello" style={[st.row, st.hello]}>
      <Avatar look={dressed(s.look)} size={64} />
      <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{x.hello}</Text><Text style={{ color: C.ink, lineHeight: 20 }}>{x.helloS}</Text></View>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hello: { backgroundColor: C.soft, borderRadius: 16, padding: 12, marginBottom: 16 },
});
