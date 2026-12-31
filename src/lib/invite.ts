import { equalTo, get, onValue, orderByChild, query, ref, remove, serverTimestamp, set } from 'firebase/database';
import { useEffect, useState } from 'react';
import type { Lang } from './i18n';
import { connect, guarded, signIn } from './room';

// Inviting a friend. The link carries my friend code; whoever opens it without any progress is new, and the code is kept in `came`
// of the state. After the first lesson the new learner says so here, and both get the pieces in GIFT.
//   invited/{the new learner} = { by: uid of whoever sent the link, at }     Rules: server/database.rules.json

export const SITE = 'https://aprendoso.web.app';
export const inviteLink = (code: string) => `${SITE}/invite?from=${code}`;
export const isCode = (v: unknown): v is string => typeof v === 'string' && /^\d{8}$/.test(v);
export const GIFT = ['hat:posy', 'frame:pair'];

/** Tells the server that I came with this link. False when that friend is no longer there. `units`: my lessons, see packUnits. */
export const claimGift = (code: string, units: string) => guarded((async (): Promise<boolean> => {
  const { db, uid } = await signIn();
  const mine = ref(db, `invited/${uid}`);
  const by = (await get(ref(db, `codes/${code}`))).val() as string | null;
  if (!by || by === uid) return false;
  if ((await get(mine)).exists()) return true;
  await set(ref(db, `users/${uid}/units`), units); // the rules look for a finished lesson there
  await set(mine, { by, at: serverTimestamp() });
  return true;
})());

const joinedWith = (uid: string) => query(ref(connect().db, 'invited'), orderByChild('by'), equalTo(uid));
/** How many friends came with my link and finished a lesson. */
export function useJoined(uid?: string) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    if (!uid) return;
    return onValue(joinedWith(uid), (v) => setN(v.size), () => {});
  }, [uid]);
  return n;
}
/** Part of deleting my online data. */
export async function forgetInvites(uid: string) {
  const all = await get(joinedWith(uid)).then((v) => Object.keys(v.val() ?? {}), () => []);
  await Promise.all([uid, ...all].map((id) => remove(ref(connect().db, `invited/${id}`)).catch(() => {})));
}

