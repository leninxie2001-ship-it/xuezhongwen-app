import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Course } from '../lib/data';
import { useStore } from '../lib/store';
import { storiesOf, storyId } from '../lib/story';
import { C } from '../lib/theme';
import { Pic } from './Pic';

/** Button that opens the stories of a level. Shows nothing for a level without them. */
export function StoryEntry({ c, lv }: { c: Course; lv: number }) {
  const { s, t } = useStore();
  const all = storiesOf(c, lv);
  if (!all.length) return null;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/stories', params: { c, lv } })}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 16, padding: 14, marginBottom: 14 }}>
      <Pic e="📖" size={34} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{t.stories}</Text>
        <Text style={{ color: C.mute, fontSize: 14 }}>{t.storyEntry}</Text>
        <Text style={{ color: C.mute, fontSize: 14 }}>{t.nStories(all.length, all.filter((_, k) => s.best[storyId(c, lv, k)] != null).length)}</Text>
      </View>
      <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
    </Pressable>
  );
}
