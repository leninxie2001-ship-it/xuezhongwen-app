import { Platform } from 'react-native';
import { hasProgress, KEY, mergeState, readState } from './store';

// The browser version moved from xuezhongwen-app.web.app to aprendoso.web.app. Browsers keep saved progress per address,
// so the page at the old address (server/moved/index.html) sends it along once, after the # of the link: `#move=…`.

export const SITE = 'https://aprendoso.web.app';
export const OLD_SITE = 'https://xuezhongwen-app.web.app';
const FROM = [OLD_SITE, 'https://xuezhongwen-app.firebaseapp.com'];
const DONE = 'xuezhongwen-moved'; // the old addresses that have been here, separated by spaces

type SavedUser = { uid: string; isAnonymous?: boolean };
type Move = { v: 1; keys: Record<string, string>; user: { key: string; value: SavedUser } | null };

const ME = 'xuezhongwen-pk-me', ACCOUNT = 'xuezhongwen-account';
/** Belong to the sign-in, so they only come along with it. */
const WITH_USER = [ME, ACCOUNT, 'xuezhongwen-pk-rooms', 'xuezhongwen-party'];
/** Belong to the device. */
const DEVICE = ['xuezhongwen-kid', 'xuezhongwen-past', 'xuezhongwen-blocked', 'xuezhongwen-party-name', 'xuezhongwen-pk-wins'];

// Read when the app loads, before the router can change the address.
const web = Platform.OS === 'web' && typeof window !== 'undefined';
const hash = web ? window.location.hash : '';
export const moving = hash.startsWith('#move=');

async function unpack(text: string): Promise<Move> {
  const bytes = Uint8Array.from(atob(text.slice(1).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const raw = text[0] === 'z' ? new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')) : bytes;
  const move: Move = JSON.parse(await new Response(raw).text());
  if (move?.v !== 1 || typeof move.keys !== 'object') throw new Error('move');
  return move;
}

/** Who is signed in at this address already. Does not create Firebase's database when there is none. */
const userHere = () => new Promise<SavedUser | null>((done) => {
  const open = indexedDB.open('firebaseLocalStorageDb');
  open.onupgradeneeded = () => open.transaction?.abort();
  open.onerror = () => done(null);
  open.onsuccess = () => {
    const db = open.result;
    const end = (u: SavedUser | null) => { db.close(); done(u); };
    try {
      const all = db.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll();
      all.onerror = () => end(null);
      all.onsuccess = () => end(all.result.find((x) => String(x.fbase_key).startsWith('firebase:authUser:'))?.value ?? null);
    } catch { end(null); }
  };
});

async function receive() {
  const from = FROM.find((x) => document.referrer.startsWith(`${x}/`));
  const done = (localStorage.getItem(DONE) ?? '').split(' ');
  const here = localStorage.getItem(KEY);
  const blank = !here || !hasProgress(readState(here));
  // Only the old address may hand over a sign-in: anyone can write a link. Some browsers hide where a visitor comes from;
  // then only the progress is taken, and only when there is none here.
  if (from ? done.includes(from) : !blank || done.length > 1) return;
  const { keys, user } = await unpack(hash.slice('#move='.length));

  const mine = await userHere();
  const keepMine = !!mine && (!mine.isAnonymous || !!localStorage.getItem(ME));
  const takeUser = !!from && !!user && !keepMine;
  const otherAccount = !!mine && !mine.isAnonymous && !!user && !user.value.isAnonymous && mine.uid !== user.value.uid;

  const old = keys[KEY];
  if (old && !otherAccount) {
    const theirs = readState(old); // throws when it is damaged, before anything is written
    if (blank) localStorage.setItem(KEY, old);
    else {
      const phone = readState(here!);
      localStorage.setItem(KEY, JSON.stringify({ ...mergeState(theirs, phone), lang: phone.lang, learn: phone.learn, alarm: phone.alarm }));
    }
  }
  if (from) for (const k of DEVICE) if (keys[k] != null && localStorage.getItem(k) == null) localStorage.setItem(k, keys[k]);
  if (takeUser) {
    for (const k of WITH_USER) if (keys[k] != null) localStorage.setItem(k, keys[k]); else localStorage.removeItem(k);
    // Firebase looks here too, and moves it to its own database.
    if (mine) await dropUser();
    localStorage.setItem(user.key, JSON.stringify(user.value));
  }
  localStorage.setItem(DONE, [...done, from ?? 'unknown'].join(' ').trim());
}

/** Removes a guest sign-in that nothing depends on, so that Firebase finds the one from the old address. */
const dropUser = () => new Promise<void>((done) => {
  const open = indexedDB.open('firebaseLocalStorageDb');
  open.onerror = () => done();
  open.onsuccess = () => {
    const db = open.result;
    const tx = db.transaction('firebaseLocalStorage', 'readwrite');
    tx.objectStore('firebaseLocalStorage').clear();
    tx.oncomplete = tx.onerror = () => { db.close(); done(); };
  };
});

/** Takes in what the old address sent, then opens the page again without it. Runs before anything reads the saved progress. */
let work: Promise<void> | undefined;
export const finishMove = () => (work ??= receive().catch(() => {}).then(() => {
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  window.location.reload();
}));

/** For learners who come here without passing the old address: true until it has been asked. */
export const canFetchOld = () => web && window.location.origin === SITE && !localStorage.getItem(DONE);
export const fetchOld = () => window.location.assign(`${OLD_SITE}/`);
