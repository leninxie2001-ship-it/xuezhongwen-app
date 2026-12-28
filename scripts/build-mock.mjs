// Turns content/mock/*.txt into src/lib/mockData.ts. Run: node scripts/build-mock.mjs [-v]
// Files: hskN.txt (HSK), deleN.txt (DELE) and engN.txt (Cambridge, IELTS), N = level in the course.
// One question per line, fields separated by |, answers by ;
//   part text ? question | answers | right | word | explanation
//   L3, L5, R1, R2, R3, R6, R7, R9, W1: the same without answers: they come from the last BANK line
//   W1: a word with a piece missing, 亻? (left and right) or 艹/? (top and bottom)
//   W2: a sentence with the character to write as （茶）; the six answers are for learners without a Chinese keyboard
//   A picture is an emoji or :name: for content/pics/name.svg. Run scripts/build-pics.mjs after adding one.
//   W3, W4, R8, T1, T2, S1 (open answers, rated by the learner): part task | word to use or - | shortest answer | example answer | explanation
//   L7, R10, R11: a blank to fill by typing: part text ? sentence with （___） | accepted answers | explanation
// The English and Spanish courses leave out the word: the script picks one from the word list for Review.
// "T text" is a text for several questions, which then start with @. ¶ is a new line.
// Explanations are "en | es" in the Chinese course and Chinese in the others.
// HSK 1 and 2 also have the translation "en | es" before the explanation, and spaces between words, for the pinyin.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// The exams: sections with their minutes, and the parts in order with their number of questions (and points, if not 1 each).
// plays = how often a recording is played.
const EXAMS = {
  'zh-1': { file: 'hsk1', plays: 2, min: { L: 12, R: 20 }, parts: [['L1', 5], ['L2', 5], ['L3', 5], ['L4', 5], ['R1', 5], ['R2', 5], ['R3', 5], ['R4', 5]] },
  'zh-2': { file: 'hsk2', plays: 2, min: { L: 17, R: 25, W: 10 }, parts: [['L1', 5], ['L3', 10], ['L4', 10], ['R1', 5], ['R3', 5], ['R2', 10], ['R4', 5], ['W1', 5], ['W2', 5]] },
  'zh-3': { file: 'hsk3', plays: 2, min: { L: 23, R: 30, W: 20 }, parts: [['L3', 10], ['L4', 20], ['R2', 10], ['R3', 10], ['R4', 10], ['W2', 5], ['W3', 5, 3]] },
  'zh-4': { file: 'hsk4', plays: 1, min: { L: 20, R: 30, W: 25 }, parts: [['L4', 32], ['R3', 10], ['R4', 15], ['R6', 7], ['W3', 5, 1], ['W4', 1, 5]] },
  'zh-5': { file: 'hsk5', plays: 1, min: { L: 25, R: 35, W: 40 }, parts: [['L4', 35], ['R5', 10], ['R7', 10], ['R4', 15], ['W4', 2, 5]] },
  'zh-6': { file: 'hsk6', plays: 1, min: { L: 30, R: 40, W: 45 }, parts: [['L6', 8], ['L4', 32], ['R5', 10], ['R6', 10], ['R4', 20], ['W4', 2, 5]] },
  'zh-7': { file: 'hsk7', plays: 1, min: { L: 33, R: 50, W: 55, T: 42, S: 20 }, parts: [['L4', 40], ['R4', 21], ['R7', 5], ['R8', 14], ['W4', 1, 1], ['W4', 1, 2], ['T1', 2, 2], ['T2', 2, 1], ['S1', 1, 2], ['S1', 3, 1], ['S1', 1, 3]] },
  // DELE: Instituto Cervantes, specifications of 2020 (A1, A2), of B1 and B2, and of 2024 (C1).
  'es-1': { file: 'dele1', plays: 2, min: { R: 45, L: 25, W: 25, S: 10 }, parts: [['R4', 5], ['R9', 12], ['R4', 8], ['L4', 5], ['L5', 20], ['W4', 2], ['S1', 3]] },
  'es-2': { file: 'dele2', plays: 2, min: { R: 60, L: 40, W: 45, S: 12 }, parts: [['R4', 13], ['R9', 6], ['R4', 6], ['L4', 12], ['L5', 13], ['W4', 2], ['S1', 3]] },
  'es-3': { file: 'dele3', plays: 2, min: { R: 70, L: 40, W: 60, S: 15 }, parts: [['R9', 6], ['R4', 6], ['R9', 6], ['R6', 6], ['R5', 6], ['L4', 18], ['L5', 12], ['W4', 2], ['S1', 4]] },
  'es-4': { file: 'dele4', plays: 2, min: { R: 70, L: 40, W: 80, S: 20 }, parts: [['R4', 6], ['R9', 10], ['R6', 6], ['R5', 14], ['L4', 6], ['L5', 6], ['L4', 6], ['L5', 6], ['L4', 6], ['W4', 2], ['S1', 3]] },
  'es-5': { file: 'dele5', plays: 2, min: { R: 90, L: 50, W: 80, S: 20 }, parts: [['R4', 6], ['R6', 6], ['R4', 6], ['R9', 8], ['R5', 14], ['L5', 6], ['L4', 24], ['W4', 2], ['S1', 3]] },
  // Cambridge English exam formats (A1 is only modelled on Movers, which is a picture test for children) and IELTS Academic.
  'en-1': { file: 'eng1', plays: 2, min: { L: 20, R: 30, W: 10, S: 6 }, parts: [['L4', 5], ['L7', 5], ['L5', 5], ['L2', 5], ['R4', 5], ['R9', 5], ['R5', 10], ['R4', 5], ['W4', 2], ['S1', 3]] },
  'en-2': { file: 'eng2', plays: 2, min: { R: 45, W: 15, L: 30, S: 10 }, parts: [['R4', 6], ['R9', 7], ['R4', 5], ['R5', 6], ['R10', 6], ['W4', 2], ['L4', 5], ['L7', 5], ['L4', 10], ['L5', 5], ['S1', 2]] },
  'en-3': { file: 'eng3', plays: 2, min: { R: 45, W: 45, L: 30, S: 12 }, parts: [['R4', 5], ['R9', 5], ['R4', 5], ['R6', 5], ['R5', 6], ['R10', 6], ['W4', 2], ['L4', 13], ['L7', 6], ['L4', 6], ['S1', 4]] },
  'en-4': { file: 'eng4', plays: 2, min: { R: 75, W: 80, L: 40, S: 14 }, parts: [['R5', 8], ['R10', 16], ['R11', 6, 2], ['R4', 6, 2], ['R6', 6, 2], ['R9', 10], ['W4', 2], ['L4', 8], ['L7', 10], ['L5', 5], ['L4', 7], ['S1', 4]] },
  'en-5': { file: 'eng5', plays: 2, min: { R: 90, W: 90, L: 40, S: 15 }, parts: [['R5', 8], ['R10', 16], ['R11', 6, 2], ['R4', 6, 2], ['R9', 4, 2], ['R6', 6, 2], ['R9', 10], ['W4', 2], ['L4', 6], ['L7', 8], ['L4', 6], ['L5', 10], ['S1', 4]] },
  'en-6': { file: 'eng6', plays: 1, min: { L: 30, R: 60, W: 60, S: 14 }, parts: [['L7', 10], ['L4', 20], ['L7', 10], ['R9', 7], ['R10', 6], ['R9', 6], ['R4', 12], ['R9', 5], ['R10', 4], ['W4', 1, 1], ['W4', 1, 2], ['S1', 3]] },
};
const BANKED = ['L3', 'L5', 'R1', 'R2', 'R3', 'R6', 'R7', 'R9', 'W1'];
const TYPED = ['L7', 'R10', 'R11'];
const OPEN = ['W3', 'W4', 'R8', 'T1', 'T2', 'S1'];
const NAMES = { 安娜: 'Ānnà', 李明: 'Lǐ Míng' };
const MARKS = { '。': '.', '，': ',', '？': '?', '！': '!', '：': ':' };

