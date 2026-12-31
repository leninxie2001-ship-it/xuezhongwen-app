import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { SocialGate } from '../components/AgeGate';
import { Avatar } from '../components/Avatar';
import { NamePanel } from '../components/FriendPanels';
import { dressed } from '../components/Gift';
import { qrPath } from '../components/PkCard';
import { packUnits } from '../lib/duel';
import { useFriends } from '../lib/friends';
import { claimGift, GIFT, INVITE_TEXT, inviteLink, isCode, useJoined } from '../lib/invite';
import { gain, packLook } from '../lib/look';
import { hasProgress, useStore } from '../lib/store';
import { C, S } from '../lib/theme';

const out = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Three uses: a link that was opened (`from`), the present after the first lesson, and otherwise my own link. */
export default function InviteScreen() {
  const { s, t, ready, set } = useStore();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { me } = useFriends();
  const opened = isCode(from), fresh = opened && ready && !hasProgress(s);
  useEffect(() => { if (fresh) { set((x) => ({ ...x, came: from! })); router.replace('/'); } }, [fresh]); // the start screen says who invited
  const [mode, setMode] = useState<'' | 'claim' | 'late' | 'mine'>('');
  useEffect(() => { if (ready && !fresh && !mode) setMode(s.came && Object.keys(s.best).length ? 'claim' : opened ? 'late' : 'mine'); }, [ready, fresh]);
  if (!mode) return <View style={S.screen} />;
  return (
    <SafeAreaView style={S.screen}>
      <ScrollView contentContainerStyle={S.pad} keyboardShouldPersistTaps="handled">
        <Pressable onPress={out} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.back} style={{ alignSelf: 'flex-start' }}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
        {mode === 'claim' ? <Claim /> : mode === 'late' && from !== me?.code ? <Late code={from!} /> : <Mine own={mode === 'late'} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const Bears = () => {
  const { s } = useStore();
  return <View style={st.bears}><Avatar look={dressed(s.look)} size={132} /><View style={{ marginLeft: -14 }}><Avatar look={dressed(packLook({ ...dressed(s.look), bear: s.look[0] === '1' ? 'snow' : 'brown', fur: 'own', eyes: 'none', neck: 'none', bg: 'honey' }))} size={132} /></View></View>;
};
const Head = ({ title, text }: { title: string; text: string }) => (<>
  <Bears />
  <Text style={[S.h2, { textAlign: 'center' }]}>{title}</Text>
  <Text style={[S.sub, { textAlign: 'center' }]}>{text}</Text>
</>);

function Mine({ own }: { own: boolean }) {
  const { lang } = useStore();
  const { me, notice } = useFriends();
  const x = INVITE_TEXT[lang], joined = useJoined(me?.uid);
  const [copied, setCopied] = useState(false);
  const send = async () => {
    const message = x.message(inviteLink(me!.code));
    try {
      if (Platform.OS === 'web' && !navigator.share) { await navigator.clipboard.writeText(message); setCopied(true); } else await Share.share({ message });
    } catch { /* closed */ }
  };
  return (<>
    <Head title={x.title} text={own ? x.own : x.sub} />
    <SocialGate>{!me ? <><NamePanel />{!!notice && <Text style={S.sub}>{notice}</Text>}</> : (<>
      {joined > 0 && <View style={S.tip}><Text testID="joined" style={S.tipT}>{x.joined(joined)}</Text></View>}
      <Pressable style={[S.btn, { marginTop: 12 }]} accessibilityRole="button" onPress={send}><Text style={S.btnT}>{x.send}</Text></Pressable>
      {copied && <Text style={[S.sub, { textAlign: 'center', marginTop: 8, color: C.jade }]} accessibilityLiveRegion="polite">{x.copied}</Text>}
      <Text style={[S.sub, { textAlign: 'center', marginTop: 20 }]}>{x.scan}</Text>
      <View style={{ alignSelf: 'center' }}><Svg width={184} height={184}><Path d={qrPath(inviteLink(me.code), 184)} fill={C.ink} /></Svg></View>
      <Text testID="link" style={[S.sub, { textAlign: 'center', marginTop: 10 }]} selectable>{inviteLink(me.code)}</Text>
    </>)}</SocialGate>
  </>);
}

/** Adding whoever sent the link is up to me. */
function AddThem({ code }: { code: string }) {
  const { lang } = useStore();
  const { busy, notice, addFriend } = useFriends();
  const x = INVITE_TEXT[lang];
  const [added, setAdded] = useState(false);
  if (added) return <Text style={[S.sub, { textAlign: 'center', color: C.jade, marginTop: 12 }]} accessibilityLiveRegion="polite">✓ {x.added}</Text>;
  return (<>
    <Pressable style={[S.btn, S.ghost, { marginTop: 10 }, busy && { opacity: 0.4 }]} disabled={busy} accessibilityRole="button" onPress={async () => setAdded(await addFriend(code))}><Text style={S.ghostT}>{x.add}</Text></Pressable>
    {!!notice && <Text style={[S.sub, { textAlign: 'center', marginTop: 8 }]}>{notice}</Text>}
  </>);
}

function Late({ code }: { code: string }) {
  const { lang } = useStore();
  const { me } = useFriends();
  const x = INVITE_TEXT[lang];
  return (<><Head title={x.late} text={x.lateS} /><SocialGate>{me ? <AddThem code={code} /> : <NamePanel />}</SocialGate></>);
}

function Claim() {
  const { s, lang, set } = useStore();
  const { me, notice } = useFriends();
  const x = INVITE_TEXT[lang];
  const [code] = useState(s.came);
  const [step, setStep] = useState<'' | 'wait' | 'failed' | 'done' | 'gone'>('');
  const units = useMemo(() => packUnits(s.learn, (id) => s.best[id] != null), [s.best, s.learn]);
  const on = useRef(true);
  useEffect(() => { on.current = true; return () => { on.current = false; }; }, []);
  const go = async () => {
    setStep('wait');
    // My profile goes online a moment after the name is saved.
    for (let i = 0; i < 4 && on.current; i++) {
      const there = await claimGift(code, units).catch(() => null);
      if (there !== null) { set((y) => gain({ ...y, came: '' }, GIFT)); setStep(there ? 'done' : 'gone'); return; }
      await new Promise((r) => setTimeout(r, 1500));
    }
    setStep('failed');
  };
  const id = me?.uid;
  useEffect(() => { if (id) go(); }, [id]);
  if (step === 'done' || step === 'gone') return (<>
    <Head title={step === 'done' ? x.doneT : x.claimT} text={step === 'done' ? x.doneS : x.goneS} />
    <Pressable style={S.btn} accessibilityRole="button" onPress={() => router.replace('/look')}><Text style={S.btnT}>{x.wear}</Text></Pressable>
    {step === 'done' && <AddThem code={code} />}
  </>);
  return (<>
    <Head title={x.claimT} text={x.claimS} />
    <SocialGate>
      {!me ? <><NamePanel />{!!notice && <Text style={S.sub}>{notice}</Text>}</>
        : step === 'failed' ? <Pressable style={S.btn} accessibilityRole="button" onPress={go}><Text style={S.btnT}>{x.again}</Text></Pressable>
        : <Text style={[S.sub, { textAlign: 'center' }]} accessibilityLiveRegion="polite">{x.wait}</Text>}
    </SocialGate>
  </>);
}

const st = StyleSheet.create({ bears: { flexDirection: 'row', justifyContent: 'center', marginBottom: 12 } });
