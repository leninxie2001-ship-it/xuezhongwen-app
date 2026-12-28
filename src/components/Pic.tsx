import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { PICS } from '../lib/pics';

const KEYS = Object.keys(PICS).sort((a, b) => b.length - a.length);
const ANY = new RegExp(`(${KEYS.join('|')})`);
/** The text cut into plain parts and pictures (every second one is a picture). */
export const cut = (text: string) => text.split(ANY);
export const hasPic = (text: string) => ANY.test(text);

/** One or more pictures of the mock exams, the same on every device. Several of them are smaller, to fit in one row. */
export function Pic({ e, size }: { e: string; size: number }) {
  const all = cut(e).filter((x) => PICS[x]);
  const side = all.length > 1 ? size / Math.max(2, all.length * 0.8) : size;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
      {all.map((k, n) => <SvgXml key={n} xml={PICS[k]} width={side} height={side} />)}
    </View>
  );
}