const level = {}, P = { ...NAMES };
for (let n = 1; n <= 7; n++) for (const l of readFileSync(`content/hsk${n}.txt`, 'utf8').split('\n')) {
  if (!l || l[0] === '#') continue;
  const [h, p] = l.split('|');
  P[h] = p; level[h] = n;
}
/** Words like 星期三, 二十 and 说话人 are put together from words in the list. */
function pieces(w) {
  if (P[w]) return [w];
  for (let k = w.length - 1; k > 0; k--) if (P[w.slice(0, k)]) { const r = pieces(w.slice(k)); if (r) return [w.slice(0, k), ...r]; }
  return null;
}
const base = (x) => x.normalize('NFD');
/** 不 and 一 change their tone before other words. */
function sandhi(w, next) {
  const first = base(P[pieces(next ?? '')?.[0]] ?? '').match(/[\u0300\u0301\u0304\u030c]|[aeiouü](?=[^\u0300-\u036f]*(?:[bcdfghjklmnpqrstvwxyz]|$))/)?.[0];
  const fourth = first === '\u0300';
  if (w === '不') return fourth ? 'bú' : 'bù';
  if (w === '一' && '个件本口块只条次'.includes(next || '-')) return fourth ? 'yí' : 'yì';
  return null;
}
function pinyin(s, f, lv) {
  let out = '', cap = /[。？！：]/.test(s);
  const ws = s.split(' ');
  ws.forEach((w, i) => {
    if (MARKS[w]) { out += MARKS[w]; if (w !== '，') cap = true; return; }
    let p;
    if (w === '（___）') p = '(___)';
    else if (/^（.）$/.test(w)) p = `(${P[w[1]]})`;
    else {
      const ps = pieces(w);
      if (!ps) throw new Error(`${f}: no pinyin for ${w}`);
      for (const x of ps) if (!NAMES[x] && level[x] > lv) throw new Error(`${f}: ${x} is a word of level ${level[x]}`);
      p = sandhi(w, ws[i + 1]) ?? ps.map((x) => P[x]).join('');
    }
    out += (out ? ' ' : '') + (cap ? p[0].toUpperCase() + p.slice(1) : p);
    cap = false;
  });
  return out;
}

