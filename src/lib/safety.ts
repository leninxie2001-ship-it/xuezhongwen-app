import AsyncStorage from '@react-native-async-storage/async-storage';
import { push, ref, serverTimestamp, set } from 'firebase/database';
import { useSyncExternalStore } from 'react';
import type { Party } from './party';
import { connect, guarded, signIn } from './room';

// Names, clues and guesses are written by players, so the app filters them and lets people report and block.

/** Privacy policy and rules, from public/privacy.html. Change this if the page lives somewhere else. */
export const PRIVACY_URL = 'https://aprendoso.web.app/privacy.html';
export const CONSENT_URL = 'https://aprendoso.web.app/consent.html'; // the form a parent signs
export const LICENSES_URL = PRIVACY_URL.replace('privacy.html', 'licenses.txt');

const HIDDEN = '•••';
// Whole words in English and Spanish, so that ordinary words that contain them are left alone.
const LATIN = /(^|[^\p{L}])(fuck\p{L}*|motherf\p{L}*|shit|shitty|bullshit|bitch\p{L}*|cunts?|dicks?|cocks?|pussy|asshole\p{L}*|whores?|sluts?|nigg\p{L}*|fagg?ots?|rapist|nazis?|hitler|porno?|putas?|putos?|mierda|coño|cabr[oó]n\p{L}*|pendej\p{L}*|verga|chinga\p{L}*|maric[oó]n\p{L}*|culer[oa]s?|violador)(?!\p{L})/giu;
const HAN = /傻[逼比屄]|操你|草泥马|肏|他妈的|婊子|妓女|鸡巴|强奸|去死|纳粹|色情|王八蛋/g; // not 他妈 or 妈的: 他妈妈, 妈妈的
/** Hides offensive words. */
export const mask = (s: string) => s.replace(LATIN, `$1${HIDDEN}`).replace(HAN, HIDDEN);

// ---- a few words about me, which strangers see before a game ----

export const SIGN_MAX = 30;
export const cleanSign = (s: string) => [...s.replace(/\s+/g, ' ').trim()].slice(0, SIGN_MAX).join('');
// Phone numbers, links and accounts elsewhere: nobody should be drawn into a private chat from here.
const CONTACT = /(\p{Nd}[\s.\-_]*){6}|@|:\/\/|www\.|\.(com|net|org|es|ec|cn|me|io|app|link)(?!\p{L})|微信|薇信|[vw]x|we ?chat|whats ?app|wasap|telegram|insta(gram)?(?!\p{L})|tik ?tok|抖音|小红书|qq|snapchat|facebook|discord/iu;
export const hasContact = (s: string) => CONTACT.test(s.normalize('NFKC'));
/** What another player wrote, or the ready sentence behind #n in the language of this phone. Checked again here: it may come from a changed app. */
export function readSign(s: unknown, ready: string[]) {
  if (typeof s !== 'string') return '';
  const n = /^#(\d)$/.exec(s);
  if (n) return ready[Number(n[1])] ?? '';
  return hasContact(s) ? '' : mask(cleanSign(s));
}

// ---- blocked players, kept on this phone ----

const KEY = 'xuezhongwen-blocked';
let blocked: ReadonlySet<string> = new Set();
const subs = new Set<() => void>();
const publish = (next: ReadonlySet<string>) => { blocked = next; subs.forEach((f) => f()); };
AsyncStorage.getItem(KEY).then((v) => { if (v) publish(new Set([...blocked, ...JSON.parse(v)])); }).catch(() => {});

export function block(uid: string) {
  publish(new Set([...blocked, uid]));
  AsyncStorage.setItem(KEY, JSON.stringify([...blocked])).catch(() => {});
}
export const useBlocked = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => blocked, () => blocked);

/** What this phone shows of a room: offensive words hidden, and nothing written by blocked players. */
export function safeParty(p: Party, hide: ReadonlySet<string>): Party {
  const text = (uid: string, s: string) => (hide.has(uid) ? HIDDEN : mask(s));
  const deep = <T extends string | true>(all: Record<string, Record<number, Record<string, T>>> | undefined) => all &&
    Object.fromEntries(Object.entries(all).map(([n, rounds]) => [n, Object.fromEntries(Object.entries(rounds).map(([r, by]) =>
      [r, Object.fromEntries(Object.entries(by).map(([u, v]) => [u, typeof v === 'string' ? text(u, v) : v]))]))])) as typeof all;
  return {
    ...p, clues: deep(p.clues), tries: deep(p.tries),
    players: Object.fromEntries(Object.entries(p.players).map(([u, x]) => [u, { ...x, name: text(u, x.name), sign: hide.has(u) ? undefined : x.sign }])),
  };
}

/** Goes to `reports` in the database, which only the owner of the app can read, in the Firebase console. */
export const report = (about: string, name: string, text = '') => guarded((async () => {
  const { uid } = await signIn();
  await set(push(ref(connect().db, 'reports')), { by: uid, about, name: name.slice(0, 24), text: text.slice(0, 500), at: serverTimestamp() });
})()).then(() => true, () => false);
