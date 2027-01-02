import { Pressable, Text } from 'react-native';
import { useAccount } from '../lib/account';
import type { Course } from '../lib/data';
import { nextNode, nodeName, openNode, pathOf } from '../lib/path';
import { useStore } from '../lib/store';
import { S } from '../lib/theme';

/** After a passed step: straight on to the next one of the path. Nothing at the end of a level. */
export function NextStep({ c, lv }: { c: Course; lv: number }) {
  const { s, t, lang } = useStore();
  const { admin } = useAccount();
  const n = nextNode(pathOf(c, lv, s.best, lang, admin), c, lv, s.best);
  if (!n) return null;
  return <Pressable testID="next" style={[S.btn, { alignSelf: 'stretch', marginTop: 4 }]} accessibilityRole="button" onPress={() => openNode(c, lv, n, true)}><Text style={S.btnT} numberOfLines={1}>{t.nextGo(nodeName(c, lv, n, lang, t))}</Text></Pressable>;
}
