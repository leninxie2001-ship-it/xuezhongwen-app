// Copies the strokes of every character of the Chinese word lists from hanzi-writer-data (Make Me a Hanzi, Arphic Public
// License) to public/strokes/, one file per character, named by its code in hex: 你 = 4f60.json. The files are not changed,
// and the license has to stay next to them. `npm run build:web` runs this; run it once by hand before `npx expo start --web`.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';

const from = 'node_modules/hanzi-writer-data', to = 'public/strokes';
const chars = new Set();
for (const f of readdirSync('content').filter((x) => /^hsk\d\.txt$/.test(x)))
  for (const l of readFileSync(`content/${f}`, 'utf8').split('\n'))
    if (l && l[0] !== '#') for (const ch of l.split('|')[0]) if (/\p{Script=Han}/u.test(ch)) chars.add(ch);

rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
copyFileSync(`${from}/ARPHICPL.TXT`, `${to}/ARPHICPL.TXT`);
const none = [...chars].filter((ch) => !existsSync(`${from}/${ch}.json`));
for (const ch of chars) if (!none.includes(ch)) copyFileSync(`${from}/${ch}.json`, `${to}/${ch.codePointAt(0).toString(16)}.json`);
console.log(`${chars.size - none.length} characters${none.length ? `, without strokes: ${none.join('')}` : ''}`);
