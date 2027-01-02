import { router } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AccountError, KID_AGE, useAccount } from '../lib/account';
import { CONSENT_URL } from '../lib/safety';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { goBack } from '../lib/back';

/** Month and year of birth. A plain question: it does not say which answer opens what. */
export function AgePanel({ plain }: { plain?: boolean }) {
  const { t } = useStore();
  const { setKid } = useAccount();
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [bad, setBad] = useState(false);
  const go = () => {
    const now = new Date(), y = Number(year), m = Number(month);
    const months = (now.getFullYear() - y) * 12 + now.getMonth() + 1 - m;
    if (!(m >= 1 && m <= 12) || months < 24 || months > 120 * 12) { setBad(true); return; }
    setKid(months <= KID_AGE * 12); // in the birthday month the day is not known: still a child
  };
  return (
    <View style={!plain && S.panel}>
      <Text style={st.title}>{t.kdAge}</Text>
      <Text style={S.sub}>{t.kdAgeS}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput style={[st.input, { flex: 1, minWidth: 0 }]} value={month} onChangeText={(v) => setMonth(v.replace(/\D/g, ''))} maxLength={2} keyboardType="number-pad" placeholder={t.kdMonth} accessibilityLabel={t.kdMonth} placeholderTextColor={C.mute} />
        <TextInput style={[st.input, { flex: 1, minWidth: 0 }]} value={year} onChangeText={(v) => setYear(v.replace(/\D/g, ''))} maxLength={4} keyboardType="number-pad" placeholder={t.kdYear} accessibilityLabel={t.kdYear} placeholderTextColor={C.mute} onSubmitEditing={go} />
      </View>
      {bad && <Text style={st.bad} accessibilityLiveRegion="polite">{t.kdBad}</Text>}
      <Pressable style={[S.btn, (!year || !month) && st.off]} disabled={!year || !month} accessibilityRole="button" onPress={go}><Text style={S.btnT}>{t.kdGo}</Text></Pressable>
    </View>
  );
}

const Form = () => {
  const { t } = useStore();
  return <Pressable style={st.link} accessibilityRole="link" onPress={() => Linking.openURL(CONSENT_URL).catch(() => {})}><Text style={{ color: C.red, fontWeight: '700' }}>{t.kdForm}</Text></Pressable>;
};

export function ConsentFields({ parent, setParent, agreed, setAgreed }: { parent: string; setParent: (s: string) => void; agreed: boolean; setAgreed: (b: boolean) => void }) {
  const { t } = useStore();
  return (<>
    <TextInput style={st.input} value={parent} onChangeText={setParent} maxLength={60} placeholder={t.kdName} accessibilityLabel={t.kdName} placeholderTextColor={C.mute} autoComplete="name" />
    <Form />
    <Pressable style={st.check} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} onPress={() => setAgreed(!agreed)}>
      <View style={[st.box, agreed && { backgroundColor: C.red, borderColor: C.red }]}><Text style={{ color: '#fff', fontWeight: '900' }}>{agreed ? '✓' : ''}</Text></View>
      <Text style={{ flex: 1, color: C.ink, lineHeight: 21 }}>{t.kdAgree}</Text>
    </Pressable>
  </>);
}

/** The account of a child: what is still missing before friends and games open. */
export function KidStatus() {
  const { t } = useStore();
  const { kid, busy, agree } = useAccount();
  const [parent, setParent] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<AccountError | ''>('');
  const off = busy || !agreed || parent.trim().length < 3;
  if (!kid) return ( // signed up, but the answer of the parent did not arrive
    <View style={S.panel}>
      <Text style={st.title}>{t.kdMissing}</Text>
      <ConsentFields parent={parent} setParent={setParent} agreed={agreed} setAgreed={setAgreed} />
      {!!error && <Text style={st.bad} accessibilityLiveRegion="polite">{t.acErr[error]}</Text>}
      <Pressable style={[S.btn, off && st.off]} disabled={off} accessibilityRole="button" onPress={async () => setError((await agree(parent.trim())) ?? '')}><Text style={S.btnT}>{t.kdSend}</Text></Pressable>
    </View>
  );
  return (
    <View style={S.panel}>
      <Text style={[st.title, kid.ok && { color: C.jade }]}>{kid.ok ? `✓ ${t.kdOk}` : t.kdWait}</Text>
      {!kid.ok && <Text style={{ color: C.ink, lineHeight: 21 }}>{t.kdWaitS}</Text>}
      {!kid.ok && t.kdSteps.map((x, i) => <Text key={x} style={{ color: C.ink, lineHeight: 24 }}>{i + 1}. {x}</Text>)}
      <Form />
      <Text style={{ color: C.mute, fontSize: 13 }}>{t.kdStop}</Text>
    </View>
  );
}

/** Everything where people meet: asks the age first, and keeps children out until a parent agreed and it was approved. */
export function SocialGate({ children, close, intro }: { children: React.ReactNode; close?: boolean; /** What is behind the question: title and text. */ intro?: [string, string] }) {
  const { t } = useStore();
  const { age, social, login } = useAccount();
  if (social) return <>{children}</>;
  return (
    <ScrollView style={S.screen} contentContainerStyle={[S.pad, { width: '100%', maxWidth: 600, alignSelf: 'center' }]} keyboardShouldPersistTaps="handled">
      {intro && <><Text style={S.h2}>{intro[0]}</Text><Text style={S.sub}>{intro[1]}</Text></>}
      {close && <Pressable onPress={() => goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.goBack} style={{ alignSelf: 'flex-start' }}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>}
      {age === 'unknown' && <AgePanel />}
      {age === 'kid' && (login ? <KidStatus /> : (
        <View style={S.panel}>
          <Text style={st.title}>{t.kdAsk}</Text>
          <Text style={S.sub}>{t.kdAskS}</Text>
          <Pressable style={S.btn} accessibilityRole="button" onPress={() => router.push('/account')}><Text style={S.btnT}>{t.kdAskGo}</Text></Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  title: { fontWeight: '800', fontSize: 18, color: C.ink, marginBottom: 6 },
  input: { borderWidth: 2, borderColor: C.line, borderRadius: 12, padding: 12, fontSize: 16, color: C.ink, marginBottom: 12 },
  bad: { color: C.bad, fontWeight: '700', marginBottom: 12 },
  link: { minHeight: 44, justifyContent: 'center' },
  check: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 8, marginBottom: 12 },
  box: { width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: C.mute, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.4 },
});
