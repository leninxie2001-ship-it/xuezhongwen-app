import * as Speech from 'expo-speech';
import { MOCKS } from './mockData';

// Mock exams with the parts of the official structure (汉考国际, 新版HSK考试结构与样题示例, December 2025).
// All questions were written for this app: see content/mock/.

export type Line = { s: string; p: string; who?: 'm' | 'f' };
export type MockOpt = { s?: string; p?: string; pic?: string };
export type Part = 'L1' | 'L2' | 'L3' | 'L4' | 'R1' | 'R2' | 'R3' | 'R4' | 'W1' | 'W2';
/**
 * q = question after the text, ok = index of the right answer, word = word to review after a mistake, m and why = [en, es].
 * shape = the word of a W1 question by characters, the unfinished one as 亻? (left and right) or 艹/? (top and bottom).
 */
export type MockQ = { part: string; lines: Line[]; q?: Line; shape?: string[]; opts: MockOpt[]; ok: number; word: string; m: string[]; why: string[] };
/** Index of the picked answer, or the character that was written (W2). */
export type Answer = number | string | null;
/** Listening, reading and writing. */
export type Section = 'L' | 'R' | 'W';

// Minutes per section in the official structure.
const MINUTES: Record<number, Partial<Record<Section, number>>> = { 1: { L: 12, R: 20 }, 2: { L: 17, R: 25, W: 10 } };

export const mockOf = (lv: number): MockQ[] | undefined => MOCKS[lv];
export const mockId = (lv: number) => `mock-hsk-${lv}`;
export const sectionOf = (q: MockQ) => q.part[0] as Section;
export const isListening = (q: MockQ) => sectionOf(q) === 'L';
export const sectionsOf = (lv: number) => (Object.entries(MINUTES[lv]) as [Section, number][]).map(([k, min]) => ({ k, min, n: MOCKS[lv].filter((q) => sectionOf(q) === k).length }));
export const minutesOf = (lv: number) => sectionsOf(lv).reduce((a, x) => a + x.min, 0);
/** 100 points per section and a target of 60%. */
export const maxOf = (lv: number) => sectionsOf(lv).length * 100;
export const passOf = (lv: number) => maxOf(lv) * 0.6;
export const isRight = (q: MockQ, a: Answer) => (q.part === 'W2' ? a === q.opts[q.ok].s : a === q.ok);

