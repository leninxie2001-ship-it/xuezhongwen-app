import { StyleSheet, Text, View } from 'react-native';
import { useFriends } from '../lib/friends';
import type { Lang } from '../lib/i18n';
import { titleText } from '../lib/look';
import { LOSS, START, STEP, TIE, WIN } from '../lib/match';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { TONE } from './TitleTag';

type Texts = { title: string; points: (n: number) => string; to: (left: number, next: number) => string; how: string };
const TEXT: Record<Lang, Texts> = {
  en: { title: 'PK points', points: (n) => (n === 1 ? '1 point' : `${n} points`), to: (left, next) => `${left} more to reach ${next}`, how: `Win +${WIN}, tie +${TIE}, loss −${LOSS}. Every level has its own points and starts at ${START}.` },
  es: { title: 'Puntos de PK', points: (n) => (n === 1 ? '1 punto' : `${n} puntos`), to: (left, next) => `Te faltan ${left} para llegar a ${next}`, how: `Ganar +${WIN}, empatar +${TIE}, perder −${LOSS}. Cada nivel tiene sus propios puntos y empieza en ${START}.` },
  zh: { title: 'PK 积分', points: (n) => `${n} 分`, to: (left, next) => `再得 ${left} 分到 ${next} 分`, how: `赢 +${WIN}，平 +${TIE}，输 −${LOSS}。每个级别单独算分，从 ${START} 分开始。` },
};
/** "Spanish A1 · 120 points" */
export const pointsText = (rank: string, n: number, lang: Lang) => `${titleText(rank, lang)} · ${TEXT[lang].points(n)}`;

/** My level and points, and how far the next hundred is. change: what the last PK did. */
export function PkPoints({ change }: { change?: number }) {
  const { lang } = useStore();
  const { score, rank } = useFriends();
  const x = TEXT[lang], [back, text, edge] = TONE[Number(rank[2]) - 1], next = (Math.floor(score / STEP) + 1) * STEP;
  return (
    <View style={{ marginBottom: change === undefined ? 12 : 0 }}>
      <Text style={{ color: C.mute, fontWeight: '700' }}>{x.title}</Text>
      <View style={st.row}>
        <View style={[st.tag, { backgroundColor: back, borderColor: edge }]}><Text style={{ fontWeight: '800', fontSize: 16, color: text }}>{titleText(rank, lang)}</Text></View>
        <Text testID="points" style={st.big}>{x.points(score)}</Text>
        {!!change && <Text testID="change" style={[st.change, { color: change > 0 ? C.jade : C.bad }]}>{change > 0 ? `+${change}` : `−${-change}`}</Text>}
      </View>
      {next < 1000 && (<>
        <View style={[S.bar, { height: 8 }]}><View style={[S.barFill, { width: `${score % STEP}%` }]} /></View>
        <Text style={{ color: C.ink, marginTop: 6 }}>{x.to(next - score, next)}</Text>
      </>)}
      <Text style={{ color: C.mute, fontSize: 13, lineHeight: 18, marginTop: 2 }}>{x.how}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 6, marginBottom: 8 },
  tag: { borderWidth: 1.5, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 3 },
  big: { fontSize: 24, fontWeight: '900', color: C.ink },
  change: { fontSize: 20, fontWeight: '900' },
});
