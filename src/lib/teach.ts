import { BY, Course, UNITS, Word } from './data';
import { Lang, Strings } from './i18n';
import { exMeaning, gapped, label, lessonTypes, options, QType, shuffle, usable } from './quiz';
import { TEACH } from './teachData';

// Stages: a few word lessons, then their grammar, conversations and a test. Texts are in content/teach/.

/** A text in the languages of the learner: [English, Spanish] in the Chinese course, [Chinese] in the others. */
export type Tx = string[];
/** s = a sentence in the language being learned. Chinese ones have spaces between the words. */
export type Line = { s: string; m: Tx };
/** opts: the first one is right. */
export type Fill = { s: string; opts: string[]; m: Tx };
export type Grammar = { title: string[]; text: Tx; ex: Line[]; fill: Fill[]; order: Line & { also: string[] } };
/** who: A and B in a conversation, N in a text that one voice reads. */
export type Talk = { title: string[]; lines: (Line & { who: string })[]; qs: { q: Tx; opts: string[][] }[] };
export const isText = (d: Talk) => d.lines[0]?.who === 'N';
export type Stage = { units: number; title: string[]; grammar: Grammar[]; talks: Talk[] };

/** Levels of a course that have stages. */
export const levelsWithStages = (c: Course) => Object.keys(TEACH).filter((k) => k.startsWith(`${c}-`)).map((k) => Number(k.slice(c.length + 1)));
export const PASS = 80;
export const stagesOf = (c: Course, lv: number): Stage[] => TEACH[`${c}-${lv}`] ?? [];

/** Steps after the word lessons of a stage: grammar, conversations, test. */
export type Step = 'g' | 'd' | 't';
export const STEPS: Step[] = ['g', 'd', 't'];
export const prefix = (c: Course, lv: number) => `${c === 'zh' ? '' : `${c}-`}${lv}`;
/** Ids in saved progress, next to the lesson ids. */
export const stepId = (c: Course, lv: number, k: number, step: Step) => `${prefix(c, lv)}-s${k}-${step}`;
export const levelTestId = (c: Course, lv: number) => `${prefix(c, lv)}-test`;

/** Indexes into UNITS of the lessons in a stage. */
export function stageUnits(c: Course, lv: number, k: number): number[] {
  const stages = stagesOf(c, lv);
  const from = stages.slice(0, k).reduce((n, s) => n + s.units, 0);
  const first = UNITS.findIndex((u) => u.c === c && u.lv === lv);
  return Array.from({ length: stages[k].units }, (_, i) => first + from + i);
}

type Best = Record<string, number>;
const passed = (best: Best, id: string) => (best[id] ?? 0) >= PASS;
/** The first lesson of every level is open, so learners can start at their own level.
 * Whatever was done once stays open, so nobody loses lessons they had before there were stages. */
export function unitOpen(best: Best, i: number): boolean {
  const u = UNITS[i];
  if (u.n === 0 || best[u.id] != null) return true;
  let from = 0;
  const stages = stagesOf(u.c, u.lv);
  for (let k = 0; k < stages.length; k++) {
    if (k > 0 && u.n === from) return passed(best, stepId(u.c, u.lv, k - 1, 't'));
    from += stages[k].units;
  }
  return passed(best, UNITS[i - 1].id);
}
export function stepOpen(best: Best, c: Course, lv: number, k: number, step: Step): boolean {
  if (best[stepId(c, lv, k, step)] != null) return true;
  if (step === 'g') return stageUnits(c, lv, k).every((i) => passed(best, UNITS[i].id));
  return passed(best, stepId(c, lv, k, step === 't' ? 'd' : 'g'));
}
export const levelTestOpen = (best: Best, c: Course, lv: number) =>
  best[levelTestId(c, lv)] != null || passed(best, stepId(c, lv, stagesOf(c, lv).length - 1, 't'));

// ---- texts ----

export const tx = (m: Tx, lang: Lang) => m[lang === 'es' && m.length > 1 ? 1 : 0];
/** Titles are [Chinese, English, Spanish], or only Chinese, which can have Spanish words in it. */
export const title = (a: string[], lang: Lang) => (a.length > 1 && lang !== 'zh' ? a[lang === 'es' ? 2 : 1] : a[0]);
/** A sentence as it is written: Chinese without the spaces between words. */
export const show = (c: Course, s: string) => (c === 'zh' ? s.replace(/ /g, '') : s);

