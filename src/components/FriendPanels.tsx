import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { cleanName, NAME_MAX } from '../lib/duel';
import { AccountError, useAccount } from '../lib/account';
import { useFriends } from '../lib/friends';
import { pkConfigured } from '../lib/room';
import { LICENSES_URL, PRIVACY_URL } from '../lib/safety';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

// Used on the Friends tab and in the PK lobby.

/** Add a friend by code, and send my own code. */
export function AddFriendPanel() {
  const { t } = useStore();
  const { me, busy, addFriend } = useFriends();
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  if (!me) return null;
  const send = async () => {
    const message = t.pkShareMsg(me.code);
    try { // most browsers on computers have no window for sharing
      if (Platform.OS === 'web' && !navigator.share) { await navigator.clipboard.writeText(message); setCopied(true); setTimeout(() => setCopied(false), 2500); } else await Share.share({ message });
    } catch { /* closed without sharing */ }
  };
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
        <Pressable hitSlop={10} accessibilityRole="button" onPress={send}><Text style={{ color: C.red, fontWeight: '800' }}>{copied ? t.gmCopied : t.pkShare}</Text></Pressable>
      </View>
    </View>
  );
}

/** The name friends see. Saving it for the first time creates my friend code. */
export function NamePanel() {
  const { t } = useStore();
  const { me, busy, saveName } = useFriends();
  const { login, rename } = useAccount();
  const [name, setName] = useState('');
  const clean = cleanName(name);
  const off = !clean || busy || !pkConfigured;
  useEffect(() => { if (me) setName(me.name); else if (login?.name) setName(login.name); }, [me, login?.name]);
  // An account has a name already, so nobody types it twice.
  const given = cleanName(login?.name ?? ''), tried = useRef(false);
  useEffect(() => { if (!me && given && !busy && pkConfigured && !tried.current) { tried.current = true; saveName(given); } }, [me, given, busy]);
  const save = async () => { await saveName(clean); if (login && login.name !== clean) rename(clean); };
  return (
    <View style={S.panel}>
      <Text style={st.label}>{t.pkName}</Text>
      <TextInput style={st.input} value={name} maxLength={NAME_MAX} autoCorrect={false} placeholder={t.pkNameHint} placeholderTextColor={C.mute}
        accessibilityLabel={t.pkName} onChangeText={setName} />
      {clean !== (me?.name ?? '') && (
        <Pressable style={[S.btn, { marginTop: 12 }, off && st.off]} disabled={off} accessibilityRole="button" onPress={save}>
          <Text style={S.btnT}>{busy ? t.pkConnecting : me ? t.pkSave : t.pkJoinIn}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Rules, privacy policy, where the voices come from, and deleting my data. */
export function PrivacyPanel() {
  const { t } = useStore();
  const { login, busy, erase } = useAccount();
  const [step, setStep] = useState<'' | 'sure' | 'done'>('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<AccountError | ''>('');
  const off = busy || (!!login?.password && !password);
  const go = async () => {
    const e = await erase(password);
    setPassword(''); setError(e ?? '');
    if (!e) setStep('done');
  };
  return (
    <View style={S.panel}>
      <Text style={[S.sub, { marginBottom: 0 }]}>{t.sfAgree}</Text>
      <Pressable style={st.link} accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})}><Text style={{ color: C.red, fontWeight: '700' }}>{t.sfPrivacy}</Text></Pressable>
      <Text style={[S.sub, { marginBottom: 0 }]}>{t.aiVoice}</Text>
      <Pressable style={st.link} accessibilityRole="link" onPress={() => Linking.openURL(LICENSES_URL).catch(() => {})}><Text style={{ color: C.red, fontWeight: '700' }}>{t.credits}</Text></Pressable>
      {pkConfigured && step !== 'sure' && <Pressable style={st.link} accessibilityRole="button" onPress={() => setStep('sure')}><Text style={{ color: C.bad, fontWeight: '700' }}>{login ? t.acDelete : t.sfDelete}</Text></Pressable>}
      {step === 'done' && <Text style={{ color: C.jade, fontWeight: '700' }}>{t.sfDeleted}</Text>}
      {step === 'sure' && (<>
        <Text style={{ color: C.ink, lineHeight: 21, marginTop: 8 }}>{login ? t.acDeleteS : t.sfDeleteS}</Text>
        {login?.password && <TextInput style={[st.input, { marginTop: 10 }]} value={password} secureTextEntry autoCapitalize="none" autoComplete="current-password" placeholder={t.acPass} placeholderTextColor={C.mute} accessibilityLabel={t.acPass} onChangeText={setPassword} />}
        {!!error && <Text style={{ color: C.bad, fontWeight: '700', marginTop: 8 }} accessibilityLiveRegion="polite">{t.acErr[error]}</Text>}
        <View style={[S.row, { marginTop: 10 }]}>
          <Pressable style={[S.btn, S.ghost, { flex: 1 }]} accessibilityRole="button" onPress={() => { setStep(''); setError(''); setPassword(''); }}><Text style={S.ghostT}>{t.pkCancel}</Text></Pressable>
          <Pressable style={[S.btn, { flex: 1 }, off && st.off]} disabled={off} accessibilityRole="button" onPress={go}><Text style={[S.btnT, { fontSize: 15, textAlign: 'center' }]}>{login ? t.acDelete : t.sfDelete}</Text></Pressable>
        </View>
      </>)}
    </View>
  );
}

const st = StyleSheet.create({
  label: { fontWeight: '800', color: C.ink, marginBottom: 8 },
  input: { borderWidth: 2, borderColor: C.line, borderRadius: 12, padding: 12, fontSize: 16, color: C.ink },
  link: { minHeight: 44, justifyContent: 'center' },
  off: { opacity: 0.4 },
  mine: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, marginTop: 10 },
});
