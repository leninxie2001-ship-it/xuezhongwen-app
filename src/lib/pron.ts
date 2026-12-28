// Pronunciation scoring with Azure AI Speech (pronunciation assessment).
// The Azure key never ships in the app: a small server (see /server) trades it for a
// 10-minute token. Set EXPO_PUBLIC_SPEECH_TOKEN_URL to that server's URL.
import { fetch } from 'expo/fetch';
import { File } from 'expo-file-system';
import { Course, LOCALE } from './data';

const TOKEN_URL = process.env.EXPO_PUBLIC_SPEECH_TOKEN_URL ?? '';
export const scoringEnabled = TOKEN_URL.length > 0;

/** ch: one character in Chinese, one word in English and Spanish. */
export type CharScore = { ch: string; score: number; error: string };
export type PronResult = { overall: number; accuracy: number; fluency: number; completeness: number; heard: string; chars: CharScore[] };

let cached: { token: string; region: string; at: number } | null = null;

async function getToken() {
  if (cached && Date.now() - cached.at < 9 * 60 * 1000) return cached;
  const r = await fetch(TOKEN_URL, { method: 'POST' });
  if (!r.ok) throw new Error(`token ${r.status}`);
  const j = (await r.json()) as { token: string; region: string };
  cached = { ...j, at: Date.now() };
  return cached;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function base64(bytes: Uint8Array) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const [a, b = 0, c = 0] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    const n = (a << 16) | (b << 8) | c;
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    out += i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? B64[n & 63] : '=';
  }
  return out;
}

/** Scores a 16 kHz mono 16-bit WAV recording against the reference text, in the language of the course. */
export async function assess(wavUri: string, reference: string, course: Course): Promise<PronResult> {
  const { token, region } = await getToken();
  const params = JSON.stringify({ ReferenceText: reference, GradingSystem: 'HundredMark', Granularity: 'Word', Dimension: 'Comprehensive', EnableMiscue: 'True' });
  const audio = new Uint8Array(await new File(wavUri).arrayBuffer());
  const url = `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${LOCALE[course]}&format=detailed`;
  const r = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
      Accept: 'application/json',
      'Pronunciation-Assessment': base64(new TextEncoder().encode(params)),
    },
    body: audio,
  });
  if (!r.ok) throw new Error(`assess ${r.status}`);
  const j = (await r.json()) as any;
  const best = j?.NBest?.[0];
  if (!best) throw new Error(j?.RecognitionStatus ?? 'no result');
  const pa = best.PronunciationAssessment ?? best;
  const chars: CharScore[] = [];
  for (const w of best.Words ?? []) {
    const wpa = w.PronunciationAssessment ?? w;
    // zh-CN words can be several characters; give each character the word's score.
    for (const ch of course === 'zh' ? Array.from(String(w.Word)) : [String(w.Word)]) chars.push({ ch, score: Math.round(wpa.AccuracyScore ?? 0), error: wpa.ErrorType ?? 'None' });
  }
  return {
    overall: Math.round(pa.PronScore ?? 0), accuracy: Math.round(pa.AccuracyScore ?? 0),
    fluency: Math.round(pa.FluencyScore ?? 0), completeness: Math.round(pa.CompletenessScore ?? 0),
    heard: best.Display ?? '', chars,
  };
}
