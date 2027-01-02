import { useEffect, useRef, useState } from 'react';
import type { Mic, Take } from './useMic';

// Records in a browser. Stops by itself when the learner has finished speaking.

const MAX = 15000, WAIT = 7000, PAUSE = 1100; // ms: longest recording, waiting for the first word, silence after the last one
type Live = { rec: MediaRecorder; stream: MediaStream; ctx: AudioContext; timer: ReturnType<typeof setInterval>; take: Promise<Take> };

/** 16 kHz mono, which the model wants. */
async function samples(blob: Blob, ctx: AudioContext) {
  const sound = await ctx.decodeAudioData(await blob.arrayBuffer());
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(sound.duration * 16000)), 16000);
  const src = off.createBufferSource();
  src.buffer = sound;
  src.connect(off.destination);
  src.start();
  return (await off.startRendering()).getChannelData(0);
}

export function useMic(onEnd: () => void): Mic {
  const [on, setOn] = useState(false);
  const live = useRef<Live | null>(null), end = useRef(onEnd), asked = useRef(0), url = useRef(''), kept = useRef<string[]>([]);
  end.current = onEnd;

  const close = (l: Live) => { clearInterval(l.timer); l.stream.getTracks().forEach((x) => x.stop()); };
  const cancel = () => {
    asked.current++;
    const l = live.current;
    live.current = null;
    if (!l) return;
    l.take.catch(() => {});
    if (l.rec.state !== 'inactive') l.rec.stop(); else l.ctx.close();
    close(l);
    setOn(false);
  };
  useEffect(() => () => { cancel(); if (url.current) URL.revokeObjectURL(url.current); kept.current.forEach((u) => URL.revokeObjectURL(u)); }, []);

  return {
    on, cancel,
    start: async (long) => {
      cancel();
      const my = asked.current;
      // Safari only lets it run when it is made during the tap, before the question about the microphone.
      const ctx = new AudioContext();
      ctx.resume().catch(() => {});
      let stream: MediaStream;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { ctx.close(); throw e; }
      if (my !== asked.current) { stream.getTracks().forEach((x) => x.stop()); ctx.close(); return false; }
      const rec = new MediaRecorder(stream), parts: Blob[] = [], from = Date.now();
      rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      const take = new Promise<Take>((ok, no) => {
        rec.onerror = () => no(new Error('recording'));
        rec.onstop = async () => {
          try {
            const blob = new Blob(parts, { type: rec.mimeType });
            if (long) {
              const uri = URL.createObjectURL(blob);
              kept.current.push(uri);
              // Only short recordings are checked.
              ok({ uri, pcm: Date.now() - from < MAX + 2000 ? await samples(blob, ctx).catch(() => undefined) : undefined });
              return;
            }
            const pcm = await samples(blob, ctx);
            if (url.current) URL.revokeObjectURL(url.current);
            url.current = URL.createObjectURL(blob);
            ok({ uri: url.current, pcm });
          } catch (e) { no(e); } finally { ctx.close().catch(() => {}); }
        };
      });
      take.catch(() => {});
      const ear = ctx.createAnalyser(), wave = new Float32Array(1024);
      ear.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(ear);
      let floor = 0.02, spoke = 0, last = 0;
      const timer = setInterval(() => {
        if (long) return;
        ear.getFloatTimeDomainData(wave);
        const loud = Math.sqrt(wave.reduce((n, v) => n + v * v, 0) / wave.length), now = Date.now();
        floor = Math.min(0.02, loud < floor ? loud : floor * 1.02 + 1e-5); // the room without a voice
        if (loud > Math.max(0.01, floor * 3)) { spoke++; last = now; }
        if (now - from > MAX || (spoke > 2 ? now - last > PAUSE : now - from > WAIT)) { clearInterval(timer); end.current(); }
      }, 50);
      rec.start();
      live.current = { rec, stream, ctx, timer, take };
      setOn(true);
      return true;
    },
    stop: async () => {
      const l = live.current;
      if (!l) return null;
      live.current = null;
      setOn(false);
      if (l.rec.state !== 'inactive') l.rec.stop();
      close(l);
      return l.take;
    },
  };
}
