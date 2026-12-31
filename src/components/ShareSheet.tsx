import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type Svg from 'react-native-svg';
import { useAccount } from '../lib/account';
import { useFriends } from '../lib/friends';
import { INVITE_TEXT } from '../lib/invite';
import { savePng, sharePng, toPng } from '../lib/shareFile';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { CARD_H, CARD_W, PkCard, PkResult } from './PkCard';

const ID = 'pk-card';

/** The picture of a finished PK, and the button that sends it to another app. Children share it without name and invitation. */
export function ShareSheet({ result, onClose }: { result: PkResult; onClose: () => void }) {
  const { lang, t } = useStore();
  const { me } = useFriends();
  const { age } = useAccount();
  const { width, height } = useWindowDimensions();
  const x = INVITE_TEXT[lang], grown = age === 'adult';
  const [named, setNamed] = useState(true);
  const [coded, setCoded] = useState(true);
  const [png, setPng] = useState('');
  const [bad, setBad] = useState(false);
  const svg = useRef<Svg>(null);
  const name = grown && named ? me?.name ?? '' : '', code = grown && coded ? me?.code ?? '' : '';
  // Made before the tap: browsers open the share window only right after one.
  useEffect(() => {
    let over = false;
    setPng(''); setBad(false);
    const id = setTimeout(() => toPng(svg.current!, ID, CARD_W, CARD_H).then((u) => { if (!over) setPng(u); }, () => { if (!over) setBad(true); }), 60);
    return () => { over = true; clearTimeout(id); };
  }, [name, code, lang]);
  const w = Math.min(width - 72, 360, ((height - 330) * CARD_W) / CARD_H), size = { width: w, height: (w * CARD_H) / CARD_W };
  const check = (on: boolean, set: (v: boolean) => void, label: string) => (
    <Pressable style={st.check} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => set(!on)}>
      <View style={[st.box, on && { backgroundColor: C.red, borderColor: C.red }]}><Text style={{ color: '#fff', fontWeight: '900' }}>{on ? '✓' : ''}</Text></View>
      <Text style={{ flex: 1, color: C.ink, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={st.back}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t.sfClose} />
        <View style={st.sheet}>
          <Pressable style={st.x} hitSlop={8} accessibilityRole="button" accessibilityLabel={t.sfClose} onPress={onClose}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
          <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 48 }}>
            <View style={[st.pic, size]}>
              <PkCard ref={svg} id={ID} r={result} name={name} code={code} lang={lang} width={w} />
              {/* The finished PNG on top, so that holding it saves it. */}
              {!!png && Platform.OS === 'web' && <Image testID="png" source={{ uri: png }} style={[StyleSheet.absoluteFill, size]} accessibilityLabel={x.share} />}
            </View>
            {grown && !!me && check(named, setNamed, x.showName)}
            {grown && !!me && (<>{check(coded, setCoded, x.showCode)}{coded && <Text style={st.small}>{x.codeS}</Text>}</>)}
            <Text style={st.small}>{x.hidden}</Text>
            <Pressable style={[S.btn, !png && { opacity: 0.4 }]} disabled={!png} accessibilityRole="button" onPress={async () => setBad(!(await sharePng(png).catch(() => false)))}>
              {png || bad ? <Text style={S.btnT}>{x.sendPic}</Text> : <ActivityIndicator color="#fff" accessibilityLabel={x.make} />}
            </Pressable>
            {savePng && <Pressable style={[S.btn, S.ghost, { marginTop: 10 }, !png && { opacity: 0.4 }]} disabled={!png} accessibilityRole="button" onPress={() => savePng!(png)}><Text style={S.ghostT}>{x.save}</Text></Pressable>}
            <Text style={[st.small, { textAlign: 'center', marginTop: 10 }, bad && { color: C.bad }]} accessibilityLiveRegion="polite">{bad ? x.failed : savePng ? `${x.hint} ${x.hold}` : x.hint}</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  back: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(43,23,10,.5)' },
  sheet: { width: '100%', maxWidth: 440, maxHeight: '100%', backgroundColor: C.bg, borderRadius: 24, overflow: 'hidden' },
  x: { position: 'absolute', right: 12, top: 6, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  pic: { alignSelf: 'center', borderRadius: 16, overflow: 'hidden', marginBottom: 10 },
  check: { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 44 },
  box: { width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: C.mute, alignItems: 'center', justifyContent: 'center' },
  small: { color: C.mute, fontSize: 13, lineHeight: 18, marginBottom: 10 },
});
