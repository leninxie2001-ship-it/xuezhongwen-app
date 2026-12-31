import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAccount } from '../lib/account';
import type { Friend } from '../lib/friends';
import { CARD_RUN, CARD_WINS, cardsLeft, DUO_XP, isNear, isSocial, KEEP_TEXT, nearest, savable } from '../lib/keep';
import { FIRST_LOOK, GOALS, LOOK_TEXT, readLook } from '../lib/look';
import { pkConfigured } from '../lib/room';
import { monday, today, useStore, yday } from '../lib/store';
import { C, S } from '../lib/theme';
import { Avatar, Face } from './Avatar';
import { Icon } from './Icon';

const Bar = ({ part, color = C.gold }: { part: number; color?: string }) => <View style={[S.bar, { height: 8, marginTop: 4 }]}><View style={[S.barFill, { width: `${Math.min(100, part * 100)}%`, backgroundColor: color }]} /></View>;

/** The cards somebody has, and how far the next one is. `fresh`: a card was won just now. */
export function ShieldPanel({ fresh }: { fresh?: boolean }) {
  const { s, lang } = useStore();
  const { social } = useAccount();
  const x = KEEP_TEXT[lang], c = s.shield, have = cardsLeft(c);
  if (!pkConfigured || (!social && !have)) return null;
  return (
    <View style={[S.panel, { alignSelf: 'stretch', marginTop: 14 }, fresh && { borderColor: C.gold }]} testID="shield">
      <View style={st.line}>
        <Icon name="shield" size={44} pale={!have} />
        <View style={{ flex: 1 }}><Text style={st.bold}>{fresh ? x.got : x.cards(have)}</Text>{fresh && <Text style={st.small}>{x.cards(have)}</Text>}</View>
      </View>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 10 }}>
        {([[x.wins, c.w % CARD_WINS, CARD_WINS], [x.row, c.run, CARD_RUN]] as const).map(([l, n, all]) => (
          <View key={l} style={{ flex: 1 }}><Text style={st.small}>{l} {n} / {all}</Text><Bar part={n / all} /></View>
        ))}
      </View>
      <Text style={[st.small, { marginTop: 10, lineHeight: 19 }]}>{x.how}</Text>
    </View>
  );
}

/** Before the first lesson after a missed day: the streak can still be saved. */
export function ShieldWaits() {
  const { s, lang } = useStore();
  const days = savable(s);
  if (!days.length) return null;
  return <Note text={KEEP_TEXT[lang].wait(days.length, s.streak)} id="shield-waits" />;
}
/** After that lesson: cards were used. */
export function ShieldSaved() {
  const { s, lang } = useStore();
  if (s.last !== today() || s.day.lessons !== 1 || !s.shield.used.includes(yday())) return null;
  let n = 0; // the days in a row that were saved, up to yesterday
  for (const d = new Date(`${yday()}T12:00`); s.shield.used.includes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); d.setDate(d.getDate() - 1)) n++;
  return <Note text={KEEP_TEXT[lang].saved(n, s.streak)} id="shield-saved" />;
}
const Note = ({ text, id }: { text: string; id: string }) => (
  <View style={[S.note, st.line, { alignSelf: 'stretch', marginTop: 4, marginBottom: 14 }]} testID={id}><Icon name="shield" size={36} /><Text style={[S.noteT, { color: C.ink, flex: 1 }]}>{text}</Text></View>
);

/** How near the next pieces for the bear are. With `one`, only a piece that learning gives, and only when it is near. */
export function Almost({ one }: { one?: boolean }) {
  const { s, lang, streakNow } = useStore();
  const { social } = useAccount();
  const days = streakNow();
  const list = useMemo(() => {
    const all = nearest(s, days, social && pkConfigured);
    return one ? all.filter((n) => !isSocial(n) && isNear(n)).slice(0, 1) : all.slice(0, 3);
  }, [s.best, s.xp, days, s.cards, s.games, s.got, s.duo, s.learn, s.levels, social, one]);
  const x = KEEP_TEXT[lang];
  if (!list.length) return null;
  return (
    <Pressable style={[S.panel, { alignSelf: 'stretch', gap: 12 }]} accessibilityRole="button" onPress={() => router.push('/look')} testID="almost">
      {!one && <Text style={st.bold}>{x.nears}</Text>}
      {list.map((n) => {
        const [part, v] = n.id.split(':');
        return (
          <View key={n.id} style={st.line}>
            <Avatar look={{ ...readLook(s.look), [part]: v }} size={56} />
            <View style={{ flex: 1 }}>
              {one && <Text style={st.small}>{x.near}</Text>}
              <Text style={{ color: C.ink, fontWeight: '700', lineHeight: 21 }}>{x.to(n)}</Text>
              <Bar part={n.part} />
            </View>
          </View>
        );
      })}
    </Pressable>
  );
}

