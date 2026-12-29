import * as Speech from 'expo-speech';
import type { Voice } from './audioId';
import { Course, LOCALE } from './data';
import { MOCKS } from './mockData';

// Mock exams with the parts of the official exams: HSK (汉考国际, 新版HSK考试结构与样题示例, December 2025), DELE, Cambridge English and IELTS.
// All questions were written for this app: see content/mock/.

export type Line = { s: string; p?: string; who?: 'm' | 'f' };
export type MockOpt = { s?: string; p?: string; pic?: string };
/**
 * q = question after the text, ok = index of the right answer (-1 for an open answer), word = word to review after a mistake.
 * m = translation and why = explanation, as [en, es] in the Chinese course and [zh] in the others. pts = points, 1 if left out.
 * shape = the word of a W1 question by characters, the unfinished one as 亻? (left and right) or 艹/? (top and bottom).
 * typed = the accepted answers of a blank to fill by typing.
 * open = an answer in the learner's own words: a word it must have, its shortest length and an example.
 */
export type MockQ = {
  part: string; lines: Line[]; q?: Line; shape?: string[]; opts: MockOpt[]; ok: number; word: string; m?: string[]; why: string[]; pts?: number; typed?: string[];
  open?: { need?: string; min: number; sample: string };
};
/** Listening, reading, writing, translation and speaking. */
export type Section = 'L' | 'R' | 'W' | 'T' | 'S';
/** plays = how often a recording is played. */
export type Exam = { plays: number; sections: { k: string; min: number }[]; qs: MockQ[] };
/** As generated: texts and answers that several questions share are in the pool. */
export type RawExam = Omit<Exam, 'qs'> & { pool?: unknown[]; qs: (Omit<MockQ, 'lines' | 'opts'> & { lines: Line[] | number; opts: MockOpt[] | number })[] };
/** Index of the picked answer, or what was written. */
export type Answer = number | string | null;
/** What learners think of their own open answers, by question: 0, 0.5 or 1. */
export type Rates = Record<number, number>;

const ready: Record<string, Exam> = {};
export function examOf(c: Course, lv: number): Exam | undefined {
  const id = `${c}-${lv}`, raw = MOCKS[id];
  if (!raw) return undefined;
  const from = <T,>(x: T | number) => (typeof x === 'number' ? raw.pool![x] as T : x);
  return (ready[id] ??= { ...raw, qs: raw.qs.map((q) => ({ ...q, lines: from(q.lines), opts: from(q.opts) })) });
}
export const mockId = (c: Course, lv: number) => (c === 'zh' ? `mock-hsk-${lv}` : `mock-${c}-${lv}`);
export const sectionOf = (q: MockQ) => q.part[0] as Section;
export const isListening = (q: MockQ) => sectionOf(q) === 'L';
export const isSpoken = (q: MockQ) => sectionOf(q) === 'S' || q.part === 'T2';
export const sectionsOf = (e: Exam) => e.sections.map(({ k, min }) => ({ k: k as Section, min, n: e.qs.filter((q) => sectionOf(q) === k).length }));
export const minutesOf = (e: Exam) => e.sections.reduce((a, x) => a + x.min, 0);
/** 100 points per section and a target of 60%. */
export const maxOf = (e: Exam) => e.sections.length * 100;
export const passOf = (e: Exam) => Math.round(maxOf(e) * 0.6);
const plain = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[.,;!?]+$/, '').replace(/\s+/g, ' ').trim();
export const isRight = (q: MockQ, a: Answer) => (q.typed ? typeof a === 'string' && q.typed.some((y) => plain(y) === plain(a)) : q.part === 'W2' ? a === q.opts[q.ok].s : q.ok >= 0 && a === q.ok);

const size = (s: string, c: Course) => (c === 'zh' ? s.replace(/\s/g, '').length : s.split(/\s+/).filter(Boolean).length);
/** Length of an open answer: characters in Chinese, words in English and Spanish. */
export const lengthOf = size;
/** Whether an open answer can count: long enough and with the word it needs. Spoken ones only need a tick. */
export const openOk = (q: MockQ, a: Answer, c: Course) => (isSpoken(q) ? a != null : typeof a === 'string' && size(a, c) >= q.open!.min && (!q.open!.need || a.toLowerCase().includes(q.open!.need.toLowerCase())));

export function score(e: Exam, c: Course, ans: Answer[], rates: Rates) {
  const parts = sectionsOf(e).map(({ k }) => {
    let got = 0, all = 0;
    e.qs.forEach((q, i) => {
      if (sectionOf(q) !== k) return;
      const pts = q.pts ?? 1;
      all += pts;
      got += pts * (q.open ? (openOk(q, ans[i], c) ? rates[i] ?? 0 : 0) : isRight(q, ans[i]) ? 1 : 0);
    });
    return { k, pts: Math.round((got / all) * 100) };
  });
  return { parts, total: parts.reduce((a, x) => a + x.pts, 0) };
}