const MARKS: Record<string, string> = { '。': '.', '，': ',', '？': '?', '！': '!', '、': ',', '：': ':', '…': '…', '……': '…', '；': ';' };
const NAMES: Record<string, string> = { 大卫: 'Dàwèi', 安娜: 'Ānnà', 李明: 'Lǐ Míng', 小王: 'Xiǎo Wáng', 小李: 'Xiǎo Lǐ' };
/** Words the lessons use that the syllabus does not list by themselves. */
const EXTRA: Record<string, string> = { 没: 'méi', 话: 'huà', 北京: 'Běijīng', 英语: 'Yīngyǔ', 小猫: 'xiǎomāo', 小狗: 'xiǎogǒu', 您好: 'nín hǎo',
  瓶: 'píng', 杯: 'bēi', 盒: 'hé', 人们: 'rénmen', 年轻人: 'niánqīngrén', 来说: 'láishuō', 长大: 'zhǎngdà', 还给: 'huángěi', 分之: 'fēn zhī', 百分之: 'bǎi fēn zhī',
  来不了: 'lái bùliǎo', 去不了: 'qù bùliǎo', 吃不了: 'chī bùliǎo', 拿不了: 'ná bùliǎo', 受得了: 'shòu déliǎo', 走过: 'zǒuguò', 回到: 'huídào', 想家: 'xiǎng jiā', 钱包: 'qiánbāo',
  抽烟: 'chōuyān', 班长: 'bānzhǎng', 上海: 'Shànghǎi', 王: 'Wáng', 李: 'Lǐ', 妈: 'mā', 房: 'fáng', 袋: 'dài',
  想到: 'xiǎngdào', 想起: 'xiǎngqǐ', 用不着: 'yòngbuzháo', 为的是: 'wèi de shì', 要不然: 'yàobùrán', 不见不散: 'bújiàn-búsàn', 没日没夜: 'méirì-méiyè', 大大小小: 'dàdà-xiǎoxiǎo',
  还好: 'háihǎo', 下雪: 'xiàxuě', 天天: 'tiāntiān', 型: 'xíng', 吉他: 'jítā', 金色: 'jīnsè', 轻轻: 'qīngqīng', 西班牙语: 'Xībānyáyǔ', 国外: 'guówài', 睡着: 'shuìzháo', 早起: 'zǎoqǐ', 那天: 'nà tiān', 春节: 'Chūnjié', 中国人: 'Zhōngguórén', 不少: 'bùshǎo', 记住: 'jìzhù', 抓住: 'zhuāzhù',
  火车站: 'huǒchēzhàn', 考上: 'kǎoshàng', 开门: 'kāimén', 出汗: 'chūhàn', 有人: 'yǒurén', 单词: 'dāncí', 想要: 'xiǎngyào', 对门: 'duìmén', 画儿: 'huàr', 白费: 'báifèi', 不停: 'bùtíng', 一路: 'yílù', 海水: 'hǎishuǐ',
  下车: 'xiàchē', 面馆: 'miànguǎn', 收据: 'shōujù', 咖啡店: 'kāfēidiàn', 全家: 'quánjiā', 下棋: 'xiàqí' };
