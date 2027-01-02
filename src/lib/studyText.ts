import type { Lang } from './i18n';

// Texts of writing characters, tones, typed answers and grammar review.

const en = {
  check: (n: number) => `Check these ${n}`, checkS: 'Try to remember before you look.',
  qType: 'Type it from memory', qTypePy: 'Type the pinyin from memory', typeHint: 'Tones and spaces are not needed.', typePh: 'Your answer',
  near: 'Right! Look at how it is written:', also: 'Also right. This lesson has:',
  write: 'Write it', watch: 'Watch', trace: 'Trace', memory: 'From memory', again: 'Show again',
  strokes: (n: number) => (n === 1 ? '1 stroke' : `${n} strokes`), at: (k: number, n: number) => `Stroke ${k} of ${n}`,
  missed: 'Not that one. Look at the yellow line.', wroteOk: 'Every stroke right!', wrote: (n: number) => (n === 1 ? 'Done, with 1 slip.' : `Done, with ${n} slips.`),
  noStrokes: 'The strokes could not be loaded. Check your connection and try again.', nextChar: 'Next character', close: 'Close', retry: 'Try again',
  toneT: 'Tones and sounds', toneS: 'Start here: hear the four tones, then practise them with real voices.', toneDone: (n: number) => `Best ${n}%`,
  toneH: 'The four tones', toneI: 'In Chinese the melody is part of the word. The same syllable qi means four different things. Tap each one, watch the line and say it with the voice.',
  tones: ['High and flat, like holding one note.', 'Rises, like asking “What?”', 'Low, with a small dip. In a sentence it mostly just stays low.', 'Falls fast, like a firm “No!”'],
  toneW: ['seven', 'to ride', 'to rise', 'air; gas'],
  ruleT: 'Two rules to know', rule1: 'Two third tones together: the first one rises. 你好 is written nǐ hǎo and said ní hǎo.', rule2: '不 (bù) rises before a fourth tone: 不是 is said bú shì.',
  light: 'Some syllables have no mark: they are short and light, like the second one in 妈妈 māma.',
  qTone: 'Which tone is it?', qTwo: 'Which two tones are they?', qSound: 'Which one did you hear?', toneEnd: 'Come back to this from time to time: a few minutes on several days help more than one long session.',
  gramT: 'Grammar', gramS: 'Sentences about the grammar you have learned. They come back like the words.', gramDue: (n: number) => (n === 1 ? '1 point for today' : `${n} points for today`), gramNone: (n: number) => `Nothing for today · ${n} points learned`, gramFirst: 'Finish a grammar step and its points come back here.', gramGo: 'Practise grammar',
  grams: (n: number) => (n === 1 ? '1 grammar point' : `${n} grammar points`),
  kept: 'Words that stuck', keptS: (k: number, all: number) => `${k} of ${all} words you have met are in long-term memory: right at least three times in a row, with days in between.`,
};
export type StudyText = typeof en;

