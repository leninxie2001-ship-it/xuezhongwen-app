import * as Speech from 'expo-speech';
import { audioId } from './audioId';
import { Course, LOCALE } from './data';
import { playFile, stopFile } from './playFile';

// Reads a text aloud: our own recording (see scripts/audio/), or the voice of the phone when it cannot be loaded.
// EXPO_PUBLIC_AUDIO_URL is for trying recordings from another place.

const BASE = (process.env.EXPO_PUBLIC_AUDIO_URL || 'https://xuezhongwen-audio.web.app').replace(/\/$/, '');
// Raise it after publishing changed recordings: browsers and phones then forget the ones they kept.
const TAKE = 2;
const WAIT = 4000; // for a recording to start, in ms

export type SayMore = { /** Who speaks in a conversation or exam. */ who?: 'm' | 'f'; onDone?: () => void; onError?: () => void };
let turn = 0;

/** Stops what is being read. Its onDone is not called any more. */
export function hush() { turn++; stopFile(); Speech.stop(); }

export function say(text: string, c: Course, { who, onDone, onError }: SayMore = {}) {
  hush();
  const my = turn;
  const only = (f?: () => void) => () => { if (my === turn) f?.(); };
  const phone = () => Speech.speak(text, { language: LOCALE[c], rate: 0.85, pitch: who ? { m: 0.85, f: 1.15 }[who] : 1, onDone: only(onDone), onError: only(onError ?? onDone) });
  // Only one of the two may speak, also when the recording arrives late.
  let state: 'wait' | 'on' | 'phone' = 'wait';
  const fall = only(() => { if (state === 'phone') return; state = 'phone'; clearTimeout(late); stopFile(); phone(); });
  const late = setTimeout(() => { if (state === 'wait') fall(); }, WAIT);
  playFile(BASE, `${audioId(c, who ?? 'f', text)}.mp3?v=${TAKE}`, {
    onStart: () => { if (state === 'wait') state = 'on'; clearTimeout(late); },
    onEnd: only(() => { if (state !== 'phone') { clearTimeout(late); onDone?.(); } }),
    onFail: fall,
  });
}
