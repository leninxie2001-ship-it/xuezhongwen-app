import { StyleSheet, Text, View } from 'react-native';
import { isLook, readLook, titleText } from '../lib/look';
import { useStore } from '../lib/store';

// From a sprout to a garden: the colours of the frames of the same level.
export const TONE: [back: string, text: string, edge: string][] = [
  ['#E4F3D9', '#2F6B34', '#7DBB5B'], ['#FFFFFF', '#4A5B6C', '#A9BACB'], ['#E3EFFD', '#1F4E97', '#4C8FE0'], ['#FCE4E4', '#9A1B2C', '#E5484F'],
  ['#2B2533', '#FFD98A', '#D9A63A'], ['#FFF0C2', '#7A4B08', '#F5B02E'], ['#F1E9FC', '#5B3A9A', '#9B7BD4'],
];

/** The title for the best exam somebody passed, "Spanish B2". Nothing when there is none. Takes the look as it comes from the server. */
export function TitleTag({ look, big }: { look?: string; big?: boolean }) {
  const { lang } = useStore();
  const { title } = readLook(isLook(look) ? look : '');
  if (title === 'none') return null;
  const [back, text, edge] = TONE[Number(title[2]) - 1];
  return (
    <View style={[st.tag, big && st.big, { backgroundColor: back, borderColor: edge }]}>
      <Text style={[st.text, big && { fontSize: 16 }, { color: text }]} numberOfLines={1}>{titleText(title, lang)}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  tag: { alignSelf: 'flex-start', borderWidth: 1.5, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 1 },
  big: { paddingHorizontal: 12, paddingVertical: 4 },
  text: { fontWeight: '800', fontSize: 12 },
});
