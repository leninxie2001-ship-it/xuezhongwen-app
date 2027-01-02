import { router } from 'expo-router';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { Almost, ShieldWaits } from '../../components/Keep';
import { WeekLine } from '../../components/Level';
import { ListenEntry } from '../../components/ListenEntry';
import { MockEntry } from '../../components/MockEntry';
import { StoryEntry } from '../../components/StoryEntry';
import { ToneLine } from '../../components/ToneLine';
import { levelName, levelsOf, levelTitle, UNITS } from '../../lib/data';
import { Node, nodeInfo, nodeName, openNode, pathOf } from '../../lib/path';
import { useAccount } from '../../lib/account';
import { pkConfigured } from '../../lib/room';
import { canHear } from '../../lib/hear/engine';
import { canFetchOld, fetchOld } from '../../lib/move';
import { hasProgress, today, useStore } from '../../lib/store';
import { useDue } from '../../lib/due';
import { SPEAK } from '../../lib/speakText';
import { PASS, stagesOf, title } from '../../lib/teach';
import { STUDY } from '../../lib/studyText';
import { C, S } from '../../lib/theme';
import { TONES_ID } from '../../lib/tones';
import { useWide } from '../../lib/wide';

export default function Learn() {
  const { s, lang, t, set, bestOf } = useStore();
  const { wide, rail } = useWide();
  const c = s.learn;
  const levels = levelsOf(c);
  const lv = levels.includes(s.levels[c]) ? s.levels[c] : 1;
  const idx = UNITS.map((u, i) => (u.c === c && u.lv === lv ? i : -1)).filter((i) => i >= 0);
  const { login, ready, admin } = useAccount();
  const doneIn = idx.filter((i) => bestOf(i) != null).length;
  const wordsIn = idx.reduce((a, i) => a + UNITS[i].words.length, 0);
  const doneToday = s.last === today();
  // The lesson to do now: not tried yet, or tried but below the 80% that opens the next one.
  const stages = stagesOf(c, lv);
  const nodes = pathOf(c, lv, s.best, lang, admin);
  // A story counts as done with any score, and is passed over when something after it is done.
  const lastDone = nodes.findLastIndex((n) => n.step !== 'r' && s.best[n.id] != null);
  const next = nodes.find((n, i) => n.open && (n.step === 'r' ? s.best[n.id] == null && i > lastDone : (s.best[n.id] ?? 0) < PASS));
  const nextU = next?.unit != null ? UNITS[next.unit] : undefined;
  const started = nodes.some((n) => s.best[n.id] != null);
  const go = (n: Node) => openNode(c, lv, n);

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
  const due = useDue(), left = due.words.length + due.asks.length + due.grams.length, x = STUDY[lang], tones = s.best[TONES_ID];
  // First for those who have not done it, further down afterwards.
  const toneEntry = (
    <Pressable testID="tones" style={[st.rev, tones != null && tones >= PASS && { borderColor: C.line }]} accessibilityRole="button" onPress={() => router.push('/tones')}>
      <ToneLine tone={2} size={40} />
      <View style={{ flex: 1 }}><Text style={st.nt}>{x.toneT}</Text><Text style={st.nd}>{tones != null ? x.toneDone(tones) : x.toneS}</Text></View>
      <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
    </Pressable>
  );
  const actions = (<>
      <ShieldWaits />
      {left > 0 && (
        <Pressable style={st.rev} accessibilityRole="button" onPress={() => router.navigate('/review')}>
          <Icon name="review" size={40} />
          <View style={{ flex: 1 }}>
            <Text style={st.nt}>{t.homeRev}</Text>
            <Text style={st.nd}>{[t.homeRevS(due.words.length, due.asks.length), due.grams.length > 0 && x.grams(due.grams.length)].filter(Boolean).join(' · ')}</Text>
          </View>
          <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
        </Pressable>
      )}
      {c === 'zh' && lv === 1 && (tones ?? 0) < PASS && toneEntry}
      {next && (
        <View style={st.next}>
          <View style={st.nextTop}>
            {!nextU ? <Icon name={STEP_ICON[next.step!]} size={60} /> : <Text style={[st.nextHz, c !== 'zh' && { fontSize: 32 }]}>{c === 'zh' ? nextU.words[0].h.slice(0, 1) : levelName(c, lv)}</Text>}
            <View style={{ flex: 1 }}>
              <Text style={st.nextT}>{nodeName(c, lv, next, lang, t)}</Text>
              <Text style={st.nd}>{nextU ? `${nextU.words.length} ${t.words}` : next.step === 'l' ? levelTitle(c, lv) : next.step === 'r' ? t.stories : title(stages[next.k].title, lang)}</Text>
              <Text style={[st.goal, doneToday && { color: C.jade }]}>{doneToday ? `✓ ${t.goalOk}` : t.goalLeft}</Text>
              <WeekLine small />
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
      {c === 'zh' && lv === 1 && (tones ?? 0) >= PASS && toneEntry}
      <ListenEntry c={c} lv={lv} />
      <StoryEntry c={c} lv={lv} />
      <Pressable style={[st.rev, { borderColor: C.line }]} accessibilityRole="button" onPress={() => router.navigate('/speak')}>
        <Icon name="speak" size={40} />
        <View style={{ flex: 1 }}><Text style={st.nt}>{t.spT}</Text><Text style={st.nd}>{canHear(c) ? SPEAK[lang].intro : t.spS0}</Text></View>
        <Text style={{ fontWeight: '800', fontSize: 17, color: C.red }}>›</Text>
      </Pressable>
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
                        <Text style={st.nt} numberOfLines={2}>{nodeName(c, lv, n, lang, t)}</Text>
                        {u && (u.lv > 1 || c !== 'zh') && <Text style={st.nd} numberOfLines={1}>{u.words.slice(0, 5).map((w) => w.h).join(c === 'zh' ? ' ' : ', ')}…</Text>}
                        <Text style={[st.nd, done && { color: C.jade, fontWeight: '700' }]}>{done ? `${t.best} ${s.best[n.id]}%` : n.open ? nodeInfo(c, lv, n, t) : t.locked}</Text>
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
              <Text style={st.nt}>{nodeName(c, lv, n, lang, t)}</Text>
              {u && (u.lv > 1 || c !== 'zh') && <Text style={st.nd} numberOfLines={1}>{u.words.slice(0, 5).map((w) => w.h).join(c === 'zh' ? ' ' : ', ')}…</Text>}
              <Text style={st.nd}>{done ? `${t.best} ${s.best[n.id]}%` : open ? nodeInfo(c, lv, n, t) : t.locked}</Text>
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
