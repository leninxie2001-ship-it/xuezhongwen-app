import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, Text } from 'react-native';
import { useStore } from '../lib/store';
import { C } from '../lib/theme';
import { Bear } from './Bear';

/** The bear beside "Correct!" or "Not quite". It hops for a right answer, higher the longer the row. */
export function CheerBear({ good, row, size = 48 }: { good: boolean; row: number; size?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!good) return;
    let gone = false;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((less) => {
      if (!less && !gone) Animated.timing(v, { toValue: 1, duration: 520, useNativeDriver: Platform.OS !== 'web' }).start();
    });
    return () => { gone = true; v.stopAnimation(); };
  }, []);
  const high = row >= 5 ? 20 : row >= 3 ? 14 : 8;
  const turn = row >= 5 ? '14deg' : '6deg';
  return (
    <Animated.View style={{ transform: [
      { translateY: v.interpolate({ inputRange: [0, 0.35, 0.7, 0.85, 1], outputRange: [0, -high, 0, -high / 4, 0] }) },
      { rotate: v.interpolate({ inputRange: [0, 0.2, 0.5, 0.75, 1], outputRange: ['0deg', `-${turn}`, turn, '0deg', '0deg'] }) },
    ] }}>
      <Bear size={size} mood={!good ? 'wrong' : row >= 5 ? 'party' : 'right'} />
    </Animated.View>
  );
}

/** "5 in a row", from the second right answer on. */
export function RowBadge({ row }: { row: number }) {
  const { t } = useStore();
  if (row < 2) return null;
  return <Text testID="row" style={[st.badge, row >= 5 && st.hot]}>{t.inRow(row)}</Text>;
}

const st = StyleSheet.create({
  badge: { fontSize: 15, fontWeight: '800', color: C.ink, backgroundColor: C.soft, borderWidth: 2, borderColor: C.gold, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 2, overflow: 'hidden' },
  hot: { backgroundColor: C.gold },
});
