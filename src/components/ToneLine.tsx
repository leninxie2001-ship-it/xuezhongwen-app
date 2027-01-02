import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { C } from '../lib/theme';

// The pitch of the four tones on a square of 100, on the usual scale: 55, 35, 214, 51.
const AT: Record<number, (k: number) => number> = {
  1: () => 18,
  2: (k) => 56 - 38 * k ** 1.4,
  3: (k) => (k < 0.5 ? 66 + 20 * Math.sin(k * Math.PI) : 86 - 44 * ((k - 0.5) * 2) ** 1.6),
  4: (k) => 16 + 68 * k ** 1.3,
};
const MS: Record<number, number> = { 1: 650, 2: 650, 3: 900, 4: 450 };
const line = (tone: number, to = 1) => `M${Array.from({ length: 25 }, (_, i) => { const k = (i / 24) * to; return `${12 + 76 * k} ${AT[tone](k).toFixed(1)}`; }).join('L')}`;

/** The melody of a tone. Every new `play` runs a dot along it. */
export function ToneLine({ tone, size = 64, color = C.red, play = 0 }: { tone: number; size?: number; color?: string; play?: number }) {
  const [k, setK] = useState(1);
  useEffect(() => {
    if (!play) return;
    let id = 0, off = false;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((less) => {
      if (less || off) return;
      const start = Date.now();
      const tick = () => { const p = Math.min(1, (Date.now() - start) / MS[tone]); setK(p); if (p < 1) id = requestAnimationFrame(tick); };
      tick();
    });
    return () => { off = true; cancelAnimationFrame(id); setK(1); };
  }, [play, tone]);
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M6 16H94M6 50H94M6 86H94" stroke={C.line} strokeWidth={2} />
      <Path d={line(tone)} fill="none" stroke={k < 1 ? C.line : color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
      {k < 1 && <><Path d={line(tone, Math.max(0.02, k))} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" /><Circle cx={12 + 76 * k} cy={AT[tone](k)} r={9} fill={C.gold} stroke={color} strokeWidth={3} /></>}
    </Svg>
  );
}
