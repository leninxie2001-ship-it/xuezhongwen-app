import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { useWide } from '../lib/wide';

/** Asks before a started practice is thrown away. */
export function LeaveSheet({ open, kept, onStay, onLeave }: { open: boolean; kept?: boolean; onStay: () => void; onLeave: () => void }) {
  const { t } = useStore();
  const { wide } = useWide();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onStay}>
      <View style={st.shade}>
        <View style={[st.sheet, wide && { margin: 'auto', width: 440, padding: 28, borderRadius: 24 }]}>
          <Text style={S.h2}>{t.quitT}</Text>
          <Text style={S.sub}>{kept ? t.quitKept : t.quitS}</Text>
          <Pressable style={S.btn} onPress={onStay}><Text style={S.btnT}>{t.quitStay}</Text></Pressable>
          <Pressable style={st.leave} onPress={onLeave}><Text style={st.leaveT}>{t.quitGo}</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  shade: { flex: 1, backgroundColor: 'rgba(43,23,10,.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32 },
  leave: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  leaveT: { color: C.bad, fontWeight: '700', fontSize: 16 },
});
