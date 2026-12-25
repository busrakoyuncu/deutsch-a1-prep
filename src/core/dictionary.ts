import type { Word } from '@/content/course-more';

/** "der Tisch" or "gehen". No two words of the list have the same one, so a saved word is kept by it. */
export const labelOf = (word: Pick<Word, 'de' | 'article'>): string => (word.article ? `${word.article} ${word.de}` : word.de);

const small = (text: string) => (text[0] ?? '').toLocaleLowerCase('de') + text.slice(1);

export type Dictionary = ReadonlyMap<string, Word[]>;

export function dictionaryOf(words: Word[]): Dictionary {
  const found = new Map<string, Word[]>();
  for (const word of words) for (const form of new Set([word.de, ...(word.plural ? [word.plural] : []), ...(word.forms ?? [])])) found.set(form, [...(found.get(form) ?? []), word]);
  return found;
}

/** What a word of a text can be. At the start of a sentence every word has a capital, so there "Sie" can also be "sie". */
export function lookUp(dictionary: Dictionary, text: string, starts: boolean): Word[] {
  const exact = dictionary.get(text) ?? [];
  const other = starts || exact.length === 0 ? (dictionary.get(small(text)) ?? []) : [];
  return [...new Set([...exact, ...other])];
}

export interface Piece {
  text: string;
  /** A word, and not what stands between words. */
  word: boolean;
  starts: boolean;
  at: number;
}

/** A German text cut into its words and what stands between them. */
export function piecesOf(text: string): Piece[] {
  let at = 0;
  return text.split(/(\p{L}+(?:-\p{L}+)*)/u).flatMap((part, i) => {
    const piece = { text: part, word: i % 2 === 1, starts: /(^|[.!?:–])\s*$/.test(text.slice(0, at)), at };
    at += part.length;
    return part ? [piece] : [];
  });
}

/** Without capitals, dots and marks, so "Uhr", "uhr" and "schoen", "schön", "schon" are all found. */
const plain = (text: string) => text.replace(/<\/?de>/g, '').toLocaleLowerCase('de').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
const spellings = (query: string) => { const text = plain(query.trim()); return [...new Set([text, text.replace(/([aou])e/g, '$1')])].filter(Boolean); };
const beginsIn = (text: string, wanted: string[]) => wanted.some((one) => ` ${plain(text).replace(/[^\p{L}\p{N}]+/gu, ' ')}`.includes(` ${one}`));

/** The best ones first: the word itself, then words that begin so, then an English meaning. */
export function findWords(words: Word[], query: string): Word[] {
  const wanted = spellings(query);
  if (wanted.length === 0) return [];
  const rank = (word: Word) => {
    const forms = [labelOf(word), word.de, word.plural ?? '', ...(word.forms ?? [])].map(plain);
    if (forms.some((form) => wanted.includes(form))) return 0;
    const meaning = plain(word.meaning.en).replace(/^(to|the) /, '');
    const english = wanted[0]!.replace(/^(to|the) /, '');
    // "to go" is the whole meaning of one word and only the beginning of "to go shopping".
    if (meaning === english || (meaning.startsWith(english) && /^[,;]/.test(meaning.slice(english.length)))) return 1;
    if (meaning.startsWith(`${english} `)) return 2;
    if (forms.some((form) => wanted.some((one) => form.startsWith(one)))) return 3;
    return beginsIn(word.meaning.en, wanted) ? 4 : 5;
  };
  return words.map((word) => ({ word, rank: rank(word) })).filter(({ rank }) => rank < 5).sort((a, b) => a.rank - b.rank).map(({ word }) => word);
}

/** Topics whose title, text or examples have the word. `texts` stand in the order of their weight. */
export function findTexts<T>(items: { item: T; texts: string[] }[], query: string): T[] {
  const wanted = spellings(query);
  if (wanted.length === 0) return [];
  return items
    .map(({ item, texts }) => ({ item, at: texts.findIndex((text) => beginsIn(text, wanted)) }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => a.at - b.at)
    .map(({ item }) => item);
}
