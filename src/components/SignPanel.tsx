import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAccount } from '../lib/account';
import { cleanSign, hasContact, mask, readSign, SIGN_MAX } from '../lib/safety';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

/** A few words about me, shown to the others before a game. Children pick a ready sentence, because strangers can see it. */
export function SignPanel() {
  const { s, t, set } = useStore();
  const { age } = useAccount();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const own = age === 'adult';
  const mine = readSign(s.sign, t.signs);
  const save = (sign: string) => { set((x) => ({ ...x, sign })); setOpen(false); };
  const start = () => { setText(s.sign.startsWith('#') ? '' : s.sign); setOpen(true); };
  const clean = cleanSign(text), bad = hasContact(clean);

  if (!open) return (
    <Pressable testID="sign" style={[S.panel, st.shut]} accessibilityRole="button" onPress={start}>
      <View style={{ flex: 1 }}>
        <Text style={st.label}>{t.sgT}</Text>
        <Text style={{ color: mine ? C.ink : C.mute, fontSize: 16, lineHeight: 22 }}>{mine || t.sgNone}</Text>
      </View>
      <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
    </Pressable>
  );
  return (
    <View style={S.panel}>
      <Text style={st.label}>{t.sgT}</Text>
      <Text style={[S.sub, { marginBottom: 10 }]}>{t.sgS}</Text>
      {own && (<>
        <TextInput testID="sign-in" style={st.input} value={text} maxLength={SIGN_MAX * 2} placeholder={t.sgHint} placeholderTextColor={C.mute} accessibilityLabel={t.sgT} onChangeText={setText} />
        <Text style={{ color: bad ? C.bad : C.mute, fontSize: 14, marginTop: 6 }} accessibilityLiveRegion="polite">{bad ? t.sgContact : `${[...clean].length}/${SIGN_MAX}`}</Text>
        <Pressable style={[S.btn, { marginVertical: 10 }, (bad || !clean) && { opacity: 0.4 }]} disabled={bad || !clean} accessibilityRole="button" onPress={() => save(mask(clean))}><Text style={S.btnT}>{t.sgSave}</Text></Pressable>
      </>)}
      <Text style={st.label}>{t.sgPick}</Text>
      <View style={st.list}>
        {t.signs.map((x, i) => {
          const on = s.sign === `#${i}`;
          return <Pressable key={i} style={[st.chip, on && { backgroundColor: C.red, borderColor: C.redd }]} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => save(`#${i}`)}><Text style={{ fontWeight: '700', color: on ? '#fff' : C.ink }}>{x}</Text></Pressable>;
        })}
      </View>
      {age === 'unknown' && <Pressable style={st.link} accessibilityRole="button" onPress={() => router.push('/account')}><Text style={st.linkT}>{t.sgAge} ›</Text></Pressable>}
      <View style={{ flexDirection: 'row', gap: 20 }}>
        <Pressable style={st.link} accessibilityRole="button" onPress={() => setOpen(false)}><Text style={st.linkT}>{t.pkCancel}</Text></Pressable>
        {!!s.sign && <Pressable style={st.link} accessibilityRole="button" onPress={() => save('')}><Text style={st.linkT}>{t.sgClear}</Text></Pressable>}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  shut: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { fontWeight: '800', color: C.ink, marginBottom: 6 },
  input: { borderWidth: 2, borderColor: C.line, borderRadius: 12, minHeight: 48, paddingHorizontal: 12, fontSize: 16, color: C.ink },
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { borderWidth: 2, borderColor: C.line, borderRadius: 12, minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  link: { minHeight: 44, justifyContent: 'center' },
  linkT: { color: C.red, fontWeight: '700' },
});
