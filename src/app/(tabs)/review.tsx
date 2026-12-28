import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BY } from '../../lib/data';
import { meaning } from '../../lib/quiz';
import { Bear } from '../../components/Bear';
import { useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';
import { useWide } from '../../lib/wide';

export default function Review() {
  const { s, t, lang } = useStore();
  const { wide } = useWide();
  const ws = Object.keys(s.wrong).map((k) => BY[k]).filter((w) => w?.c === s.learn);
  return (
    <ScrollView style={S.screen} contentContainerStyle={[S.pad, wide && S.page]}>
      <Text style={S.h2}>{t.review}</Text>
      <Text style={S.sub}>{t.revS}</Text>
      {ws.length === 0 ? (
        <View style={{ alignItems: 'center', padding: 30 }}>
          <Bear size={120} mood="right" />
          <Text style={{ color: C.mute }}>{t.revEmpty}</Text>
        </View>
      ) : (<>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
          {ws.map((w) => wide ? (
            <View key={w.key} style={{ width: '32%', borderWidth: 2, borderColor: C.line, borderRadius: 16, padding: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <Text style={{ fontSize: 26, fontWeight: '800', color: C.ink, flexShrink: 1 }}>{w.h}</Text><Text style={{ fontSize: 14, color: C.mute }}>{s.wrong[w.key]}/3</Text>
              </View>
              <Text style={{ color: C.red, fontSize: 15 }}>{w.p}</Text>
              <Text style={{ color: C.mute, fontSize: 15 }} numberOfLines={2}>{meaning(w, lang)}</Text>
            </View>
          ) : (
            <View key={w.key} style={{ backgroundColor: C.soft, borderRadius: 10, paddingVertical: 4, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Text style={{ fontSize: 20, color: C.ink }}>{w.h}</Text><Text style={{ fontSize: 13, color: C.mute }}>{s.wrong[w.key]}/3</Text>
            </View>
          ))}
        </View>
        <Pressable style={[S.btn, wide && { alignSelf: 'flex-start', minWidth: 280 }]} onPress={() => router.push('/review-quiz')}><Text style={S.btnT}>{t.revStart} ({Math.min(10, ws.length)})</Text></Pressable>
      </>)}
    </ScrollView>
  );
}
