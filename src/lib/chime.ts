import { AudioPlayer, createAudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { useStore } from './store';

// Short piano sounds for answers. Each has a player of its own, so they never stop the voice that reads a word (lib/playFile.ts).

const RIGHT = [
  require('../../assets/sounds/right1.mp3'), require('../../assets/sounds/right2.mp3'), require('../../assets/sounds/right3.mp3'), require('../../assets/sounds/right4.mp3'),
  require('../../assets/sounds/right5.mp3'), require('../../assets/sounds/right6.mp3'), require('../../assets/sounds/right7.mp3'), require('../../assets/sounds/right8.mp3'),
  require('../../assets/sounds/right9.mp3'), require('../../assets/sounds/right10.mp3'), require('../../assets/sounds/right11.mp3'), require('../../assets/sounds/right12.mp3'),
  require('../../assets/sounds/right13.mp3'), require('../../assets/sounds/right14.mp3'), require('../../assets/sounds/right15.mp3'), require('../../assets/sounds/right16.mp3'),
];
const MISS = require('../../assets/sounds/miss.mp3');
const END = require('../../assets/sounds/end.mp3');

const players = new Map<number, AudioPlayer>();
function load(src: number) {
  let p = players.get(src);
  // The voice may still be speaking when a sound ends, so the sound must not close the audio session.
  if (!p) { p = createAudioPlayer(src, { keepAudioSessionActive: true }); players.set(src, p); }
  return p;
}
const rightSound = (n: number) => RIGHT[Math.min(n, RIGHT.length) - 1];

function play(src: number, volume: number) {
  try {
    const p = load(src);
    p.volume = volume;
    if (p.currentTime > 0) p.seekTo(0).catch(() => {});
    p.play();
  } catch { /* an answer counts without its sound too */ }
}

/** The sound of a lesson passed, unless sounds are off. */
export function useEndChime() {
  const { s } = useStore();
  return () => { if (!s.quiet) play(END, 0.7); };
}

/** Counts right answers in a row and plays their sounds. talking: a word is read aloud at the same time. */
export function useRow() {
  const { s } = useStore();
  const [row, setRow] = useState(0);
  const now = useRef(0);
  // Ready before the answer comes, so that the sound is on time.
  useEffect(() => {
    if (s.quiet) return;
    try { load(rightSound(row + 1)); load(MISS); } catch { /* see play */ }
  }, [row, s.quiet]);
  const answer = (good: boolean, talking = false) => {
    now.current = good ? now.current + 1 : 0;
    setRow(now.current);
    if (!s.quiet) play(good ? rightSound(now.current) : MISS, talking ? 0.3 : 0.7);
  };
  return { row, answer };
}