/** Words above the level, found by taking the longest known word each time. */
const longest = Math.max(...Object.keys(level).map((w) => w.length));
function above(s, lv) {
  const out = [];
  for (let i = 0; i < s.length;) {
    let k = Math.min(longest, s.length - i);
    while (k > 1 && !level[s.slice(i, i + k)]) k--;
    const w = s.slice(i, i + k);
    if (/\p{Script=Han}/u.test(w) && !(level[w] <= lv)) out.push(w);
    i += k;
  }
  return out;
}

const lists = { en: {}, es: {} };
for (const c of Object.keys(lists)) for (let n = 1; existsSync(`content/${c}${n}.txt`); n++) for (const l of readFileSync(`content/${c}${n}.txt`, 'utf8').split('\n')) {
  if (!l || l[0] === '#') continue;
  const h = l.split('|')[0];
  lists[c][h.replace(/^(el|la|los|las) /, '')] ??= { h, n };
}
/** The hardest list word up to this level in the first of the texts that has one. */
function pick(c, lv, texts) {
  for (const t of texts) {
    const found = (t.match(/\p{L}+/gu) ?? []).filter((w) => w !== 'Rosa').map((x) => x.toLowerCase()) // Rosa is a name here
      .map((w) => [w, ...(c === 'en' ? [w.replace(/ies$/, 'y'), w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ed$/, ''), w.replace(/d$/, ''), w.replace(/ing$/, '')] : [w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/as?$/, 'o')])]
        .find((y) => y.length > 3 && lists[c][y]?.n <= lv)).filter(Boolean).map((w) => lists[c][w]);
    if (found.length) return `${c}:${found.sort((a, b) => b.n - a.n || b.h.length - a.h.length)[0].h}`;
  }
  return '';
}

