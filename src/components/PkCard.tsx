import qrcode from 'qrcode-generator';
import { forwardRef } from 'react';
import Svg, { Circle, G, Path, Rect, Text } from 'react-native-svg';
import type { Lang } from '../lib/i18n';
import { INVITE_TEXT, inviteLink, SITE } from '../lib/invite';
import { Look, titleText } from '../lib/look';
import { C } from '../lib/theme';
import { AvatarArt } from './Avatar';
import { TONE } from './TitleTag';

// The picture of a PK that people send to others: 4:5, which Instagram, WhatsApp and WeChat all show whole. Everything is one drawing, so
// that it can become a PNG. The opponent has not agreed to be shown elsewhere and may be a child: only their points are on it.

export const CARD_W = 1080, CARD_H = 1350;
export type PkResult = { end: 'won' | 'tied' | 'lost'; look: Look; mine: number[]; theirs: number; /** Level and points, such as "Spanish A1 · 120 points". */ rank: string; bot: boolean };

/** A QR code as one path, in a square of `size`. */
export function qrPath(text: string, size: number) {
  const q = qrcode(0, 'M');
  q.addData(text); q.make();
  const n = q.getModuleCount(), u = size / n;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${(x * u).toFixed(2)} ${(y * u).toFixed(2)}h${(u + 0.2).toFixed(2)}v${(u + 0.2).toFixed(2)}h-${(u + 0.2).toFixed(2)}Z`;
  return d;
}

/** Rough width of a text in ems: Chinese characters are one em wide. */
const ems = (s: string) => [...s].reduce((n, c) => n + (/[\u2e80-\uffef]/.test(c) ? 1 : 0.58), 0);
const fit = (s: string, max: number, width: number) => Math.min(max, Math.floor(width / ems(s)));
/** Breaks a text into lines, between words or Chinese characters. */
function lines(s: string, size: number, width: number) {
  const out = [''];
  for (const part of s.match(/[\u2e80-\uffef]|[^\s\u2e80-\uffef]+\s*|\s+/g) ?? []) {
    const line = out[out.length - 1];
    if (line && ems((line + part).trimEnd()) * size > width && !/^[，。！、]$/.test(part)) out.push(part); else out[out.length - 1] += part;
  }
  return out.map((x) => x.trim());
}

const RAYS = Array.from({ length: 12 }, (_, i) => {
  const at = (a: number) => `${(540 + 1300 * Math.sin((a * Math.PI) / 180)).toFixed(0)} ${(470 - 1300 * Math.cos((a * Math.PI) / 180)).toFixed(0)}`;
  return `M540 470L${at(i * 30)}L${at(i * 30 + 15)}Z`;
}).join('');
const CONFETTI: [x: number, y: number, turn: number, color: string][] = [
  [90, 300, 20, '#FFC247'], [180, 420, 70, '#F7A6B4'], [70, 560, 130, '#9CC9EC'], [210, 640, 30, '#9ED8BF'], [130, 180, 100, '#9ED8BF'],
  [980, 280, 160, '#F7A6B4'], [890, 400, 50, '#FFC247'], [1010, 540, 10, '#9ED8BF'], [860, 650, 80, '#FFC247'], [940, 160, 40, '#9CC9EC'],
];

/** name: empty when it should not be shown. code: my friend code for the invitation, or empty. */
export const PkCard = forwardRef<Svg, { id: string; r: PkResult; name: string; code: string; lang: Lang; width: number }>(function PkCard({ id, r, name, code, lang, width }, ref) {
  const x = INVITE_TEXT[lang], won = r.end === 'won', title = r.look.title === 'none' ? '' : titleText(r.look.title, lang);
  const tone = title ? TONE[Number(r.look.title[2]) - 1] : TONE[0], tagW = ems(title) * 38 + 60;
  const total = r.mine.reduce((a, b) => a + b, 0), right = r.mine.filter((p) => p).length;
  const top = code ? x.come : x.plain, more = code ? x.comeS : x.plainS;
  const word = (s: string, y: number, size: number, fill: string, at = 540, anchor: 'middle' | 'start' = 'middle', weight = '900') => <Text x={at} y={y} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor}>{s}</Text>;
  const info = [r.bot ? x.practice : r.rank, x.right(right, r.mine.length)].filter(Boolean).join(' · ');
  return (
    <Svg ref={ref} id={id} width={width} height={(width * CARD_H) / CARD_W} viewBox={`0 0 ${CARD_W} ${CARD_H}`}>
      <Rect width={CARD_W} height={CARD_H} fill={won ? C.red : '#1d5c86'} />
      <Path d={RAYS} fill="#FFFFFF" fillOpacity={0.07} />
      {won && CONFETTI.map(([cx, cy, turn, color]) => <Rect key={cx} x={cx - 14} y={cy - 8} width={28} height={16} rx={4} fill={color} transform={`rotate(${turn} ${cx} ${cy})`} />)}
      {word('Aprendoso 学熊', 84, 40, '#FFFFFF')}
      {word(x[r.end], 206, fit(x[r.end], 112, 960), C.gold)}

      <Circle cx={540} cy={452} r={208} fill="#FFFFFF" />
      <AvatarArt look={r.look} x={340} y={252} size={400} />
      {!!name && word(name, 730, fit(name, 58, 900), '#FFFFFF')}
      {!!title && <G transform={`translate(0 ${name ? 0 : -60})`}>
        <Rect x={540 - tagW / 2} y={754} width={tagW} height={60} rx={30} fill={tone[0]} stroke={tone[2]} strokeWidth={4} />
        {word(title, 797, 38, tone[1])}
      </G>}

      <Rect x={60} y={836} width={960} height={224} rx={40} fill="#FFFFFF" />
      {word(x.me, 886, 34, C.mute, 250)}{word(x.rival, 886, 34, C.mute, 830)}
      {word(String(total), 984, 100, won ? C.jade : C.ink, 250)}
      {word(String(r.theirs), 984, 100, C.mute, 830)}
      {word(':', 970, 80, C.mute)}
      {r.mine.map((p, i) => <Circle key={i} cx={540 + (i - (r.mine.length - 1) / 2) * 24} cy={890} r={8} fill={p ? C.jade : C.line} />)}
      {word(info, 1036, fit(info, 36, 900), C.red, 540, 'middle', '800')}

      <Rect x={60} y={1084} width={960} height={226} rx={40} fill={C.soft} />
      <Rect x={82} y={1105} width={184} height={184} rx={14} fill="#FFFFFF" />
      <G transform="translate(94 1117)"><Path d={qrPath(code ? inviteLink(code) : SITE, 160)} fill={C.ink} /></G>
      {word(top, 1144, fit(top, 50, 700), C.red, 296, 'start')}
      {lines(more, 31, 690).slice(0, 3).map((l, i) => <G key={i}>{word(l, 1186 + i * 35, 31, C.ink, 296, 'start', '600')}</G>)}
      {word('aprendoso.web.app', 1295, 28, C.mute, 296, 'start', '700')}
    </Svg>
  );
});
