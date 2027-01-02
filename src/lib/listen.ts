import { Course } from './data';
import { LISTEN } from './listenData';
import type { Talk } from './teach';

// Longer conversations to listen to, from content/listen/. They are open from the start and hold nothing up.
export const listensOf = (c: Course, lv: number): Talk[] => LISTEN[`${c}-${lv}`] ?? [];
/** In saved progress. */
export const listenId = (c: Course, lv: number, k: number) => `listen-${c}-${lv}-${k}`;
