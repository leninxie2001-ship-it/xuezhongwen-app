import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Course, COURSES } from '../lib/data';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { useWide } from '../lib/wide';

export const TITLE: Record<Course, string> = { zh: '学中文', en: '学英语', es: '学西语' };
export const FULL: Record<Course, [string, string]> = { // each course in the language of the people it is for
  zh: ['中文 · Chinese · Chino', 'HSK 1–9'], en: ['英语 · English', '剑桥 A1–C1 · 雅思 IELTS'], es: ['西班牙语 · Español', 'DELE A1–C1'],
};

/** Changes the course that is open. */
export function CourseSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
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
