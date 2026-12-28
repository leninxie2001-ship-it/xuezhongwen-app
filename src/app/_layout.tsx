import * as Notifications from 'expo-notifications';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { InviteBanner } from '../components/InviteBanner';
import { AccountProvider } from '../lib/account';
import { FriendsProvider } from '../lib/friends';
import { StoreProvider } from '../lib/store';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export default function Root() {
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

  return (
    <StoreProvider>
      <FriendsProvider>
      <AccountProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="lesson/[unit]" />
        <Stack.Screen name="stage" options={{ gestureEnabled: false }} />
        <Stack.Screen name="place" />
        <Stack.Screen name="review-quiz" />
        <Stack.Screen name="account" />
        <Stack.Screen name="duel" options={{ gestureEnabled: false }} />
        <Stack.Screen name="party" options={{ gestureEnabled: false }} />
        <Stack.Screen name="ring" options={{ gestureEnabled: false, presentation: 'fullScreenModal' }} />
      </Stack>
      <InviteBanner />
      </AccountProvider>
      </FriendsProvider>
    </StoreProvider>
  );
}
