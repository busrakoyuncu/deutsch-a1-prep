import { describe, expect, it } from 'vitest';
import { checkBuild, checkWriting, filled, gapStarts, hasWords, lineOf } from './writing';

const verdict = (answers: string[], typed: string) => checkWriting(answers, typed).verdict;

describe('a typed answer', () => {
  it('is right without its full stop, comma or question mark', () => {
    expect(verdict(['Ja, ich komme.'], 'Ja ich komme')).toBe('right');
    expect(verdict(['Wie geht es dir?'], '  Wie  geht es dir ')).toBe('right');
  });
  it('is compared with every accepted answer', () => {
    expect(checkWriting(['Ich heiße Anna.', 'Mein Name ist Anna.'], 'Mein Name ist Anna')).toMatchObject({ right: true, answer: 'Mein Name ist Anna.' });
  });
  it('counts with other capitals or without German keys, and says so', () => {
    expect(checkWriting(['Das ist ein Tisch.'], 'das ist ein tisch')).toMatchObject({ right: true, verdict: 'capitals' });
    expect(checkWriting(['Ich heiße Anna.'], 'Ich heisse Anna')).toMatchObject({ right: true, verdict: 'keyboard' });
    expect(checkWriting(['Tschüss!'], 'Tschuess')).toMatchObject({ right: true, verdict: 'keyboard' });
  });
  it('does not take "sie" for "Sie", except at the start of a sentence', () => {
    expect(checkWriting(['Wie heißen Sie?'], 'Wie heißen sie?')).toMatchObject({ right: false, verdict: 'polite' });
    expect(checkWriting(['Sie wohnt hier.'], 'sie wohnt hier')).toMatchObject({ right: true });
    expect(checkWriting(['Ihnen'], 'ihnen', false)).toMatchObject({ right: false });
    expect(checkWriting(['Sie'], 'sie', true)).toMatchObject({ right: true, verdict: 'capitals' });
  });
  it('says where to look when it is not right', () => {
    expect(verdict(['schön'], 'schon')).toBe('umlaut');
    expect(checkWriting(['Ich habe eine Schwester.'], 'Ich habe eine Schwestr')).toMatchObject({ verdict: 'spelling', word: 'Schwestr' });
    expect(verdict(['Ich wohne in Berlin.'], 'Ich in Berlin wohne')).toBe('order');
    expect(verdict(['Ich wohne in Berlin.'], 'Ich wohne Berlin')).toBe('missing');
    expect(checkWriting(['Ich bin Lehrer.'], 'Ich bin ein Lehrer')).toMatchObject({ verdict: 'extra', word: 'ein' });
    expect(checkWriting(['Ich bin Lehrer.'], 'Ich habe Lehrer')).toMatchObject({ verdict: 'word', word: 'habe' });
    expect(verdict(['Ich bin Lehrer.'], 'Wo wohnst du?')).toBe('several');
  });
  it('does not accept another ending', () => {
    expect(checkWriting(['einen'], 'eine').right).toBe(false);
    expect(checkWriting(['ein'], 'eine').right).toBe(false);
  });
  it('knows whether a gap begins a sentence', () => {
    expect(['… wohnt hier.', 'Die Uhr ist neu. … ist teuer.', 'Kommst du nicht? – …!'].map(gapStarts)).toEqual([true, true, true]);
    expect(['Ich danke ….', 'Wo wohnen …?'].map(gapStarts)).toEqual([false, false]);
  });
  it('needs a word before it is looked at', () => {
    expect(hasWords(' . ')).toBe(false);
    expect(hasWords('ja')).toBe(true);
  });
});

describe('a sentence of tiles', () => {
  const item = { tiles: ['ich', 'komme', 'morgen'], end: '.', also: ['Morgen komme ich.'] };
  it('starts with a capital and ends with its mark', () => {
    expect(lineOf(item.tiles, item.end)).toBe('Ich komme morgen.');
    expect(filled('Ich … aus Spanien.', 'komme')).toBe('Ich komme aus Spanien.');
  });
  it('is right in every accepted order and wrong in any other', () => {
    expect(checkBuild(item, ['ich', 'komme', 'morgen'])).toBe(true);
    expect(checkBuild(item, ['morgen', 'komme', 'ich'])).toBe(true);
    expect(checkBuild(item, ['komme', 'ich', 'morgen'])).toBe(false);
  });
});
