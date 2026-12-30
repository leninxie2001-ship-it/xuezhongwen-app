"""Records the Spanish and English texts with Supertonic 3: voice F1, and M1 for the man in conversations and exams.

  python supertonic.py MODEL lines.jsonl OUT [--workers 4] [--only ids.txt]     writes OUT/<id>.mp3

MODEL: the unpacked https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2
Files that exist are kept, so it goes on where it stopped. --only records the ids in a file again, one per line: each take
comes out a little different, so this is for texts that did not come out well.
Needs numpy, soundfile and sherpa-onnx. The model license is OpenRAIL-M: the app has to say that the voice is made by a computer.
"""
import argparse
import json
import os
import time
from multiprocessing import Pool
from pathlib import Path

import numpy as np
import soundfile as sf

VOICE = {'f': 0, 'm': 5}
SPEED, STEPS = 0.9, 12


def load(d):
    global tts
    import sherpa_onnx as so
    p = lambda n: str(Path(d) / n)
    tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=1, supertonic=so.OfflineTtsSupertonicModelConfig(
        duration_predictor=p('duration_predictor.int8.onnx'), text_encoder=p('text_encoder.int8.onnx'),
        vector_estimator=p('vector_estimator.int8.onnx'), vocoder=p('vocoder.int8.onnx'), tts_json=p('tts.json'),
        unicode_indexer=p('unicode_indexer.bin'), voice_style=p('voice.bin')))))


def trim(y, r):
    e = np.sqrt(np.convolve(y ** 2, np.ones(r // 100) / (r // 100), 'same'))
    on = np.where(e > max(0.004, e.max() * 0.03))[0]
    y = y[max(0, on[0] - r // 50):on[-1] + r // 20].copy()
    k = r // 50
    y[:k // 2] *= np.linspace(0, 1, k // 2)
    y[-k:] *= np.linspace(1, 0, k)
    y *= min(0.1 / np.sqrt(np.mean(y[np.abs(y) > 0.01] ** 2)), 0.97 / np.abs(y).max())
    return np.concatenate([np.zeros(r // 20), y, np.zeros(r // 8)])


def record(job):
    x, f = job
    import sherpa_onnx as so
    try:
        parts = []
        for s in filter(None, map(str.strip, x['s'].split('\n'))):
            g = so.GenerationConfig()
            g.sid, g.speed, g.num_steps, g.extra = VOICE[x['v']], SPEED, STEPS, {'lang': x['c']}
            a = tts.generate(s if s[-1] in '.?!»…"' else s + '.', g)
            parts.append(trim(np.array(a.samples, 'float32'), a.sample_rate))
        f.parent.mkdir(parents=True, exist_ok=True)
        tmp = f.with_suffix('.part')
        sf.write(tmp, np.concatenate(parts).astype('float32'), a.sample_rate, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=0.5)
        os.replace(tmp, f)
    except Exception as e:
        return f"{x['id']}\t{e!r}"


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('model'), a.add_argument('lines'), a.add_argument('out')
    a.add_argument('--workers', type=int, default=4), a.add_argument('--only')
    a = a.parse_args()
    only = a.only and set(Path(a.only).read_text().split())
    jobs = [(x, Path(a.out) / f"{x['id']}.mp3") for x in map(json.loads, open(a.lines, encoding='utf-8')) if x['c'] in ('es', 'en')]
    jobs = [j for j in jobs if (j[0]['id'] in only if only else not j[1].exists())]
    t = time.time()
    with Pool(a.workers, load, (a.model,)) as pool:
        for n, bad in enumerate(pool.imap_unordered(record, jobs), 1):
            if bad:
                print(bad, flush=True)
            if n % 200 == 0 or n == len(jobs):
                print(n, 'of', len(jobs), round(time.time() - t), 's', flush=True)
