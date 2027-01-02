import { useAudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Course, Word } from '../lib/data';
import { canHear, canJudge, hear, Result, warmUp } from '../lib/hear/engine';
import { plain } from '../lib/hear/spanish';
import { useMic } from '../lib/hear/useMic';
import { assess, PronResult, scoringEnabled } from '../lib/pron';
import { hush, meaning, say } from '../lib/quiz';
import { SPEAK } from '../lib/speakText';
import { useStore } from '../lib/store';
import { C, S } from '../lib/theme';
import { useWide } from '../lib/wide';

const LOOK = {
  ok: { color: C.jade, sign: '✓' }, tone: { color: '#9a5b00', sign: '~' }, sound: { color: C.bad, sign: '✗' }, none: { color: C.bad, sign: '–' },
};

/**
 * Listen, say it, see what was right. text: what has to be said; pinyin: its reading, when the word list has it.
 * onGood is called once for a text, the first time everything is right.
 * blind: the learner has to find the words; the text is not shown.
 */
export function SayIt({ c, text, pinyin, sub, size = 56, blind, onGood, onResult, onTry }: { c: Course; text: string; pinyin?: string; sub?: string; size?: number; blind?: boolean; onGood?: () => void; /** Something was heard and checked. */ onResult?: () => void; /** Something was recorded, checked or not. */ onTry?: () => void }) {
  const { lang, t } = useStore();
  const x = SPEAK[lang];
  const judge = canJudge(c, text, pinyin);
  const [state, setState] = useState<'idle' | 'load' | 'wait'>('idle');
  const [res, setRes] = useState<Result | null>(null);
  const [azure, setAzure] = useState<PronResult | null>(null);
  const [mine, setMine] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const player = useAudioPlayer(null);
  const good = useRef(false), turn = useRef(0), loaded = useRef(false);
  const mic = useMic(() => { stop(); });

  const reset = () => { setRes(null); setAzure(null); setErr(''); };
  // Another text: what is still running for the last one does not count any more.
  useEffect(() => { good.current = false; reset(); setMine(null); setState('idle'); return () => { turn.current++; mic.cancel(); }; }, [c, text]);

  const start = async () => {
    hush();
    try { player.pause(); } catch { /* nothing is loaded */ }
    reset();
    if (judge) warmUp(c).then(() => { loaded.current = true; }, () => {});
    try { await mic.start(); } catch (e) { setErr(/^(NotAllowed|NotFound|Security)Error$/.test((e as Error)?.name) ? x.mic : t.spErr); }
  };
  const stop = async () => {
    const my = ++turn.current, here = () => my === turn.current;
    let got = false;
    try {
      setState(judge && !loaded.current ? 'load' : 'wait');
      const take = await mic.stop();
      if (!take || !here()) return;
      setMine(take.uri);
      onTry?.();
      got = true;
      const win = () => { if (!good.current) { good.current = true; onGood?.(); } };
      if (judge && take.pcm) {
        await warmUp(c);
        loaded.current = true;
        if (!here()) return;
        setState('wait');
        const r = await hear(c, take.pcm, text, pinyin);
        if (!here()) return;
        setRes(r);
        if (!r.quiet) onResult?.();
        if (!r.quiet && r.chars.every((k) => k.mark === 'ok')) win();
      } else if (!canHear(c) && scoringEnabled) {
        const r = await assess(take.uri, text, c);
        if (!here()) return;
        setAzure(r);
        if (r.overall >= 80) win();
      }
    } catch { if (here()) setErr(got && judge ? x.fail : t.spErr); } finally { if (here()) setState('idle'); }
  };

  const right = res && !res.quiet ? res.chars.filter((k) => k.mark === 'ok').length : 0;
  const all = !!res && !res.quiet && right === res.chars.length;
  let n = 0; // the next entry of the result
  return (
    <View style={{ alignSelf: 'stretch', alignItems: 'center' }}>
      {!blind && <View style={st.chars} accessibilityLabel={text}>
        {res && !res.quiet ? (c === 'zh' ? [...text] : text.split(/\s+/)).map((ch, k) => {
          // A Chinese character, or a word with its punctuation; of more than one entry the first that was not right counts.
          const size1 = c === 'zh' ? +/\p{Script=Han}/u.test(ch) : plain(ch) ? plain(ch).split(' ').length : 0;
          const part = res.chars.slice(n, n += size1), r = part.find((z) => z.mark !== 'ok') ?? part[0], l = r && LOOK[r.mark];
          return <View key={k} style={[{ alignItems: 'center' }, c !== 'zh' && { marginHorizontal: 4 }]}><Text style={[st.text, { fontSize: size, color: l?.color ?? C.ink }]}>{ch}</Text>{l && <Text testID={`mark-${r.mark}`} style={{ color: l.color, fontWeight: '800', fontSize: 15 }}>{l.sign}</Text>}</View>;
        }) : azure ? azure.chars.map((k, i) => <Text key={i} style={[st.text, { fontSize: size, color: k.score >= 80 ? C.jade : k.score >= 60 ? '#9a5b00' : C.bad }, c !== 'zh' && { marginHorizontal: 5 }]}>{k.ch}</Text>)
          : <Text style={[st.text, { fontSize: size }]}>{text}</Text>}
      </View>}
      {!!sub && <Text style={[S.sub, { textAlign: 'center', marginBottom: 10 }]}>{sub}</Text>}
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
        {!blind && <Pressable style={st.spk} accessibilityRole="button" disabled={mic.on} onPress={() => say(text, c)}><Text style={st.spkT}>🔊 {t.listen}</Text></Pressable>}
        {mine && <Pressable style={st.spk} accessibilityRole="button" disabled={mic.on} onPress={() => { hush(); player.replace({ uri: mine }); player.play(); }}><Text style={st.spkT}>▶ {t.spMine}</Text></Pressable>}
      </View>

      <Pressable testID="mic" accessibilityRole="button" disabled={state !== 'idle'} onPress={mic.on ? stop : start} style={[st.mic, mic.on && { backgroundColor: C.bad, borderBottomColor: '#7d1a14' }, state !== 'idle' && { opacity: 0.75 }]}>
        {state !== 'idle' && <ActivityIndicator color="#fff" />}
        <Text style={st.micT}>{mic.on ? x.stop : state === 'load' ? x.load(c === 'es' ? 25 : 10) : state === 'wait' ? x.wait : `🎤 ${res || azure || mine ? x.again : x.tap}`}</Text>
      </Pressable>

      <View accessibilityLiveRegion="polite" style={{ alignSelf: 'stretch' }}>
        {res && (
          <View testID="verdict" style={[st.box, all && { backgroundColor: C.jadebg }]}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: all ? C.jade : C.ink }}>{res.quiet ? x.quiet : all ? x.great : right * 2 >= res.chars.length ? `${x.close} · ${right}/${res.chars.length}` : x.no}</Text>
            {res.chars.map((k, i) => k.mark !== 'ok' && <Text key={i} style={st.why}>{k.mark === 'none' ? x.none(k.ch, k.want) : x[k.mark](k.ch, k.heard, k.want)}</Text>)}
          </View>
        )}
        {azure && <View style={[st.box, azure.overall >= 80 && { backgroundColor: C.jadebg }]}><Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>{t.spOverall} {azure.overall}</Text><Text style={st.why}>{t.spAccuracy} {azure.accuracy} · {t.spFluency} {azure.fluency} · {t.spComplete} {azure.completeness}</Text></View>}
        {!!err && <View style={st.box}><Text style={{ color: C.bad, fontSize: 15, lineHeight: 21 }}>{err}</Text></View>}
        {(judge || (!scoringEnabled || canHear(c))) && <Text style={st.small}>{judge ? `${x.safe}${res ? ` ${x.guess}` : ''}` : x.compare}</Text>}
      </View>
    </View>
  );
}

