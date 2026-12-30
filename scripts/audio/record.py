"""Records the app's texts with Kokoro and checks the recordings.

  python record.py lines.jsonl OUT record        makes OUT/audio/<id>.mp3 for lines that have none yet
  python record.py lines.jsonl OUT check         listens to them with Whisper, writes OUT/scores.jsonl
  python record.py lines.jsonl OUT retry         records the doubtful ones in other ways and keeps the best
  python record.py lines.jsonl OUT report        prints how many are still doubtful, writes OUT/doubtful.tsv

Every step can be stopped and started again. --limit N takes N lines spread over the list, --course zh only one course.
Needs Python 3.12 and: kokoro==0.9.4 misaki[en,zh]==0.9.4 soundfile praat-parselmouth (torch with CUDA if there is a GPU).
"""
import argparse
import difflib
import json
import re
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
import phonemes as P

RATE = 24000
VOICE = {'zh': {'f': 'zf_xiaoxiao', 'm': 'zm_yunxi'}, 'es': {'f': 'ef_dora', 'm': 'em_alex'}, 'en': {'f': 'bf_emma', 'm': 'bm_george'}}
CODE = {'zh': 'z', 'es': 'e', 'en': 'b'}
SPEED = 1.0  # of the model: when it reads slowly itself, single words get extra sounds (seep -> "a zip")
PACE = 0.85  # of the recording: the sound is stretched to this afterwards, the pitch stays
DEVICE = 'cuda' if torch.cuda.is_available() else 'cpu'
# Other ways to read a text that did not come out well: (speed, added at the end)
WAYS = [(1.0, '.'), (0.95, ''), (0.9, '.'), (1.1, '.'), (1.0, '!'), (0.85, '')]

