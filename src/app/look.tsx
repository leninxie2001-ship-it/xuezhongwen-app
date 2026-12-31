import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { TitleTag } from '../components/TitleTag';
import { useAccount } from '../lib/account';
import { counted, GOALS, listed, Look, LOOK_TEXT, packLook, Part, PART_KEYS, PARTS, pieceId, progress, readLook, tally } from '../lib/look';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

/** Dressing room. A tap wears what is earned; what is locked is only shown on the bear, with what to do for it. An admin may wear everything. */
export default function LookScreen() {
  const { s, lang, t, set } = useStore();
  const { admin } = useAccount();
  const x = LOOK_TEXT[lang], top = useSafeAreaInsets().top;
  // Opened from the "you earned something" note: start where the newest piece is.
  const [part, setPart] = useState<Part>(() => (s.fresh.at(-1)?.split(':')[0] as Part) ?? 'bear');
  const [isNew] = useState(s.fresh);
  const [trying, setTrying] = useState(''); // a locked piece of this part
  useEffect(() => { if (s.fresh.length) set((y) => ({ ...y, fresh: [] })); }, [s.fresh]);

  const look = readLook(s.look);
  const n = useMemo(() => tally(s), [s.best, s.xp, s.streak, s.cards, s.games, s.got, s.duo]);
  const [have, all] = progress(s.got);
  const withPiece = (v: string) => ({ ...look, [part]: v }) as Look;
  const shown = trying ? withPiece(trying) : look;
  const goal = trying ? GOALS[pieceId(part, trying)] : undefined;

  const pick = (v: string, locked: boolean) => {
    setTrying(locked ? v : '');
    if (!locked) set((y) => ({ ...y, look: packLook({ ...readLook(y.look), [part]: v } as Look) }));
  };

  return (
    <View style={S.screen}>
      <View style={[st.head, { paddingTop: top + 8 }]}>
        <Pressable style={st.link} accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}><Text style={{ color: C.red, fontWeight: '800', fontSize: 16 }}>‹ {t.goBack}</Text></Pressable>
        <View style={{ alignItems: 'center', gap: 8 }}><Avatar look={shown} size={148} />{shown.title !== 'none' && <View><TitleTag look={packLook(shown)} big /></View>}</View>
        <View style={st.info} accessibilityLiveRegion="polite">
          {goal ? (<>
            <Text style={st.name}>{x.names[pieceId(part, trying)]} · {x.locked}</Text>
            <Text style={{ color: C.mute, textAlign: 'center' }}>{x.goal(goal)}{counted(goal) && ` (${x.now(n[goal.kind], goal)})`}</Text>
          </>) : <Text style={st.name} testID="count">{x.got(have, all)}</Text>}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={st.tabs}>
          {PART_KEYS.map((p) => (
            <Pressable key={p} accessibilityRole="tab" accessibilityState={{ selected: p === part }} onPress={() => { setPart(p); setTrying(''); }} style={[st.tab, p === part && { backgroundColor: C.red, borderColor: C.redd }]}>
              <Text style={{ fontWeight: '800', color: p === part ? '#fff' : C.ink }}>{x.parts[p]}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <ScrollView contentContainerStyle={S.pad}>
        <View style={st.grid}>
          {PARTS[part].filter((v) => admin || listed(pieceId(part, v), s.got, s.learn)).map((v) => {
            const id = pieceId(part, v), g = GOALS[id], locked = !admin && !!g && !s.got.includes(id), on = look[part] === v;
            return (
              <Pressable key={v} testID={id} onPress={() => pick(v, locked)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${x.names[id]}${locked ? `. ${x.locked}. ${x.goal(g)}` : ''}`}
                style={[st.piece, on && { borderColor: C.red, backgroundColor: C.soft }, trying === v && { borderColor: C.mute }]}>
                {part === 'title' ? v !== 'none' && <View style={locked && { opacity: 0.4 }}><TitleTag look={packLook(withPiece(v))} big /></View>
                  : <View style={locked && { opacity: 0.4 }}><Avatar look={withPiece(v)} size={76} /></View>}
                {(part !== 'title' || v === 'none' || isNew.includes(id)) && <Text style={[st.name, { fontSize: 14, textAlign: 'center' }]}>{isNew.includes(id) && <Text style={{ color: C.jade }}>● </Text>}{part === 'title' && v !== 'none' ? '' : x.names[id]}</Text>}
                {locked && (<>
                  <Text style={st.goal}>{x.goal(g)}</Text>
                  {counted(g) && <View style={[S.bar, st.bar]}><View style={[S.barFill, { width: `${Math.min(100, (n[g.kind] / g.need) * 100)}%` }]} /></View>}
                </>)}
              </Pressable>
            );
          })}
        </View>
        <Text style={[S.sub, { marginTop: 16, textAlign: 'center' }]}>{x.sub}</Text>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  head: { paddingHorizontal: 16 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  info: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginVertical: 8 },
  name: { fontWeight: '800', color: C.ink },
  tabs: { gap: 6, paddingHorizontal: 16, paddingBottom: 4, flexGrow: 1, justifyContent: 'center' },
  tab: { borderWidth: 2, borderColor: C.line, borderRadius: 12, minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 10, columnGap: '2%' },
  piece: { width: '31%', maxWidth: 220, alignItems: 'center', gap: 6, borderWidth: 2, borderColor: C.line, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 6 },
  goal: { color: C.mute, fontSize: 12, lineHeight: 16, textAlign: 'center' },
  bar: { height: 6, alignSelf: 'stretch', marginHorizontal: 8, marginTop: 'auto' },
});
