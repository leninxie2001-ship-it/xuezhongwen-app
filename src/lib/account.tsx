import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AuthCredential, createUserWithEmailAndPassword, EmailAuthProvider, GoogleAuthProvider, linkWithCredential, linkWithPopup, onIdTokenChanged,
  reauthenticateWithCredential, reauthenticateWithPopup, sendEmailVerification, sendPasswordResetEmail, signInWithCredential,
  signInWithPopup, signOut, updateCurrentUser, updateProfile, User,
} from 'firebase/auth';
import { get, onValue, ref, remove, serverTimestamp, set as write } from 'firebase/database';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { cleanName } from './duel';
import { useFriends } from './friends';
import { connect, guarded, openAuth, pkConfigured, sideAuth } from './room';
import { mask } from './safety';
import { blankState, mergeState, packState, progressMark, unpackState, useStore } from './store';

// Accounts with Google or an email, and the progress they keep online:
//   progress/{uid} = { v: packState(), rev: 1, 2, 3…, at }
// Without an account everything works as before and stays on this phone.

// Children under KID_AGE: a parent creates the account with their own email and agrees. `kids/{uid}` then keeps the child
// away from other people (friends, PK, game rooms) until an admin has the signed form and sets `ok`. The rules enforce it.

/** From this age people in Ecuador may agree themselves (data protection law, article 21). Other countries: 13 or more. */
export const KID_AGE = 15;
const KID_KEY = 'xuezhongwen-kid'; // the answer to the age question, for this phone: '1' or '0'
export type Age = 'loading' | 'unknown' | 'kid' | 'adult';
type Kid = { parent: string; ok?: boolean };

// Accounts used on this device, newest first. Signing in again is quicker, and the age question is not asked again.
const PAST_KEY = 'xuezhongwen-past';
const PAST_MAX = 4;
export type Past = { uid: string; email: string; name: string; google: boolean; kid: boolean };

/** name: what the learner wants to be called. Only friends see a name, and only after joining on the Friends tab. */
export type Login = { uid: string; name: string; email: string; verified: boolean; password: boolean };
export type AccountError = 'wrong' | 'used' | 'email' | 'short' | 'many' | 'popup' | 'off' | 'closed' | 'offline';
type Result = Promise<AccountError | null>; // null = it worked

export const PASSWORD_MIN = 8;
const META = 'xuezhongwen-account';
const SAVE_WAIT = 1500;
/** What this phone last had in common with the account. */
type Meta = { owner: string; rev: number; mark: string };
type Cloud = { v: string; rev: number };

const ERRORS: Record<string, AccountError> = {
  'invalid-credential': 'wrong', 'wrong-password': 'wrong', 'user-not-found': 'wrong', 'user-mismatch': 'wrong', 'user-disabled': 'wrong',
  'email-already-in-use': 'used', 'invalid-email': 'email', 'missing-email': 'email', 'weak-password': 'short', 'password-does-not-meet-requirements': 'short',
  'too-many-requests': 'many', 'popup-blocked': 'popup', 'popup-closed-by-user': 'closed', 'cancelled-popup-request': 'closed',
  'operation-not-allowed': 'off', 'configuration-not-found': 'off', 'unauthorized-domain': 'off',
};
const codeOf = (e: unknown) => String((e as { code?: string })?.code ?? '').replace('auth/', '');
const errorOf = (e: unknown): AccountError => ERRORS[codeOf(e)] ?? 'offline';

