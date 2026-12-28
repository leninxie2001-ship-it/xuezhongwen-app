// Turns content/mock/hskN.txt into src/lib/mockData.ts and adds the pinyin. Run: node scripts/build-mock.mjs
// Words are separated by spaces. One question per line, fields separated by |, answers by ;
//   L1, L2, L4, R4: part text ? question | answers | right | word | en | es | why en | why es
//   L3, R1, R2, R3: the same without answers: they come from the last BANK line
//   W1: a word with a piece missing, 亻? (left and right) or 艹/? (top and bottom); the pieces come from the BANK line
//   W2: a sentence with the character to write as （茶）; the six answers are for learners without a Chinese keyboard
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// The parts of each level in the official order, with their number of questions.
const PARTS = {
  1: { L1: 5, L2: 5, L3: 5, L4: 5, R1: 5, R2: 5, R3: 5, R4: 5 },
  2: { L1: 5, L3: 10, L4: 10, R1: 5, R3: 5, R2: 10, R4: 5, W1: 5, W2: 5 },
};
const BANKED = ['L3', 'R1', 'R2', 'R3', 'W1'];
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

const all = {};
for (let lv = 1; lv <= 7; lv++) {
  const f = `content/mock/hsk${lv}.txt`;
  if (!existsSync(f)) continue;
  const text = (x) => ({ s: x.replace(/ /g, '').replace(/（___）|（.）/, '（　）'), p: pinyin(x, f, lv) });
  const opt = (x) => (/\p{Script=Han}/u.test(x) ? text(x) : { pic: x });
  let bank;
  const order = Object.entries(PARTS[lv]).flatMap(([p, n]) => Array(n).fill(p));
  const qs = [];
  for (const l of readFileSync(f, 'utf8').split('\n').filter(Boolean)) {
    const at = l.indexOf(' ');
    const part = l.slice(0, at), x = l.slice(at + 1).split('|').map((y) => y.trim());
    const bad = (why) => { throw new Error(`${f}: ${why}: ${l}`); };
    if (part === 'BANK') { bank = l.slice(at + 1).split(';').map((y) => y.trim());  if (bank.length !== 6) bad('needs 6 answers'); continue; }
    if (part !== order[qs.length]) bad('part out of order');
    const banked = BANKED.includes(part);
    if (x.length !== (banked ? 7 : 8) || x.some((y) => !y)) bad('wrong number of fields');
    const raw = banked ? bank : x[1].split(';').map((y) => y.trim());
    if (new Set(raw).size !== raw.length) bad('same answer twice');
    const opts = raw.map(part[0] === 'W' ? (y) => ({ s: y }) : opt);
    const [ok, word, en, es, whyEn, whyEs] = x.slice(banked ? 1 : 2);
    if (!opts[ok.charCodeAt(0) - 65] || opts.length !== (banked || part === 'W2' ? 6 : 3)) bad('answers');
    if (level[word] !== lv) bad('word is not in this level');
    if (part === 'W1') {
      if (!/^(\S )?\S\/?\?( \S)?$/.test(x[0])) bad('word with a missing piece');
      qs.push({ part, lines: [{ s: word, p: P[word] }], shape: x[0].split(' '), opts, ok: ok.charCodeAt(0) - 65, word, m: [en, es], why: [whyEn, whyEs] });
      continue;
    }
    if (part === 'W2' && x[0].match(/（(.)）/)?.[1] !== opts[ok.charCodeAt(0) - 65].s) bad('the right answer is another character');
    const [body, q] = x[0].split(' ? ');
    const lines = body.split(/ (?=[男女]：)/).map((y) => { const who = y.match(/^([男女])：/)?.[1]; return { ...(who && { who: who === '女' ? 'f' : 'm' }), ...text(y.replace(/^[男女]：/, '')) }; });
    qs.push({ part, lines, ...(q && { q: text(q) }), opts, ok: ok.charCodeAt(0) - 65, word, m: [en, es], why: [whyEn, whyEs] });
  }
  if (qs.length !== order.length) throw new Error(`${f}: ${qs.length} questions`);
  all[lv] = qs;
  console.log(f, qs.length, 'questions');
}
writeFileSync('src/lib/mockData.ts', `// Generated by scripts/build-mock.mjs from content/mock/*.txt. Do not edit by hand.\nimport type { MockQ } from './mock';\n\nexport const MOCKS: Record<number, MockQ[]> = ${JSON.stringify(all, null, 1)};\n`);
