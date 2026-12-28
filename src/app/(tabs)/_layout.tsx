import { router } from 'expo-router';
import { BottomTabBar, type BottomTabBarProps, Tabs } from 'expo-router/js-tabs';
import { useState } from 'react';
import { ColorValue, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bear } from '../../components/Bear';
import { useAccount } from '../../lib/account';
import { pkConfigured } from '../../lib/room';
import { Course, COURSES } from '../../lib/data';
import { useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';
import { useWide } from '../../lib/wide';

const TITLE: Record<Course, string> = { zh: '学中文', en: '学英语', es: '学西语' };
const FULL: Record<Course, [string, string]> = { // each course in the language of the people it is for
  zh: ['中文 · Chinese · Chino', 'HSK 1–9'], en: ['英语 · English', '剑桥 A1–C1 · 雅思 IELTS'], es: ['西班牙语 · Español', 'DELE A1–C1'],
};

function Header() {
  const [open, setOpen] = useState(false);
  const { s, t, set, streakNow } = useStore();
  const { login, called } = useAccount();
  const top = useSafeAreaInsets().top;
  const chip = { backgroundColor: 'rgba(0,0,0,.18)', borderRadius: 99, paddingVertical: 5, paddingHorizontal: 11 } as const;
  return (
    <View style={{ backgroundColor: C.red, paddingTop: top + 8, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${TITLE[s.learn]}. ${t.course}`} style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Bear size={36} />
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900', flexShrink: 1 }} numberOfLines={1}>{TITLE[s.learn]} ▾</Text>
      </Pressable>
      <View style={chip}><Text style={{ color: '#fff', fontWeight: '800' }}>印 {streakNow()}</Text></View>
      <View style={chip}><Text style={{ color: '#fff', fontWeight: '800' }}>{s.xp} XP</Text></View>
      {s.learn === 'zh' && <Pressable onPress={() => set((x) => ({ ...x, lang: x.lang === 'en' ? 'es' : 'en' }))}
        style={{ borderWidth: 2, borderColor: 'rgba(255,255,255,.7)', borderRadius: 10, paddingVertical: 4, paddingHorizontal: 10 }}>
        <Text style={{ color: '#fff', fontWeight: '800' }}>{s.lang === 'en' ? 'ES' : 'EN'}</Text>
      </Pressable>}
      {pkConfigured && (
        <Pressable onPress={() => router.push('/account')} accessibilityRole="button" accessibilityLabel={t.acT} hitSlop={8}
          style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff', backgroundColor: login ? '#fff' : 'transparent' }}>
          <Text style={{ color: login ? C.red : '#fff', fontWeight: '900' }}>{[...(called || '我')][0]}</Text>
        </Pressable>
      )}
      <CourseSheet open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

function CourseSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, t, set } = useStore();
  const { wide } = useWide();
  return (
      <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
        <Pressable style={[{ flex: 1, backgroundColor: 'rgba(43,23,10,.5)' }, wide && StyleSheet.absoluteFill]} onPress={onClose} accessibilityLabel={t.back} />
        <View style={[{ backgroundColor: C.bg, padding: 20, paddingBottom: 32, gap: 10 }, wide && { margin: 'auto', width: 480, padding: 28, borderRadius: 24 }]}>
          <Text style={S.h2}>{t.course}</Text>
          <Text style={[S.sub, { marginBottom: 4 }]}>{t.courseS}</Text>
          {COURSES.map((c) => (
            <Pressable key={c} accessibilityRole="button" accessibilityState={{ selected: c === s.learn }} onPress={() => { set((x) => ({ ...x, learn: c })); onClose(); }}
              style={[S.panel, { marginBottom: 0 }, c === s.learn && { borderColor: C.red, backgroundColor: C.soft }]}>
              <Text style={{ fontWeight: '800', fontSize: 18, color: C.ink }}>{FULL[c][0]}</Text>
              <Text style={{ color: C.mute }}>{FULL[c][1]}</Text>
            </Pressable>
          ))}
        </View>
      </Modal>
  );
}

/** The menu on a computer. It also holds what the phone shows in the brown header. */
function Side({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const [open, setOpen] = useState(false);
  const { s, t, set, streakNow } = useStore();
  const { login, called } = useAccount();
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
          if (Platform.OS === 'web' && WEB_HIDDEN.includes(r.name)) return null;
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
        <View style={{ flex: 1 }}><Text style={sd.statN}>{streakNow()}</Text><Text style={sd.statL}>{t.streak}</Text></View>
        <View style={{ flex: 1 }}><Text style={sd.statN}>{s.xp}</Text><Text style={sd.statL}>XP</Text></View>
      </View>
      {pkConfigured && (
        <Pressable onPress={() => router.push('/account')} accessibilityRole="button" accessibilityLabel={called ? `${t.acT}: ${called}` : t.acT} style={sd.item}>
          <View style={[sd.me, login && { backgroundColor: C.red }]}><Text style={{ color: login ? '#fff' : C.red, fontWeight: '900', fontSize: 13 }}>{[...(called || '我')][0]}</Text></View>
          <Text style={sd.itemT} numberOfLines={1}>{called || t.acT}</Text>
        </Pressable>
      )}
      {s.learn === 'zh' && (
        <View style={sd.langs}>
          {(['es', 'en'] as const).map((l) => (
            <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: s.lang === l }} onPress={() => set((x) => ({ ...x, lang: l }))} style={[sd.lang, s.lang === l && { backgroundColor: C.bg }]}>
              <Text style={{ fontWeight: '700', color: s.lang === l ? C.ink : C.mute }}>{l === 'es' ? 'Español' : 'English'}</Text>
            </Pressable>
          ))}
        </View>
      )}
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
  me: { width: 26, height: 26, marginLeft: -3, marginRight: -3, borderRadius: 13, borderWidth: 2, borderColor: C.red, alignItems: 'center', justifyContent: 'center' },
  langs: { flexDirection: 'row', backgroundColor: C.soft, borderRadius: 12, padding: 4, marginTop: 10 },
  lang: { flex: 1, minHeight: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});

// The browser version is for friends to try the app: recording and alarms need the installed app.
const WEB_HIDDEN = ['speak', 'alarm'];
const appOnly = Platform.OS === 'web' ? { href: null } : {};

const icon = (ch: string) => ({ color }: { color: ColorValue }) => <Text style={{ fontSize: 20, color }}>{ch}</Text>;

export default function TabsLayout() {
  const { t } = useStore();
  const { wide } = useWide();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <Tabs tabBar={(p) => (wide ? <Side {...p} /> : <BottomTabBar {...p} />)}
      screenOptions={{ headerShown: !wide, tabBarPosition: wide ? 'left' : 'bottom', header: () => <Header />, tabBarActiveTintColor: C.red, tabBarInactiveTintColor: C.mute, tabBarLabelStyle: { fontWeight: '600' },
        ...(Platform.OS === 'web' && { tabBarStyle: { height: 60 + bottom } }) }}>
      <Tabs.Screen name="index" options={{ title: t.learn, tabBarIcon: icon('学') }} />
      <Tabs.Screen name="review" options={{ title: t.review, tabBarIcon: icon('复') }} />
      <Tabs.Screen name="speak" options={{ ...appOnly, title: t.speak, tabBarIcon: icon('说') }} />
      <Tabs.Screen name="friends" options={{ title: t.friends, tabBarIcon: icon('友') }} />
      <Tabs.Screen name="alarm" options={{ ...appOnly, title: t.alarm, tabBarIcon: icon('钟') }} />
    </Tabs>
  );
}
