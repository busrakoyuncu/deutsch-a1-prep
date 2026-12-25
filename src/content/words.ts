import type { Word } from './course-more';

let asked: Promise<Word[]> | undefined;
/** The word list of Learn A1. It is large, so it comes after the page. One that fails is asked for again. */
export function loadWords(): Promise<Word[]> {
  asked ??= import('../../content/course-more/words.json').then((file) => file.default as Word[]).catch((error: unknown) => {
    asked = undefined;
    throw error;
  });
  return asked;
}
