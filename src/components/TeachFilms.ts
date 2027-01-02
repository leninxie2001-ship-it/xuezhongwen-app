import type { Part } from './teachKit';
import { FILMS_1 } from './TeachFilms1';
import { FILMS_2 } from './TeachFilms2';

/** The films of the grammar points, by course and title (the first title in content/teach/). A new one only needs a line in one of these lists. */
export const TEACH_FILMS: Record<string, Part[]> = { ...FILMS_1, ...FILMS_2 };
