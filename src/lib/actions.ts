import type { Word } from './data';

/** The moving pictures of the bear, drawn in src/components/ActionPic.tsx. */
export type Action = 'sleep' | 'getup' | 'eat' | 'drink' | 'cook' | 'buy' | 'wear' | 'sit' | 'drive' | 'phone'
  | 'look' | 'listen' | 'speak' | 'read' | 'write' | 'sing' | 'search' | 'give' | 'play' | 'work'
  | 'hesitate' | 'regret' | 'farewell' | 'flee' // short films, in src/components/BearFilms.tsx and BearFilms2.tsx
  | 'mistake' | 'apologize' | 'queue' | 'waste' | 'giveUp' | 'shy' | 'lost' | 'awake' | 'comfort' | 'hug' | 'adventure' | 'quarrel';

/** Which words have one, by word id (Word.key). Only words whose meaning the picture shows without doubt. */
const ACTION_OF: Record<string, Action> = {
  睡觉: 'sleep', 睡: 'sleep', 起床: 'getup', 吃: 'eat', 喝: 'drink', 做饭: 'cook', 买: 'buy', 穿: 'wear', 坐: 'sit', 开车: 'drive', 打电话: 'phone',
  看: 'look', 听: 'listen', 说: 'speak', 说话: 'speak', 读: 'read', 读书: 'read', 写: 'write', 唱: 'sing', 找: 'search', 给: 'give', 玩: 'play', 工作: 'work',
  犹豫: 'hesitate', 后悔: 'regret', 告别: 'farewell', 逃跑: 'flee',
  误会: 'mistake', 道歉: 'apologize', 排队: 'queue', 浪费: 'waste', 放弃: 'giveUp', 害羞: 'shy', 迷路: 'lost', 失眠: 'awake', 安慰: 'comfort', 拥抱: 'hug', 冒险: 'adventure', 吵架: 'quarrel',
};
export const actionOf = (w: Word): Action | undefined => (Object.hasOwn(ACTION_OF, w.key) ? ACTION_OF[w.key] : undefined);

/**
 * English and Spanish words for the game Guess the action. Lessons do not show these pictures: for that, move a word to
 * the list above.
 */
const GAME_ONLY: Record<string, Action> = {
  'en:sleep': 'sleep', 'en:get up': 'getup', 'en:eat': 'eat', 'en:drink': 'drink', 'en:cook': 'cook', 'en:buy': 'buy', 'en:wear': 'wear', 'en:sit': 'sit', 'en:drive': 'drive', 'en:call': 'phone',
  'en:look': 'look', 'en:listen': 'listen', 'en:speak': 'speak', 'en:talk': 'speak', 'en:read': 'read', 'en:write': 'write', 'en:sing': 'sing', 'en:search': 'search', 'en:give': 'give', 'en:play': 'play', 'en:work': 'work',
  'en:hesitate': 'hesitate', 'en:regret': 'regret', 'en:misunderstanding': 'mistake', 'en:apologize': 'apologize', 'en:waste': 'waste', 'en:shy': 'shy', 'en:insomnia': 'awake', 'en:comfort': 'comfort', 'en:hug': 'hug', 'en:quarrel': 'quarrel', 'en:argue': 'quarrel',
  'es:dormir': 'sleep', 'es:levantarse': 'getup', 'es:comer': 'eat', 'es:beber': 'drink', 'es:cocinar': 'cook', 'es:comprar': 'buy', 'es:vestirse': 'wear', 'es:sentarse': 'sit', 'es:conducir': 'drive', 'es:llamar': 'phone',
  'es:mirar': 'look', 'es:escuchar': 'listen', 'es:hablar': 'speak', 'es:leer': 'read', 'es:escribir': 'write', 'es:cantar': 'sing', 'es:buscar': 'search', 'es:dar': 'give', 'es:jugar': 'play', 'es:trabajar': 'work',
  'es:arrepentirse': 'regret', 'es:despedirse': 'farewell', 'es:huir': 'flee', 'es:escapar': 'flee', 'es:el malentendido': 'mistake', 'es:disculparse': 'apologize', 'es:hacer cola': 'queue', 'es:malgastar': 'waste', 'es:rendirse': 'giveUp',
  'es:tímido': 'shy', 'es:perderse': 'lost', 'es:el insomnio': 'awake', 'es:abrazar': 'hug', 'es:el abrazo': 'hug', 'es:la aventura': 'adventure', 'es:pelearse': 'quarrel',
};
/** The picture the game Guess the action plays for a word. */
export const gameActionOf = (w: Word): Action | undefined => actionOf(w) ?? (Object.hasOwn(GAME_ONLY, w.key) ? GAME_ONLY[w.key] : undefined);
/** Pictures that also fit the other word, so the two are never answers to the same question. */
const ALIKE: [Action, Action][] = [
  ['speak', 'phone'], ['look', 'search'], ['look', 'read'], ['work', 'write'], ['buy', 'give'], ['comfort', 'hug'], ['comfort', 'apologize'], ['regret', 'apologize'],
  ['mistake', 'quarrel'], ['mistake', 'apologize'], ['mistake', 'regret'], ['lost', 'search'], ['lost', 'hesitate'], ['sit', 'drive'],
];
export const alike = (a: Action, b: Action) => a === b || ALIKE.some((x) => x.includes(a) && x.includes(b));

/** Which words have a still picture. scripts/build-pics.mjs reads this file and adds the drawings to pics.ts: run it after a change. */
const PIC_OF: Record<string, string> = {
  苹果: '🍎', 水果: '🍎🍌🍇', 鸡蛋: '🥚', 面包: '🍞', 饺子: '🥟', 米饭: '🍚', 面条儿: '🍜', 牛奶: '🥛', 茶: '🍵', 书: '📖', 衣服: '👕', 钱: '💰',
  椅子: '🪑', 电视: '📺', 电脑: '💻', 手机: '📱', 猫: '🐈', 狗: '🐕', 火车: '🚂', 飞机: '✈️', 出租车: '🚕', 车: '🚗', 医院: '🏥', 学校: '🏫', 商店: '🏪',
  雨: '🌧️', 下雨: '🌧️', 雪: '❄️', 冷: '🥶', 热: '🥵', 病: '🤒', 生病: '🤒',
};
export const picOf = (w: Word): string | undefined => (Object.hasOwn(PIC_OF, w.key) ? PIC_OF[w.key] : undefined);
export const hasPicture = (w: Word) => !!(actionOf(w) || picOf(w));