/** The weekly goal for two. It is open with every friend at once, so nobody has to be asked or can be left out. */
export function DuoQuest({ friends }: { friends: Friend[] }) {
  const { s, lang, t } = useStore();
  const [picked, setPicked] = useState('');
  const x = KEEP_TEXT[lang], mine = s.week.k === monday() ? s.week.xp : 0;
  const near = [...friends].sort((a, b) => b.xp - a.xp);
  const f = near.find((y) => y.uid === picked) ?? near[0];
  const paid = s.duo.includes(monday());
  const next = Object.entries(GOALS).filter(([id, g]) => g.kind === 'duo' && !s.got.includes(id)).sort((a, b) => a[1].need - b[1].need)[0];
  const iDid = mine >= DUO_XP, theyDid = !!f && f.xp >= DUO_XP;
  const side = (look: string | undefined, id: string, name: string, xp: number) => (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Face look={look} name={name} id={id} size={72} />
      <Text style={[st.bold, { marginTop: 6 }]} numberOfLines={1}>{name}</Text>
      <Text style={[st.small, xp >= DUO_XP && { color: C.jade, fontWeight: '800' }]}>{xp >= DUO_XP ? '✓ ' : ''}{Math.min(xp, DUO_XP)} / {DUO_XP} XP</Text>
      <View style={{ alignSelf: 'stretch' }}><Bar part={xp / DUO_XP} color={xp >= DUO_XP ? C.jade : C.gold} /></View>
    </View>
  );
  return (
    <View style={S.panel} testID="duo">
      <Text style={[st.bold, { fontSize: 18 }]}>{x.duo}</Text>
      <Text style={[S.sub, { marginBottom: 10 }]}>{f ? x.duoS : `${x.duoS} ${x.none}`}</Text>
      {f && (<>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {side(s.look || FIRST_LOOK, 'me', t.you, mine)}
          <Text style={{ fontSize: 26, fontWeight: '900', color: C.red }} aria-hidden>+</Text>
          {side(f.look, f.uid, f.name, f.xp)}
        </View>
        <Text style={[st.bold, { textAlign: 'center', marginTop: 12 }, iDid && theyDid && { color: C.jade }]}>{iDid && theyDid ? x.both : iDid ? x.meDone(f.name) : theyDid ? x.theyDone(f.name) : x.open}</Text>
        {near.length > 1 && (
          <View style={st.pick}>
            {near.slice(0, 8).map((y) => (
              <Pressable key={y.uid} onPress={() => setPicked(y.uid)} accessibilityRole="button" accessibilityState={{ selected: y === f }} accessibilityLabel={y.name} style={[st.face, y === f && { borderColor: C.red }]}><Face look={y.look} name={y.name} id={y.uid} size={38} /></Pressable>
            ))}
          </View>
        )}
      </>)}
      <View style={[S.note, st.line]}>
        {next && !paid ? <Avatar look={{ ...readLook(s.look), [next[0].split(':')[0]]: next[0].split(':')[1] }} size={48} /> : <Icon name="level" size={40} />}
        <View style={{ flex: 1 }}>
          <Text style={st.small}>{paid ? `✓ ${x.paid}` : x.reward}</Text>
          <Text style={st.bold}>{x.gift(next && !paid ? LOOK_TEXT[lang].names[next[0]] : '', next ? next[1].need - s.duo.length : 0)}</Text>
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bold: { fontWeight: '800', color: C.ink },
  small: { color: C.mute, fontSize: 13 },
  pick: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 10 },
  face: { minWidth: 46, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 23, borderWidth: 2, borderColor: 'transparent' },
});
