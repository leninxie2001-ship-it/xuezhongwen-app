import { Stack } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Exam } from '../components/Exam';
import { ReviewEnd } from '../components/ReviewEnd';
import { dueGrams, gramAsk } from '../lib/grams';
import { useStore } from '../lib/store';
import { S } from '../lib/theme';
import { goBack } from '../lib/back';

const ROUND = 10;

/** Today's grammar, one question about each point. A missed one stays due today. */
export default function ReviewGrammar() {
  const { s, lang, t, addXP, missed, known } = useStore();
  const [run, setRun] = useState(0);
  const asks = useMemo(() => dueGrams(s.cards, s.learn).slice(0, ROUND).map((p) => gramAsk(p, lang, t)), [run]);
  const gain = useRef(0);
  const [end, setEnd] = useState<number | null>(asks.length ? null : 0);

  return (
    <SafeAreaView style={S.screen}>
      <Stack.Screen options={{ gestureEnabled: end != null }} />
      {end != null ? <ReviewEnd ok={end} all={asks.length} gain={gain.current} left={dueGrams(s.cards, s.learn).length} onMore={() => { gain.current = 0; setEnd(null); setRun(run + 1); }} />
        : <Exam key={run} c={s.learn} asks={asks} onQuit={() => goBack('/review')} onDone={setEnd}
            onAnswer={(a, good) => { if (good) gain.current += addXP(5); (good ? known : missed)(a.gram!); }} />}
    </SafeAreaView>
  );
}
