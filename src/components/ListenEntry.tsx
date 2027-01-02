import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Course } from '../lib/data';
import { listenId, listensOf } from '../lib/listen';
import { useStore } from '../lib/store';
import { STUDY } from '../lib/studyText';
import { C } from '../lib/theme';

/** Button that opens the long conversations of a level. Shows nothing for a level without them. */
export function ListenEntry({ c, lv }: { c: Course; lv: number }) {
  const { s, lang } = useStore();
  const x = STUDY[lang], all = listensOf(c, lv);
  if (!all.length) return null;
  return (
    <Pressable testID="listen" accessibilityRole="button" onPress={() => router.push({ pathname: '/listen', params: { c, lv } })}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 16, padding: 14, marginBottom: 14 }}>
      <Text style={{ fontSize: 30 }}>🎧</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{x.lisT}</Text>
        <Text style={{ color: C.mute, fontSize: 14 }}>{x.lisS}</Text>
        <Text style={{ color: C.mute, fontSize: 14 }}>{x.lisN(all.filter((_, k) => s.best[listenId(c, lv, k)] != null).length, all.length)}</Text>
      </View>
      <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
    </Pressable>
  );
}
