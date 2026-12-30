import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AgePanel, ConsentFields, KidStatus } from '../components/AgeGate';
import { PrivacyPanel } from '../components/FriendPanels';
import { AccountError, PASSWORD_MIN, Past, useAccount } from '../lib/account';
import { cleanName, NAME_MAX } from '../lib/duel';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

// Google refuses to sign in inside the browsers of other apps, where links from chats open.
const inApp = Platform.OS === 'web' && typeof navigator !== 'undefined' && /MicroMessenger|WhatsApp|FBAN|FBAV|Instagram|Line\/|; wv\)/.test(navigator.userAgent);

export default function Account() {
  const { t } = useStore();
  const { login, ready, busy, saved, age, admin, called: known, rename, signUp, logIn, google, forgot, verify, logOut, past, forget } = useAccount();
  const top = useSafeAreaInsets().top;
  const start = useLocalSearchParams<{ from?: string }>().from === 'start'; // "I already have an account" on the start screen
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const [fresh, setFresh] = useState(!start); // creating an account, or signing in to one
  const [asking, setAsking] = useState(false); // the age, before Google can create an account
  useEffect(() => { if (past.length) setFresh(false); }, [past.length > 0]);
  useEffect(() => { if (start && login && !fresh) leave(); }, [login?.uid]); // signed in: straight to the lessons
  const secret = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  useEffect(() => { if (known) setName(known); }, [known]);
  const called = cleanName(name);
  const [parent, setParent] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState<AccountError | ''>('');

  const address = email.trim();
  const forKid = fresh && age === 'kid';
  const off = busy || !address || !password || (fresh && !called) || (forKid && (!agreed || parent.trim().length < 3));
  const act = async (work: Promise<AccountError | null>, done = '') => {
    setNote(''); setError('');
    const e = await work;
    setError(e ?? ''); setNote(e ? '' : done);
    return !e;
  };
  const send = async () => {
    if (off) return;
    if (fresh && password.length < PASSWORD_MIN) { setNote(''); setError('short'); return; }
    if (await act(fresh ? signUp(address, password, called, forKid ? parent.trim() : undefined) : logIn(address, password))) setPassword('');
  };
  const pick = (x: boolean) => { setFresh(x); setAsking(false); setNote(''); setError(''); };
  const web = Platform.OS === 'web';
  // Signing in to an account that exists needs no age. Creating one does, and Google may create one.
  const ask = age === 'unknown' && (fresh || asking);
  const back = (p: Past) => {
    if (p.google) { act(google(p.email)); return; }
    pick(false);
    setEmail(p.email);
    secret.current?.focus();
  };
  const usable = past.filter((p) => !p.google || (web && !inApp && !p.kid));

  const messages = (<>
    {!!error && <Text style={[st.msg, { color: C.bad }]} accessibilityLiveRegion="polite">{t.acErr[error]}</Text>}
    {!!note && <Text style={[st.msg, { color: C.jade }]} accessibilityLiveRegion="polite">{note}</Text>}
  </>);

  return (
    <KeyboardAvoidingView style={S.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[S.pad, { paddingTop: top + 8 }]} keyboardShouldPersistTaps="handled">
        <Pressable style={st.link} accessibilityRole="button" onPress={leave}><Text style={{ color: C.red, fontWeight: '800', fontSize: 16 }}>‹ {t.goBack}</Text></Pressable>
        <Text style={S.h2}>{t.acT}</Text>

        {login ? (<>
          <View style={S.panel}>
            {!!known && <Text style={{ fontWeight: '800', fontSize: 20, color: C.ink }} testID="name">{known}</Text>}
            <Text style={{ color: known ? C.mute : C.ink, fontSize: 15 }} testID="email">{login.email}</Text>
            <Text style={{ color: saved ? C.jade : C.mute, fontWeight: '700', marginTop: 4 }} testID="saved">{saved ? `✓ ${t.acSaved}` : t.acSaving}</Text>
          </View>
          <View style={S.panel}>
            <Text style={st.label}>{age === 'kid' ? t.acCallKid : t.acCall}</Text>
            <TextInput style={[st.input, { marginBottom: 0 }]} value={name} onChangeText={setName} maxLength={NAME_MAX} placeholder={t.acCallHint} accessibilityLabel={t.acCall} placeholderTextColor={C.mute} autoCorrect={false} />
            {!!called && called !== known && <Pressable style={[S.btn, { marginTop: 12 }, busy && st.off]} disabled={busy} accessibilityRole="button" onPress={() => act(rename(called))}><Text style={S.btnT}>{busy ? t.acWait : t.pkSave}</Text></Pressable>}
          </View>
          {!login.verified && (
            <View style={S.panel}>
              <Text style={{ color: C.ink, lineHeight: 21 }}>{t.acVerify}</Text>
              <Pressable style={st.link} disabled={busy} accessibilityRole="button" onPress={() => act(verify(), t.acSent)}><Text style={st.linkT}>{t.acAgain}</Text></Pressable>
            </View>
          )}
          {age === 'kid' && <KidStatus />}
          {admin && <Pressable style={[S.btn, { marginBottom: 14 }]} accessibilityRole="button" onPress={() => router.push('/parents')}><Text style={S.btnT}>{t.kdList}</Text></Pressable>}
          {messages}
          <Text style={S.sub}>{t.acStay} {t.acOutS}</Text>
          <Pressable style={[S.btn, S.ghost, { marginBottom: 20 }, busy && st.off]} disabled={busy} accessibilityRole="button" onPress={() => act(logOut())}><Text style={S.ghostT}>{busy ? t.acWait : t.acOut}</Text></Pressable>
        </>) : age === 'loading' ? null : (<>
          <Text style={S.sub}>{age === 'kid' ? t.kdSign : t.acS}</Text>
          {usable.length > 0 && (
            <View style={S.panel}>
              <Text style={st.label}>{t.acPast}</Text>
              {usable.map((p) => (
                <View key={p.uid} style={st.past}>
                  <Pressable style={[st.pastB, busy && st.off]} disabled={busy || !ready} accessibilityRole="button" onPress={() => back(p)}>
                    <Text style={{ fontWeight: '800', fontSize: 16, color: C.ink }} numberOfLines={1}>{p.name || p.email}</Text>
                    <Text style={{ color: C.mute, fontSize: 14 }} numberOfLines={1}>{p.google ? 'Google · ' : ''}{p.email}</Text>
                  </Pressable>
                  <Pressable style={st.pastX} accessibilityRole="button" accessibilityLabel={`${t.acForget}: ${p.email}`} onPress={() => forget(p.uid)}><Text style={{ fontSize: 20, color: C.mute }}>×</Text></Pressable>
                </View>
              ))}
            </View>
          )}
          {/* Google does not want its sign-in used by children. */}
          {!ask && age !== 'kid' && web && (inApp
            ? <View style={[S.note, { marginTop: 0, marginBottom: 14 }]}><Text style={S.noteT}>{t.acInApp}</Text></View>
            : <Pressable style={[S.btn, S.ghost, (busy || !ready) && st.off]} disabled={busy || !ready} accessibilityRole="button" onPress={() => (age === 'unknown' ? setAsking(true) : act(google()))}><Text style={S.ghostT}>{t.acGoogle}</Text></Pressable>)}
          {!ask && age !== 'kid' && web && !inApp && <Text style={st.or}>{t.acOr}</Text>}
          <View style={S.panel}>
            <View style={st.tabs}>
              {[true, false].map((x) => (
                <Pressable key={String(x)} style={[st.tab, fresh === x && st.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: fresh === x }} onPress={() => pick(x)}>
                  <Text style={{ fontWeight: '800', color: fresh === x ? C.red : C.mute }}>{x ? t.acNew : t.acIn}</Text>
                </Pressable>
              ))}
            </View>
            {ask ? <AgePanel plain /> : (<>
            {fresh && <Text style={st.label}>{forKid ? t.acCallKid : t.acCall}</Text>}
            {fresh && <TextInput style={st.input} value={name} onChangeText={setName} maxLength={NAME_MAX} placeholder={t.acCallHint} accessibilityLabel={t.acCall} placeholderTextColor={C.mute} autoCorrect={false} autoComplete={forKid ? 'off' : 'nickname'} />}
            <TextInput style={st.input} value={email} onChangeText={setEmail} placeholder={forKid ? t.kdEmail : t.acEmail} accessibilityLabel={t.acEmail} placeholderTextColor={C.mute}
              keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" />
            <TextInput ref={secret} style={st.input} value={password} onChangeText={setPassword} placeholder={fresh ? t.acPassNew : t.acPass} accessibilityLabel={t.acPass} placeholderTextColor={C.mute}
              secureTextEntry autoCapitalize="none" autoComplete={fresh ? 'new-password' : 'current-password'} textContentType={fresh ? 'newPassword' : 'password'} onSubmitEditing={send} />
            {forKid && <ConsentFields parent={parent} setParent={setParent} agreed={agreed} setAgreed={setAgreed} />}
            {messages}
            <Pressable style={[S.btn, off && st.off]} disabled={off} accessibilityRole="button" onPress={send}><Text style={S.btnT}>{busy ? t.acWait : fresh ? t.acNew : t.acIn}</Text></Pressable>
            {!fresh && (
              <Pressable style={st.link} disabled={busy} accessibilityRole="button" onPress={() => { if (address) act(forgot(address), t.acForgotDone); else { setError(''); setNote(t.acForgotNeed); } }}>
                <Text style={st.linkT}>{t.acForgot}</Text>
              </Pressable>
            )}
            </>)}
          </View>
          <Text style={S.sub}>{t.acAgree}</Text>
        </>)}
        <PrivacyPanel />
        {login && <Text style={{ color: C.mute, fontSize: 12 }} selectable>{t.kdId} {login.uid}</Text>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  link: { minHeight: 44, justifyContent: 'center' },
  linkT: { color: C.red, fontWeight: '700' },
  label: { fontWeight: '800', color: C.ink, marginBottom: 8 },
  msg: { fontWeight: '700', lineHeight: 21, marginBottom: 12 },
  or: { textAlign: 'center', color: C.mute, marginVertical: 12 },
  past: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  pastB: { flex: 1, minWidth: 0, minHeight: 56, justifyContent: 'center', borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8 },
  pastX: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: C.line },
  tabOn: { borderBottomColor: C.red },
  input: { borderWidth: 2, borderColor: C.line, borderRadius: 12, padding: 12, fontSize: 16, color: C.ink, marginBottom: 12 },
  off: { opacity: 0.4 },
});
