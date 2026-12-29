"""Text to the sounds that Kokoro reads. Chinese follows the pinyin of the app instead of guessing."""
import re
import unicodedata

MAX = 180  # sounds in one go: Kokoro hurries through longer texts
LETTERS = {'H': 'ˈAʧ', 'S': 'ˈɛs', 'K': 'kˈA', 'C': 'sˈi', 'A': 'ˈA', 'B': 'bˈi'}
HAN = '\u4e00-\u9fff〇'


def plain(s):
    """Pinyin without tones: lü3 and lǚ are both lü."""
    s = ''.join(ch for ch in unicodedata.normalize('NFD', s) if ch not in '\u0300\u0301\u0304\u030c')
    return unicodedata.normalize('NFC', s)


def tone3(syl):
    marks = {'\u0304': '1', '\u0301': '2', '\u030c': '3', '\u0300': '4'}
    t = next((marks[ch] for ch in unicodedata.normalize('NFD', syl) if ch in marks), '5')
    return plain(syl) + t


class Chinese:
    def __init__(self, lines):
        import cn2an
        import jieba
        import pypinyin
        from misaki.zh import ZHG2P
        jieba.setLogLevel(60)
        self.cn2an, self.jieba, self.py, self.g2p = cn2an, jieba, pypinyin, ZHG2P
        self.words, self.bad = {}, []
        # The readings of the course's own words, everywhere they appear.
        for x in lines:
            if x['c'] == 'zh' and 'p' in x and re.fullmatch(f'[{HAN}]+', x['s']):
                r = self.align(x['s'], x['p'])
                if r is None:
                    self.bad.append((x['s'], x['p']))
                elif len(x['s']) > 1:
                    self.words.setdefault(x['s'], r)
                    jieba.add_word(x['s'])

    def align(self, han, pinyin):
        """Splits pinyin over characters: 区别 + qūbié = [qu1, bie2]. None when it does not fit."""
        p = unicodedata.normalize('NFC', re.sub(r'[^\w]', '', pinyin).lower())
        bare = [plain(ch) for ch in p]
        # One character of p can only be one letter in plain form.
        flat = ''.join(bare)
        if len(flat) != len(p):
            return None

        def go(i, at):
            if i == len(han):
                return [] if at == len(p) else None
            opts = {plain(y) for y in self.py.pinyin(han[i], style=self.py.Style.TONE, heteronym=True)[0]}
            opts = {o.replace('v', 'ü') for o in opts}
            if han[i] == '儿':
                opts.add('r')
            for o in sorted(opts, key=len, reverse=True):
                if flat.startswith(o, at):
                    rest = go(i + 1, at + len(o))
                    if rest is not None:
                        return [tone3(p[at:at + len(o)])] + rest
            return None
        return go(0, 0)

    def syllables(self, han, word=None):
        out = []
        for w in self.jieba.lcut(han):
            r = self.words.get(w)
            if r is None and word and w == word[0]:
                r = self.align(*word)
            if r is None:
                r = self.py.lazy_pinyin(w, style=self.py.Style.TONE3, neutral_tone_with_five=True, v_to_u=True)
            out.append((w, list(r)))
        # 不 and 一 before another syllable; not in numbers and dates.
        flat = [(i, j) for i, (_, r) in enumerate(out) for j in range(len(r))]
        chars = [out[i][0][j] if len(out[i][0]) == len(out[i][1]) else '' for i, j in flat]
        for k, (i, j) in enumerate(flat[:-1]):
            nxt = out[flat[k + 1][0]][1][flat[k + 1][1]]
            if out[i][0] in self.words and len(out[i][0]) > j + 1:
                continue  # the app shows it already
            if chars[k] == '不' and nxt[-1] == '4':
                out[i][1][j] = 'bu2'
            if chars[k] == '一' and out[i][1][j] == 'yi1' and out[i][0][-1:] != '十' and (k == 0 or chars[k - 1] not in '十第百千万〇零二三四五六七八九初周') and chars[k + 1] not in '月号日二三四五六七八九〇零一':
                out[i][1][j] = 'yi2' if nxt[-1] == '4' or chars[k + 1] == '个' else 'yi4'
        return out

    def ipa(self, syl):
        syl = syl.replace('v', 'ü')
        if re.fullmatch(r'r\d', syl):
            return 'ɻ'
        try:
            return self.g2p.py2ipa(syl)
        except Exception:
            return ''.join(self.g2p.retone(p) for p in __import__('misaki.transcription', fromlist=['x']).pinyin_to_ipa(self.py.contrib.tone_convert.to_tone(syl))[0])

    def __call__(self, x):
        s = re.sub(r'\d+(?=年|届)', lambda m: ''.join('零一二三四五六七八九'[int(d)] for d in m[0]), x['s'])
        s = self.cn2an.transform(s, 'an2cn') if re.search(r'\d', s) else s
        s = self.g2p.map_punctuation(s.replace('"', '”'))
        whole = self.align(''.join(re.findall(f'[{HAN}]', s)), re.sub(r'[^\w]', '', x['p'])) if 'p' in x and not re.search('[A-Za-z]', s) else None
        out, used = '', 0
        for seg in re.findall(f'[{HAN}]+|[A-Za-z]+|[^{HAN}A-Za-z]+', s):
            if re.match(f'[{HAN}]', seg):
                parts = []
                for w, r in self.syllables(seg, x.get('w')):
                    if whole:
                        r = whole[used:used + len(w)]
                    used += len(w)
                    parts.append(''.join(self.ipa(y) for y in r))
                out += ' '.join(parts)
            elif re.match('[A-Za-z]', seg):
                out += ' ' + ' '.join(LETTERS.get(ch.upper(), '') for ch in seg) + ' '
            else:
                out += seg
        return re.sub(' +', ' ', out.replace(chr(815), '')).strip()


class Spanish:
    def __init__(self):
        from misaki.espeak import EspeakG2P
        self.g2p = EspeakG2P(language='es')

    def __call__(self, x):
        r = self.g2p(x['s'])
        return r[0] if isinstance(r, tuple) else r


class English:
    """British, like the phonetics in the app."""
    def __init__(self):
        from misaki import en, espeak
        self.g2p = en.G2P(trf=False, british=True, fallback=espeak.EspeakFallback(british=True), unk='')

    def __call__(self, x):
        return self.g2p(x['s'].replace('%', ' percent'))[0]


def pieces(x, to_ps):
    """[(sounds, pause after them in seconds)]: long texts by sentence."""
    out = []
    for para in x['s'].split('\n'):
        sents = [y for y in re.findall(r'.+?(?:[。！？；!?]+[”"»]?|\.(?=\s|$)[”"»]?|$)\s*', para) if y.strip()] if len(para) > 40 else [para]
        run = ''
        for y in sents:
            ps = to_ps({**x, 's': y.strip()} if len(sents) == 1 and '\n' not in x['s'] else {k: v for k, v in {**x, 's': y.strip()}.items() if k != 'p'})
            if run and len(run) + len(ps) > MAX:
                out.append([run, 0.35])
                run = ''
            run = f'{run} {ps}'.strip()
        out.append([run, 0.7])
    return [(p, t) for p, t in out if p]