const all = {};
for (const [id, exam] of Object.entries(EXAMS)) {
  const f = `content/mock/${exam.file}.txt`;
  if (!existsSync(f)) continue;
  const [c, n] = id.split('-');
  const zh = c === 'zh', lv = Number(n), spaced = zh && lv <= 2;
  const gap = (x) => (zh ? x.replace(/（___）|（\p{Script=Han}）/u, '（　）') : x.replaceAll('（___）', '_____'));
  const text = (x) => (spaced ? { s: gap(x.replace(/ /g, '')), p: pinyin(x, f, lv) } : { s: gap(x).replace(/ ?¶ ?/g, '\n') });
  const pic = (x) => /^:[\w-]+:$/.test(x) || !/[\p{L}\p{N}]/u.test(x);
  const opt = (x) => (pic(x) ? { pic: x } : text(x));
  const order = exam.parts.flatMap(([p, k, pts]) => Array(k).fill([p, pts]));
  const qs = [], hard = {}, wrong = [];
  let bank, shared;
  for (const l of readFileSync(f, 'utf8').split('\n').filter(Boolean)) {
    const at = l.indexOf(' ');
    const part = l.slice(0, at), rest = l.slice(at + 1), x = rest.split('|').map((y) => y.trim());
    const bad = (why) => { throw new Error(`${f}: ${why}: ${l}`); };
    if (zh && !spaced) for (const w of above(part === 'BANK' || part === 'T' ? rest : OPEN.includes(part) ? x[0] + x[3] : BANKED.includes(part) ? x[0] : x[0] + x[1], lv)) hard[w] = (hard[w] ?? 0) + 1;
    if (part === 'BANK') { bank = rest.split(';').map((y) => y.trim()); continue; }
    if (part === 'T') { shared = rest; continue; }
    const [want, pts] = order[qs.length] ?? [];
    if (part !== want) bad(`part out of order, expected ${want}`);
    if (x.some((y) => !y)) bad('empty field');
    const extra = spaced ? 4 : zh ? 2 : 1; // translation and explanation
    const add = (q, tail) => {
      if (tail.length !== extra) bad('wrong number of fields');
      qs.push({ part, ...(pts && { pts }), ...q, ...(spaced && { m: tail.slice(0, 2) }), why: tail.slice(-(zh ? 2 : 1)) });
    };
    if (part === 'W1') {
      const [right, word, ...tail] = x.slice(1);
      if (!/^(\S )?\S\/?\?( \S)?$/.test(x[0]) || !P[word]) bad('word with a missing piece');
      add({ lines: [{ s: word, p: P[word] }], shape: x[0].split(' '), opts: bank.map((y) => ({ s: y })), ok: right.charCodeAt(0) - 65, word }, tail);
      continue;
    }
    const [body, q] = x[0].replace(/^@/, () => shared ?? bad('no text')).split(' ? ');
    const lines = body.split(/ (?=[男女]：)/).map((y) => { const who = y.match(/^([男女])：/)?.[1]; return { ...(who && { who: who === '女' ? 'f' : 'm' }), ...text(y.replace(/^[男女]：/, '')) }; });
    const ask = q && { q: text(q) };
    if (OPEN.includes(part)) {
      const [need, min, sample, ...tail] = x.slice(1);
      if (!(Number(min) > 0) || (need !== '-' && !sample.includes(need))) bad('open answer');
      if (!zh && part === 'W4' && sample.split(/\s+/).filter((y) => y !== '¶').length < Number(min)) bad(`example of ${sample.split(/\s+/).length} words`);
      add({ lines, ...ask, opts: [], ok: -1, word: '', open: { ...(need !== '-' && { need }), min: Number(min), sample: sample.replace(/ ?¶ ?/g, '\n') } }, tail);
      continue;
    }
    if (TYPED.includes(part)) {
      const typed = x[1].split(';').map((y) => y.trim());
      const word = pick(c, lv, [typed[0], q ?? '', body]);
      if (![body, q].join(' ').includes(part === 'L7' ? '（___）' : '（')) bad('no blank');
      if (part === 'L7' && !typed.some((y) => body.toLowerCase().includes(y.toLowerCase()))) bad('the answer is not in the recording');
      add({ lines, ...ask, opts: [], ok: -1, word, typed }, x.slice(2));
      continue;
    }
    const banked = BANKED.includes(part);
    const raw = banked ? bank : x[1].split(';').map((y) => y.trim());
    if (new Set(raw).size !== raw.length) bad('same answer twice');
    const opts = raw.map(part[0] === 'W' && zh ? (y) => ({ s: y }) : opt);
    const [right, ...tail] = x.slice(banked ? 1 : 2);
    const ok = right.charCodeAt(0) - 65;
    if (!opts[ok] || right.length > 1 || opts.length < 2) bad('answers');
    const word = zh ? tail.shift() : pick(c, lv, [`${raw[ok].length < 60 && !pic(raw[ok]) ? raw[ok] : ''} ${q ?? ''}`, body, pic(raw[ok]) ? '' : raw[ok]]);
    if (zh && (spaced ? level[word] !== lv : !(level[word] <= lv))) wrong.push(`${word} is not a word of this level`);
    if (zh && !spaced && ![body, q, ...raw].join(' ').toLowerCase().includes(word.toLowerCase())) wrong.push(`${word} is not in its question: ${x[0].slice(0, 40)}`);
    if (part === 'W2') {
      const ch = x[0].match(/（(.)）/)?.[1];
      if (ch !== opts[ok].s) bad('the right answer is another character');
      if (!spaced) lines[0].s = x[0].replace(/（.）/, `（ ${P[ch]} ）`);
    }
    add({ lines, ...ask, opts, ok, word }, tail);
  }
  if (wrong.length) throw new Error(`${f}:\n${wrong.join('\n')}`);
  if (qs.length !== order.length) throw new Error(`${f}: ${qs.length} questions, expected ${order.length}`);
  // Texts and answers that several questions share are kept once.
  const pool = [], seen = new Map();
  for (const q of qs) for (const k of ['lines', 'opts']) {
    const j = JSON.stringify(q[k]);
    if (j.length < 120) continue;
    if (seen.has(j)) { const first = seen.get(j); if (typeof first === 'object') { pool.push(first[k]); first[k] = pool.length - 1; seen.set(j, first[k]); } q[k] = seen.get(j); }
    else seen.set(j, q);
  }
  all[id] = { plays: exam.plays, sections: Object.entries(exam.min).map(([k, min]) => ({ k, min })), ...(pool.length && { pool }), qs };
  const count = qs.reduce((a, q) => (q.ok < 0 ? a : { ...a, [q.ok]: (a[q.ok] ?? 0) + 1 }), {});
  console.log(f, qs.length, 'questions, right answers', Object.entries(count).map(([k, v]) => 'ABCDEFGHIJKLMNO'[k] + v).join(' '));
  if (process.argv.includes('-v')) console.log(zh ? '' : `  words for Review: ${qs.map((q) => q.word.slice(3) || '-').join(', ')}`);
  if (process.argv.includes('-v') && zh) console.log('  above the level:', Object.entries(hard).map(([w, k]) => w + (k > 1 ? k : '')).join(' '));
}
writeFileSync('src/lib/mockData.ts', `// Generated by scripts/build-mock.mjs from content/mock/*.txt. Do not edit by hand.\nimport type { RawExam } from './mock';\n\nexport const MOCKS: Record<string, RawExam> = {\n${Object.entries(all).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},\n`).join('')}};\n`);
