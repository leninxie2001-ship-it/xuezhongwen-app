import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';

// Plays one recording at a time on a phone. Each is downloaded once and kept, so it works without internet later.

export type PlayEvents = { onStart: () => void; onEnd: () => void; onFail: () => void };
let player: AudioPlayer | undefined;
let sub: { remove: () => void } | undefined;
let turn = 0;

export function stopFile() {
  turn++;
  sub?.remove();
  sub = undefined;
  try { player?.pause(); } catch { /* nothing is loaded */ }
}

async function local(base: string, name: string) {
  const [path, take] = name.split('?v=');
  const file = new File(Paths.cache, `voice-${take}`, ...path.split('/'));
  if (file.exists && file.size) return file.uri;
  new Directory(file.parentDirectory).create({ intermediates: true, idempotent: true });
  // Under another name until it is complete.
  const part = new File(file.parentDirectory, `${file.name}.${Math.random().toString(36).slice(2)}`);
  try {
    await File.downloadFileAsync(`${base}/${name}`, part);
    if (!file.exists) part.move(new File(file.uri));
  } finally { if (part.uri !== file.uri && part.exists) part.delete(); }
  return file.uri;
}

export async function playFile(base: string, name: string, on: PlayEvents) {
  stopFile();
  const my = turn;
  try {
    const uri = await local(base, name);
    if (my !== turn) return;
    if (!player) {
      player = createAudioPlayer(null);
      await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      if (my !== turn) return;
    }
    sub = player.addListener('playbackStatusUpdate', (s) => {
      if (my !== turn) return;
      if (s.didJustFinish) { stopFile(); on.onEnd(); } else if (s.playing) on.onStart();
    });
    player.replace({ uri });
    player.play();
  } catch { if (my === turn) on.onFail(); }
}