type Texts = {
  title: string; sub: string; send: string; copied: string; scan: string; message: (link: string) => string; joined: (n: number) => string; entry: string; entryS: string;
  /** For somebody new, on the start screen. */
  hello: string; helloS: string; late: string; lateS: string; add: string; added: string;
  /** For somebody new, after the first lesson. */
  due: string; get: string; claimT: string; claimS: string; wait: string; again: string; doneT: string; doneS: string; goneS: string; wear: string; own: string;
  // the picture of a PK
  share: string; won: string; tied: string; lost: string; me: string; rival: string; practice: string; right: (n: number, all: number) => string; wins: (n: number) => string;
  come: string; comeS: string; plain: string; plainS: string;
  make: string; sendPic: string; save: string; hold: string; hint: string; failed: string; showName: string; showCode: string; codeS: string; hidden: string;
};
const en: Texts = {
  title: 'Invite a friend', sub: 'Send your link. When your friend finishes the first lesson and picks a name, you both get the two bears frame and the flower hat. There is no other way to get them.',
  send: 'Send my link', copied: 'Copied. Paste it in a chat.', scan: 'Or let your friend scan this:', message: (l) => `Learn a language with me on Aprendoso! Finish the first lesson and we both get a present: ${l}`,
  joined: (n) => (n === 1 ? '1 friend joined with your link' : `${n} friends joined with your link`), entry: 'Invite a friend', entryS: 'You both get a present',
  hello: 'A friend invited you!', helloS: 'Finish your first lesson and you both get the two bears frame and the flower hat.',
  late: 'You are already learning here', lateS: 'The present is for people who are new. You can still add each other as friends.', add: 'Add as a friend', added: 'You are friends now.',
  due: 'First lesson done! There is a present for you and your friend.', get: 'Open', claimT: 'A present for both of you', claimS: 'Pick a name, and you and the friend who invited you both get your present. Whoever invited you can see your name if you add each other as friends.',
  wait: 'Getting your present…', again: 'Try again', doneT: 'You both got it!', doneS: 'The two bears frame and the flower hat are yours, and your friend has them too.', goneS: 'The two bears frame and the flower hat are yours. Your friend is no longer here.', wear: 'Put them on', own: 'This is your own link. Send it to a friend.',
  share: 'Share my result', won: 'I won!', tied: "It's a tie!", lost: 'Next time!', me: 'Me', rival: 'Opponent', practice: 'Practice with Computer Bear', right: (n, all) => `${n} of ${all} right`, wins: (n) => (n === 1 ? '1 PK won so far' : `${n} PKs won so far`),
  come: 'Can you beat me?', comeS: 'Scan and learn with me. After your first lesson we both get a present.', plain: 'Learn with me', plainS: 'Chinese, English and Spanish with bears',
  make: 'Making the picture…', sendPic: 'Share', save: 'Save picture', hold: 'You can also hold the picture to save it.', hint: 'WhatsApp, WeChat or Instagram: pick the app in the next window.', failed: 'This did not work here. Save the picture and send it from your gallery.',
  showName: 'Show my name', showCode: 'Show my invitation', codeS: 'Whoever scans it can add you as a friend and see your name, bear and progress.', hidden: 'The name and the bear of your opponent are never shown.',
};
const es: Texts = {
  title: 'Invita a un amigo', sub: 'Envía tu enlace. Cuando tu amigo termine la primera lección y elija un nombre, los dos reciben el marco de los dos osos y el sombrero de flores. No hay otra forma de conseguirlos.',
  send: 'Enviar mi enlace', copied: 'Copiado. Pégalo en un chat.', scan: 'O que tu amigo escanee esto:', message: (l) => `¡Aprende un idioma conmigo en Aprendoso! Termina la primera lección y los dos recibimos un regalo: ${l}`,
  joined: (n) => (n === 1 ? '1 amigo llegó con tu enlace' : `${n} amigos llegaron con tu enlace`), entry: 'Invita a un amigo', entryS: 'Los dos reciben un regalo',
  hello: '¡Un amigo te invitó!', helloS: 'Termina tu primera lección y los dos reciben el marco de los dos osos y el sombrero de flores.',
  late: 'Ya estás aprendiendo aquí', lateS: 'El regalo es para quienes empiezan. Igual pueden agregarse como amigos.', add: 'Agregar como amigo', added: 'Ya son amigos.',
  due: '¡Primera lección lista! Hay un regalo para ti y tu amigo.', get: 'Abrir', claimT: 'Un regalo para los dos', claimS: 'Elige un nombre, y tú y quien te invitó reciben el regalo. Esa persona puede ver tu nombre si se agregan como amigos.',
  wait: 'Buscando tu regalo…', again: 'Intentar otra vez', doneT: '¡Los dos lo recibieron!', doneS: 'El marco de los dos osos y el sombrero de flores son tuyos, y tu amigo también los tiene.', goneS: 'El marco de los dos osos y el sombrero de flores son tuyos. Tu amigo ya no está aquí.', wear: 'Ponérmelos', own: 'Este es tu propio enlace. Envíalo a un amigo.',
  share: 'Compartir mi resultado', won: '¡Gané!', tied: '¡Empate!', lost: '¡La próxima será!', me: 'Yo', rival: 'Rival', practice: 'Práctica con Oso computadora', right: (n, all) => `${n} de ${all} aciertos`, wins: (n) => (n === 1 ? '1 PK ganado hasta ahora' : `${n} PK ganados hasta ahora`),
  come: '¿Me ganas?', comeS: 'Escanea y aprende conmigo. Tras tu primera lección, los dos recibimos un regalo.', plain: 'Aprende conmigo', plainS: 'Chino, inglés y español con osos',
  make: 'Creando la imagen…', sendPic: 'Compartir', save: 'Guardar imagen', hold: 'También puedes mantener pulsada la imagen para guardarla.', hint: 'WhatsApp, WeChat o Instagram: elige la app en la ventana que se abre.', failed: 'Aquí no funcionó. Guarda la imagen y envíala desde tu galería.',
  showName: 'Mostrar mi nombre', showCode: 'Mostrar mi invitación', codeS: 'Quien la escanee puede agregarte como amigo y ver tu nombre, tu oso y tu progreso.', hidden: 'El nombre y el oso de tu rival nunca aparecen.',
};
const zh: Texts = {
  title: '邀请朋友', sub: '把链接发给朋友。朋友学完第一课、起好名字后，你们两个都得到双熊花框和小花帽。这两件只能靠邀请得到。',
  send: '发送我的链接', copied: '已复制，去聊天里粘贴吧。', scan: '也可以让朋友扫这个码：', message: (l) => `来 Aprendoso 学熊和我一起学语言吧！学完第一课，我们两个都有礼物：${l}`,
  joined: (n) => `已有 ${n} 位朋友通过你的链接加入`, entry: '邀请朋友', entryS: '两个人都有礼物',
  hello: '朋友邀请你一起学！', helloS: '学完第一课，你们两个都得到双熊花框和小花帽。',
  late: '你已经在这里学习了', lateS: '礼物是给新朋友的。不过你们还是可以加好友。', add: '加为好友', added: '你们已经是好友了。',
  due: '第一课学完了！你和朋友都有礼物。', get: '领取', claimT: '你们两个的礼物', claimS: '起个名字，你和邀请你的朋友就都能得到礼物。你们加了好友以后，对方能看到你的名字。',
  wait: '正在领取…', again: '再试一次', doneT: '你们两个都得到了！', doneS: '双熊花框和小花帽是你的了，你的朋友也有。', goneS: '双熊花框和小花帽是你的了。你的朋友已经不在这里了。', wear: '去戴上', own: '这是你自己的链接，发给朋友吧。',
  share: '分享战绩', won: '我赢了！', tied: '打平了！', lost: '下次再赢！', me: '我', rival: '对手', practice: '和电脑小熊练习', right: (n, all) => `${all} 题答对 ${n} 题`, wins: (n) => `PK 一共赢了 ${n} 场`,
  come: '来和我 PK 吧！', comeS: '扫码一起学，学完第一课，我们两个都有礼物。', plain: '和我一起学吧', plainS: '和小熊一起学中文、英语、西班牙语',
  make: '正在生成图片…', sendPic: '分享', save: '保存图片', hold: '也可以长按图片保存。', hint: '在打开的窗口里选微信、WhatsApp 或 Instagram。', failed: '这里不能直接分享。请先保存图片，再从相册发出去。',
  showName: '显示我的名字', showCode: '放上我的邀请码', codeS: '扫码的人可以加你为好友，看到你的名字、小熊和学习进度。', hidden: '图上不会出现对手的名字和小熊。',
};
export const INVITE_TEXT: Record<Lang, Texts> = { en, es, zh };
