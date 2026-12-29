import { View } from 'react-native';
import { actionOf, picOf } from '../lib/actions';
import type { Word } from '../lib/data';
import { ActionPic } from './ActionPic';
import { Pic } from './Pic';

/** The picture of a word, if it has one: the bear for verbs, a still drawing for things. Decoration only: the word is always beside it. */
export function WordPic({ w, size }: { w: Word; size: number }) {
  const action = actionOf(w), pic = picOf(w);
  if (action) return <ActionPic key={action} action={action} size={size} />;
  if (!pic) return null;
  return (
    <View testID="word-pic" aria-hidden style={{ width: size, height: size, borderRadius: size * 0.14, backgroundColor: '#CFE6F7', alignItems: 'center', justifyContent: 'center' }}>
      <Pic e={pic} size={size * 0.66} />
    </View>
  );
}
