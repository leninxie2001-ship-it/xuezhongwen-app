"""Cuts the recordings of native speakers for single characters and short words to the form the app uses.

  python human.py audio-cmn.zip human.tsv FILES      writes FILES/<id>.mp3 over the computer voice

audio-cmn.zip: https://codeload.github.com/hugolpz/audio-cmn/zip/refs/heads/master (CC BY-SA 4.0, credits in public/licenses.txt).
human.tsv: id, file in the zip, text. hsk/ is Yue Tan (words and characters), syllabs/ is Chen Wang (every syllable), used where
Yue Tan did not read the character or may have read it another way than the app teaches it. Needs numpy and soundfile.
"""
import io
import sys
import zipfile
from pathlib import Path

import numpy as np
import soundfile as sf


def trim(y, r):
    e = np.sqrt(np.convolve(y ** 2, np.ones(r // 100) / (r // 100), 'same'))
    on = np.where(e > max(0.004, e.max() * 0.03))[0]
    y = y[max(0, on[0] - r // 50):on[-1] + r // 20].copy()
    k = r // 50
    y[:k // 2] *= np.linspace(0, 1, k // 2)
    y[-k:] *= np.linspace(1, 0, k)
    return y


z, out, n = zipfile.ZipFile(sys.argv[1]), Path(sys.argv[3]), 0
for line in open(sys.argv[2], encoding='utf-8'):
    name, source, _ = line.rstrip('\n').split('\t')
    y, r = sf.read(io.BytesIO(z.read(f'audio-cmn-master/64k/{source}')), dtype='float32')
    y = trim(y if y.ndim == 1 else y.mean(1), r)
    y = y * min(0.1 / np.sqrt(np.mean(y[np.abs(y) > 0.01] ** 2)), 0.97 / np.abs(y).max())
    f = out / f'{name}.mp3'
    f.parent.mkdir(parents=True, exist_ok=True)
    sf.write(f, np.concatenate([np.zeros(r // 20), y, np.zeros(r // 8)]).astype('float32'), r, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=0.5)
    n += 1
print(n, 'recordings')
