// Lists every text that the app reads aloud, one JSON object per line: node scripts/audio/list.mjs lines.jsonl
// id = file name (src/lib/audioId.ts), c = course, v = voice, s = text,
// p = pinyin of the whole text where the app shows it, w = [word, pinyin] of the word that an example is for.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const tmp = mkdtempSync(join(tmpdir(), 'audio-'));
execFileSync(process.execPath, ['node_modules/typescript/lib/tsc.js', '--ignoreConfig', '--outDir', tmp, '--rootDir', 'src/lib', '--module', 'commonjs', '--target', 'es2022', '--ignoreDeprecations', '6.0',
  '--noCheck', '--skipLibCheck', '--jsx', 'react-jsx', 'src/lib/story.ts', 'src/lib/pairs.ts', 'src/lib/mock.ts', 'src/lib/speakTest.ts', 'src/lib/listen.ts', 'src/lib/audioId.ts'], { stdio: 'inherit' });
// The app's own modules are used, without the parts that need a phone.
const load = Module._load;
Module._load = (name, ...rest) => (/^(expo|react|@react|firebase)/.test(name) ? {} : load(name, ...rest));
const lib = (n) => createRequire(join(tmp, 'x.js'))(`./${n}.js`);
const { ALL, COURSES, levelsOf } = lib('data'), { stagesOf, show, pinyin } = lib('teach'), { storiesOf, tokens, lookUp } = lib('story');
const { listensOf } = lib('listen'), { examOf, isListening, mockLines } = lib('mock'), { speakTests } = lib('speakTest'), { audioId } = lib('audioId'), { pairsOf, pairText, pairPinyin } = lib('pairs');

const out = new Map(), clash = [];
function add(c, v, s, more = {}) {
  const id = audioId(c, v, s), old = out.get(id);
  if (old && old.s !== s) throw new Error(`same id: ${s} / ${old.s}`);
  if (old?.p && more.p && old.p.toLowerCase().replace(/[^\p{L}]/gu, '') !== more.p.toLowerCase().replace(/[^\p{L}]/gu, '')) clash.push(`${s}: ${old.p} / ${more.p}`);
  out.set(id, { id, c, v, s, ...more, ...old });
}
for (const w of ALL) {
  add(w.c, 'f', w.h, w.c === 'zh' ? { p: w.p } : {});
  add(w.c, 'f', w.ex, w.c === 'zh' ? { w: [w.h, w.p] } : {});
  for (const p of pairsOf(w)) add(w.c, 'f', pairText(w.c, p), w.c === 'zh' ? { p: pairPinyin(p) } : {});
}
for (const c of COURSES) for (const lv of levelsOf(c)) {
  const line = (v, l) => add(c, v, show(c, l.s), c === 'zh' ? { p: pinyin(l.s) } : {});
  for (const st of stagesOf(c, lv)) {
    for (const g of st.grammar) for (const l of g.ex) line('f', l);
    for (const d of st.talks) for (const l of d.lines) { line(l.who === 'B' ? 'm' : 'f', l); line('f', l); }
  }
  for (const st of storiesOf(c, lv)) for (const l of st.lines) {
    add(c, 'f', show(c, l.s));
    for (const k of tokens(c, l.s)) { const e = lookUp(c, st, k, 'en', {}); add(c, 'f', e.form, c === 'zh' ? { p: e.p } : {}); }
  }
  for (const d of listensOf(c, lv)) for (const l of d.lines) { line(l.who === 'B' ? 'm' : 'f', l); }
  for (const q of speakTests(c, lv).flat()) add(c, 'f', q.sample ?? q.s);
  const exam = examOf(c, lv);
  for (const q of exam?.qs ?? []) if (isListening(q)) for (const l of mockLines(q, c)) add(c, l.who ?? 'f', l.s, l.p ? { p: l.p } : {});
}
const all = [...out.values()];
writeFileSync(resolve(process.argv[2]), all.map((x) => JSON.stringify(x)).join('\n') + '\n');
for (const c of COURSES) { const a = all.filter((x) => x.c === c); console.log(c, a.length, 'recordings', a.reduce((n, x) => n + x.s.length, 0), 'characters'); }
if (clash.length) console.log(`${clash.length} texts with two readings:\n${clash.join('\n')}`);
