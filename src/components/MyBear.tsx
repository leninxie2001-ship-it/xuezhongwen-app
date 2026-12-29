import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { LOOK_TEXT, readLook } from '../lib/look';
import { useStore } from '../lib/store';
import { S } from '../lib/theme';
import { Avatar } from './Avatar';

/** My bear and the way to the dressing room, on the account page. */
export function MyBear() {
  const { s, lang } = useStore();
  return (
    <View style={[S.panel, { flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
      <Avatar look={readLook(s.look)} size={72} />
      <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={() => router.push('/look')}><Text style={S.ghostT}>{LOOK_TEXT[lang].change}</Text></Pressable>
    </View>
  );
}