const fourthTone = (w: string) => /^[^aeiouüāáǎēéěīíǐōóǒūúǔǖǘǚ]*[aeiouü]*[àèìòùǜ]/.test(BY[w]?.p ?? EXTRA[w] ?? '');
/** 一 before a measure word: yí or yì. */
export const oneBefore = (next: string) => (next === '个' || fourthTone(next) ? 'yí' : 'yì');
/** Before these 一 keeps its tone: numbers, dates and floors. */
const COUNTED = [...'零一二三四五六七八九月号日楼级', '年级', '点钟'];
const TWICE = '看听说走问写想试找等坐尝谈聊读用玩';
const SUBJECT = ['我', '你', '您', '他', '她', '它', '我们', '你们', '他们', '她们', '咱们', '居然', '也', '还', '都', '就', '总'];
/** 不 and 一 change their tone before other words. Not in dates and numbers like 一号, 十一 and 第一次. */
function spoken(w: string, next = '', prev = '') {
  const fourth = fourthTone(next);
  if (w === '一' && prev && prev === next) return 'yi'; // 看一看
  // 看看: the second time without a tone.
  if (prev && (w === prev) && TWICE.includes(w)) return (BY[w]?.p ?? '').normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC');
  // 只 is zhī after a number or 这, and zhǐ (only) elsewhere.
  if (w === '只' && prev && !'一两二三四五六七八九十几这那每半哪'.includes(prev)) return 'zhǐ';
  if (w === '不' && fourth) return 'bú';
  if (w === '一' && (BY[next] || EXTRA[next]) && !COUNTED.includes(next) && !['第', '分之', '百分之', '星期', '周', '初', ...'零一二三四五六七八九十'].includes(prev)) return oneBefore(next);
  // Words with two readings.
  if (w === '地' && ('上里'.includes(next || '-') || prev === '空')) return 'dì';
  if (w === '得' && (next === '了' || next === '到') && !!prev && SUBJECT.includes(prev)) return 'dé';
  if (w === '得' && SUBJECT.includes(prev)) return 'děi';
  if (w === '种' && (prev ? !'一两二三四五六七八九十几这那每各哪多半'.includes(prev) : '树花菜'.includes(next || '-'))) return 'zhòng';
  if (w === '过' && ('河得'.includes(next || '-') || (!!MARKS[prev] && next !== '了'))) return 'guò';
  if (w === '着' && prev === '不') return 'zháo';
  if (w === '长' && next === '得') return 'zhǎng';
  return undefined;
}
/** Pinyin of one word before the next one. Empty when it is not in the word list. */
export const wordPinyin = (w: string, next?: string, prev?: string) => spoken(w, next, prev) ?? NAMES[w] ?? BY[w]?.p ?? EXTRA[w] ?? '';
export const isName = (w: string) => !!NAMES[w];
/** Pinyin from the word list. */
export function pinyin(s: string) {
  let out = '', cap = true, open = false; // open: right after an opening quotation mark, so no space
  const words = s.split(' ');
  for (const [i, w] of words.entries()) {
    if (w === '“' || w === '《') { out += (out ? ' ' : '') + (w === '“' ? '“' : '«'); open = true; if (w === '“' && (!i || MARKS[words[i - 1]])) cap = true; continue; }
    if (w === '”' || w === '》') { out += w === '”' ? '”' : '»'; continue; }
    if (MARKS[w]) { out += (MARKS[w] === '…' && /[?!]$/.test(out) ? ' ' : '') + MARKS[w]; if ('。？！'.includes(w)) cap = true; continue; }
    const p = wordPinyin(w, words[i + 1], words[i - 1]) || w;
    out += (out && !open ? ' ' : '') + (cap ? p[0].toUpperCase() + p.slice(1) : p);
    cap = open = false;
  }
  return out;
}

// ---- questions ----

/** after: shown with the answer. word: goes to review when missed. */
type Base = { lbl: string; note?: string; after: string; word?: Word; /** The grammar point, for review. */ gram?: string; /** The rule, shown with a wrong answer. */ tip?: string };
export type Choice = Base & { kind: 'choice'; big?: string; say?: string; opts: string[]; ok: string };
/** Tap the words in the right order. */
export type Order = Base & { kind: 'order'; words: string[]; ok: string; /** Other right orders. */ also: string[] };
export type Ask = Choice | Order;