const es: StudyText = {
  check: (n) => `Comprobar estas ${n}`, checkS: 'Intenta recordar antes de mirar.',
  qType: 'Escríbelo de memoria', qTypePy: 'Escribe el pinyin de memoria', typeHint: 'No hacen falta tonos ni espacios.', typePh: 'Tu respuesta',
  near: '¡Bien! Fíjate en cómo se escribe:', also: 'También es correcto. En esta lección:',
  write: 'Escribirlo', watch: 'Mirar', trace: 'Repasar', memory: 'De memoria', again: 'Ver otra vez',
  strokes: (n) => (n === 1 ? '1 trazo' : `${n} trazos`), at: (k, n) => `Trazo ${k} de ${n}`,
  missed: 'Ese no es. Mira la línea amarilla.', wroteOk: '¡Todos los trazos bien!', wrote: (n) => (n === 1 ? 'Listo, con 1 fallo.' : `Listo, con ${n} fallos.`),
  noStrokes: 'No se pudieron cargar los trazos. Revisa tu conexión e inténtalo otra vez.', nextChar: 'Siguiente carácter', close: 'Cerrar', retry: 'Intentar otra vez',
  toneT: 'Tonos y sonidos', toneS: 'Empieza aquí: escucha los cuatro tonos y practícalos con voces reales.', toneDone: (n) => `Mejor ${n}%`,
  toneH: 'Los cuatro tonos', toneI: 'En chino la melodía forma parte de la palabra. La misma sílaba qi significa cuatro cosas distintas. Toca cada una, mira la línea y repite con la voz.',
  tones: ['Alto y plano, como mantener una nota.', 'Sube, como al preguntar «¿Qué?»', 'Bajo, con una pequeña curva. En una frase casi siempre se queda bajo.', 'Baja rápido, como un «¡No!» firme.'],
  toneW: ['siete', 'montar (en bici)', 'levantarse', 'aire; gas'],
  ruleT: 'Dos reglas que conviene saber', rule1: 'Dos terceros tonos seguidos: el primero sube. 你好 se escribe nǐ hǎo y se dice ní hǎo.', rule2: '不 (bù) sube delante de un cuarto tono: 不是 se dice bú shì.',
  light: 'Algunas sílabas no llevan marca: son cortas y suaves, como la segunda de 妈妈 māma.',
  qTone: '¿Qué tono es?', qTwo: '¿Qué dos tonos son?', qSound: '¿Cuál escuchaste?', toneEnd: 'Vuelve de vez en cuando: unos minutos en varios días ayudan más que una sesión larga.',
  gramT: 'Gramática', gramS: 'Frases sobre la gramática que aprendiste. Vuelven igual que las palabras.', gramDue: (n) => (n === 1 ? '1 punto para hoy' : `${n} puntos para hoy`), gramNone: (n) => `Nada para hoy · ${n} puntos aprendidos`, gramFirst: 'Termina un paso de gramática y sus puntos volverán aquí.', gramGo: 'Practicar gramática',
  grams: (n) => (n === 1 ? '1 punto de gramática' : `${n} puntos de gramática`),
  kept: 'Palabras que ya no olvidas', keptS: (k, all) => `${k} de ${all} palabras que has visto están en tu memoria a largo plazo: bien al menos tres veces seguidas, con días de por medio.`,
};

const zh: StudyText = {
  check: (n) => `考一考这 ${n} 个`, checkS: '先自己想，再看答案。',
  qType: '凭记忆写出来', qTypePy: '凭记忆打出拼音', typeHint: '不用写声调和空格。', typePh: '你的答案',
  near: '答对了！注意正确的写法：', also: '这样也对。这一课学的是：',
  write: '写一写', watch: '看笔顺', trace: '描一描', memory: '自己写', again: '再看一遍',
  strokes: (n) => `${n} 画`, at: (k, n) => `第 ${k} 画，共 ${n} 画`,
  missed: '不是这一笔，看黄色的线。', wroteOk: '每一笔都对！', wrote: (n) => `写完了，错了 ${n} 笔。`,
  noStrokes: '笔顺没有加载出来，请检查网络后再试。', nextChar: '下一个字', close: '关闭', retry: '再试一次',
  toneT: '声调和发音', toneS: '从这里开始：先听四个声调，再用真人录音练习。', toneDone: (n) => `最好成绩 ${n}%`,
  toneH: '四个声调', toneI: '中文里，音的高低也是词的一部分。同一个 qi，四个声调是四个意思。点一点，看着线跟着读。',
  tones: ['又高又平。', '往上升。', '低，稍微拐一下；在句子里大多只是低。', '很快往下降。'],
  toneW: ['七', '骑', '起', '气'],
  ruleT: '两条变调规则', rule1: '两个第三声连在一起，前一个读第二声：你好写 nǐ hǎo，读 ní hǎo。', rule2: '“不”在第四声前面读第二声：不是读 bú shì。',
  light: '有的音节没有声调符号，读得又轻又短，比如妈妈 māma 的第二个音。',
  qTone: '这是第几声？', qTwo: '这两个字是什么声调？', qSound: '你听到的是哪一个？', toneEnd: '过几天再来练一次：每次几分钟、多练几天，比一次练很久更有用。',
  gramT: '语法', gramS: '学过的语法会用句子再考你，和单词一样按时回来。', gramDue: (n) => `今天要复习 ${n} 个语法点`, gramNone: (n) => `今天没有要复习的 · 已学 ${n} 个语法点`, gramFirst: '学完一节语法后，里面的语法点会按时回到这里。', gramGo: '复习语法',
  grams: (n) => `${n} 个语法点`,
  kept: '真正记住的词', keptS: (k, all) => `学过的 ${all} 个词里，有 ${k} 个已经记牢：隔着几天复习，至少连续答对三次。`,
};

export const STUDY: Record<Lang, StudyText> = { en, es, zh };
