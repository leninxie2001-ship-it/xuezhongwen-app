import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAccount } from '../lib/account';
import { apple, canInstall, install } from '../lib/install';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

/** Puts the browser version on the home screen, or says how. Not shown where that is not possible. */
export function InstallRow() {
  const { t } = useStore();
  const { login } = useAccount();
  const [open, setOpen] = useState(false);
  if (!canInstall()) return null;
  return (
    <View style={st.box}>
      <Pressable testID="install" style={st.row} accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => { if (!install()) setOpen(!open); }}>
        <View style={{ flex: 1 }}><Text style={st.bold}>{t.inT}</Text><Text style={st.small}>{t.inS}</Text></View>
        <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>{open ? '⌃' : '›'}</Text>
      </Pressable>
      {open && (
        <View style={{ paddingBottom: 12, gap: 6 }}>
          {(apple ? t.inHow : t.inHowA).map((x, i) => <Text key={x} style={{ color: C.ink, fontSize: 16, lineHeight: 22 }}>{i + 1}. {x}</Text>)}
          {apple && !login && <View style={S.note}><Text style={S.noteT}>{t.inAcc}</Text></View>}
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  box: { borderTopWidth: 1, borderTopColor: C.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  bold: { fontWeight: '800', fontSize: 16, color: C.ink },
  small: { color: C.mute, fontSize: 14 },
});
