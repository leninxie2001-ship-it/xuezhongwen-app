import { StyleSheet } from 'react-native';

export const C = {
  bg: '#ffffff', ink: '#2b170a', mute: '#6b5f58', red: '#7a4321', redd: '#532b13', // the main colour and its darker edge: bear brown since the Aprendoso brand
  jade: '#0c7a58', jadebg: '#e3f5ec', bad: '#b3261e', badbg: '#fdeceb', gold: '#ffc247',
  line: '#ece2dc', soft: '#fff3dc', card: '#ffffff',
};
export const HZ = { fontFamily: undefined as string | undefined }; // system CJK font

export const S = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  pad: { padding: 16, paddingBottom: 32 },
  page: { width: '100%', maxWidth: 1080, alignSelf: 'center', padding: 40, paddingBottom: 64 }, // tabs on a computer
  h2: { fontSize: 28, fontWeight: '800', color: C.ink, marginTop: 4, marginBottom: 6 },
  sub: { color: C.mute, fontSize: 15, lineHeight: 22, marginBottom: 14 },
  card: { backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderRadius: 22, padding: 20, alignItems: 'center' },
  panel: { backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderRadius: 18, padding: 16, marginBottom: 14 },
  btn: { backgroundColor: C.red, borderRadius: 14, minHeight: 52, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, borderBottomColor: C.redd },
  btnT: { color: '#fff', fontWeight: '800', fontSize: 17 },
  ghost: { backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderBottomWidth: 4, borderBottomColor: C.line },
  ghostT: { color: C.ink, fontWeight: '800', fontSize: 17 },
  foot: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16, backgroundColor: C.bg },
  row: { flexDirection: 'row', gap: 10, marginTop: 16 },
  bar: { height: 12, borderRadius: 99, backgroundColor: C.line, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: C.gold, borderRadius: 99 },
  tip: { backgroundColor: C.jadebg, borderRadius: 14, padding: 12, marginVertical: 12 },
  tipT: { color: C.jade, fontWeight: '700', fontSize: 15 },
  note: { backgroundColor: C.soft, borderRadius: 12, padding: 12, marginTop: 10 },
  noteT: { color: C.mute, fontSize: 14, lineHeight: 20 },
});
