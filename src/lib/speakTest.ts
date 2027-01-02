import type { Course } from './data';
import { SPEAK_TESTS } from './speakData';
import type { Lang } from './i18n';

// Practice for the speaking tests of HSK 3 to 6, which are tests of their own beside the written ones since 2026.
// The parts and times are those of the sample tests of 2026; all questions were written for this app: content/mock/speakN.txt.

/**
 * R repeat a sentence, P one sentence about a picture, T retell a text, S a story from pictures, Q answer a question.
 * s = what is heard (R, T), the pictures (P, S) or the question. m = [en, es]: its translation, or that of the example for pictures.
 * points = [en, es]: what a good answer has, for the learner to tick.
 */
export type SpeakQ = { part: 'R' | 'P' | 'T' | 'S' | 'Q'; s: string; sample?: string; m: string[]; points?: string[][] };

/** Seconds to prepare and to speak. */
const TIMES: Record<number, Partial<Record<SpeakQ['part'], [number, number]>>> = {
  3: { R: [0, 10], P: [0, 15], Q: [180, 90] },
  4: { T: [0, 40], S: [180, 120], Q: [210, 120] },
  5: { T: [0, 90], S: [180, 120], Q: [210, 150] },
  6: { T: [0, 90], S: [180, 120], Q: [210, 150] },
};
export const timesOf = (lv: number, q: SpeakQ) => TIMES[lv][q.part]!;
export const isHeard = (q: SpeakQ) => q.part === 'R' || q.part === 'T';
/** The sets of a level; none where the exam has no speaking test, or has it inside (HSK 7 to 9, DELE). */
export const speakTests = (c: Course, lv: number): SpeakQ[][] => (c === 'zh' ? SPEAK_TESTS[lv] ?? [] : []);
export const speakTestId = (lv: number, set: number) => `speak-hsk-${lv}-${set + 1}`;
/** The parts in order, with their number of questions and times. */
export const partsOf = (lv: number, qs: SpeakQ[]) => [...new Set(qs.map((q) => q.part))].map((part) => {
  const mine = qs.filter((q) => q.part === part);
  return { part, n: mine.length, times: timesOf(lv, mine[0]) };
});
/** The whole test in minutes, with the time to listen (about four characters a second). */
export const speakMinutes = (lv: number, qs: SpeakQ[]) => Math.round(qs.reduce((a, q) => a + timesOf(lv, q)[0] + timesOf(lv, q)[1] + (isHeard(q) ? q.s.length / 4 : 0), 0) / 60);