/** Every question of a section counts the same. */
export function score(lv: number, ans: Answer[]) {
  const parts = sectionsOf(lv).map(({ k, n }) => ({ k, pts: Math.round((MOCKS[lv].filter((q, i) => sectionOf(q) === k && isRight(q, ans[i])).length / n) * 100) }));
  return { parts, total: parts.reduce((a, x) => a + x.pts, 0) };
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
  entry: 'Mock exam', entryS: (n: number, m: number) => `${n} questions · about ${m} min`, best: (n: number, max: number) => `Best ${n}/${max}`,
  title: (l: string) => `${l} mock exam`,
  intro: 'It has the same parts as the new exam. There are no hints, and you see the answers at the end.',
  sect: { L: 'Listening', R: 'Reading', W: 'Writing' } as Record<Section, string>,
  sectS: (k: Section, n: number, m: number) => (k === 'L' ? `${n} questions, about ${m} minutes. Each recording plays twice.` : `${n} questions, ${m} minutes. The clock starts when you open this part.`),
  note: (pass: number, max: number) => `Each part counts 100 points, and the target is ${pass} of ${max}. This is a practice score, not an official result.`,
  own: 'The questions were written for this app. They are not from a real exam paper.',
  start: 'Start', startS: { L: '', R: 'Start reading', W: 'Start writing' } as Record<Section, string>, half: 'This part is finished', left: (n: number) => (n === 1 ? '1 question has no answer.' : `${n} questions have no answer.`),
  go1: 'Go to the first one', next: 'Next', back: 'Back', endS: 'Finish this part', end: 'Finish and see score', quit: 'Leave',
  quitQ: 'Leave the exam? Your answers will be lost.', stay: 'Keep going',
  write: 'Write the character', noKeys: 'No Chinese keyboard? Pick it here', play: 'Listen again', playing: 'Playing…', up: 'Time is up',
  pass: 'You reached the target!', fail: (n: number) => `Not at ${n} yet. Look at your mistakes below and try again.`,
  saved: (n: number) => (n === 1 ? '1 word was added to Review.' : `${n} words were added to Review.`), xp: (n: number) => `+${n} XP`,
  answers: 'Answers', wrongOnly: 'Mistakes', all: 'All', none: 'No mistakes. Great work!', yours: 'Your answer', noAns: 'no answer', right: 'Right answer', again: 'Try again', home: 'Back to path',
  parts: {
    L1: 'Listen and pick the picture.', L2: 'Listen and pick the right reply.', L3: 'Listen to the conversation and pick the picture.', L4: 'Listen and answer the question.',
    R1: 'Read and pick the picture.', R2: 'Pick the reply that fits.', R3: 'Pick the word that fits the blank.', R4: 'Read and answer the question.',
    W1: 'Pick the piece that completes the character.', W2: 'Write the character for the pinyin in brackets.',
  } as Record<Part, string>,
};
const es: typeof en = {
  entry: 'Examen de práctica', entryS: (n, m) => `${n} preguntas · unos ${m} min`, best: (n, max) => `Mejor ${n}/${max}`,
  title: (l) => `Examen de práctica ${l}`,
  intro: 'Tiene las mismas partes que el examen nuevo. No hay pistas, y las respuestas se ven al final.',
  sect: { L: 'Audio', R: 'Lectura', W: 'Escritura' },
  sectS: (k, n, m) => (k === 'L' ? `${n} preguntas, unos ${m} minutos. Cada audio suena dos veces.` : `${n} preguntas, ${m} minutos. El tiempo empieza al abrir esta parte.`),
  note: (pass, max) => `Cada parte vale 100 puntos, y la meta es ${pass} de ${max}. Es un puntaje de práctica, no un resultado oficial.`,
  own: 'Las preguntas se escribieron para esta app. No vienen de un examen real.',
  start: 'Empezar', startS: { L: '', R: 'Empezar la lectura', W: 'Empezar la escritura' }, half: 'Terminaste esta parte', left: (n) => (n === 1 ? 'Falta responder 1 pregunta.' : `Falta responder ${n} preguntas.`),
  go1: 'Ir a la primera', next: 'Siguiente', back: 'Atrás', endS: 'Terminar esta parte', end: 'Terminar y ver puntaje', quit: 'Salir',
  quitQ: '¿Salir del examen? Se perderán tus respuestas.', stay: 'Seguir',
  write: 'Escribe el carácter', noKeys: '¿Sin teclado chino? Elígelo aquí', play: 'Escuchar otra vez', playing: 'Sonando…', up: 'Se acabó el tiempo',
  pass: '¡Llegaste a la meta!', fail: (n) => `Todavía no llegas a ${n}. Mira tus errores abajo e inténtalo otra vez.`,
  saved: (n) => (n === 1 ? 'Se agregó 1 palabra a Repaso.' : `Se agregaron ${n} palabras a Repaso.`), xp: (n) => `+${n} XP`,
  answers: 'Respuestas', wrongOnly: 'Errores', all: 'Todas', none: 'Sin errores. ¡Excelente!', yours: 'Tu respuesta', noAns: 'sin responder', right: 'Respuesta correcta', again: 'Repetir', home: 'Volver al camino',
  parts: {
    L1: 'Escucha y elige la imagen.', L2: 'Escucha y elige la respuesta adecuada.', L3: 'Escucha la conversación y elige la imagen.', L4: 'Escucha y responde la pregunta.',
    R1: 'Lee y elige la imagen.', R2: 'Elige la respuesta que corresponde.', R3: 'Elige la palabra que completa la frase.', R4: 'Lee y responde la pregunta.',
    W1: 'Elige la pieza que completa el carácter.', W2: 'Escribe el carácter que corresponde al pinyin entre paréntesis.',
  },
};
export const MOCK_TEXT = { en, es };
