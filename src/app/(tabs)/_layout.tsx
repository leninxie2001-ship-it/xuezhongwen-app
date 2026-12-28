import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useState } from 'react';
import { ColorValue, Modal, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccount } from '../../lib/account';
import { pkConfigured } from '../../lib/room';
import { Course, COURSES } from '../../lib/data';
import { useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';

const TITLE: Record<Course, string> = { zh: '学中文', en: '学英语', es: '学西语' };
const FULL: Record<Course, [string, string]> = { // each course in the language of the people it is for
  zh: ['中文 · Chinese · Chino', 'HSK 1–9'], en: ['英语 · English', '剑桥 A1–C1 · 雅思 IELTS'], es: ['西班牙语 · Español', 'DELE A1–C1'],
};

function Header() {
  const [open, setOpen] = useState(false);
  const { s, t, set, streakNow } = useStore();
  const { login } = useAccount();
  const top = useSafeAreaInsets().top;
  const chip = { backgroundColor: 'rgba(0,0,0,.18)', borderRadius: 99, paddingVertical: 5, paddingHorizontal: 11 } as const;
  return (
    <View style={{ backgroundColor: C.red, paddingTop: top + 8, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${TITLE[s.learn]}. ${t.course}`} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900' }} numberOfLines={1}>{TITLE[s.learn]} ▾</Text>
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
          <Text style={{ color: login ? C.red : '#fff', fontWeight: '900' }}>我</Text>
        </Pressable>
      )}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(29,22,19,.5)' }} onPress={() => setOpen(false)} accessibilityLabel={t.back} />
        <View style={{ backgroundColor: C.bg, padding: 20, paddingBottom: 32, gap: 10 }}>
          <Text style={S.h2}>{t.course}</Text>
          <Text style={[S.sub, { marginBottom: 4 }]}>{t.courseS}</Text>
          {COURSES.map((c) => (
            <Pressable key={c} accessibilityRole="button" accessibilityState={{ selected: c === s.learn }} onPress={() => { set((x) => ({ ...x, learn: c })); setOpen(false); }}
              style={[S.panel, { marginBottom: 0 }, c === s.learn && { borderColor: C.red, backgroundColor: C.soft }]}>
              <Text style={{ fontWeight: '800', fontSize: 18, color: C.ink }}>{FULL[c][0]}</Text>
              <Text style={{ color: C.mute }}>{FULL[c][1]}</Text>
            </Pressable>
          ))}
        </View>
      </Modal>
    </View>
  );
}

// The browser version is for friends to try the app: recording and alarms need the installed app.
const appOnly = Platform.OS === 'web' ? { href: null } : {};

const icon = (ch: string) => ({ color }: { color: ColorValue }) => <Text style={{ fontSize: 20, color }}>{ch}</Text>;

export default function TabsLayout() {
  const { t } = useStore();
  return (
    <Tabs screenOptions={{ header: () => <Header />, tabBarActiveTintColor: C.red, tabBarInactiveTintColor: C.mute, tabBarLabelStyle: { fontWeight: '600' } }}>
      <Tabs.Screen name="index" options={{ title: t.learn, tabBarIcon: icon('学') }} />
      <Tabs.Screen name="review" options={{ title: t.review, tabBarIcon: icon('复') }} />
      <Tabs.Screen name="speak" options={{ ...appOnly, title: t.speak, tabBarIcon: icon('说') }} />
      <Tabs.Screen name="friends" options={{ title: t.friends, tabBarIcon: icon('友') }} />
      <Tabs.Screen name="alarm" options={{ ...appOnly, title: t.alarm, tabBarIcon: icon('钟') }} />
    </Tabs>
  );
}
