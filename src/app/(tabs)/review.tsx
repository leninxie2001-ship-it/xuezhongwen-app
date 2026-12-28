import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BY } from '../../lib/data';
import { useStore } from '../../lib/store';
import { C, S } from '../../lib/theme';

export default function Review() {
  const { s, t } = useStore();
  const ws = Object.keys(s.wrong).map((k) => BY[k]).filter((w) => w?.c === s.learn);
  return (
    <ScrollView style={S.screen} contentContainerStyle={S.pad}>
      <Text style={S.h2}>{t.review}</Text>
      <Text style={S.sub}>{t.revS}</Text>
      {ws.length === 0 ? (
        <View style={{ alignItems: 'center', padding: 30 }}>
          <Text style={{ fontSize: 64, color: C.jade }}>好</Text>
          <Text style={{ color: C.mute }}>{t.revEmpty}</Text>
        </View>
      ) : (<>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
          {ws.map((w) => (
            <View key={w.key} style={{ backgroundColor: C.soft, borderRadius: 10, paddingVertical: 4, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Text style={{ fontSize: 20, color: C.ink }}>{w.h}</Text><Text style={{ fontSize: 13, color: C.mute }}>{s.wrong[w.key]}/3</Text>
            </View>
          ))}
        </View>
        <Pressable style={S.btn} onPress={() => router.push('/review-quiz')}><Text style={S.btnT}>{t.revStart} ({Math.min(10, ws.length)})</Text></Pressable>
      </>)}
    </ScrollView>
  );
}
