import { Platform } from 'react-native';

// Strokes of a character, from Make Me a Hanzi: see scripts/build-strokes.mjs. The browser version has the files itself, the
// installed app loads them from there. They are on a square of 1024, with y going up from -124 to 900.

export type Pt = [number, number];
/** strokes: outlines as SVG paths. medians: the middle line of each stroke, in the direction of writing. */
export type Strokes = { strokes: string[]; medians: Pt[][] };

const BASE = Platform.OS === 'web' ? '/strokes' : 'https://aprendoso.web.app/strokes';
const kept = new Map<string, Strokes>();

/** Rejects when it cannot be loaded. */
export async function loadStrokes(ch: string): Promise<Strokes> {
  const old = kept.get(ch);
  if (old) return old;
  const r = await fetch(`${BASE}/${ch.codePointAt(0)!.toString(16)}.json`);
  const v = (await r.json()) as Strokes; // a missing file answers with the page of the app, which is no JSON
  if (!v.strokes?.length || v.strokes.length !== v.medians?.length) throw new Error(`no strokes: ${ch}`);
  kept.set(ch, v);
  return v;
}
export const hanOf = (s: string) => [...s].filter((x) => /\p{Script=Han}/u.test(x));

const gap = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lengthOf = (p: Pt[]) => p.slice(1).reduce((n, q, i) => n + gap(p[i], q), 0);
/** n points at equal distances along a line. */
function even(p: Pt[], n = 16): Pt[] {
  const all = lengthOf(p), out: Pt[] = [];
  let i = 0, past = 0;
  for (let k = 0; k < n; k++) {
    const at = (all * k) / (n - 1);
    while (i < p.length - 2 && past + gap(p[i], p[i + 1]) < at) { past += gap(p[i], p[i + 1]); i++; }
    const d = gap(p[i], p[i + 1]) || 1, f = Math.min(1, (at - past) / d);
    out.push([p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f]);
  }
  return out;
}
/** Whether a drawn line is this stroke: near it, about as long, and in the right direction. Generous, because fingers are thick. */
export function isStroke(drawn: Pt[], median: Pt[]): boolean {
  if (drawn.length < 2) return false;
  const long = lengthOf(median), mine = lengthOf(drawn);
  if (mine < long * 0.35 - 20 || mine > long * 2 + 150) return false;
  const a = even(drawn), b = even(median), off = (x: Pt[]) => x.reduce((n, p, i) => n + gap(p, b[i]), 0) / b.length;
  const there = off(a);
  return there < 150 && gap(a[0], b[0]) < 230 && gap(a[15], b[15]) < 260 && there < off([...a].reverse());
}
