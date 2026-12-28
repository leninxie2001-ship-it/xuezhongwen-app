import { useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { cleanName, NAME_MAX } from '../lib/duel';
import { useFriends } from '../lib/friends';
import { pkConfigured } from '../lib/room';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

// Used on the Friends tab and in the PK lobby.

/** Add a friend by code, and send my own code. */
export function AddFriendPanel() {
  const { t } = useStore();
  const { me, busy, addFriend } = useFriends();
  const [code, setCode] = useState('');
  if (!me) return null;
  const off = code.length < 8 || busy;
  return (
    <View style={S.panel}>
      <Text style={st.label}>{t.pkAdd}</Text>
      <Text style={S.sub}>{t.pkAddS}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput style={[st.input, { flex: 1, minWidth: 0 }]} value={code} maxLength={9} keyboardType="number-pad" placeholder={t.pkTheirCode} placeholderTextColor={C.mute}
          accessibilityLabel={t.pkTheirCode} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 8))} />
        <Pressable style={[S.btn, S.ghost, off && st.off]} disabled={off} accessibilityRole="button"
          onPress={async () => { if (await addFriend(code)) setCode(''); }}><Text style={S.ghostT}>{t.pkAddBtn}</Text></Pressable>
      </View>
      <View style={st.mine}>
        <Text style={{ flex: 1, color: C.ink }}>{t.pkMyCode} <Text testID="mycode" style={{ fontWeight: '900' }} selectable>{me.code}</Text></Text>
        <Pressable hitSlop={10} accessibilityRole="button" onPress={() => { Share.share({ message: t.pkShareMsg(me.code) }).catch(() => {}); }}><Text style={{ color: C.red, fontWeight: '800' }}>{t.pkShare}</Text></Pressable>
      </View>
    </View>
  );
}

/** The name friends see. Saving it for the first time creates my friend code. */
export function NamePanel() {
  const { t } = useStore();
  const { me, busy, saveName } = useFriends();
  const [name, setName] = useState('');
  const clean = cleanName(name);
  const off = !clean || busy || !pkConfigured;
  useEffect(() => { if (me) setName(me.name); }, [me]);
  return (
    <View style={S.panel}>
      <Text style={st.label}>{t.pkName}</Text>
      <TextInput style={st.input} value={name} maxLength={NAME_MAX} autoCorrect={false} placeholder={t.pkNameHint} placeholderTextColor={C.mute}
        accessibilityLabel={t.pkName} onChangeText={setName} />
      {clean !== (me?.name ?? '') && (
        <Pressable style={[S.btn, { marginTop: 12 }, off && st.off]} disabled={off} accessibilityRole="button" onPress={() => saveName(clean)}>
          <Text style={S.btnT}>{busy ? t.pkConnecting : me ? t.pkSave : t.pkJoinIn}</Text>
        </Pressable>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  label: { fontWeight: '800', color: C.ink, marginBottom: 8 },
  input: { borderWidth: 2, borderColor: C.line, borderRadius: 12, padding: 12, fontSize: 16, color: C.ink },
  off: { opacity: 0.4 },
  mine: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, marginTop: 10 },
});