export function wordAsk(w: Word, want: QType, lang: Lang, t: Strings): Choice {
  const type = usable(w, want);
  const opts = options(w, type, lang).map((o) => o.l);
  const ok = label(w, type, lang);
  const lbl = { mean: t.qMean, hanzi: t.qHanzi, listen: t.qListen, py: t.qPy, gap: t.qGap, type: t.qHanzi }[type];
  const big = type === 'hanzi' ? `“${label(w, 'mean', lang)}”` : type === 'gap' ? gapped(w)! : type === 'listen' ? undefined : w.h;
  return { kind: 'choice', lbl, big, say: type === 'listen' ? w.h : undefined, note: type === 'gap' ? exMeaning(w, lang) : undefined, opts, ok, after: `${w.h}  ${w.p} · ${label(w, 'mean', lang)}`, word: w };
}
export function fillAsk(c: Course, f: Fill, lang: Lang, t: Strings): Choice {
  const opts = f.opts.map((o) => show(c, o));
  return { kind: 'choice', lbl: t.qGap, big: show(c, f.s), note: tx(f.m, lang), opts: shuffle(opts), ok: opts[0], after: show(c, f.s.replace('____', f.opts[0])) };
}
const bareWord = (w: string) => w.replace(/[¿?¡!.,]/g, '');
export function orderAsk(c: Course, l: Grammar['order'], lang: Lang, t: Strings): Order {
  // A capital letter would give the first word away; names do not come first in these sentences.
  const split = (s: string) => s.split(' ').filter((w) => !MARKS[w]).map(bareWord).map((w, i) => (c !== 'zh' && i === 0 ? w.toLowerCase() : w));
  const words = split(l.s);
  const ok = words.join(' ');
  let mix = shuffle(words);
  for (let i = 0; i < 5 && mix.join(' ') === ok; i++) mix = shuffle(words);
  return { kind: 'order', lbl: t.qOrder, note: tx(l.m, lang), words: mix, ok, also: l.also.map((x) => split(x).join(' ')), after: show(c, l.s) };
}
/** What does this sentence mean? Heard or read. */
function sentenceAsk(c: Course, l: Line, pool: Line[], listen: boolean, lang: Lang, t: Strings): Choice {
  const ok = tx(l.m, lang);
  const others = [...new Set(shuffle(pool).map((x) => tx(x.m, lang)))].filter((x) => x !== ok).slice(0, 3);
  return { kind: 'choice', lbl: listen ? t.qHeard : t.qMean, big: listen ? undefined : show(c, l.s), say: listen ? show(c, l.s) : undefined, opts: shuffle([ok, ...others]), ok, after: `${show(c, l.s)} ${ok}` };
}
export const talkAsks = (talk: Talk, lang: Lang, t: Strings): Choice[] => talk.qs.map((x) => {
  const opts = x.opts[x.opts.length > 1 && lang === 'es' ? 1 : 0];
  return { kind: 'choice', lbl: t.qTalk, big: tx(x.q, lang), opts: shuffle(opts), ok: opts[0], after: opts[0] };
});
const GRAM = 'gram:';
export const isGramKey = (key: string) => key.startsWith(GRAM);
/** By its Chinese title and first example, not its number, so that new points in a level do not mix them up. */
export const gramKey = (c: Course, g: Grammar) => `${GRAM}${c}:${g.title[0]}:${show('zh', g.ex[0]?.s ?? '')}`;
export const grammarAsks = (c: Course, g: Grammar, lang: Lang, t: Strings): Ask[] =>
  [...g.fill.map((f) => fillAsk(c, f, lang, t)), orderAsk(c, g.order, lang, t)].map((a) => ({ ...a, gram: gramKey(c, g), tip: tx(g.text, lang) }));

function testOf(c: Course, units: number[], stages: Stage[], n: { words: number; grammar: number; sentences: number }, lang: Lang, t: Strings): Ask[] {
  const types = lessonTypes(c);
  const lines = stages.flatMap((s) => [...s.grammar.flatMap((g) => g.ex), ...s.talks.flatMap((d) => d.lines)]).filter((l) => l.s.split(' ').length > 3);
  // One question from every grammar point first, then second ones when a stage has few points.
  const byPoint = shuffle(stages.flatMap((s) => s.grammar)).map((g) => shuffle(grammarAsks(c, g, lang, t)));
  const grammar = [0, 1, 2].flatMap((k) => byPoint.flatMap((a) => a.slice(k, k + 1)));
  return [
    ...shuffle(units.flatMap((i) => UNITS[i].words)).slice(0, n.words).map((w, i) => wordAsk(w, types[i % types.length], lang, t)),
    ...grammar.slice(0, n.grammar),
    ...shuffle(lines).slice(0, n.sentences).map((l, i) => sentenceAsk(c, l, lines, i % 2 === 0, lang, t)),
  ];
}
export const stageTest = (c: Course, lv: number, k: number, lang: Lang, t: Strings) =>
  testOf(c, stageUnits(c, lv, k), [stagesOf(c, lv)[k]], { words: 5, grammar: 3, sentences: 4 }, lang, t);
export const levelTest = (c: Course, lv: number, lang: Lang, t: Strings) =>
  testOf(c, stagesOf(c, lv).flatMap((_, k) => stageUnits(c, lv, k)), stagesOf(c, lv), { words: 8, grammar: 6, sentences: 6 }, lang, t);

export const PLACE_ASKS = 6; // questions per level
export const PLACE_NEED = 5;
export const placeAsks = (c: Course, lv: number, lang: Lang, t: Strings) =>
  shuffle(UNITS.filter((u) => u.c === c && u.lv === lv).flatMap((u) => u.words)).slice(0, PLACE_ASKS).map((w, i) => wordAsk(w, (['mean', 'hanzi', 'listen'] as const)[i % 3], lang, t));
