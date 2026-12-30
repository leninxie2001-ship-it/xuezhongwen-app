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

/** Which words have a still picture. scripts/build-pics.mjs reads this file and adds the drawings to pics.ts: run it after a change. */
const PIC_OF: Record<string, string> = {
  苹果: '🍎', 水果: '🍎🍌🍇', 鸡蛋: '🥚', 面包: '🍞', 饺子: '🥟', 米饭: '🍚', 面条儿: '🍜', 牛奶: '🥛', 茶: '🍵', 书: '📖', 衣服: '👕', 钱: '💰',
  椅子: '🪑', 电视: '📺', 电脑: '💻', 手机: '📱', 猫: '🐈', 狗: '🐕', 火车: '🚂', 飞机: '✈️', 出租车: '🚕', 车: '🚗', 医院: '🏥', 学校: '🏫', 商店: '🏪',
  雨: '🌧️', 下雨: '🌧️', 雪: '❄️', 冷: '🥶', 热: '🥵', 病: '🤒', 生病: '🤒',
};
export const picOf = (w: Word): string | undefined => (Object.hasOwn(PIC_OF, w.key) ? PIC_OF[w.key] : undefined);
export const hasPicture = (w: Word) => !!(actionOf(w) || picOf(w));
