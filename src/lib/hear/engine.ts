import type { Course } from '../data';
import type { Said } from './score';

// Judges what the learner says, on the learner's own device. In the browser version only (engine.web.ts): the installed app
// would need a native module for it, so there the recording is compared by ear, or scored by Azure (src/lib/pron.ts).

/** One entry for every Chinese character, or for every word of a Spanish text. */
export type Result = { quiet: boolean; chars: ({ ch: string; /** In pinyin, or the word. */ want: string } & Said)[] };

export const canHear = (_c: Course) => false;
/** False for texts with digits, or with characters that are in no word list. */
export const canJudge = (_c: Course, _text: string, _pinyin?: string) => false;
/** Loads what is needed, so that the first answer comes sooner. */
export const warmUp = (_c: Course): Promise<void> => Promise.resolve();
/** pcm: 16 kHz mono. */
export const hear = (_c: Course, _pcm: Float32Array, _text: string, _pinyin?: string): Promise<Result> => Promise.reject(new Error('not here'));