/** What a listening question reads aloud, and in which voice: in the Chinese course with its question, elsewhere that is on the screen. */
export const mockLines = (q: MockQ, c: Course): { s: string; p?: string; v: Voice }[] =>
  [...q.lines, ...(q.q && c === 'zh' ? [{ ...q.q, s: `问：${q.q.s}`, p: q.q.p && `Wèn: ${q.q.p}` }] : [])].map((l) => ({ s: l.s.replace(/_+/g, ' … '), p: l.p, v: l.who ?? 'f' }));

let turn = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
/** Reads a listening question aloud (in the Chinese course with its question, elsewhere that is on the screen), a man and a woman in different pitch. `onEnd` is not called after `quiet()`. */
export function playMock(q: MockQ, c: Course, times: number, onEnd: () => void) {
  quiet();
  const my = turn;
  const lines = [...q.lines, ...(q.q && c === 'zh' ? [{ ...q.q, s: `问：${q.q.s}` }] : [])];
  const from = (i: number, left: number) => {
    if (my !== turn) return;
    if (i === lines.length) {
      if (left > 1) timer = setTimeout(() => from(0, left - 1), 1500); else onEnd();
      return;
    }
    const pitch = { m: 0.8, f: 1.2, n: 1 }[lines[i].who ?? 'n'];
    const next = () => { if (my === turn) timer = setTimeout(() => from(i + 1, left), 400); };
    Speech.speak(lines[i].s.replace(/_+/g, ' … '), { language: LOCALE[c], rate: 0.85, pitch, onDone: next, onError: () => { if (my === turn) onEnd(); } });
  };
  from(0, times);
}
export function quiet() { turn++; clearTimeout(timer); Speech.stop(); }

