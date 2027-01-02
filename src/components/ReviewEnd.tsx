import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useStore } from '../lib/store';
import { S } from '../lib/theme';
import { Bear } from './Bear';
import { LevelCard } from './Level';

/** The end of a review round. left = how many are still due today. */
export function ReviewEnd({ ok, all, gain, left, onMore }: { ok: number; all: number; gain: number; left: number; onMore: () => void }) {
  const { t } = useStore();
  return (
    <View style={[S.pad, { alignItems: 'center' }]}>
      <Bear size={130} mood="party" />
      <Text style={S.h2}>{t.revDone}</Text>
      {all > 0 && <Text style={S.sub}>{t.revScore(ok, all)} · +{gain} XP</Text>}
      <LevelCard gain={gain} />
      {left > 0 && <Pressable accessibilityRole="button" style={[S.btn, { alignSelf: 'stretch', marginBottom: 12 }]} onPress={onMore}><Text style={S.btnT}>{t.revMore(left)}</Text></Pressable>}
      <Pressable accessibilityRole="button" style={[S.btn, { alignSelf: 'stretch' }, left > 0 && S.ghost]} onPress={() => (router.canGoBack() ? router.back() : router.replace('/review'))}><Text style={left > 0 ? S.ghostT : S.btnT}>{t.alDone}</Text></Pressable>
    </View>
  );
}
