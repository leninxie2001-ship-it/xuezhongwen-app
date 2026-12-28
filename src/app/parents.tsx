import { onValue, ref, set } from 'firebase/database';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccount } from '../lib/account';
import { connect } from '../lib/room';
import { dkey, useStore } from '../lib/store';
import { C, S } from '../lib/theme';

type Row = { parent: string; email: string; at: number; ok?: boolean };

/** For whoever runs the app (`admins/{uid}` in the database): approve child accounts once the signed form is there. */
export default function Parents() {
  const { t } = useStore();
  const { admin } = useAccount();
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [failed, setFailed] = useState(false);
  useEffect(() => (admin ? onValue(ref(connect().db, 'kids'), (v) => setRows(v.val() ?? {}), () => setFailed(true)) : undefined), [admin]);
  if (!admin) return null;
  const list = Object.entries(rows).sort(([, a], [, b]) => Number(!!a.ok) - Number(!!b.ok) || b.at - a.at);
  const approve = (uid: string, ok: true | null) => { setFailed(false); set(ref(connect().db, `kids/${uid}/ok`), ok).catch(() => setFailed(true)); };
  return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={S.pad}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.back} style={{ alignSelf: 'flex-start' }}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
        <Text style={S.h2}>{t.kdList}</Text>
        <Text style={S.sub}>{t.kdListS}</Text>
        {failed && <Text style={{ color: C.bad, fontWeight: '700', marginBottom: 12 }}>{t.pkNoNet}</Text>}
        {!list.length && <Text style={{ color: C.mute }}>{t.kdNone}</Text>}
        {list.map(([uid, r]) => (
          <View key={uid} style={S.panel}>
            <Text style={{ fontWeight: '800', fontSize: 17, color: C.ink }}>{r.parent}</Text>
            <Text style={{ color: C.ink }} selectable>{r.email}</Text>
            <Text style={{ color: r.ok ? C.jade : C.mute, fontWeight: '700', marginVertical: 6 }}>{r.ok ? `✓ ${t.kdOn}` : t.kdOff} · {dkey(new Date(r.at))}</Text>
            <Pressable style={[S.btn, r.ok && S.ghost]} accessibilityRole="button" onPress={() => approve(uid, r.ok ? null : true)}><Text style={r.ok ? S.ghostT : S.btnT}>{r.ok ? t.kdNo : t.kdYes}</Text></Pressable>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