ap = argparse.ArgumentParser()
ap.add_argument('lines')
ap.add_argument('out')
ap.add_argument('step', choices=['record', 'check', 'retry', 'report'])
ap.add_argument('--limit', type=int)
ap.add_argument('--course')
a = ap.parse_args()
OUT = Path(a.out)
ALL = [json.loads(l) for l in open(a.lines, encoding='utf-8')]
LINES = [x for x in ALL if not a.course or x['c'] == a.course]
if a.limit:
    LINES = LINES[::max(1, len(LINES) // a.limit)][:a.limit]
SCORES = OUT / 'scores.jsonl'
path = lambda x: OUT / 'audio' / f"{x['id']}.mp3"

_ps = {}


def to_ps(c):
    if c not in _ps:
        _ps[c] = P.Chinese(ALL) if c == 'zh' else P.Spanish() if c == 'es' else P.English()
    return _ps[c]


class Studio:
    def __init__(self):
        from kokoro import KModel, KPipeline
        self.model = KModel(repo_id='hexgrad/Kokoro-82M').to(DEVICE).eval()
        self.pipe = {c: KPipeline(k, repo_id='hexgrad/Kokoro-82M', model=False) for c, k in CODE.items() if any(x['c'] == c for x in LINES)}

    def read(self, x, speed=SPEED, end=''):
        voice = self.pipe[x['c']].load_voice(VOICE[x['c']][x['v']])
        out = []
        for ps, pause in P.pieces(x, to_ps(x['c'])):
            if end and ps[-1] not in '.!?…”"':
                ps += end
            ps = ps[:510]
            with torch.no_grad():
                y = self.model(ps, voice[len(ps) - 1], speed).numpy()
            out += [trim(stretch(y, speed / PACE)), np.zeros(int(pause * RATE), 'float32')]
        y = np.concatenate(out[:-1])
        y = y * min(0.1 / (np.sqrt(np.mean(y[np.abs(y) > 0.01] ** 2)) + 1e-6), 0.97 / (np.abs(y).max() + 1e-6))  # same loudness everywhere
        return np.concatenate([np.zeros(int(0.05 * RATE)), y, np.zeros(int(0.12 * RATE))]).astype('float32')


def stretch(y, k):
    """k times as long, with the same pitch."""
    import parselmouth
    from parselmouth.praat import call
    if abs(k - 1) < 0.01 or len(y) < RATE // 10:
        return y
    return call(parselmouth.Sound(y.astype('float64'), RATE), 'Lengthen (overlap-add)', 75, 600, k).values[0].astype('float32')


def trim(y):
    """Without the silence around it, but with the soft start and end of the sound."""
    n = 240
    e = np.sqrt(np.convolve(y ** 2, np.ones(n) / n, 'same'))
    on = np.where(e > max(0.004, e.max() * 0.02))[0]
    if not len(on):
        return y
    y = y[max(0, on[0] - 480):on[-1] + 1200].copy()
    k = min(len(y) // 4, 480)
    y[:k // 2] *= np.linspace(0, 1, k // 2)
    y[-k:] *= np.linspace(1, 0, k)
    return y


def save(x, y):
    path(x).parent.mkdir(parents=True, exist_ok=True)
    tmp = path(x).with_suffix('.part')
    sf.write(tmp, y, RATE, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=0.6)
    tmp.replace(path(x))


# ---- checking ----

class Ear:
    def __init__(self):
        from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor
        name = 'openai/whisper-large-v3-turbo'
        self.proc = AutoProcessor.from_pretrained(name)
        self.model = AutoModelForSpeechSeq2Seq.from_pretrained(name, torch_dtype=torch.float16 if DEVICE == 'cuda' else torch.float32).to(DEVICE).eval()

    def hear(self, ys, c):
        import torchaudio.functional as F
        ys = [F.resample(torch.from_numpy(y), RATE, 16000).numpy() for y in ys]
        f = self.proc(ys, sampling_rate=16000, return_tensors='pt').input_features.to(DEVICE, self.model.dtype)
        with torch.no_grad():
            ids = self.model.generate(f, language={'zh': 'chinese', 'es': 'spanish', 'en': 'english'}[c], task='transcribe', max_new_tokens=200)
        return [t.strip() for t in self.proc.batch_decode(ids, skip_special_tokens=True)]


def sounds(x, s):
    """The sounds of a text without marks and tones, to compare what was heard with what was meant."""
    y = {**x, 's': s} if s == x['s'] else {'c': x['c'], 'v': x['v'], 's': s}
    ps = ' '.join(p for p, _ in P.pieces(y, to_ps(x['c']))) if s.strip() else ''
    return re.sub(r'[^\w]|[ˈˌː]', '', ps)


def tones(y, n):
    """Pitch of one syllable at 5 places, in semitones around its mean."""
    import parselmouth
    f = parselmouth.Sound(y.astype('float64'), RATE).to_pitch(0.01, 75, 500).selected_array['frequency']
    f = f[f > 0]
    if len(f) < 6:
        return None
    st = 12 * np.log2(f)
    st = st[len(st) // 10:]
    return np.array([p.mean() for p in np.array_split(st, 5)]) - st.mean(), 2 ** (st.mean() / 12)


def tone_ok(x, y):
    """Only for single characters of the Chinese course. Generous: it finds a tone that moves the wrong way."""
    t = P.tone3(re.sub(r'[^\w]', '', x['p']))[-1]
    r = tones(y, 1)
    if r is None or t == '5':
        return True
    p = r[0]
    move = p[4] - p[0]
    low = p[1:4].min()
    return {'1': abs(move) < 3.5, '2': p[4] - p.min() > 1.5 and move > -1, '3': low < p[0] - 1 or low < p[4] - 1, '4': move < -2.5}[t]


def rate(x, y, heard):
    want, got = sounds(x, x['s']), sounds(x, heard)
    score = difflib.SequenceMatcher(None, want, got, autojunk=False).ratio()
    row = {'id': x['id'], 'score': round(score, 3), 'heard': heard, 'sec': round(len(y) / RATE, 2)}
    if x['c'] == 'zh' and len(x['s']) == 1 and 'p' in x:
        row['tone'] = bool(tone_ok(x, y))
    return row


good = lambda r: r['score'] >= (0.8 if len(r['heard']) > 12 else 0.75) and r.get('tone', True)
value = lambda r: r['score'] + (0 if r.get('tone', True) else -0.5)


def scores():
    return {r['id']: r for r in map(json.loads, open(SCORES, encoding='utf-8'))} if SCORES.exists() else {}


def add(rows):
    with open(SCORES, 'a', encoding='utf-8') as f:
        f.writelines(json.dumps(r, ensure_ascii=False) + '\n' for r in rows)


def show(n, total):
    if n % 500 < 1 or n == total:
        print(n, '/', total, flush=True)


if a.step == 'record':
    todo = [x for x in LINES if not path(x).exists()]
    print('to record:', len(todo), 'on', DEVICE)
    studio, failed, jobs = Studio(), [], []
    with ThreadPoolExecutor(4) as pool:
        for i, x in enumerate(todo, 1):
            try:
                jobs.append((x, pool.submit(save, x, studio.read(x))))
            except Exception as e:
                failed.append(x['id'])
                print('failed:', x['id'], x['s'][:40], repr(e))
            show(i, len(todo))
    for x, job in jobs:  # errors while writing the file
        if job.exception():
            failed.append(x['id'])
            print('not saved:', x['id'], x['s'][:40], repr(job.exception()))
    print('failed:', len(failed))

elif a.step == 'check':
    done, ear = scores(), Ear()
    todo = [x for x in LINES if x['id'] not in done and path(x).exists()]
    for c in CODE:
        mine = sorted((x for x in todo if x['c'] == c), key=lambda x: len(x['s']))
        size = 24
        for i in range(0, len(mine), size):
            part = mine[i:i + size]
            ys = [sf.read(path(x), dtype='float32')[0] for x in part]
            heard = ear.hear([y[:RATE * 29] for y in ys], c)
            # Whisper hears 30 seconds at a time: of a longer text only the start is compared.
            rows = []
            for x, y, h in zip(part, ys, heard):
                cut = {**x, 's': x['s'][:int(len(x['s']) * 29 * RATE / len(y))]} if len(y) > 29 * RATE else x
                rows.append(rate(cut, y, h))
            add(rows)
            if i % (size * 20) == 0:
                print(c, i, '/', len(mine), flush=True)

elif a.step == 'retry':
    done = scores()
    todo = [x for x in LINES if x['id'] in done and not good(done[x['id']]) and not done[x['id']].get('tried') and done[x['id']]['sec'] < 29]
    print('doubtful:', len(todo))
    studio, ear = Studio(), Ear()
    for c in CODE:
        mine = [x for x in todo if x['c'] == c]
        for i in range(0, len(mine), 4):
            part = mine[i:i + 4]
            takes = [(x, studio.read(x, *w)) for x in part for w in WAYS]
            heard = ear.hear([y for _, y in takes], c)
            best = {x['id']: (value(done[x['id']]), done[x['id']], None) for x in part}
            for (x, y), h in zip(takes, heard):
                r = rate(x, y, h)
                if value(r) > best[x['id']][0] + 0.01:
                    best[x['id']] = (value(r), r, y)
            for x in part:
                _, r, y = best[x['id']]
                if y is not None:
                    save(x, y)
                add([{**r, 'tried': True}])
            show(i, len(mine))

else:
    done, by, count = scores(), defaultdict(list), Counter()
    for x in LINES:
        r = done.get(x['id'])
        count[x['c'], 'no recording' if not path(x).exists() else 'not checked' if not r else 'good' if good(r) else 'doubtful'] += 1
        if r and not good(r):
            by[x['c']].append((value(r), x, r))
    for k, n in sorted(count.items()):
        print(*k, n)
    with open(OUT / 'doubtful.tsv', 'w', encoding='utf-8') as f:
        for c in by:
            for v, x, r in sorted(by[c], key=lambda t: t[0]):
                f.write('\t'.join([x['id'], str(r['score']), 'tone' if not r.get('tone', True) else '', x['s'].replace('\n', ' ')[:60], x.get('p', ''), r['heard'][:60]]) + '\n')
    files = [path(x) for x in LINES if path(x).exists()]
    print('files:', len(files), 'MB:', round(sum(f.stat().st_size for f in files) / 1e6))
