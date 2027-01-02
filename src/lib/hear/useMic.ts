import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from 'expo-audio';
import { useRef, useState } from 'react';

// Records on a phone with the installed app. Browsers use useMic.web.ts.

export type Take = { uri: string; /** 16 kHz mono; only in browsers. */ pcm?: Float32Array };
export type Mic = {
  on: boolean;
  /** False when it was cancelled meanwhile. Throws an error named NotAllowedError without permission. */
  /** long: for answers of some minutes. It only stops when it is told to, and the recordings are kept until the screen closes. */
  start: (long?: boolean) => Promise<boolean>;
  stop: () => Promise<Take | null>;
  cancel: () => void;
};
const OPTS = { sampleRate: 16000, channels: 1, encoding: 'int16' } as const;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** onEnd: the learner has finished speaking. Only browsers notice that; here the learner stops the recording. */
export function useMic(_onEnd: () => void): Mic {
  const { stream } = useAudioStream(OPTS);
  const [on, setOn] = useState(false);
  const live = useRef(false);

  const stop = async () => {
    if (!live.current) return null;
    live.current = false;
    setOn(false);
    try { return { uri: (await stream.stopFileRecordingAsync()).uri }; } finally {
      try { stream.stop(); } catch { /* it has stopped */ }
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    }
  };
  return {
    on, stop, cancel: () => { stop().catch(() => {}); },
    start: async () => {
      if (!(await requestRecordingPermissionsAsync()).granted) throw Object.assign(new Error('microphone'), { name: 'NotAllowedError' });
      try {
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await stream.start();
        // The microphone can take a moment to really start; file recording needs it running.
        for (let k = 0; k < 40 && !stream.isStreaming; k++) await wait(50);
        for (let k = 0; ; k++) {
          try { await stream.startFileRecordingAsync({ format: 'wav' }); break; } catch (e) { if (k === 4) throw e; await wait(150); }
        }
      } catch (e) { try { stream.stop(); } catch { /* it never started */ } throw e; }
      live.current = true;
      setOn(true);
      return true;
    },
  };
}
