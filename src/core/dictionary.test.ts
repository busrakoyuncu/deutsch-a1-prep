import { describe, expect, it } from 'vitest';
import type { Word } from '@/content/course-more';
import { dictionaryOf, findTexts, findWords, labelOf, lookUp, piecesOf } from './dictionary';

const words: Word[] = [
  { de: 'Sie', meaning: { en: 'you (polite)' } },
  { de: 'sie', meaning: { en: 'she; they' } },
  { de: 'fahren', meaning: { en: 'to go (by car)' }, forms: ['fährst', 'fährt'] },
  { de: 'einkaufen', meaning: { en: 'to go shopping' } },
  { de: 'gehen', meaning: { en: 'to go; <de>Wie geht es?</de> = How are you?' } },
  { de: 'Tisch', article: 'der', plural: 'Tische', meaning: { en: 'table' } },
  { de: 'schön', meaning: { en: 'beautiful' } },
  { de: 'Gemüse', article: 'das', meaning: { en: 'vegetables' } },
];
const dictionary = dictionaryOf(words);
const found = (text: string, starts = false) => lookUp(dictionary, text, starts).map(labelOf);

describe('looking up a word', () => {
  it('finds every form of it', () => {
    expect(found('fährst')).toEqual(['fahren']);
    expect(found('Tische')).toEqual(['der Tisch']);
    expect(found('Haus')).toEqual([]);
  });
  it('knows that a capital at the start of a sentence says nothing', () => {
    expect(found('Fährst', true)).toEqual(['fahren']);
    expect(found('Sie', true)).toEqual(['Sie', 'sie']);
    expect(found('Sie')).toEqual(['Sie']);
    expect(found('sie')).toEqual(['sie']);
  });
  it('cuts a text into words and loses nothing', () => {
    const text = 'Ja! Die E-Mail ist da: Sie kommt.';
    const pieces = piecesOf(text);
    expect(pieces.map((piece) => piece.text).join('')).toBe(text);
    expect(pieces.filter(({ word }) => word).map((piece) => piece.text)).toEqual(['Ja', 'Die', 'E-Mail', 'ist', 'da', 'Sie', 'kommt']);
    expect(pieces.filter(({ word, starts }) => word && starts).map((piece) => piece.text)).toEqual(['Ja', 'Die', 'Sie']);
  });
});

describe('searching', () => {
  const search = (query: string) => findWords(words, query).map(labelOf);
  it('finds German with or without its dots, and English', () => {
    for (const query of ['schön', 'schon', 'schoen', 'SCHÖN', 'beautiful', 'beau']) expect(search(query)).toEqual(['schön']);
    expect(search('gemuese')).toEqual(['das Gemüse']);
    expect(search('table')).toEqual(['der Tisch']);
    for (const query of ['go', 'to go']) expect(search(query)).toEqual(['gehen', 'fahren', 'einkaufen']);
    expect(search('der Tisch')).toEqual(['der Tisch']);
  });
  it('finds only words that begin so, and nothing for nothing', () => {
    expect(search('able')).toEqual([]);
    expect(search('  ')).toEqual([]);
    expect(search('(')).toEqual([]);
    expect(findTexts([{ item: 1, texts: ['a (b'] }], '?')).toEqual([]);
  });
  it('puts a text first when the word is in its title', () => {
    expect(findTexts([{ item: 'text', texts: ['Other', 'the dative'] }, { item: 'title', texts: ['The dative: me', ''] }], 'dative')).toEqual(['title', 'text']);
  });
});
