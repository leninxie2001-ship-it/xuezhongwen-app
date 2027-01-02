// Checks the grammar films in src/components/TeachFilms*.tsx against the lessons: node scripts/check-films.mjs
// Every film needs a grammar point, every sentence has to stand in it, and every word needs a moment to light up.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const ts = createRequire(import.meta.url)('typescript');
const data = readFileSync('src/lib/teachData.ts', 'utf8');
const TEACH = JSON.parse(data.slice(data.indexOf('= {') + 2, data.lastIndexOf('}') + 1));
const points = new Map(Object.entries(TEACH).flatMap(([lv, stages]) => stages.flatMap((s) => s.grammar.map((g) => [`${lv.split('-')[0]}:${g.title[0]}`, g]))));
const SIGN = /^[。，？！、：；…“”]+$/;
let bad = 0, films = 0, sentences = 0;
const fail = (x) => { bad++; console.log(x); };
for (const file of ['src/components/TeachFilms1.tsx', 'src/components/TeachFilms2.tsx', 'src/components/TeachFilms3.tsx', 'src/components/TeachFilms4.tsx']) {
  const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX), parts = new Map();
  const num = (n) => Number(n.getText());
  const visit = (n) => {
    if (ts.isVariableDeclaration(n) && n.initializer) {
      const name = n.name.getText(), init = n.initializer;
      if (ts.isObjectLiteralExpression(init) && /^FILMS_/.test(name)) for (const p of init.properties) {
        const key = p.name.text, g = points.get(key); films++;
        if (!g) { fail(`no grammar point: ${key}`); continue; }
        const known = [...g.ex, g.order].map((l) => l.s).concat(g.fill.map((f) => f.s.replace('____', f.opts[0])));
        for (const e of p.initializer.elements) {
          const q = parts.get(e.getText()); sentences++;
          if (!q) fail(`${key}: cannot read ${e.getText()}`);
          else if (!known.includes(q.s)) fail(`${key}: not in the lesson: ${q.s}`);
          else {
            const words = q.s.split(' ').filter((w) => !SIGN.test(w)).length;
            if (q.at && q.at.length !== words) fail(`${q.s}: ${words} words, ${q.at.length} times`);
            if (q.at && (q.at.some((t, i) => i && t <= q.at[i - 1]) || q.say <= q.at.at(-1) || q.ms < q.say + 2000)) fail(`${q.s}: times out of order`);
            if (q.key?.some((k) => k >= words)) fail(`${q.s}: key word out of range`);
          }
        }
      }
      const props = ts.isObjectLiteralExpression(init) ? init.properties : undefined;
      const get = (k) => props?.find((p) => p.name?.getText() === k)?.initializer;
      if (get('s') && get('at')) parts.set(name, { s: get('s').text, at: get('at').elements.map(num), key: get('key').elements.map(num), say: num(get('say')), ms: num(get('ms')) });
      // counted(n, who, s, bg): always three words
      if (ts.isCallExpression(init) && init.expression.getText() === 'counted') { const s = init.arguments[2].text; parts.set(name, { s }); if (s.split(' ').length !== 3) fail(`${s}: counted() needs three words`); }
    }
    ts.forEachChild(n, visit);
  };
  visit(src);
}
console.log(`${films} films, ${sentences} sentences, ${bad} problems`);
process.exit(bad ? 1 : 0);
