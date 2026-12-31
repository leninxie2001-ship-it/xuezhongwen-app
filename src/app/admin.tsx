import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TITLE } from '../components/CourseSheet';
import { MockEntry } from '../components/MockEntry';
import { useAccount } from '../lib/account';
import { COURSES, levelName, levelsOf, levelTitle, UNITS } from '../lib/data';
import { Node, nodeInfo, nodeName, openNode, pathOf } from '../lib/path';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';

/** For whoever runs the app (`admins/{uid}` in the database): opens any lesson, conversation, story, test or mock exam. */
export default function Admin() {
  const { s, lang, t, set } = useStore();
  const { admin } = useAccount();
  const [find, setFind] = useState('');
  const c = s.learn, levels = levelsOf(c), lv = levels.includes(s.levels[c]) ? s.levels[c] : 1;
  const nodes = useMemo(() => pathOf(c, lv, s.best, lang, true).filter((n) => !n.head), [c, lv, s.best, lang]);
  const staged = nodes.some((n) => n.step === 'l');
  // Where it is: the lesson number in the level, and the stage.
  const bare = (x: string) => x.replace(/ /g, '');
  const place = (n: Node, name: string) => {
    const lesson = n.unit != null ? t.adLesson(UNITS[n.unit].n + 1) : '';
    return [staged && n.step !== 'l' && n.step !== 'r' && t.stageN(n.k + 1), bare(lesson) !== bare(name) && lesson].filter(Boolean).join(' · '); // many lessons are only called "Lesson 5"
  };
  const q = find.trim().toLowerCase();
  const shown = useMemo(() => {
    if (!q) return nodes;
    // A number is a lesson of this level; anything else is looked for in the titles and words.
    if (/^\d+$/.test(q)) return nodes.filter((n) => n.unit != null && UNITS[n.unit].n + 1 === Number(q));
    return nodes.filter((n) => nodeName(c, lv, n, lang, t).toLowerCase().includes(q) || (n.unit != null && UNITS[n.unit].words.some((w) => [w.h, w.en, w.es, w.zh].some((x) => x.toLowerCase().includes(q)))));
  }, [nodes, q]);
  if (!admin) return null;
  const chip = (key: string | number, on: boolean, text: string, label: string, onPress: () => void) => (
    <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} onPress={onPress} style={[st.chip, on && { backgroundColor: C.red, borderColor: C.redd }]}>
      <Text style={{ fontWeight: '800', color: on ? '#fff' : C.ink }}>{text}</Text>
    </Pressable>
  );
  return (
    <SafeAreaView style={S.screen}>
      <View style={st.top}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.back} style={{ alignSelf: 'flex-start' }}><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
        <Text style={S.h2}>{t.adT}</Text>
        <Text style={[S.sub, { marginBottom: 12 }]}>{t.adS}</Text>
        <View style={st.row}>{COURSES.map((x) => chip(x, x === c, TITLE[x], TITLE[x], () => set((y) => ({ ...y, learn: x }))))}</View>
        <View style={st.row}>{levels.map((l) => chip(l, l === lv, levelName(c, l), levelTitle(c, l), () => set((y) => ({ ...y, levels: { ...y.levels, [c]: l } }))))}</View>
        <TextInput style={st.find} value={find} onChangeText={setFind} placeholder={t.adFind} placeholderTextColor={C.mute} accessibilityLabel={t.adFind} autoCapitalize="none" autoCorrect={false} />
      </View>
      <FlatList
        data={shown}
        keyExtractor={(n) => n.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        initialNumToRender={16}
        ListHeaderComponent={q ? undefined : <MockEntry c={c} lv={lv} />}
        ListEmptyComponent={<Text style={{ color: C.mute, paddingVertical: 16 }}>{t.adNone}</Text>}
        renderItem={({ item: n }) => {
          const name = nodeName(c, lv, n, lang, t), at = place(n, name);
          return (
            <Pressable testID={n.id} accessibilityRole="button" onPress={() => openNode(c, lv, n)} style={st.item}>
              <View style={{ flex: 1 }}>
                {!!at && <Text style={st.small}>{at}</Text>}
                <Text style={st.name}>{name}</Text>
                <Text style={st.small} numberOfLines={1}>{n.unit != null ? UNITS[n.unit].words.map((w) => w.h).join(c === 'zh' ? ' ' : ', ') : nodeInfo(c, lv, n, t)}</Text>
              </View>
              {s.best[n.id] != null && <Text style={{ color: C.jade, fontWeight: '700' }}>{s.best[n.id]}%</Text>}
              <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  top: { paddingHorizontal: 16, paddingTop: 12 },
  row: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  chip: { flex: 1, minHeight: 44, borderWidth: 2, borderColor: C.line, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  find: { minHeight: 48, borderWidth: 2, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, fontSize: 16, color: C.ink, backgroundColor: C.card, marginBottom: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line },
  name: { fontWeight: '800', fontSize: 17, color: C.ink },
  small: { color: C.mute, fontSize: 14 },
});
