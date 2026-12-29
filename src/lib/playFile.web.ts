import type { PlayEvents } from './playFile';

// Plays one recording at a time in a browser. Always the same element: Safari on iPhone lets it play without a tap once a tap has started it.

let el: HTMLAudioElement | undefined;

export function stopFile() {
  if (!el) return;
  el.onplaying = el.onended = el.onerror = null;
  el.pause();
}

export function playFile(base: string, name: string, on: PlayEvents) {
  stopFile();
  const a = (el ??= new Audio());
  const url = `${base}/${name}`;
  a.onplaying = on.onStart;
  a.onended = on.onEnd;
  a.onerror = on.onFail;
  a.src = url;
  // Stopping it, or playing the next one, also rejects this promise.
  a.play().catch((e) => { if (e?.name !== 'AbortError' && a.onerror === on.onFail) on.onFail(); });
}
