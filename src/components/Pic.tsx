import { Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { PICS } from '../lib/pics';

const KEYS = Object.keys(PICS).sort((a, b) => b.length - a.length);
/** The emoji of the text one by one, or null when one of them has no drawing. */
function split(text: string) {
  const out: string[] = [];
  for (let i = 0; i < text.length; i += out[out.length - 1].length) {
    const k = KEYS.find((x) => text.startsWith(x, i));
    if (!k) return null;
    out.push(k);
  }
  return out;
}

/** An emoji as a drawing that looks the same on every device. Without a drawing, it is the emoji of the phone. */
export function Pic({ e, size }: { e: string; size: number }) {
  const all = split(e);
  const one = all ? all.length < 2 : !/^(.)\1/u.test(e);
  if (!all) return <Text style={{ fontSize: size * (one ? 0.7 : 0.42), textAlign: 'center' }}>{e}</Text>;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
      {all.map((k, n) => <SvgXml key={n} xml={PICS[k]} width={one ? size : size / 2} height={one ? size : size / 2} />)}
    </View>
  );
}
