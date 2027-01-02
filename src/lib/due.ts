import { useMemo } from 'react';
import { BY, Course, Word } from './data';
import { dueGrams } from './grams';
import { Mistake, mistakeOf } from './mistakes';
import { Cards, coming, dayNow, dueKeys } from './srs';
import { useStore } from './store';

const isWord = (c: Course) => (k: string) => BY[k]?.c === c;
export const dueWords = (cards: Cards, c: Course): Word[] => dueKeys(cards, isWord(c)).map((k) => BY[k]);
export const dueAsks = (cards: Cards, c: Course): Mistake[] => dueKeys(cards, (k) => !!mistakeOf(k, c)).map((k) => mistakeOf(k, c)!);
export const allAsks = (cards: Cards, c: Course): Mistake[] => Object.keys(cards).flatMap((k) => mistakeOf(k, c) ?? []);
export const comingWords = (cards: Cards, c: Course, days: number) => coming(cards, days, isWord(c));

/** What the open course has for review today. */
export function useDue() {
  const { s: { cards, learn }, texts } = useStore(), day = dayNow();
  return useMemo(() => ({ words: dueWords(cards, learn), asks: dueAsks(cards, learn), grams: dueGrams(cards, learn) }), [cards, learn, day, texts]);
}
