import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFriends } from '../lib/friends';
import { INVITE_TEXT } from '../lib/invite';
import { LOOK_TEXT, nextPiece, readLook, Won } from '../lib/look';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { useWide } from '../lib/wide';
import { Avatar } from './Avatar';
import { dressed, useGift } from './Gift';

const TABS = ['/', '/review', '/speak', '/games', '/friends', '/me', '/alarm'];

/** "You earned something for your bear": waits for the tabs, so that no lesson or game is interrupted. */
export function NewPiece() {
  const { s, lang, t, ready, set } = useStore();
  const { invite } = useFriends();
  const { wide } = useWide();
  const path = usePathname();
  const bottom = useSafeAreaInsets().bottom;
  const due = useGift();
  const [later, setLater] = useState(false);
  // It covers a part of the page, so it goes by itself. The pieces stay marked as new at the bear until they are looked at.
  const [seen, setSeen] = useState(0);
  const tab = TABS.includes(path), n = s.fresh.length, up = ready && !invite && tab && n > seen && (!due || later);
  useEffect(() => { if (!n) setSeen(0); }, [n]);
  useEffect(() => { if (!up) return; const id = setTimeout(() => setSeen(n), 9000); return () => clearTimeout(id); }, [up, n]);
  if (!ready || invite || !tab) return null;
  if (due && !later) {
    const y = INVITE_TEXT[lang];
    return (
      <View testID="gift" style={[st.box, { bottom: bottom + 72 }, wide && { bottom: 24, left: 'auto', right: 24, width: 400 }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <Avatar look={dressed(s.look)} size={60} />
        <Text style={{ flex: 1, fontWeight: '800', color: C.ink }}>{y.due}</Text>
        <Pressable style={[S.btn, { minHeight: 44 }]} accessibilityRole="button" onPress={() => router.push('/invite')}><Text style={[S.btnT, { fontSize: 15 }]}>{y.get}</Text></Pressable>
        <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={t.sfClose} onPress={() => setLater(true)}><Text style={{ fontSize: 24, color: C.mute }}>×</Text></Pressable>
      </View>
    );
  }
  if (!up) return null;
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

/** On the result of a game: how far the next piece is. */
export function NextPiece({ kinds }: { kinds: Won[] }) {
  const { s, lang } = useStore();
  const x = LOOK_TEXT[lang], n = nextPiece(kinds, s.games, s.got);
  if (!n) return null;
  const [part, v] = n.id.split(':');
  return (
    <View style={[S.panel, { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }]}>
      <Avatar look={{ ...readLook(s.look), [part]: v }} size={56} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.mute, fontSize: 13 }}>{x.next}</Text>
        <Text style={{ fontWeight: '800', color: C.ink }}>{x.names[n.id]}</Text>
        <Text style={{ color: C.mute, fontSize: 13 }} testID="next">{x.goal(n.goal)} · {x.now(n.have, n.goal)}</Text>
        <View style={[S.bar, { height: 6, marginTop: 6 }]}><View style={[S.barFill, { width: `${Math.min(100, (n.have / n.goal.need) * 100)}%` }]} /></View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  box: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 2, borderColor: C.gold, padding: 12, elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
});
