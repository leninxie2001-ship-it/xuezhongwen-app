import { Stack } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Quiz } from '../components/Quiz';
import { ReviewEnd } from '../components/ReviewEnd';
import { dueWords } from '../lib/due';
import { makeItems, reviewTypes } from '../lib/quiz';
import { stepOf } from '../lib/srs';
import { useStore } from '../lib/store';
import { S } from '../lib/theme';
import { goBack } from '../lib/back';

const ROUND = 20;

/** Today's words, in rounds. A missed word comes again at the end of the round and is due tomorrow. */
export default function ReviewQuiz() {
  const { s, lang, addXP, missed, known } = useStore();
  const [run, setRun] = useState(0);
  const items = useMemo(() => makeItems(dueWords(s.cards, s.learn).slice(0, ROUND), (w) => reviewTypes(w.c, stepOf(s.cards[w.key] ?? 0) >= 3), lang), [run]);
  const bad = useRef(new Set<string>());
  const gain = useRef(0);
  const [done, setDone] = useState(!items.length);
  const again = () => { bad.current.clear(); gain.current = 0; setDone(false); setRun(run + 1); };

  return (
    <SafeAreaView style={S.screen}>
      <Stack.Screen options={{ gestureEnabled: done }} />
      {done ? <ReviewEnd ok={items.length - bad.current.size} all={items.length} gain={gain.current} left={dueWords(s.cards, s.learn).length} onMore={again} /> : (
        <Quiz key={run} kept items={items} onQuit={() => goBack('/review')} onDone={() => setDone(true)}
          onAnswer={(it, good) => {
            if (good) { gain.current += addXP(5); known(it.w.key); return false; }
            bad.current.add(it.w.key);
            missed(it.w.key);
            return true;
          }} />
      )}
    </SafeAreaView>
  );
}
