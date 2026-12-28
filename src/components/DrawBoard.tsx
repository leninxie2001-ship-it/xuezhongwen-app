import { memo, useMemo, useRef, useState } from 'react';
import { GestureResponderEvent, Platform, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { Ink } from '../lib/party';
import { useStore } from '../lib/store';
import { C } from '../lib/theme';

export const PENS = [C.ink, '#cf3427', '#1d6fd1', C.jade, C.gold];
export const ERASER = PENS.length;
const SIDE = 1000;
const PIECE = 60; // points; long lines go out in pieces, so a move only sends the last one again
const EVERY = 120; // ms between two updates of the same piece

const Piece = memo(({ d }: { d: string }) => {
  const [pen, xy] = d.split(':');
  const one = xy.indexOf(',') === xy.lastIndexOf(','); // a dot
  return <Polyline points={one ? `${xy} ${xy.split(',').map((v, i) => +v + (i ? 0 : 1)).join(',')}` : xy} fill="none"
    stroke={PENS[+pen] ?? C.card} strokeWidth={+pen === ERASER ? 70 : 13} strokeLinecap="round" strokeLinejoin="round" />;
});

/** A square board. With onPiece it can be drawn on; every other phone shows the same lines at its own size. */
export function DrawBoard({ ink, size, pen = 0, onPiece }: { ink: Ink; size: number; pen?: number; onPiece?: (id: string, piece: string) => void }) {
  const { t } = useStore();
  const [live, setLive] = useState('');
  const cur = useRef({ line: 0, part: 0, xy: [] as number[], sent: 0 });
  const rows = useMemo(() => Object.entries(ink).sort(([a], [b]) => (a < b ? -1 : 1)), [ink]);

  const where = (e: GestureResponderEvent) => [e.nativeEvent.locationX, e.nativeEvent.locationY].map((v) => Math.round(Math.min(1, Math.max(0, v / size)) * SIDE));
  const text = () => `${pen}:${cur.current.xy.join(',')}`;
  const send = () => {
    const c = cur.current;
    c.sent = Date.now();
    onPiece?.(`${String(c.line).padStart(4, '0')}_${String(c.part).padStart(3, '0')}`, text());
  };
  const down = (e: GestureResponderEvent) => {
    const last = rows.length ? parseInt(rows[rows.length - 1][0], 10) : 0;
    cur.current = { line: Math.max(last, cur.current.line) + 1, part: 0, xy: where(e), sent: 0 };
    setLive(text());
    send();
  };
  const move = (e: GestureResponderEvent) => {
    const c = cur.current, [x, y] = where(e), n = c.xy.length;
    if (!n || (e.nativeEvent.touches?.length ?? 1) > 1 || Math.hypot(x - c.xy[n - 2], y - c.xy[n - 1]) < 6) return;
    c.xy.push(x, y);
    setLive(text());
    if (c.xy.length >= PIECE * 2) { send(); c.part++; c.xy = [x, y]; } else if (Date.now() - c.sent > EVERY) send();
  };
  const up = () => { if (cur.current.xy.length) send(); cur.current.xy = []; setLive(''); };

  return (
    <View testID="board" accessibilityLabel={t.dwBoard} style={[st.board, { width: size, height: size }, !!onPiece && st.touch]}
      onStartShouldSetResponder={() => !!onPiece} onMoveShouldSetResponder={() => !!onPiece} onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => { down(e); return true; }} onResponderMove={move} onResponderRelease={up} onResponderTerminate={up}>
      <View pointerEvents="none">
        <Svg width={size} height={size} viewBox={`0 0 ${SIDE} ${SIDE}`}>
          {rows.map(([id, d]) => <Piece key={id} d={d} />)}
          {!!live && <Piece d={live} />}
        </Svg>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  board: { backgroundColor: C.card, borderRadius: 16, overflow: 'hidden', outlineWidth: 2, outlineColor: C.line, outlineStyle: 'solid' },
  touch: Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'crosshair', userSelect: 'none' } as unknown as ViewStyle) : {},
});