type Ctx = {
  /** null = a guest */
  login: Login | null;
  /** The name to show: the one friends see, or the one from signing up. */
  called: string;
  /** False until we know whether someone is signed in. */
  ready: boolean;
  busy: boolean; saved: boolean;
  age: Age;
  /** What the parent signed up for, once they agreed. */
  kid: Kid | null;
  /** May meet other people: friends, PK, game rooms. */
  social: boolean;
  /** Runs the app: may approve children, open every lesson and wear everything. */
  admin: boolean;
  setKid: (kid: boolean) => void;
  /** Accounts used on this device before. */
  past: Past[];
  forget: (uid: string) => void;
  /** A parent agrees for the account that is signed in. */
  agree: (parent: string) => Result;
  /** parent: the name of the parent who signs up for a child. */
  signUp: (email: string, password: string, name: string, parent?: string) => Result;
  rename: (name: string) => Result;
  logIn: (email: string, password: string) => Result;
  /** email: go straight to this Google account. */
  google: (email?: string) => Result;
  forgot: (email: string) => Result;
  verify: () => Result;
  logOut: () => Result;
  /** Deletes the account, or the online data of a guest. */
  erase: (password: string) => Result;
};
const C = createContext<Ctx | null>(null);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const { s, lang, set, ready: stored } = useStore();
  const { me, saveName, deleteOnline, goAway, moveTo } = useFriends();
  const [user, setUser] = useState<Login | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const now = useRef(s);
  now.current = s;
  const sync = useRef<{ changed: () => void; flush: () => Promise<void>; stop: () => void } | null>(null);
  const uid = user?.uid;

  const refresh = (u: User | null) => {
    setUser(u && !u.isAnonymous
      ? { uid: u.uid, name: mask(cleanName(u.displayName ?? '')), email: u.email ?? '', verified: u.emailVerified, password: u.providerData.some((p) => p.providerId === 'password') } : null);
    setReady(true);
  };
  useEffect(() => (pkConfigured ? onIdTokenChanged(openAuth().auth, refresh) : undefined), []);

  // ---- children ----

  const [answer, setAnswer] = useState<boolean | null | undefined>(undefined); // undefined = still loading
  const [kid, setKidInfo] = useState<Kid | null | undefined>(undefined);
  const [admin, setAdmin] = useState(false);
  useEffect(() => { AsyncStorage.getItem(KID_KEY).then((v) => setAnswer(v == null ? null : v === '1'), () => setAnswer(null)); }, []);
  useEffect(() => {
    setKidInfo(undefined); setAdmin(false);
    if (!uid) return;
    const { db } = connect();
    const offs = [
      onValue(ref(db, `admins/${uid}`), (v) => setAdmin(v.exists()), () => setAdmin(false)),
      onValue(ref(db, `kids/${uid}`), (v) => setKidInfo(v.val()), () => setKidInfo(null)),
    ];
    return () => offs.forEach((off) => off());
  }, [uid]);
  const age: Age = answer === undefined || !ready || (uid && kid === undefined) ? 'loading' : (uid && kid) || answer ? 'kid' : answer === null ? 'unknown' : 'adult';
  const social = !pkConfigured || age === 'adult' || (!!uid && kid?.ok === true);

  const [past, setPast] = useState<Past[] | null>(null); // null = still loading
  useEffect(() => { AsyncStorage.getItem(PAST_KEY).then((v) => setPast(v ? JSON.parse(v) : [])).catch(() => setPast([])); }, []);
  const editPast = (f: (old: Past[]) => Past[]) => setPast((old) => {
    const next = f(old ?? []);
    AsyncStorage.setItem(PAST_KEY, JSON.stringify(next)).catch(() => {});
    return next;
  });
  const forget = (id: string) => editPast((old) => old.filter((p) => p.uid !== id));
  const name = me?.name || user?.name || '', loaded = past != null;
  useEffect(() => {
    if (!uid || !loaded) return;
    // The answer of this account from the last time. Someone new on this device is still asked.
    const before = past?.find((p) => p.uid === uid);
    if (age === 'unknown' && before) { setKid(before.kid); return; }
    if (age !== 'kid' && age !== 'adult') return;
    editPast((old) => [{ uid, email: user!.email, name, google: !user!.password, kid: age === 'kid' }, ...old.filter((p) => p.uid !== uid)].slice(0, PAST_MAX));
  }, [uid, loaded, age, name, user?.email, user?.password]);
  const setKid = (yes: boolean) => {
    setAnswer(yes);
    AsyncStorage.setItem(KID_KEY, yes ? '1' : '0').catch(() => {});
    if (yes && !uid && openAuth().auth.currentUser) deleteOnline(); // a guest profile from before the question
  };
  const agree = (parent: string) => {
    const u = openAuth().auth.currentUser;
    if (!u) throw new Error('offline');
    return guarded(write(ref(connect().db, `kids/${u.uid}`), { parent, email: u.email ?? '', at: serverTimestamp() }));
  };

  // ---- progress ----

  useEffect(() => {
    if (!uid || !stored) return;
    const at = ref(connect().db, `progress/${uid}`);
    let on = true, meta: Meta | null = null, sending = '', timer: ReturnType<typeof setTimeout> | undefined;
    let waiting: { cloud: Cloud | null } | null = null; // arrived while I was saving
    let off = () => {};
    const keep = (m: Meta) => { meta = m; AsyncStorage.setItem(META, JSON.stringify(m)).catch(() => {}); };
    const clean = () => !!meta && meta.rev > 0 && meta.mark === progressMark(now.current);

    const save = async (): Promise<boolean> => {
      clearTimeout(timer);
      if (!on || !meta || sending) return false;
      if (clean()) { setSaved(true); return true; }
      setSaved(false);
      const mark = progressMark(now.current), rev = meta.rev + 1;
      sending = packState(now.current);
      // The rules only accept the next number, so a phone that missed something cannot overwrite it.
      const ok = await write(at, { v: sending, rev, at: serverTimestamp() }).then(() => true, () => false);
      sending = '';
      if (!on) return ok;
      if (ok) keep({ owner: uid, rev, mark });
      const missed = waiting;
      waiting = null;
      if (missed) take(missed.cloud);
      else if (ok) { if (clean()) setSaved(true); else later(); }
      return ok;
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(save, SAVE_WAIT); };

    const take = (cloud: Cloud | null) => {
      if (!on || !meta) return;
      if (sending) { if (cloud?.v !== sending) waiting = { cloud }; return; }
      if (!cloud && meta.rev > 0) { // the account was deleted on another phone
        on = false;
        AsyncStorage.removeItem(META).catch(() => {});
        signOut(openAuth().auth).catch(() => {});
        return;
      }
      if (cloud && cloud.rev !== meta.rev) {
        const theirs = unpackState(cloud.v, now.current);
        const next = clean() ? theirs : mergeState(theirs, now.current);
        now.current = next;
        set(() => next);
        keep({ owner: uid, rev: cloud.rev, mark: progressMark(theirs) });
      }
      save();
    };

    (async () => {
      const old: Meta | null = JSON.parse((await AsyncStorage.getItem(META).catch(() => null)) ?? 'null');
      if (!on) return;
      if (old && old.owner !== uid) { now.current = blankState(now.current); set(() => now.current); } // someone else's progress
      meta = old?.owner === uid ? old : { owner: uid, rev: 0, mark: '' };
      off = onValue(at, (v) => take(v.val()), () => {});
    })();
    const sub = AppState.addEventListener('change', (st) => { if (st !== 'active') save(); });
    sync.current = {
      changed: () => { if (meta && !clean()) { setSaved(false); later(); } },
      flush: async () => { while (on && !clean()) { await save(); if (!clean()) await new Promise((r) => setTimeout(r, 200)); } },
      stop: () => { on = false; clearTimeout(timer); off(); },
    };
    return () => { sync.current?.stop(); sync.current = null; sub.remove(); setSaved(false); };
  }, [uid, stored]);
  useEffect(() => { sync.current?.changed(); }, [s]);

  // ---- signing in ----

  const run = async (work: () => Promise<unknown>): Result => {
    setBusy(true);
    try { await work(); return null; } catch (e) { return errorOf(e); } finally {
      refresh(openAuth().auth.currentUser); // linking a guest does not always tell the listeners
      setBusy(false);
    }
  };

  /** Signs in to an account that exists. A guest is only given up once the login is right. */
  const enter = async (credential: AuthCredential) => {
    const { auth } = openAuth();
    if (!auth.currentUser) { await signInWithCredential(auth, credential); return; }
    const side = sideAuth();
    const next = (await signInWithCredential(side, credential)).user;
    if (!(await moveTo(() => updateCurrentUser(auth, next)))) throw new Error('offline');
    await signOut(side);
  };

  const mail = (u: User) => { openAuth().auth.languageCode = lang === 'zh' ? 'zh-CN' : lang; return sendEmailVerification(u); };

  const value: Ctx = {
    login: user, called: me?.name || user?.name || '', ready, busy, saved, age, kid: (uid && kid) || null, social, admin, setKid, past: past ?? [], forget,
    agree: (parent) => run(() => agree(parent)),
    rename: (name) => run(async () => {
      const u = openAuth().auth.currentUser;
      if (!u) return;
      await updateProfile(u, { displayName: mask(name) });
      if (me && me.name !== name) await saveName(name); // friends see the new one too
    }),
    signUp: (email, password, name, parent) => run(async () => {
      const { auth } = openAuth();
      const { user: u } = auth.currentUser // a guest keeps friends and wins
        ? await linkWithCredential(auth.currentUser, EmailAuthProvider.credential(email, password))
        : await createUserWithEmailAndPassword(auth, email, password);
      mail(u).catch(() => {});
      await updateProfile(u, { displayName: mask(name) }).catch(() => {}); // can be typed again on the account page
      if (parent) await agree(parent);
    }),
    logIn: (email, password) => run(() => enter(EmailAuthProvider.credential(email, password))),
    google: (email) => run(async () => {
      const { auth } = openAuth();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters(email ? { login_hint: email } : { prompt: 'select_account' }); // shared computers
      // Nothing may wait before the window opens, or the browser blocks it.
      if (!auth.currentUser) { await signInWithPopup(auth, provider); return; }
      try { await linkWithPopup(auth.currentUser, provider); } catch (e) {
        const credential = ['credential-already-in-use', 'email-already-in-use'].includes(codeOf(e)) && GoogleAuthProvider.credentialFromError(e as never);
        if (!credential) throw e;
        await enter(credential);
      }
    }),
    forgot: (email) => run(() => { openAuth().auth.languageCode = lang === 'zh' ? 'zh-CN' : lang; return sendPasswordResetEmail(openAuth().auth, email); }),
    verify: () => run(async () => {
      const u = openAuth().auth.currentUser;
      if (!u) return;
      await u.reload();
      if (!u.emailVerified) await mail(u);
    }),
    logOut: () => run(async () => {
      await guarded(sync.current?.flush() ?? Promise.resolve()); // never drop progress that is only on this phone
      sync.current?.stop();
      await goAway();
      await signOut(openAuth().auth);
      await Promise.all([AsyncStorage.removeItem(META), AsyncStorage.removeItem(KID_KEY)]);
      setAnswer(null); // the next person answers for themselves
      set(blankState);
    }),
    erase: (password) => run(async () => {
      const u = openAuth().auth.currentUser;
      if (u && !u.isAnonymous) {
        // Google asks for a fresh sign-in before an account can be deleted.
        if (user?.password) await reauthenticateWithCredential(u, EmailAuthProvider.credential(user.email, password));
        else await reauthenticateWithPopup(u, new GoogleAuthProvider());
        sync.current?.stop();
        await guarded(remove(ref(connect().db, `progress/${u.uid}`)));
        if (kid) await guarded(remove(ref(connect().db, `kids/${u.uid}`)));
        await AsyncStorage.removeItem(META);
      }
      if (!(await deleteOnline())) throw new Error('offline');
      if (u) forget(u.uid);
    }),
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useAccount() {
  const c = useContext(C);
  if (!c) throw new Error('useAccount outside AccountProvider');
  return c;
}
