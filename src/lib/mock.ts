import * as Speech from 'expo-speech';
import { MOCKS } from './mockData';

// Mock exams with the parts of the official structure (汉考国际, 新版HSK考试结构与样题示例, December 2025).
// All questions were written for this app: see content/mock/.

export type Line = { s: string; p: string; who?: 'm' | 'f' };
export type MockOpt = { s?: string; p?: string; pic?: string };
export type Part = 'L1' | 'L2' | 'L3' | 'L4' | 'R1' | 'R2' | 'R3' | 'R4';
/** q = question after the text, ok = index of the right answer, word = word to review after a mistake, m and why = [en, es]. */
export type MockQ = { part: string; lines: Line[]; q?: Line; opts: MockOpt[]; ok: number; word: string; m: string[]; why: string[] };

export const mockOf = (lv: number): MockQ[] | undefined => MOCKS[lv];
export const mockId = (lv: number) => `mock-hsk-${lv}`;
export const isListening = (q: MockQ) => q.part[0] === 'L';
export const LISTENING_MIN = 12;
export const READING_MIN = 20;
export const MAX = 200;
export const PASS = 120;

/** 100 points for listening and 100 for reading, the same for every question. */
export function score(qs: MockQ[], ans: (number | null)[]) {
  const of = (listening: boolean) => {
    const part = qs.map((q, i) => ({ q, a: ans[i] })).filter((x) => isListening(x.q) === listening);
    return Math.round((part.filter((x) => x.a === x.q.ok).length / part.length) * 100);
  };
  const l = of(true), r = of(false);
  return { l, r, total: l + r };
}

let turn = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
/** Reads a listening question aloud, a man and a woman in different pitch. `onEnd` is not called after `quiet()`. */
export function playMock(q: MockQ, times: number, onEnd: () => void) {
  quiet();
  const my = turn;
  const lines = [...q.lines, ...(q.q ? [{ ...q.q, s: `问：${q.q.s}` }] : [])];
  const from = (i: number, left: number) => {
    if (my !== turn) return;
    if (i === lines.length) {
      if (left > 1) timer = setTimeout(() => from(0, left - 1), 1500); else onEnd();
      return;
    }
    const pitch = { m: 0.8, f: 1.2, n: 1 }[lines[i].who ?? 'n'];
    const next = () => { if (my === turn) timer = setTimeout(() => from(i + 1, left), 400); };
    Speech.speak(lines[i].s, { language: 'zh-CN', rate: 0.8, pitch, onDone: next, onError: () => { if (my === turn) onEnd(); } });
  };
  from(0, times);
}
export function quiet() { turn++; clearTimeout(timer); Speech.stop(); }

const en = {
  entry: 'Mock exam', entryS: (n: number, m: number) => `${n} questions · about ${m} min`, best: (n: number) => `Best ${n}/${MAX}`,
  title: (l: string) => `${l} mock exam`,
  intro: 'It has the same parts as the new exam. There are no hints, and you see the answers at the end.',
  lT: 'Listening', rT: 'Reading', lS: '20 questions, about 12 minutes. Each recording plays twice.', rS: '20 questions, 20 minutes. The clock starts when you open this part.',
  note: `Listening and reading count 100 points each, and the target is ${PASS} of ${MAX}. This is a practice score, not an official result.`,
  own: 'The questions were written for this app. They are not from a real exam paper.',
  start: 'Start', startR: 'Start reading', half: 'Listening is finished', left: (n: number) => (n === 1 ? '1 question has no answer.' : `${n} questions have no answer.`),
  go1: 'Go to the first one', next: 'Next', back: 'Back', end: 'Finish and see score', quit: 'Leave',
  quitQ: 'Leave the exam? Your answers will be lost.', stay: 'Keep going',
  play: 'Listen again', playing: 'Playing…', up: 'Time is up',
  pass: 'You reached the target!', fail: `Not at ${PASS} yet. Look at your mistakes below and try again.`,
  saved: (n: number) => (n === 1 ? '1 word was added to Review.' : `${n} words were added to Review.`), xp: (n: number) => `+${n} XP`,
  answers: 'Answers', wrongOnly: 'Mistakes', all: 'All', none: 'No mistakes. Great work!', yours: 'Your answer', noAns: 'no answer', right: 'Right answer', again: 'Try again', home: 'Back to path',
  parts: {
    L1: 'Listen and pick the picture.', L2: 'Listen and pick the right reply.', L3: 'Listen to the conversation and pick the picture.', L4: 'Listen and answer the question.',
    R1: 'Read and pick the picture.', R2: 'Pick the reply that fits.', R3: 'Pick the word that fits the blank.', R4: 'Read and answer the question.',
  } as Record<Part, string>,
};
const es: typeof en = {
  entry: 'Examen de práctica', entryS: (n, m) => `${n} preguntas · unos ${m} min`, best: (n) => `Mejor ${n}/${MAX}`,
  title: (l) => `Examen de práctica ${l}`,
  intro: 'Tiene las mismas partes que el examen nuevo. No hay pistas, y las respuestas se ven al final.',
  lT: 'Comprensión auditiva', rT: 'Lectura', lS: '20 preguntas, unos 12 minutos. Cada audio suena dos veces.', rS: '20 preguntas, 20 minutos. El tiempo empieza al abrir esta parte.',
  note: `Audio y lectura valen 100 puntos cada uno, y la meta es ${PASS} de ${MAX}. Es un puntaje de práctica, no un resultado oficial.`,
  own: 'Las preguntas se escribieron para esta app. No vienen de un examen real.',
  start: 'Empezar', startR: 'Empezar la lectura', half: 'Terminaste la parte de audio', left: (n) => (n === 1 ? 'Falta responder 1 pregunta.' : `Falta responder ${n} preguntas.`),
  go1: 'Ir a la primera', next: 'Siguiente', back: 'Atrás', end: 'Terminar y ver puntaje', quit: 'Salir',
  quitQ: '¿Salir del examen? Se perderán tus respuestas.', stay: 'Seguir',
  play: 'Escuchar otra vez', playing: 'Sonando…', up: 'Se acabó el tiempo',
  pass: '¡Llegaste a la meta!', fail: `Todavía no llegas a ${PASS}. Mira tus errores abajo e inténtalo otra vez.`,
  saved: (n) => (n === 1 ? 'Se agregó 1 palabra a Repaso.' : `Se agregaron ${n} palabras a Repaso.`), xp: (n) => `+${n} XP`,
  answers: 'Respuestas', wrongOnly: 'Errores', all: 'Todas', none: 'Sin errores. ¡Excelente!', yours: 'Tu respuesta', noAns: 'sin responder', right: 'Respuesta correcta', again: 'Repetir', home: 'Volver al camino',
  parts: {
    L1: 'Escucha y elige la imagen.', L2: 'Escucha y elige la respuesta adecuada.', L3: 'Escucha la conversación y elige la imagen.', L4: 'Escucha y responde la pregunta.',
    R1: 'Lee y elige la imagen.', R2: 'Elige la respuesta que corresponde.', R3: 'Elige la palabra que completa la frase.', R4: 'Lee y responde la pregunta.',
  },
};
export const MOCK_TEXT = { en, es };
