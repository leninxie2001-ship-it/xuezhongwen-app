import * as Notifications from 'expo-notifications';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Crash } from '../components/Crash';
import { InviteBanner } from '../components/InviteBanner';
import { NewPiece } from '../components/NewPiece';
import { AccountProvider } from '../lib/account';
import { FriendsProvider } from '../lib/friends';
import '../lib/install'; // listens from the start
import { finishMove, moving } from '../lib/move';
import { StoreProvider, useStore } from '../lib/store';
import { C } from '../lib/theme';
import { useWide } from '../lib/wide';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

// On a computer, lessons, games and forms stay in a readable column in the middle.
const FORMS = ['account', 'duel', 'invite', 'place', 'ring'];
function Column({ name, children }: { name: string; children: React.ReactNode }) {
  const { wide } = useWide();
  const on = wide && name !== '(tabs)';
  // The same views in both layouts, so resizing the window does not restart a lesson.
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={[{ flex: 1, width: '100%' }, on && { maxWidth: FORMS.includes(name) ? 560 : 760, alignSelf: 'center', paddingVertical: 24 }]}>{children}</View>
    </View>
  );
}

/** The language of the page, for screen readers and the browser. */
function PageLang() {
  const { lang } = useStore();
  useEffect(() => { if (Platform.OS === 'web') document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang; }, [lang]);
  return null;
}

export { Crash as ErrorBoundary };

export default function Root() {
  useEffect(() => { if (moving) finishMove(); }, []);
  useEffect(() => {
    if (Platform.OS === 'web') return; // browsers have no alarm notifications
    // Opening the alarm notification goes straight to the quiz that stops it.
    const open = (r: Notifications.NotificationResponse | null) => {
      if (r?.notification.request.content.data?.kind === 'alarm') router.push('/ring');
    };
    open(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);

  if (moving) return null; // the page opens again in a moment
  return (
    <StoreProvider>
      <FriendsProvider>
      <AccountProvider>
      <PageLang />
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} screenLayout={({ route, children }) => <Column name={route.name}>{children}</Column>}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="lesson/[unit]" />
        <Stack.Screen name="stage" options={{ gestureEnabled: false }} />
        <Stack.Screen name="stories" />
        <Stack.Screen name="story" options={{ gestureEnabled: false }} />
        <Stack.Screen name="place" />
        <Stack.Screen name="review-quiz" />
        <Stack.Screen name="daily" />
        <Stack.Screen name="speaking" />
        <Stack.Screen name="review-mock" />
        <Stack.Screen name="review-grammar" />
        <Stack.Screen name="tones" />
        <Stack.Screen name="listen" options={{ gestureEnabled: false }} />
        <Stack.Screen name="check" />
        <Stack.Screen name="account" />
        <Stack.Screen name="look" />
        <Stack.Screen name="parents" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="invite" />
        <Stack.Screen name="duel" options={{ gestureEnabled: false }} />
        <Stack.Screen name="party" options={{ gestureEnabled: false }} />
        <Stack.Screen name="ring" options={{ gestureEnabled: false, presentation: 'fullScreenModal' }} />
      </Stack>
      <NewPiece />
      <InviteBanner />
      </AccountProvider>
      </FriendsProvider>
    </StoreProvider>
  );
}