/** The same for one word, over a lesson. */
export function SaySheet({ w, onClose, onGood }: { w: Word; onClose: () => void; onGood?: () => void }) {
  const { lang } = useStore();
  const { wide } = useWide();
  const x = SPEAK[lang];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={st.shade}>
        <View style={[st.sheet, wide && { margin: 'auto', width: 440, borderRadius: 24 }]} testID="say">
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>{x.title}</Text>
              <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="×"><Text style={{ fontSize: 30, color: C.mute }}>×</Text></Pressable>
            </View>
            <SayIt c={w.c} text={w.h} pinyin={w.c === 'zh' ? w.p : undefined} sub={`${w.p} · ${meaning(w, lang)}`} size={w.h.length > 4 ? 40 : 64} onGood={onGood} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  chars: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginBottom: 6 },
  text: { fontWeight: '900', color: C.ink, textAlign: 'center' },
  spk: { borderWidth: 2, borderColor: C.line, borderRadius: 12, minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  spkT: { fontWeight: '700', color: C.ink },
  mic: { alignSelf: 'stretch', minHeight: 72, borderRadius: 36, backgroundColor: C.red, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, borderBottomWidth: 5, borderBottomColor: C.redd },
  micT: { color: '#fff', fontSize: 17, fontWeight: '800', textAlign: 'center', flexShrink: 1 },
  box: { backgroundColor: C.soft, borderRadius: 14, padding: 14, marginTop: 14, gap: 4 },
  why: { color: C.ink, fontSize: 16, lineHeight: 23 },
  small: { color: C.mute, fontSize: 13, lineHeight: 19, marginTop: 12, textAlign: 'center' },
  shade: { flex: 1, backgroundColor: 'rgba(43,23,10,.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '92%' },
});
