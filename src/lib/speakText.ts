import type { Lang } from './i18n';

// Texts of speaking practice.

const en = {
  say: 'Say it', title: 'Say it', intro: 'Listen, tap the microphone and say it. You see at once which characters were right, tones included.',
  tap: 'Tap and speak', stop: 'Listening… tap when you are done', wait: 'Checking…', load: (mb: number) => `Getting ready… (about ${mb} MB, only the first time)`,
  great: 'Right!', close: 'Nearly there', no: 'Not yet. Listen once more and try again.',
  quiet: 'I did not hear you. Come a little closer and try again.', again: 'Try again',
  tone: (ch: string, got: string, want: string) => `${ch}: that sounded like ${got}. The tone should be ${want}.`,
  sound: (ch: string, got: string, want: string) => `${ch}: that sounded like ${got}. It should be ${want}.`,
  none: (ch: string, want: string) => `${ch}: I did not hear ${want}.`,
  mic: 'The app may not use the microphone. Allow it in the settings of your browser or phone, then try again.',
  fail: 'The check could not be loaded. Look at your connection and try again.',
  safe: 'Your voice is checked on your own device and is not sent anywhere.', guess: 'The check can be wrong, above all with noise around you or with children’s voices. Compare with the model voice.',
  role: 'You are B. Tap the microphone and say your line; the app listens and shows what was right.',
  compare: 'This text cannot be checked automatically. Record yourself and compare with the model voice.',
};
export type SpeakText = typeof en;

const es: SpeakText = {
  say: 'Dilo', title: 'Dilo en voz alta', intro: 'Escucha, toca el micrófono y dilo. Verás enseguida qué caracteres están bien, también los tonos.',
  tap: 'Toca y habla', stop: 'Escuchando… toca al terminar', wait: 'Comprobando…', load: (mb) => `Preparando… (unos ${mb} MB, solo la primera vez)`,
  great: '¡Bien!', close: 'Casi', no: 'Todavía no. Escucha otra vez e inténtalo de nuevo.',
  quiet: 'No te oí. Acércate un poco e inténtalo otra vez.', again: 'Intentar otra vez',
  tone: (ch, got, want) => `${ch}: sonó como ${got}. El tono correcto es ${want}.`,
  sound: (ch, got, want) => `${ch}: sonó como ${got}. Debe ser ${want}.`,
  none: (ch, want) => `${ch}: no oí ${want}.`,
  mic: 'La app no tiene permiso para usar el micrófono. Permítelo en los ajustes del navegador o del teléfono e inténtalo otra vez.',
  fail: 'No se pudo cargar la comprobación. Revisa tu conexión e inténtalo otra vez.',
  safe: 'Tu voz se comprueba en tu propio dispositivo y no se envía a ningún sitio.', guess: 'La comprobación puede equivocarse, sobre todo con ruido o con voces de niños. Compara con la voz modelo.',
  role: 'Tú eres B. Toca el micrófono y di tu frase; la app escucha y te muestra qué estuvo bien.',
  compare: 'Este texto no se puede comprobar automáticamente. Grábate y compara con la voz modelo.',
};

const zh: SpeakText = {
  say: '说一说', title: '说一说', intro: '先听，再点麦克风说出来，马上就能看到哪些词说对了。',
  tap: '点一下开始说', stop: '正在听…说完点一下', wait: '正在检查…', load: (mb) => `正在准备…（约 ${mb} MB，只有第一次需要）`,
  great: '说对了！', close: '差一点', no: '还不对，再听一遍试试。',
  quiet: '没有听到声音，请靠近一点再说一次。', again: '再说一次',
  tone: (ch, got, want) => `${ch}：听起来像 ${got}，声调应该是 ${want}。`,
  sound: (ch, got, want) => `${ch}：听起来像 ${got}，应该是 ${want}。`,
  none: (ch, want) => `${ch}：没有听到 ${want}。`,
  mic: '没有麦克风权限。请在浏览器或手机的设置里允许，然后再试一次。',
  fail: '检查功能没有加载出来，请检查网络后再试。',
  safe: '你的声音只在你自己的设备上检查，不会上传。', guess: '检查有时会出错，特别是周围有噪音或者是孩子的声音时。请和标准发音对比。',
  role: '你是 B。点麦克风说出你的句子，马上就能看到哪些说对了。',
  compare: '请录下自己的声音，和标准发音对比。',
};
export const SPEAK: Record<Lang, SpeakText> = { en, es, zh };
