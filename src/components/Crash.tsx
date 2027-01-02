import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { C, S } from '../lib/theme';
import { Bear } from './Bear';

const MARK = 'aprendoso-reload';
const TEXT = {
  es: ['Algo salió mal', 'Lo que ya terminaste está guardado.', 'Volver a cargar'],
  en: ['Something went wrong', 'What you have finished is saved.', 'Load again'],
  zh: ['出了点问题', '已经完成的内容都保存好了。', '重新加载'],
};

/** After an update, a page that is still open asks for parts of the old version, which are gone. Loading it again brings the new one: done
 * without asking, but only once a minute, so that it cannot go round in circles. Every other error gets a button. */
function reloadOnce() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(MARK) ?? 0) < 60_000) return false;
    sessionStorage.setItem(MARK, String(Date.now()));
  } catch { return false; }
  window.location.reload();
  return true;
}
const isOld = (e: Error) => /chunk|loading.*module|module.*script|dynamically imported|Unexpected token '<'|requiring unknown module|importing/i.test(`${e?.name} ${e?.message}`);

/** In place of a blank page when a screen fails. It has to work without anything else of the app. */
export function Crash({ error, retry }: ErrorBoundaryProps) {
  const web = Platform.OS === 'web';
  const [wait] = useState(() => web && isOld(error));
  const [stuck, setStuck] = useState(false);
  useEffect(() => { if (wait && !reloadOnce()) setStuck(true); }, []);
  if (wait && !stuck) return <View style={S.screen} />;
  const lang = (web ? navigator.language : 'es').slice(0, 2), x = TEXT[lang as keyof typeof TEXT] ?? TEXT.en;
  return (
    <View style={[S.screen, S.pad, { alignItems: 'center', justifyContent: 'center' }]}>
      <Bear size={130} mood="wrong" />
      <Text style={[S.h2, { color: C.ink }]}>{x[0]}</Text>
      <Text style={S.sub}>{x[1]}</Text>
      <Pressable testID="reload" style={[S.btn, { alignSelf: 'stretch', maxWidth: 420 }]} accessibilityRole="button" onPress={() => { if (web) window.location.assign('/'); else retry(); }}><Text style={S.btnT}>{x[2]}</Text></Pressable>
    </View>
  );
}
