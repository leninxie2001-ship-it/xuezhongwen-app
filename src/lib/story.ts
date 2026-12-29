import { BY, Course, Word } from './data';
import { Lang, Strings } from './i18n';
import { meaning, shuffle } from './quiz';
import { STORIES } from './storyData';
import { Choice, isName, Line, prefix, Tx, tx, wordPinyin } from './teach';

// Short stories in which every word can be looked up. Texts are in content/stories/.

/**
 * after: how many lessons of the level come before it. words: the words that the list alone does not explain.
 * Chinese course: word -> [pinyin, English, Spanish]. The others, by lower-case form: [word in the list or '', Chinese meaning if not the one in the list].
 */
export type Story = { after: number; pic: string; title: string[]; lines: Line[]; qs: { q: Tx; opts: string[][] }[]; words: Record<string, string[]> };

export const storiesOf = (c: Course, lv: number): Story[] => STORIES[`${c}-${lv}`] ?? [];
/** Id in saved progress, next to the lesson ids. */
export const storyId = (c: Course, lv: number, k: number) => `${prefix(c, lv)}-r${k}`;

/** A word of a sentence with the marks before and after it. next = the word after it, for the pinyin. */
export type Token = { w: string; pre: string; post: string; next?: string };
export function tokens(c: Course, s: string): Token[] {
  if (c !== 'zh') return s.split(' ').map((x) => { const [, pre, w, post] = x.match(/^([^\p{L}]*)([\p{L}']*)(.*)$/u)!; return { w, pre, post }; });
  const out: Token[] = [];
  let pre = '';
  for (const x of s.split(' ')) {
    if (x === '“') pre = x;
    else if (/^[。，？！、：”]$/.test(x)) out[out.length - 1].post += x;
    else { if (out.length) out[out.length - 1].next = x; out.push({ w: x, pre, post: '' }); pre = ''; }
  }
  return out;
}

/** What the learner sees about a word. word: its entry in the word list, which can go to review. base: that entry, when it looks different. */
export type Entry = { form: string; p: string; mean: string; word?: Word; base?: string };
export function lookUp(c: Course, story: Story, k: Token, lang: Lang, t: Strings): Entry {
  const own = story.words[c === 'zh' ? k.w : k.w.toLowerCase()];
  if (c === 'zh') {
    const word = BY[k.w];
    return { form: k.w, p: own?.[0] ?? wordPinyin(k.w, k.next), mean: own ? own[lang === 'es' ? 2 : 1] : isName(k.w) ? t.aName : meaning(word, lang), word: own ? undefined : word };
  }
  const word = own[0] ? BY[`${c}:${own[0]}`] : undefined;
  const same = word?.h.toLowerCase().replace(/^(el|la|los|las) /, '') === k.w.toLowerCase();
  return { form: k.w, p: same ? word!.p : '', mean: own[1] ?? word!.zh, word, base: same && !word!.h.includes(' ') ? undefined : word?.h };
}

export const storyAsks = (story: Story, lang: Lang, t: Strings): Choice[] => story.qs.map((x) => {
  const opts = x.opts[x.opts.length > 1 && lang === 'es' ? 1 : 0];
  return { kind: 'choice', lbl: t.qStory, big: tx(x.q, lang), opts: shuffle(opts), ok: opts[0], after: opts[0] };
});
