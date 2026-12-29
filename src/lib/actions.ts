import type { Word } from './data';

/** The moving pictures of the bear, drawn in src/components/ActionPic.tsx. */
export type Action = 'sleep' | 'getup' | 'eat' | 'drink' | 'cook' | 'buy' | 'wear' | 'sit' | 'drive' | 'phone'
  | 'look' | 'listen' | 'speak' | 'read' | 'write' | 'sing' | 'search' | 'give' | 'play' | 'work';

/** Which words have one, by word id (Word.key). Only words whose meaning the picture shows without doubt. */
const ACTION_OF: Record<string, Action> = {
  睡觉: 'sleep', 睡: 'sleep', 起床: 'getup', 吃: 'eat', 喝: 'drink', 做饭: 'cook', 买: 'buy', 穿: 'wear', 坐: 'sit', 开车: 'drive', 打电话: 'phone',
  看: 'look', 听: 'listen', 说: 'speak', 说话: 'speak', 读: 'read', 读书: 'read', 写: 'write', 唱: 'sing', 找: 'search', 给: 'give', 玩: 'play', 工作: 'work',
};
export const actionOf = (w: Word): Action | undefined => (Object.hasOwn(ACTION_OF, w.key) ? ACTION_OF[w.key] : undefined);
