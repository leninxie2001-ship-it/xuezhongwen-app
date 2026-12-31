import { router } from 'expo-router';
import { FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { Almost, ShieldWaits } from '../../components/Keep';
import { MockEntry } from '../../components/MockEntry';
import { StoryEntry } from '../../components/StoryEntry';
import { levelName, levelsOf, levelTitle, UNITS } from '../../lib/data';
import { unitTitle } from '../../lib/quiz';
import { useAccount } from '../../lib/account';
import { pkConfigured } from '../../lib/room';
import { canFetchOld, fetchOld } from '../../lib/move';
import { hasProgress, today, useStore } from '../../lib/store';
import { useDue } from '../../lib/due';
import { storiesOf, storyId } from '../../lib/story';
import { isText, levelTestId, levelTestOpen, PASS, stagesOf, stageUnits, stepId, stepOpen, STEPS, title } from '../../lib/teach';
import { C, S } from '../../lib/theme';
import { useWide } from '../../lib/wide';

/** What the path shows, from top to bottom: stage headings, word lessons, and what follows the words. */
type Node = { id: string; head?: string; unit?: number; step?: 'g' | 'd' | 'r' | 't' | 'l'; k: number; open: boolean };

export default function Learn() {
  const { s, lang, t, set, unlocked, bestOf } = useStore();
  const { wide, rail } = useWide();
  const c = s.learn;
  const levels = levelsOf(c);
  const lv = levels.includes(s.levels[c]) ? s.levels[c] : 1;
  const idx = UNITS.map((u, i) => (u.c === c && u.lv === lv ? i : -1)).filter((i) => i >= 0);
  const { login, ready } = useAccount();
  const doneIn = idx.filter((i) => bestOf(i) != null).length;
  const wordsIn = idx.reduce((a, i) => a + UNITS[i].words.length, 0);
  const doneToday = s.last === today();
  // The lesson to do now: not tried yet, or tried but below the 80% that opens the next one.
  const stages = stagesOf(c, lv);
  const lesson = (i: number, k = 0): Node => ({ id: UNITS[i].id, unit: i, k, open: unlocked(i) });
  const stories = storiesOf(c, lv);
  // The stories that come after lesson number n of the level. They are open from the start and hold nothing up.
  const storiesAfter = (n: number) => stories.flatMap((x, k): Node[] => (x.after === n ? [{ id: storyId(c, lv, k), step: 'r', k, open: true }] : []));
  const nodes: Node[] = !stages.length ? idx.flatMap((i, n) => [lesson(i), ...storiesAfter(n + 1)]) : [
    ...stages.flatMap((x, k): Node[] => [
      { id: `head${k}`, head: title(x.title, lang), k, open: false },
      ...stageUnits(c, lv, k).map((i) => lesson(i, k)),
      ...STEPS.flatMap((step): Node[] => [
        ...(step === 't' ? storiesAfter(stages.slice(0, k + 1).reduce((n, y) => n + y.units, 0)) : []),
        { id: stepId(c, lv, k, step), step, k, open: stepOpen(s.best, c, lv, k, step) },
      ]),
    ]),
    { id: levelTestId(c, lv), step: 'l', k: stages.length, open: levelTestOpen(s.best, c, lv) },
  ];
  // A story counts as done with any score, and is passed over when something after it is done.
  const lastDone = nodes.findLastIndex((n) => n.step !== 'r' && s.best[n.id] != null);
  const next = nodes.find((n, i) => n.open && (n.step === 'r' ? s.best[n.id] == null && i > lastDone : (s.best[n.id] ?? 0) < PASS));
  const nextU = next?.unit != null ? UNITS[next.unit] : undefined;
  const started = nodes.some((n) => s.best[n.id] != null);
  const go = (n: Node) => (n.unit != null ? router.push(`/lesson/${n.unit}`) : n.step === 'r' ? router.push({ pathname: '/story', params: { c, lv, k: n.k } }) : router.push({ pathname: '/stage', params: { c, lv, k: n.k, step: n.step } }));
  const texts = (n: Node) => !!stages[n.k]?.talks.some(isText);
  const stepName = (n: Node) => (n.step === 'r' ? title(stories[n.k].title, lang) : { g: t.gram, d: texts(n) ? t.texts : t.talks, t: t.stTest, l: t.lvTest }[n.step!]);
  const stepInfo = (n: Node) => (n.step === 'g' ? t.nPoints(stages[n.k].grammar.length) : n.step === 'd' ? (texts(n) ? t.nTexts : t.nTalks)(stages[n.k].talks.length) : n.step === 'r' ? t.stories : t.nAsks(n.step === 't' ? 12 : 20));
  const dayXP = s.day.d === today() ? s.day.xp : 0;

  const levelRow = (
      <View style={st.lvRow}>
        {c === 'zh' && <Text style={st.lvL}>HSK</Text>}
        {levels.map((l) => (
          <Pressable key={l} onPress={() => set((x) => ({ ...x, levels: { ...x.levels, [c]: l } }))} accessibilityLabel={levelTitle(c, l)}
            style={[st.lv, l === lv && { backgroundColor: C.red, borderColor: C.redd }]}>
            <Text style={[st.lvT, l === lv && { color: '#fff' }]}>{levelName(c, l)}</Text>
          </Pressable>
        ))}
      </View>
  );
  const due = useDue(), left = due.words.length + due.asks.length;
  const actions = (<>
      <ShieldWaits />
      {left > 0 && (
        <Pressable style={st.rev} accessibilityRole="button" onPress={() => router.navigate('/review')}>
          <Icon name="review" size={40} />
          <View style={{ flex: 1 }}>
            <Text style={st.nt}>{t.homeRev}</Text>
            <Text style={st.nd}>{t.homeRevS(due.words.length, due.asks.length)}</Text>
          </View>
          <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
        </Pressable>
      )}
      {next && (
        <View style={st.next}>
          <View style={st.nextTop}>
            {!nextU ? <Icon name={STEP_ICON[next.step!]} size={60} /> : <Text style={[st.nextHz, c !== 'zh' && { fontSize: 32 }]}>{c === 'zh' ? nextU.words[0].h.slice(0, 1) : levelName(c, lv)}</Text>}
            <View style={{ flex: 1 }}>
              <Text style={st.nextT}>{nextU ? unitTitle(nextU, lang) : stepName(next)}</Text>
              <Text style={st.nd}>{nextU ? `${nextU.words.length} ${t.words}` : next.step === 'l' ? levelTitle(c, lv) : next.step === 'r' ? t.stories : title(stages[next.k].title, lang)}</Text>
              <Text style={[st.goal, doneToday && { color: C.jade }]}>{doneToday ? `✓ ${t.goalOk} · ${dayXP} XP` : t.goalLeft}</Text>
            </View>
          </View>
          <Pressable style={S.btn} onPress={() => go(next)}>
            <Text style={S.btnT}>{started ? t.contL : t.startL}</Text>
          </Pressable>
        </View>
      )}
      <Almost one />
      {pkConfigured && ready && !login && (
        <Pressable style={[S.tip, { minHeight: 44, marginTop: 0 }]} accessibilityRole="button" onPress={() => router.push('/account')}>
          <Text style={S.tipT}>{t.acKeep} ›</Text>
        </Pressable>
      )}
      {!hasProgress(s) && canFetchOld() && (
        <Pressable style={[S.tip, { minHeight: 44, marginTop: 0 }]} accessibilityRole="button" onPress={fetchOld}>
          <Text style={S.tipT}>{t.fetchOld} ›</Text>
        </Pressable>
      )}
      <Pressable style={st.place} accessibilityRole="button" onPress={() => router.push('/place')}><Text style={{ color: C.red, fontWeight: '800' }}>{t.place}</Text></Pressable>
      <StoryEntry c={c} lv={lv} />
      {Platform.OS !== 'web' && (
        <Pressable style={[st.rev, { borderColor: C.line }]} accessibilityRole="button" onPress={() => router.navigate('/speak')}>
          <Icon name="speak" size={40} />
          <View style={{ flex: 1 }}><Text style={st.nt}>{t.spT}</Text><Text style={st.nd}>{t.spS0}</Text></View>
          <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
        </Pressable>
      )}
      <MockEntry c={c} lv={lv} />
  </>);
  const heading = (<>
      <Text style={S.h2}>{t.pathT(levelTitle(c, lv))}</Text>
      <Text style={S.sub}>{t.pathS(wordsIn, idx.length, doneIn)}</Text>
  </>);
  const sealOf = (n: Node) => { const u = UNITS[n.unit!]; return c === 'zh' && u.lv === 1 ? u.words[0].h.slice(0, 1) : u.n + 1; };

  if (wide) {
    // On a computer: two lessons side by side, and what to do now in a column that stays in view.
    const rows: Node[][] = [];
    for (const n of nodes) {
      const last = rows[rows.length - 1];
      if (n.head || !last || last[0].head || last.length === 2) rows.push([n]); else last.push(n);
    }
    return (
      <View style={[S.screen, { flexDirection: 'row', justifyContent: 'center' }]}>
        <FlatList
          style={[{ flex: 1, maxWidth: 800 }, THIN]}
          contentContainerStyle={wd.main}
          data={rows}
          keyExtractor={(r) => r[0].id}
          ListHeaderComponent={<View>{heading}{levelRow}{!rail && actions}</View>}
          initialNumToRender={12}
          windowSize={7}
          renderItem={({ item: r }) => {
            if (r[0].head) return <View style={wd.stage}><Text style={st.stageN}>{t.stageN(r[0].k + 1)}</Text><Text style={st.stageT}>{r[0].head}</Text></View>;
            return (
              <View style={wd.row}>
                {r.map((n) => {
                  const u = n.unit != null ? UNITS[n.unit] : undefined, done = s.best[n.id] != null, now = n === next;
                  return (
                    <Pressable key={n.id} disabled={!n.open} onPress={() => go(n)} accessibilityRole="button" style={[wd.cell, now && { borderColor: C.red }, !n.open && wd.shut]}>
                      <View style={[wd.seal, done && { backgroundColor: C.jadebg }, now && { backgroundColor: n.step ? C.soft : C.red }]}>
                        {n.step ? <Icon name={STEP_ICON[n.step]} size={38} pale={!n.open} /> : <Text style={[wd.sealT, { color: now ? '#fff' : done ? C.jade : n.open ? C.red : C.mute }]}>{sealOf(n)}</Text>}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={st.nt} numberOfLines={2}>{u ? unitTitle(u, lang) : stepName(n)}</Text>
                        {u && (u.lv > 1 || c !== 'zh') && <Text style={st.nd} numberOfLines={1}>{u.words.slice(0, 5).map((w) => w.h).join(c === 'zh' ? ' ' : ', ')}…</Text>}
                        <Text style={[st.nd, done && { color: C.jade, fontWeight: '700' }]}>{done ? `${t.best} ${s.best[n.id]}%` : n.open ? (u ? `${u.words.length} ${t.words}` : stepInfo(n)) : t.locked}</Text>
                      </View>
                    </Pressable>
                  );
                })}
                {r.length === 1 && <View style={[wd.cell, { opacity: 0 }]} />}
              </View>
            );
          }}
        />
        {rail && <ScrollView style={wd.rail} contentContainerStyle={{ paddingVertical: 40, paddingLeft: 16, paddingRight: 40 }}>{actions}</ScrollView>}
      </View>
    );
  }

  const header = <View>{levelRow}{actions}{heading}</View>;

  return (
    <FlatList
      style={S.screen}
      contentContainerStyle={S.pad}
      data={nodes}
      keyExtractor={(n) => n.id}
      ListHeaderComponent={header}
      initialNumToRender={12}
      windowSize={7}
      renderItem={({ item: n, index: i }) => {
        if (n.head) return <View style={st.stage}><Text style={st.stageN}>{t.stageN(n.k + 1)}</Text><Text style={st.stageT}>{n.head}</Text></View>;
        const u = n.unit != null ? UNITS[n.unit] : undefined;
        const open = n.open, done = s.best[n.id] != null;
        const off = Math.round((Math.sin(i * 1.1) + 1) * 14);
        return (
          <Pressable disabled={!open} onPress={() => go(n)} accessibilityRole="button" style={[st.node, { marginLeft: `${off}%` }]}>
            <View style={[st.seal, open && !done && st.open, n.step && open && { backgroundColor: C.soft }, done && st.done, n === next && { transform: [{ scale: 1.06 }] }]}>
              {n.step ? <Icon name={STEP_ICON[n.step]} size={42} pale={!open} /> : <Text style={[st.sealT, open && !done && { color: '#fff' }, done && { color: C.red }]}>{sealOf(n)}</Text>}
            </View>
            <View style={{ flexShrink: 1 }}>
              <Text style={st.nt}>{u ? unitTitle(u, lang) : stepName(n)}</Text>
              {u && (u.lv > 1 || c !== 'zh') && <Text style={st.nd} numberOfLines={1}>{u.words.slice(0, 5).map((w) => w.h).join(c === 'zh' ? ' ' : ', ')}…</Text>}
              <Text style={st.nd}>{done ? `${t.best} ${s.best[n.id]}%` : open ? (u ? `${u.words.length} ${t.words}` : stepInfo(n)) : t.locked}</Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const STEP_ICON = { g: 'grammar', d: 'talks', r: 'story', t: 'test', l: 'level' } as const;

// Windows draws a thick scroll bar, here between the two columns. Browser-only styles, unknown to React Native's types.
const THIN = { scrollbarWidth: 'thin', scrollbarColor: `${C.line} transparent` } as object;

const wd = StyleSheet.create({
  main: { padding: 40, paddingBottom: 64 },
  rail: { width: 376, flexGrow: 0 },
  stage: { marginTop: 28, marginBottom: 16 },
  row: { flexDirection: 'row', gap: 16, marginBottom: 16 },
  cell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, minHeight: 96, borderRadius: 18, borderWidth: 2, borderColor: C.line, backgroundColor: C.card },
  shut: { borderColor: 'transparent', backgroundColor: '#faf7f5' },
  seal: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: C.soft },
  sealT: { fontSize: 26, fontWeight: '900' },
});

const st = StyleSheet.create({
  place: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', marginTop: -10, marginBottom: 6 },
  stage: { borderTopWidth: 2, borderTopColor: C.line, paddingTop: 14, marginTop: 6, marginBottom: 14 },
  stageN: { color: C.red, fontWeight: '800' },
  stageT: { fontSize: 22, fontWeight: '800', color: C.ink },
  lvRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  lvL: { fontWeight: '800', color: C.mute, marginRight: 4 },
  rev: { flexDirection: 'row', gap: 14, alignItems: 'center', borderWidth: 2, borderBottomWidth: 4, borderColor: C.red, borderRadius: 16, padding: 14, marginBottom: 14, minHeight: 64 },
  next: { backgroundColor: C.soft, borderRadius: 20, padding: 16, gap: 14, marginBottom: 20 },
  nextTop: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  nextHz: { fontSize: 60, fontWeight: '900', color: C.red },
  nextT: { fontWeight: '800', fontSize: 19, color: C.ink },
  goal: { fontWeight: '700', fontSize: 14, color: C.redd, marginTop: 6 },
  node: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  seal: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 3, borderColor: C.line, borderBottomWidth: 7 },
  open: { backgroundColor: C.red, borderColor: C.redd },
  done: { borderColor: C.red, borderRadius: 14, transform: [{ rotate: '-6deg' }] },
  sealT: { fontSize: 34, fontWeight: '900', color: C.mute },
  lv: { borderWidth: 2, borderColor: C.line, borderRadius: 12, flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  lvT: { fontWeight: '800', color: C.ink },
  nt: { fontWeight: '800', fontSize: 17, color: C.ink },
  nd: { color: C.mute, fontSize: 14 },
});
