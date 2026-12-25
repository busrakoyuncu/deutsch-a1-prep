import { editDistance } from './german/text';

/**
 * What the app says about a word or a sentence that was typed.
 * - `right`: as it should be. Full stops, commas and question marks are never counted.
 * - `capitals`: right, only capital and small letters differ. It counts, and the right spelling is shown.
 * - `keyboard`: right, written with ae, oe, ue or ss. It counts too.
 * Everything else is not right yet, and says where to look.
 */
export type WritingVerdict = 'right' | 'capitals' | 'keyboard' | 'polite' | 'umlaut' | 'spelling' | 'order' | 'missing' | 'extra' | 'word' | 'several';

export interface Writing {
  right: boolean;
  verdict: WritingVerdict;
  /** The accepted answer that is closest to what was typed. */
  answer: string;
  /** The typed word to look at again. */
  word?: string;
}

const wordsOf = (text: string): string[] =>
  text.normalize('NFC').replace(/['’‘`´-]/g, '').replace(/[.,!?;:"„“”»«…()]/g, ' ').trim().split(/\s+/).filter(Boolean);
const small = (text: string) => text.toLocaleLowerCase('de');
const written = (text: string) => small(text).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const bare = (text: string) => small(text).replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
const same = (a: string[], b: string[], by: (text: string) => string = (text) => text) => a.length === b.length && a.every((word, i) => by(word) === by(b[i]!));

/** With these words a capital letter changes the meaning: "Sie" is "you", "sie" is "she" or "they". */
const polite = /^(sie|ihnen|ihr(e[nmrs]?)?)$/;

/** What is left of a list after every word of another list was taken out once. */
function without(words: string[], taken: string[]): string[] {
  const left = [...taken];
  return words.filter((word) => {
    const at = left.findIndex((other) => written(other) === written(word));
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}

function compare(answer: string, typed: string[], starts: boolean): Writing {
  const wanted = wordsOf(answer);
  const result = (verdict: WritingVerdict, word?: string): Writing => ({ right: verdict === 'right' || verdict === 'capitals' || verdict === 'keyboard', verdict, answer, ...(word !== undefined && { word }) });

  if (same(wanted, typed)) return result('right');
  if (same(wanted, typed, written)) {
    // The first word of a sentence has a capital anyway, so there the letter says nothing.
    const turned = typed.find((word, i) => polite.test(small(word)) && word[0] !== wanted[i]![0] && (i > 0 || !starts));
    if (turned) return result('polite', turned);
    return result(same(wanted, typed, small) ? 'capitals' : 'keyboard');
  }

  const extra = without(typed, wanted);
  const missing = without(wanted, typed);
  if (extra.length === 0 && missing.length === 0) return result('order');
  if (extra.length === 0) return result('missing');
  if (missing.length === 0) return result('extra', extra[0]);
  if (extra.length > 1 || missing.length > 1) return result('several');
  const [word, target] = [extra[0]!, missing[0]!];
  if (bare(word) === bare(target)) return result('umlaut', word);
  const close = editDistance(written(word), written(target));
  if (target.length >= 4 && close <= (target.length >= 8 ? 2 : 1)) return result('spelling', word);
  return result('word', word);
}

const rank: Record<WritingVerdict, number> = { right: 0, capitals: 1, keyboard: 2, polite: 3, umlaut: 4, spelling: 5, order: 6, missing: 7, extra: 7, word: 8, several: 9 };

/**
 * Compares what was typed with every accepted answer and speaks about the closest one.
 * `starts` says whether the answer begins a sentence. One word in the middle of a sentence does not.
 */
export function checkWriting(answers: string[], text: string, starts = true): Writing {
  const typed = wordsOf(text);
  return answers.map((answer) => compare(answer, typed, starts)).sort((a, b) => rank[a.verdict] - rank[b.verdict])[0]!;
}

/** Whether something was typed that can be looked at at all. */
export const hasWords = (text: string): boolean => wordsOf(text).length > 0;

/** Whether a gap stands at the beginning of a sentence, where every word has a capital. */
export const gapStarts = (text: string): boolean => /(^|[.!?–]\s*)…/.test(text);

/** The sentence of a gap, with the gap filled. */
export const filled = (text: string, answer: string): string => text.replace('…', answer);

/** The words of a sentence as one line, the way it is shown: a capital at the start and the mark at the end. */
export const lineOf = (tiles: string[], end: string): string => {
  const line = tiles.join(' ');
  return `${line.charAt(0).toLocaleUpperCase('de')}${line.slice(1)}${end}`;
};

/** Whether the words stand in a right order. Two tiles with the same word may swap places. */
export function checkBuild({ tiles, end, also }: { tiles: string[]; end: string; also: string[] }, placed: string[]): boolean {
  const said = wordsOf(lineOf(placed, end));
  return [lineOf(tiles, end), ...also].some((sentence) => same(wordsOf(sentence), said, small));
}