const en = {
  tile: 'Speaking test', tileS: (m: number) => `${m} min`, done: (n: number) => `Done ${n}%`,
  title: (l: string) => `${l} speaking test`, set: (n: number) => `Test ${n}`,
  intro: 'It has the same parts and times as the new speaking test. Sentences and texts are heard once, and you see them at the end.',
  parts: { R: 'Repeat the sentence', P: 'Say one sentence about the picture', T: 'Retell what you hear', S: 'Tell a story from the pictures', Q: 'Answer the question' } as Record<SpeakQ['part'], string>,
  partS: (n: number, prep: string, talk: string) => `${n} ×${prep ? ` · ${prep} to prepare` : ''} · ${talk} to speak${n > 1 ? ' each' : ''}`,
  sec: (n: number) => (n % 60 ? (n > 60 ? `${Math.floor(n / 60)} min ${n % 60} s` : `${n} s`) : `${n / 60} min`),
  note: 'The app checks only the repeated sentences. For the other answers you listen to yourself and tick what you did. This is practice, not an official score.',
  noteFree: 'You listen to your answers yourself and tick what you did. This is practice, not an official score.',
  safe: 'Your recordings stay on this device and are gone when you leave the test.',
  quiet: 'Find a quiet place. The app will ask to use the microphone.',
  start: 'Start', noMic: 'The app cannot use the microphone. Allow it in the settings of your browser or phone. You can also go on without recording.', without: 'Go on without recording', retry: 'Try the microphone again',
  listen: 'Listen…', prep: 'Prepare your answer', talk: 'Speak now', rec: 'Recording', noRec: 'Not recording', soon: 'Get ready…',
  ready: 'I am ready to speak', stop: 'I have finished', next: 'Next', quit: 'Leave', quitQ: 'Leave the test? Your recordings will be lost.', stay: 'Keep going', saving: 'Saving…',
  endT: 'Well done, you spoke the whole test!', endS: 'Now listen to each answer and compare it.', own: 'Your own check',
  ownS: (n: number) => `${n}%`, ownN: 'This is practice, not an official score.', left: (n: number) => (n === 1 ? '1 answer is still open.' : `${n} answers are still open.`),
  mine: 'My answer', model: 'Model voice', none: 'No recording', check: 'Checking…', heard: (n: number, all: number) => `${n} of ${all} characters right`, silent: 'Nothing was heard.', guess: 'The check can be wrong, above all with noise.',
  tick: 'Listen to yourself and tick what you did:', rateT: 'How good was yours?', rate: ['Not yet', 'Partly', 'Good'], sample: 'Example answer', text: 'The text', save: 'Done', again: 'Try again', xp: (n: number) => `+${n} XP`,
};
const es: typeof en = {
  tile: 'Examen oral', tileS: (m) => `${m} min`, done: (n) => `Hecho ${n}%`,
  title: (l) => `Examen oral ${l}`, set: (n) => `Examen ${n}`,
  intro: 'Tiene las mismas partes y tiempos que el nuevo examen oral. Las frases y los textos se oyen una vez, y los ves al final.',
  parts: { R: 'Repite la frase', P: 'Di una frase sobre la imagen', T: 'Cuenta lo que oyes', S: 'Cuenta una historia con las imágenes', Q: 'Responde la pregunta' },
  partS: (n, prep, talk) => `${n} ×${prep ? ` · ${prep} para preparar` : ''} · ${talk} para hablar${n > 1 ? ' cada vez' : ''}`,
  sec: en.sec,
  note: 'La app solo comprueba las frases repetidas. En las demás respuestas te escuchas y marcas lo que hiciste. Es una práctica, no un puntaje oficial.',
  noteFree: 'Escuchas tus respuestas y marcas lo que hiciste. Es una práctica, no un puntaje oficial.',
  safe: 'Tus grabaciones se quedan en este dispositivo y se borran al salir del examen.',
  quiet: 'Busca un lugar tranquilo. La app pedirá usar el micrófono.',
  start: 'Empezar', noMic: 'La app no puede usar el micrófono. Permítelo en los ajustes del navegador o del teléfono. También puedes seguir sin grabar.', without: 'Seguir sin grabar', retry: 'Probar otra vez el micrófono',
  listen: 'Escucha…', prep: 'Prepara tu respuesta', talk: 'Habla ahora', rec: 'Grabando', noRec: 'Sin grabar', soon: 'Prepárate…',
  ready: 'Ya puedo hablar', stop: 'He terminado', next: 'Siguiente', quit: 'Salir', quitQ: '¿Salir del examen? Se perderán tus grabaciones.', stay: 'Seguir', saving: 'Guardando…',
  endT: '¡Muy bien, hablaste todo el examen!', endS: 'Ahora escucha cada respuesta y compárala.', own: 'Tu propia revisión',
  ownS: (n) => `${n}%`, ownN: 'Es una práctica, no un puntaje oficial.', left: (n) => (n === 1 ? 'Falta revisar 1 respuesta.' : `Falta revisar ${n} respuestas.`),
  mine: 'Mi respuesta', model: 'Voz modelo', none: 'Sin grabación', check: 'Comprobando…', heard: (n, all) => `${n} de ${all} caracteres bien`, silent: 'No se oyó nada.', guess: 'La comprobación puede equivocarse, sobre todo con ruido.',
  tick: 'Escúchate y marca lo que hiciste:', rateT: '¿Qué tal la tuya?', rate: ['Todavía no', 'En parte', 'Bien'], sample: 'Respuesta de ejemplo', text: 'El texto', save: 'Listo', again: 'Repetir', xp: (n) => `+${n} XP`,
};
const zh: typeof en = {
  tile: '口语考试', tileS: (m) => `${m} 分钟`, done: (n) => `已完成 ${n}%`,
  title: (l) => `${l} 口语模拟考试`, set: (n) => `第 ${n} 套`,
  intro: '题型和时间参照新的口语考试。句子和短文只放一遍，考完以后才能看到文字。',
  parts: { R: '听后重复', P: '看图说一句话', T: '听后复述', S: '看图讲故事', Q: '回答问题' },
  partS: (n, prep, talk) => `${n} 题${prep ? ` · 准备 ${prep}` : ''} · ${n > 1 ? '每题' : ''}说 ${talk}`,
  sec: (n) => (n % 60 ? (n > 60 ? `${Math.floor(n / 60)} 分 ${n % 60} 秒` : `${n} 秒`) : `${n / 60} 分钟`),
  note: 'app 只自动检查重复的句子。其他回答请你自己听录音，勾出做到的地方。这是练习，不是官方成绩。',
  noteFree: '请你自己听录音，勾出做到的地方。这是练习，不是官方成绩。',
  safe: '录音只留在这台设备上，离开考试后就没有了。',
  quiet: '请找一个安静的地方。app 会请你允许使用麦克风。',
  start: '开始', noMic: '不能使用麦克风。请在浏览器或手机的设置里允许，也可以不录音继续。', without: '不录音，继续', retry: '再试一次麦克风',
  listen: '请听…', prep: '准备你的回答', talk: '请开始说', rec: '正在录音', noRec: '没有录音', soon: '请准备…',
  ready: '准备好了，开始说', stop: '我说完了', next: '下一题', quit: '退出', quitQ: '要退出考试吗？录音不会保存。', stay: '继续考试', saving: '正在保存…',
  endT: '很好，你说完了整套题！', endS: '现在听一听每个回答，和参考答案比一比。', own: '自己检查的结果',
  ownS: (n) => `${n}%`, ownN: '这是练习，不是官方成绩。', left: (n) => `还有 ${n} 个回答没有检查。`,
  mine: '我的回答', model: '标准发音', none: '没有录音', check: '正在检查…', heard: (n, all) => `${all} 个字里说对了 ${n} 个`, silent: '没有听到声音。', guess: '检查有时会出错，特别是周围有噪音时。',
  tick: '听自己的录音，勾出做到的地方：', rateT: '你觉得自己说得怎么样？', rate: ['还不行', '一部分对', '很好'], sample: '参考答案', text: '原文', save: '完成', again: '再考一次', xp: (n) => `+${n} XP`,
};
export const SPEAK_TEXT: Record<Lang, typeof en> = { en, es, zh };
