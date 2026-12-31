import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useStore } from '../lib/store';
import { C } from '../lib/theme';

/** Language of the app in the Chinese course; the other courses are in Chinese. */
export function LangSwitch() {
  const { s, set } = useStore();
  return (
    <View style={st.box}>
      {(['es', 'en'] as const).map((l) => (
        <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: s.lang === l }} hitSlop={{ top: 6, bottom: 6 }} onPress={() => set((x) => ({ ...x, lang: l }))} style={[st.one, s.lang === l && { backgroundColor: C.bg }]}>
          <Text style={{ fontWeight: '700', color: s.lang === l ? C.ink : C.mute }}>{l === 'es' ? 'Español' : 'English'}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  box: { flexDirection: 'row', backgroundColor: C.soft, borderRadius: 12, padding: 4 },
  one: { flexGrow: 1, minHeight: 36, paddingHorizontal: 12, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});
