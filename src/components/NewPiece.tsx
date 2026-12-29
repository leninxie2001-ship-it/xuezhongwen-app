import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFriends } from '../lib/friends';
import { LOOK_TEXT, readLook } from '../lib/look';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { useWide } from '../lib/wide';
import { Avatar } from './Avatar';

const TABS = ['/', '/review', '/speak', '/friends', '/alarm'];

/** "You earned something for your bear": waits for the tabs, so that no lesson or game is interrupted. */
export function NewPiece() {
  const { s, lang, t, ready, set } = useStore();
  const { invite } = useFriends();
  const { wide } = useWide();
  const path = usePathname();
  const bottom = useSafeAreaInsets().bottom;
  if (!ready || !s.fresh.length || invite || !TABS.includes(path)) return null;
  const x = LOOK_TEXT[lang];
  // The bear shows the newest piece on it.
  const [part, v] = s.fresh[s.fresh.length - 1].split(':');
  const hide = () => set((y) => ({ ...y, fresh: [] }));
  return (
    <View style={[st.box, { bottom: bottom + 72 }, wide && { bottom: 24, left: 'auto', right: 24, width: 400 }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Avatar look={{ ...readLook(s.look), [part]: v }} size={60} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800', color: C.ink }}>{x.fresh(s.fresh.length)}</Text>
        <Text style={{ color: C.mute }} numberOfLines={2}>{s.fresh.map((id) => x.names[id]).join(' · ')}</Text>
      </View>
      <Pressable style={[S.btn, { minHeight: 44 }]} accessibilityRole="button" onPress={() => router.push('/look')}><Text style={[S.btnT, { fontSize: 15 }]}>{x.see}</Text></Pressable>
      <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={t.sfClose} onPress={hide}><Text style={{ fontSize: 24, color: C.mute }}>×</Text></Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  box: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 2, borderColor: C.gold, padding: 12, elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
});
