// Log mel features as Kaldi makes them, which is what the speech models were trained on:
// 16 kHz, 25 ms windows every 10 ms, 80 bands from 20 to 7,600 Hz, no dither.
const RATE = 16000, SIZE = 400, STEP = 160, FFT = 512, LOW = 20, HIGH = RATE / 2 - 400;
export const BANDS = 80;

const mel = (f: number) => 1127 * Math.log(1 + f / 700);
const WINDOW = Float64Array.from({ length: SIZE }, (_, i) => Math.pow(0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (SIZE - 1)), 0.85));
const FILTERS = Array.from({ length: BANDS }, (_, b) => {
  const lo = mel(LOW), step = (mel(HIGH) - lo) / (BANDS + 1);
  const left = lo + b * step, mid = left + step, right = mid + step;
  const w: [number, number][] = [];
  for (let k = 0; k < FFT / 2; k++) {
    const m = mel((k * RATE) / FFT);
    if (m > left && m < right) w.push([k, m <= mid ? (m - left) / step : (right - m) / step]);
  }
  return w;
});
const COS = Float64Array.from({ length: FFT / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / FFT));
const SIN = Float64Array.from({ length: FFT / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / FFT));

function fft(re: Float64Array, im: Float64Array) {
  for (let i = 1, j = 0; i < FFT; i++) {
    let bit = FFT >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= FFT; len <<= 1) {
    const half = len >> 1, hop = FFT / len;
    for (let i = 0; i < FFT; i += len) for (let k = 0; k < half; k++) {
      const c = COS[k * hop], s = -SIN[k * hop], a = i + k, b = a + half;
      const x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  }
}

/** pcm: 16 kHz mono between -1 and 1. Gives frames × BANDS numbers in one array. */
export function fbank(pcm: Float32Array) {
  const n = Math.floor((pcm.length + STEP / 2) / STEP);
  const out = new Float32Array(n * BANDS), x = new Float64Array(SIZE), re = new Float64Array(FFT), im = new Float64Array(FFT);
  for (let t = 0; t < n; t++) {
    const from = t * STEP + STEP / 2 - SIZE / 2;
    let sum = 0;
    for (let i = 0; i < SIZE; i++) {
      let p = from + i;
      while (p < 0 || p >= pcm.length) p = p < 0 ? -p - 1 : 2 * pcm.length - 1 - p; // mirrored at both ends
      sum += x[i] = pcm[p];
    }
    sum /= SIZE;
    re.fill(0); im.fill(0);
    for (let i = 0; i < SIZE; i++) re[i] = (x[i] - sum - 0.97 * (x[Math.max(0, i - 1)] - sum)) * WINDOW[i];
    fft(re, im);
    for (let b = 0; b < BANDS; b++) {
      let e = 0;
      for (const [k, w] of FILTERS[b]) e += w * (re[k] * re[k] + im[k] * im[k]);
      out[t * BANDS + b] = Math.log(Math.max(e, 1.1920929e-7));
    }
  }
  return out;
}
