// The last step of `npm run build:web`. Moves the texts of the courses out of the script of the browser version into files of their own, server/web/texts/.
// Their names change only with their content, so browsers keep them when a new version is published, and they are smaller and quicker to read there.
// The path of a level needs most of them at once; the phrases and mock exams (LATE) come after the app has started, see `texts` in src/lib/store.tsx.
// When something does not look as expected it stops, and the version in server/web works as it was, with everything in one script.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import vm from 'node:vm';

const WEB = new URL('../server/web/', import.meta.url), JS = new URL('_expo/static/js/web/', WEB), OUT = new URL('texts/', WEB);
const NOW = ['LEVEL_RAW', 'TEACH', 'STORIES', 'LISTEN'], LATE = ['PAIRS', 'MOCKS'];
const stop = (why) => { console.warn(`split-texts: ${why}. Nothing was changed.`); process.exit(0); };

const file = readdirSync(JS).find((f) => f.startsWith('__common-') && f.endsWith('.js'));
if (!file) stop('the common script was not found');
let code = readFileSync(new URL(file, JS), 'utf8');
const files = [];
for (const name of [...NOW, ...LATE]) {
  // A module: __d(function(global, require, importDefault, importAll, module, exports, dependencies){…},id,[]);
  // Another file may export the same name (the word pairs of a game), so the largest is taken.
  const found = [...code.matchAll(new RegExp(`Object\\.defineProperty\\(\\w+,"${name}"`, 'g'))].map(({ index }) => {
    const tail = /\},(\d+),\[\]\);(?=\n|$)/g;
    tail.lastIndex = index;
    const end = tail.exec(code);
    return { start: code.lastIndexOf('__d(function(', index), id: end?.[1], last: end ? end.index + end[0].length : -1 };
  }).filter((m) => m.start >= 0 && m.id).sort((x, y) => y.last - y.start - (x.last - x.start));
  if (!found.length) stop(`${name} was not found`);
  const { start, id, last } = found[0];
  const made = {};
  vm.runInNewContext(code.slice(start, last), { __d: (f) => f(null, null, null, null, { exports: made }, made, []) });
  // Through JSON, so that the object belongs to this context and can be compared.
  const value = JSON.parse(JSON.stringify(made[name] ?? null)), late = LATE.includes(name);
  if (code.slice(start, last).split('\n__d(').length > 1) stop(`${name} was not one module`);
  if (!value || typeof value !== 'object' || !Object.keys(value).length) stop(`${name} is empty`);
  const json = `JSON.parse(${JSON.stringify(JSON.stringify(value)).replace(/\u2028|\u2029/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`)})`;
  const box = '(self.__texts=self.__texts||{})';
  const text = late ? `{const t=${box};Object.assign(t.${name}=t.${name}||{},${json});self.dispatchEvent(new Event('texts'))}` : `${box}.${name}=${json}`;
  const self = { dispatchEvent() {} };
  vm.runInNewContext(text, { self, Event: class {} });
  if (!isDeepStrictEqual(JSON.parse(JSON.stringify(self.__texts[name])), value)) stop(`${name} came out different`);
  files.push({ name: `${name.toLowerCase().replace('_raw', '')}-${createHash('sha256').update(text).digest('hex').slice(0, 16)}.js`, text, late });
  const from = late ? `(self.__texts=self.__texts||{}).${name}=self.__texts.${name}||{}` : `self.__texts.${name}`;
  code = `${code.slice(0, start)}__d(function(g,r,i,a,m,e,d){"use strict";Object.defineProperty(e,"__esModule",{value:!0}),e.${name}=${from}},${id},[]);${code.slice(last)}`;
}
const page = readFileSync(new URL('index.html', WEB), 'utf8'), mark = '<script src="/_expo/';
if (!page.includes(mark)) stop('the scripts were not found in index.html');

// Scripts with `defer` are downloaded side by side and run in the order of the page: first the texts, then the app.
const tags = files.map((f) => `<script src="/texts/${f.name}" ${f.late ? 'async fetchpriority="low"' : 'defer'}></script>`);
// A new name for the changed script: an old one of the same name may still be in a browser.
const renamed = `__common-${createHash('md5').update(code).digest('hex')}.js`;
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const f of files) writeFileSync(new URL(f.name, OUT), f.text);
writeFileSync(new URL(renamed, JS), code);
for (const f of readdirSync(JS)) if (f !== renamed && f !== file) { // the other scripts name it when they load a screen
  const s = readFileSync(new URL(f, JS), 'utf8');
  if (s.includes(file)) writeFileSync(new URL(f, JS), s.replaceAll(file, renamed));
}
if (renamed !== file) rmSync(new URL(file, JS));
writeFileSync(new URL('index.html', WEB), page.replace(mark, () => tags.join('') + mark).replaceAll(file, renamed));
console.log(`split-texts: ${files.map((f) => `${f.name} ${Math.round(Buffer.byteLength(f.text) / 1024)} KB`).join(', ')}; script ${Math.round(code.length / 1024)} KB`);
