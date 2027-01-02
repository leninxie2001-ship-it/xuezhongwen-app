import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../lib/theme';
import { Icon, type IconName } from './Icon';
import { ToneLine } from './ToneLine';

export type Tile = { id: string; icon?: IconName; tone?: boolean; title: string; sub?: string; go: () => void };

/** Small entries, two in a row. */
export const Tiles = ({ list }: { list: Tile[] }) => (
  <View style={st.box}>
    {list.map((x) => (
      <Pressable key={x.id} testID={x.id} style={st.tile} accessibilityRole="button" onPress={x.go}>
        {x.icon ? <Icon name={x.icon} size={32} /> : <ToneLine tone={2} size={32} />}
        <View style={{ flex: 1 }}>
          <Text style={st.title} numberOfLines={2}>{x.title}</Text>
          {!!x.sub && <Text style={{ color: C.mute, fontSize: 13 }}>{x.sub}</Text>}
        </View>
      </Pressable>
    ))}
  </View>
);

const st = StyleSheet.create({
  box: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 22 },
  tile: { flexBasis: '45%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 68, paddingVertical: 8, paddingHorizontal: 10, borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderRadius: 16, backgroundColor: C.card },
  title: { fontWeight: '800', fontSize: 15, lineHeight: 19, color: C.ink },
});
