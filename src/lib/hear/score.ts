import { free, Heard, likely } from './model';
import { marked, spell, Syl } from './pinyin';

// Decides for every character whether it was said right. The sounds are compared, not the written characters,
// so a wrong tone is heard even when the word is clear, and 是 and 事 are the same.

/** ok; tone: right syllable, other tone; sound: another syllable; none: left out. */
export type Mark = 'ok' | 'tone' | 'sound' | 'none';
export type Said = { mark: Mark; /** What was heard instead, in pinyin. */ heard: string };
/** quiet: no speech was heard. */
export type Verdict = { quiet: boolean; said: Said[] };

const HEADS = [['zh', 'z', 'j'], ['ch', 'c', 'q'], ['sh', 's', 'x'], ['b', 'p'], ['d', 't'], ['g', 'k', 'h'], ['l', 'r', 'n'], ['f', 'h']];
const TAILS = [['ang', 'an'], ['eng', 'en'], ['ing', 'in'], ['uang', 'uan'], ['iang', 'ian'], ['ong', 'eng']];
/** Right when it is at least this likely next to the other readings: near enough counts, because refusing a good try hurts more. */
const ENOUGH = 0.15, ENOUGH_SOUND = 0.05;
/** In short words every tone is compared; in sentences only where the free listening heard something else. */
const SHORT = 4;
/**
 * How much of the expectation is taken off when tones are compared. Without that 你 with any tone is heard as nǐ. Measured with
 * syllables that two native speakers said with right and wrong tones: about 95% of the right ones pass and 16% of the wrong ones.
 */
const ALONE = 0.85, IN_WORD = 0.7;

const same = (a: Syl, b: Syl) => a.head === b.head && a.tail === b.tail && a.tone === b.tone;
const like = (a: Syl, b: Syl) => (same(a, b) ? 0 : a.head === b.head && a.tail === b.tail ? 0.4 : a.tail === b.tail || (a.head && a.head === b.head) ? 0.7 : 1);

/** wants: for every character the readings that are right, the usual one first. */
export async function score(h: Heard, wants: Syl[][]): Promise<Verdict> {
  const ids = new Map(h.nets.tokens.map((x, i) => [x, i]));
  const known = new Map<number, Syl>();
  for (const [x, i] of ids) if (/\p{Ll}/u.test(x)) known.set(i, { head: '', tail: x.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC'), tone: 0 });
  const toRow = (row: Syl[]) => row.flatMap((s) => [s.head, marked(s.tail, s.tone)].filter(Boolean).map((x) => ids.get(x)));
  const can = (row: Syl[]) => toRow(row).every((x) => x !== undefined);
  const fit = async (rows: Syl[][], usual?: number) => likely(h, rows.map((r) => toRow(r) as number[]), usual);

  // What it sounds like without knowing the answer, as syllables.
  const heard: Syl[] = [];
  let head = '';
  for (const id of await free(h)) {
    const x = h.nets.tokens[id];
    if (/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])$/.test(x)) { head = x; continue; }
    const s = known.get(id);
    if (s) heard.push({ head, tail: s.tail, tone: Math.max(0, [1, 2, 3, 4].find((n) => marked(s.tail, n) === x) ?? 0) });
    head = '';
  }

  // The reading of each character that fits best.
  const best = wants.map((w) => w.find((s) => can([s])) ?? w[0]);
  if (!can(best)) return { quiet: false, said: wants.map(() => ({ mark: 'ok', heard: '' })) };
  for (const [i, w] of wants.entries()) {
    const others = w.filter((s) => can([s]));
    if (others.length < 2) continue;
    const rows = others.map((s) => best.map((b, k) => (k === i ? s : b))), f = await fit(rows);
    best[i] = others[f.indexOf(Math.max(...f))];
  }
  if (!heard.length) {
    const [word, nothing] = await fit([best, []]);
    if (nothing > word) return { quiet: true, said: [] };
  }

  // Which heard syllable stands where which character should be.
  const n = best.length, m = heard.length, cost = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const diff = (i: number, j: number) => Math.min(...wants[i].map((s) => like(s, heard[j])));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (i || j) cost[i][j] = Math.min(i && j ? cost[i - 1][j - 1] + diff(i - 1, j - 1) : Infinity, i ? cost[i - 1][j] + 0.8 : Infinity, j ? cost[i][j - 1] + 0.8 : Infinity);
  }
  const at: (Syl | null)[] = best.map(() => null);
  for (let i = n, j = m; i > 0;) {
    if (j && Math.abs(cost[i][j] - cost[i - 1][j - 1] - diff(i - 1, j - 1)) < 1e-9) { at[--i] = heard[--j]; } else if (Math.abs(cost[i][j] - cost[i - 1][j] - 0.8) < 1e-9) i--; else j--;
  }

  const said: Said[] = [];
  for (const [i, ref] of best.entries()) {
    const got = at[i];
    const clear = !!got && wants[i].some((s) => same(s, got));
    if (clear && n > SHORT) { said.push({ mark: 'ok', heard: '' }); continue; }
    const right = (s: Syl) => wants[i].some((w) => same(w, s));
    const row = (s: Syl | null) => best.flatMap((b, k) => (k !== i ? [b] : s ? [s] : []));
    const ask = async (list: (Syl | null)[], usual?: number) => {
      const rows = list.filter((s, k) => (!s || (can([s]) && !right(s))) && list.findIndex((o) => o === s || (o && s && same(o, s))) === k);
      const f = await fit([row(ref), ...rows.map(row)], usual), max = Math.max(...f), all = f.reduce((a, b) => a + Math.exp(b - max), 0);
      const top = f.indexOf(max);
      return { p: Math.exp(f[0] - max) / all, top: top ? rows[top - 1] : ref };
    };
    if (!got) {
      // Nothing was heard at this place: it needs good evidence of its own, because a longer row always seems a little less unusual.
      const [there, gone] = await fit([best, row(null)], 0);
      const easy = wants[i].some((s) => !s.tone) ? 3 : 0; // light syllables are short and easily missed
      if (there + easy < gone) { said.push({ mark: 'none', heard: '' }); continue; }
    }
    const other = clear ? { p: 1, top: ref } : await ask([got, null,
      ...HEADS.filter((g) => g.includes(ref.head)).flat().map((head) => ({ ...ref, head })),
      ...TAILS.filter((g) => g.includes(ref.tail)).flat().map((tail) => ({ ...ref, tail }))].filter((s) => !s || s.head !== ref.head || s.tail !== ref.tail));
    if (other.p < ENOUGH_SOUND) { said.push(other.top ? { mark: 'sound', heard: spell(other.top) } : { mark: 'none', heard: '' }); continue; }
    const tone = await ask([1, 2, 3, 4].map((x) => ({ ...ref, tone: x })), n > 1 ? IN_WORD : ALONE);
    said.push(tone.p < ENOUGH && tone.top ? { mark: 'tone', heard: spell(tone.top) } : { mark: 'ok', heard: '' });
  }
  return { quiet: false, said };
}
