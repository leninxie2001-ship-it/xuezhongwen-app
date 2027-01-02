import { router } from 'expo-router';
import { BottomTabBar, type BottomTabBarProps, Tabs } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { Bear } from '../../components/Bear';
import { CourseSheet, TITLE } from '../../components/CourseSheet';
import { Icon, type IconName } from '../../components/Icon';
import { LangSwitch } from '../../components/LangSwitch';
import { StreakSheet } from '../../components/StreakSheet';
import { Welcome } from '../../components/Welcome';
import { useAccount } from '../../lib/account';
import { readLook } from '../../lib/look';
import { hasProgress, useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';
import { useWide } from '../../lib/wide';

function Header() {
  const [open, setOpen] = useState(false);
  const [streak, setStreak] = useState(false);
  const { s, t, set, streakNow } = useStore();
  const top = useSafeAreaInsets().top, { width } = useWindowDimensions(); // on a narrow phone the language is only on My page
  const chip = { backgroundColor: 'rgba(0,0,0,.18)', borderRadius: 99, paddingVertical: 5, paddingHorizontal: 11 } as const;
  return (
    <View style={{ backgroundColor: C.red, paddingTop: top + 8, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${TITLE[s.learn]}. ${t.course}`} style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Bear size={30} />
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900', flexShrink: 1 }} numberOfLines={1}>{TITLE[s.learn]} ▾</Text>
      </Pressable>
      <Pressable style={chip} hitSlop={{ top: 10, bottom: 10 }} onPress={() => setStreak(true)} accessibilityRole="button" accessibilityLabel={t.stT(streakNow())} testID="streak">
        <Text style={{ color: '#fff', fontWeight: '800', userSelect: 'none' }}>🔥 {t.days(streakNow())}</Text>
      </Pressable>
      <View style={chip}><Text style={{ color: '#fff', fontWeight: '800' }}>{s.xp} XP</Text></View>
      {s.learn === 'zh' && width >= 360 && <Pressable onPress={() => set((x) => ({ ...x, lang: x.lang === 'en' ? 'es' : 'en' }))}
        style={{ borderWidth: 2, borderColor: 'rgba(255,255,255,.7)', borderRadius: 10, paddingVertical: 4, paddingHorizontal: 10 }}>
        <Text style={{ color: '#fff', fontWeight: '800' }}>{s.lang === 'en' ? 'ES' : 'EN'}</Text>
      </Pressable>}
      <Pressable onPress={() => router.navigate('/me')} accessibilityRole="button" accessibilityLabel={t.meT} hitSlop={8}
        style={{ borderRadius: 20, borderWidth: 2, borderColor: '#fff' }}>
        <Avatar look={readLook(s.look)} size={32} />
      </Pressable>
      <StreakSheet open={streak} onClose={() => setStreak(false)} />
      <CourseSheet open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

/** The menu on a computer. It also holds what the phone shows in the brown header. */
function Side({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const [open, setOpen] = useState(false);
  const [streak, setStreak] = useState(false);
  const { s, t, streakNow } = useStore();
  return (
    <View style={sd.side}>
      <View style={sd.brand}><Bear size={40} /><Text style={sd.brandT}>{t.brand}</Text></View>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${TITLE[s.learn]}. ${t.course}`} style={sd.course}>
        <Text style={sd.courseT} numberOfLines={1}>{TITLE[s.learn]}</Text>
        <Text style={{ color: C.mute, fontSize: 16 }}>▾</Text>
      </Pressable>
      <View style={{ gap: 6 }} accessibilityRole="tablist">
        {state.routes.map((r, k) => {
          const o = descriptors[r.key].options, on = k === state.index;
          if (EXTRA.includes(r.name)) return null;
          return (
            <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[sd.item, on && { backgroundColor: C.soft }]}
              onPress={() => { const e = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true }); if (!on && !e.defaultPrevented) navigateToTab(r.key); }}>
              {o.tabBarIcon?.({ focused: on, color: on ? C.red : C.mute, size: 22 })}
              <Text style={[sd.itemT, on && { color: C.red }]}>{o.title}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flex: 1 }} />
      <View style={sd.stats}>
        <Pressable style={{ flex: 1 }} onPress={() => setStreak(true)} accessibilityRole="button" accessibilityLabel={t.stT(streakNow())}><Text style={sd.statN}>🔥 {streakNow()}</Text><Text style={sd.statL}>{t.streak}</Text></Pressable>
        <View style={{ flex: 1 }}><Text style={sd.statN}>{s.xp}</Text><Text style={sd.statL}>XP</Text></View>
      </View>
      {s.learn === 'zh' && <View style={{ marginTop: 10 }}><LangSwitch /></View>}
      <StreakSheet open={streak} onClose={() => setStreak(false)} />
      <CourseSheet open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

const sd = StyleSheet.create({
  side: { width: 232, paddingVertical: 28, paddingHorizontal: 16, backgroundColor: C.bg, borderRightWidth: 1, borderRightColor: C.line },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, marginBottom: 12 },
  brandT: { color: C.red, fontSize: 22, fontWeight: '900' },
  course: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 14, marginBottom: 24 },
  courseT: { color: C.ink, fontSize: 20, fontWeight: '800' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48, paddingHorizontal: 14, borderRadius: 14 },
  itemT: { fontSize: 16, fontWeight: '700', color: C.ink, flexShrink: 1 },
  stats: { flexDirection: 'row', gap: 12, paddingHorizontal: 14, marginBottom: 14 },
  statN: { fontSize: 22, fontWeight: '800', color: C.ink },
  statL: { fontSize: 13, color: C.mute },
});

// Five places at the bottom. Speaking opens from Learn and the alarm from my page; both need the installed app, so browsers do not show them.
const EXTRA = ['speak', 'alarm'];

const icon = (name: IconName) => ({ focused }: { focused: boolean }) => <Icon name={name} size={28} pale={!focused} />;

export default function TabsLayout() {
  const { s, t, ready, set } = useStore();
  const { login } = useAccount();
  const { wide } = useWide();
  const bottom = useSafeAreaInsets().bottom;
  useEffect(() => { if (login && !s.begun) set((x) => ({ ...x, begun: true })); }, [login, s.begun]);
  // The start screen is for someone new on this phone. Links to a lesson or a game room do not pass through here.
  if (!ready) return <View style={S.screen} />;
  if (!s.begun && !login && !hasProgress(s)) return <Welcome />;
  return (
    <Tabs tabBar={(p) => (wide ? <Side {...p} /> : <BottomTabBar {...p} />)}
      screenOptions={{ headerShown: !wide, tabBarPosition: wide ? 'left' : 'bottom', header: () => <Header />, tabBarActiveTintColor: C.red, tabBarInactiveTintColor: C.mute, tabBarLabelStyle: { fontWeight: '600' },
        ...(Platform.OS === 'web' && { tabBarStyle: { height: 60 + bottom } }) }}>
      <Tabs.Screen name="index" options={{ title: t.learn, tabBarIcon: icon('learn') }} />
      <Tabs.Screen name="review" options={{ title: t.review, tabBarIcon: icon('review') }} />
      <Tabs.Screen name="games" options={{ title: t.games, tabBarIcon: icon('games') }} />
      <Tabs.Screen name="friends" options={{ title: t.friends, tabBarIcon: icon('friends') }} />
      <Tabs.Screen name="me" options={{ title: t.meTab, tabBarIcon: ({ focused }) => <View style={!focused && { opacity: 0.55 }}><Avatar look={readLook(s.look)} size={28} /></View>, headerShown: false }} />
      <Tabs.Screen name="speak" options={{ href: null, title: t.speak }} />
      <Tabs.Screen name="alarm" options={{ href: null, title: t.alarm }} />
    </Tabs>
  );
}