const en = {
  entry: 'Mock exam', entryS: (n: number, m: number) => `${n} questions · about ${m} min`, best: (n: number, max: number) => `Best ${n}/${max}`,
  title: (l: string) => `${l} mock exam`,
  intro: 'It has the same parts as the new exam. There are no hints, and you see the answers at the end.',
  sect: { L: 'Listening', R: 'Reading', W: 'Writing', T: 'Translation', S: 'Speaking' } as Record<Section, string>,
  sectS: (k: Section, n: number, m: number, plays: number) => (k === 'L' ? `${n} questions, about ${m} minutes. Each recording plays ${plays > 1 ? 'twice' : 'once'}.` : `${n === 1 ? '1 question' : `${n} questions`}, ${m} minutes. The clock starts when you open this part.`),
  note: (pass: number, max: number) => `Each part counts 100 points, and the target is ${pass} of ${max}. This is a practice score, not an official result.`,
  self: 'You rate your own texts at the end, next to an example answer.',
  own: 'The questions were written for this app. They are not from a real exam paper.',
  start: 'Start', startS: { L: 'Start listening', R: 'Start reading', W: 'Start writing', T: 'Start translating', S: 'Start speaking' } as Record<Section, string>,
  half: 'This part is finished', left: (n: number) => (n === 1 ? '1 question has no answer.' : `${n} questions have no answer.`),
  go1: 'Go to the first one', next: 'Next', back: 'Back', endS: 'Finish this part', end: 'Finish and see score', quit: 'Leave',
  quitQ: 'Leave the exam? Your answers will be lost.', stay: 'Keep going',
  write: 'Write the character', type: 'Type the missing word or words', noKeys: 'No Chinese keyboard? Pick it here', play: 'Listen again', playing: 'Playing…', up: 'Time is up',
  text: 'Write your answer', use: (w: string) => `Use: ${w}`, len: (n: number, min: number) => `${n} characters, at least ${min}`,
  aloud: 'Say your answer aloud. Tap when you are done.', said: 'I said it', saidOk: '✓ Done',
  rateT: 'How good was yours?', rate: ['Not yet', 'Partly', 'Good'], short: 'Too short, or a word is missing, so it does not count.', rateAll: 'Rate your own texts below to complete your score.', sample: 'Example answer',
  pass: 'You reached the target!', fail: (n: number) => `Not at ${n} yet. Look at your mistakes below and try again.`,
  saved: (n: number, q: number) => `Added to Review: ${n === 1 ? '1 word' : `${n} words`}${q ? ` and ${q === 1 ? '1 question' : `${q} questions`}` : ''}.`, xp: (n: number) => `+${n} XP`,
  answers: 'Answers', wrongOnly: 'Mistakes', all: 'All', none: 'No mistakes. Great work!', yours: 'Your answer', noAns: 'no answer', right: 'Right answer', again: 'Try again', home: 'Back to path',
  parts: {
    L1: 'Listen and pick the picture.', L2: 'Listen and pick the right reply.', L3: 'Listen to the conversation and pick the picture.', L4: 'Listen and answer the question.', L5: 'Listen and pick the option that matches.', L6: 'Listen and pick the statement that is true.', L7: 'Listen and fill in the blank.',
    R1: 'Read and pick the picture.', R2: 'Pick the sentence that fits.', R3: 'Pick the word that fits the blank.', R4: 'Read and answer the question.', R5: 'Pick the option for this blank in the text.', R6: 'Pick the sentence that goes in this blank.', R7: 'Put the paragraphs in order.', R8: 'Answer in a few words.', R9: 'Pick the match.', R10: 'Fill in the blank.', R11: 'Complete the second sentence with the given word.',
    W1: 'Pick the piece that completes the character.', W2: 'Write the character for the pinyin in brackets.', W3: 'Write a sentence with the word.', W4: 'Write a text.',
    T1: 'Translate in writing.', T2: 'Translate aloud.', S1: 'Speak about the topic.',
  } as Record<string, string>,
};
const es: typeof en = {
  entry: 'Examen de práctica', entryS: (n, m) => `${n} preguntas · unos ${m} min`, best: (n, max) => `Mejor ${n}/${max}`,
  title: (l) => `Examen de práctica ${l}`,
  intro: 'Tiene las mismas partes que el examen nuevo. No hay pistas, y las respuestas se ven al final.',
  sect: { L: 'Audio', R: 'Lectura', W: 'Escritura', T: 'Traducción', S: 'Oral' },
  sectS: (k, n, m, plays) => (k === 'L' ? `${n} preguntas, unos ${m} minutos. Cada audio suena ${plays > 1 ? 'dos veces' : 'una vez'}.` : `${n === 1 ? '1 pregunta' : `${n} preguntas`}, ${m} minutos. El tiempo empieza al abrir esta parte.`),
  note: (pass, max) => `Cada parte vale 100 puntos, y la meta es ${pass} de ${max}. Es un puntaje de práctica, no un resultado oficial.`,
  self: 'Al final calificas tus propios textos junto a una respuesta de ejemplo.',
  own: 'Las preguntas se escribieron para esta app. No vienen de un examen real.',
  start: 'Empezar', startS: { L: 'Empezar el audio', R: 'Empezar la lectura', W: 'Empezar la escritura', T: 'Empezar la traducción', S: 'Empezar la parte oral' },
  half: 'Terminaste esta parte', left: (n) => (n === 1 ? 'Falta responder 1 pregunta.' : `Falta responder ${n} preguntas.`),
  go1: 'Ir a la primera', next: 'Siguiente', back: 'Atrás', endS: 'Terminar esta parte', end: 'Terminar y ver puntaje', quit: 'Salir',
  quitQ: '¿Salir del examen? Se perderán tus respuestas.', stay: 'Seguir',
  write: 'Escribe el carácter', type: 'Escribe lo que falta', noKeys: '¿Sin teclado chino? Elígelo aquí', play: 'Escuchar otra vez', playing: 'Sonando…', up: 'Se acabó el tiempo',
  text: 'Escribe tu respuesta', use: (w) => `Usa: ${w}`, len: (n, min) => `${n} caracteres, mínimo ${min}`,
  aloud: 'Di tu respuesta en voz alta. Toca cuando termines.', said: 'Ya la dije', saidOk: '✓ Listo',
  rateT: '¿Qué tal la tuya?', rate: ['Todavía no', 'En parte', 'Bien'], short: 'Es muy corta o falta una palabra, así que no cuenta.', rateAll: 'Califica tus propios textos abajo para completar el puntaje.', sample: 'Respuesta de ejemplo',
  pass: '¡Llegaste a la meta!', fail: (n) => `Todavía no llegas a ${n}. Mira tus errores abajo e inténtalo otra vez.`,
  saved: (n, q) => `En Repaso: ${n === 1 ? '1 palabra' : `${n} palabras`}${q ? ` y ${q === 1 ? '1 pregunta' : `${q} preguntas`}` : ''}.`, xp: (n) => `+${n} XP`,
  answers: 'Respuestas', wrongOnly: 'Errores', all: 'Todas', none: 'Sin errores. ¡Excelente!', yours: 'Tu respuesta', noAns: 'sin responder', right: 'Respuesta correcta', again: 'Repetir', home: 'Volver al camino',
  parts: {
    L1: 'Escucha y elige la imagen.', L2: 'Escucha y elige la respuesta adecuada.', L3: 'Escucha la conversación y elige la imagen.', L4: 'Escucha y responde la pregunta.', L5: 'Escucha y elige la opción que corresponde.', L6: 'Escucha y elige la afirmación correcta.', L7: 'Escucha y completa el espacio.',
    R1: 'Lee y elige la imagen.', R2: 'Elige la frase que corresponde.', R3: 'Elige la palabra que completa la frase.', R4: 'Lee y responde la pregunta.', R5: 'Elige la opción para este espacio del texto.', R6: 'Elige la frase que va en este espacio.', R7: 'Ordena los párrafos.', R8: 'Responde en pocas palabras.', R9: 'Elige la opción que corresponde.', R10: 'Completa el espacio.', R11: 'Completa la segunda frase con la palabra dada.',
    W1: 'Elige la pieza que completa el carácter.', W2: 'Escribe el carácter que corresponde al pinyin entre paréntesis.', W3: 'Escribe una frase con la palabra.', W4: 'Escribe un texto.',
    T1: 'Traduce por escrito.', T2: 'Traduce en voz alta.', S1: 'Habla sobre el tema.',
  },
};
const zh: typeof en = {
  entry: '模拟考试', entryS: (n, m) => `${n} 题 · 约 ${m} 分钟`, best: (n, max) => `最好成绩 ${n}/${max}`,
  title: (l) => `${l} 模拟考试`,
  intro: '题型参照正式考试，少数题改成了适合手机的形式。做题时没有提示，做完后能看到答案和讲解。',
  sect: { L: '听力', R: '阅读', W: '写作', T: '翻译', S: '口语' },
  sectS: (k, n, m, plays) => (k === 'L' ? `${n} 题，约 ${m} 分钟。每段录音放${plays > 1 ? '两' : '一'}遍。` : `${n} 题，${m} 分钟。打开这一部分后开始计时。`),
  note: (pass, max) => `每部分 100 分，满分 ${max}，目标 ${pass} 分。这是练习分数，不是官方成绩。`,
  self: '写作和口语做完后，对照参考答案自己打分。',
  own: '题目是专门为这个 app 写的，不是真题。',
  start: '开始', startS: { L: '开始听力', R: '开始阅读', W: '开始写作', T: '开始翻译', S: '开始口语' },
  half: '这一部分做完了', left: (n) => `还有 ${n} 题没有答。`,
  go1: '去第一道没答的题', next: '下一题', back: '上一题', endS: '完成这一部分', end: '交卷看分数', quit: '退出',
  quitQ: '要退出考试吗？你的答案不会保存。', stay: '继续考试',
  write: '写出单词', type: '写出缺少的词', noKeys: '也可以在这里选', play: '再听一遍', playing: '正在播放…', up: '时间到了',
  text: '写下你的答案', use: (w) => `要用到：${w}`, len: (n, min) => `${n} 个词，至少 ${min} 个`,
  aloud: '大声说出你的回答，说完后点一下。', said: '我说完了', saidOk: '✓ 完成',
  rateT: '你觉得自己答得怎么样？', rate: ['还不行', '一部分对', '很好'], short: '太短，或者缺了要用的词，所以不计分。', rateAll: '请在下面给自己的写作和口语打分，分数才完整。', sample: '参考答案',
  pass: '达到目标了！', fail: (n) => `还没到 ${n} 分。看看下面的错题，再试一次。`,
  saved: (n, q) => `${n} 个词${q ? `和 ${q} 道错题` : ''}加进了复习。`, xp: (n) => `+${n} XP`,
  answers: '答案', wrongOnly: '错题', all: '全部', none: '全部答对，太棒了！', yours: '你的答案', noAns: '没有答', right: '正确答案', again: '再考一次', home: '返回',
  parts: {
    L1: '听录音，选图片。', L2: '听录音，选合适的回答。', L3: '听对话，选图片。', L4: '听录音，回答问题。', L5: '听录音，选对应的选项。', L6: '听录音，选正确的说法。', L7: '听录音，填空。',
    R1: '阅读后选图片。', R2: '选合适的句子。', R3: '选合适的词填空。', R4: '阅读后回答问题。', R5: '给短文中的这个空选答案。', R6: '选出放在这个空里的句子。', R7: '把段落排好顺序。', R8: '用几个词回答。', R9: '选出对应的一项。', R10: '填空，写出缺少的词。', R11: '用给出的词补全第二句，意思不变，给出的词不能改。',
    W1: '选出缺少的部分。', W2: '写出单词。', W3: '用这个词写一个句子。', W4: '写一篇短文。',
    T1: '笔译。', T2: '口译。', S1: '根据题目说一说。',
  },
};
export const MOCK_TEXT = { en, es, zh };
