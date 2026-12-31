import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { savable } from '../lib/keep';
import { today, useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { ShieldPanel, ShieldWaits } from './Keep';

/** What the number next to the flame means. */
export function StreakSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, t, streakNow } = useStore();
  const waits = savable(s).length > 0;
  const done = s.last === today();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={st.back}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t.sfClose} />
        <ScrollView style={st.box} contentContainerStyle={{ alignItems: 'center', padding: 24 }}>
          <Text style={{ fontSize: 56 }} aria-hidden>🔥</Text>
          <Text style={[S.h2, { fontSize: 24, textAlign: 'center' }]}>{t.stT(streakNow())}</Text>
          <Text style={[S.sub, { textAlign: 'center' }]}>{t.stS}</Text>
          {waits ? <ShieldWaits /> : <Text style={[st.now, done && { backgroundColor: C.jadebg, color: C.jade }]}>{done ? `✓ ${t.goalDone}` : t.goalTodo}</Text>}
          <ShieldPanel />
          <Pressable style={[S.btn, { alignSelf: 'stretch' }]} accessibilityRole="button" onPress={onClose}><Text style={S.btnT}>{t.stOk}</Text></Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  back: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(43,23,10,.5)' },
  box: { width: '100%', maxWidth: 360, maxHeight: '100%', flexGrow: 0, backgroundColor: C.bg, borderRadius: 24 },
  now: { alignSelf: 'stretch', textAlign: 'center', fontWeight: '700', lineHeight: 21, color: C.redd, backgroundColor: C.soft, borderRadius: 14, overflow: 'hidden', padding: 12 },
});
