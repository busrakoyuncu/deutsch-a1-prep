import { describe, expect, it } from 'vitest';
import type { FormExercise, FormField } from '../content/schema';
import { checkForm } from './form';
import { parseGermanDate, sameDate } from './german/dates';

const t = { en: '-' };
const field = (id: string, kind: FormField['kind'], accepted: string[], options?: string[]): FormField => ({ id, label: id, meaning: t, kind, accepted, options });

const form: FormExercise = {
  id: 'test', type: 'form', track: 'a1', level: 'A1', examPart: 'S1', topic: 'lernen', tags: [], difficulty: 1, pool: 'practice', reviewStatus: 'draft',
  title: 'Test', formTitle: 'Anmeldung', explanation: t,
  situation: 'Ihr Freund Deniz Aydın kommt aus Izmir und wohnt in der Gartenstraße 12 in 12043 Berlin. Er ist am 17.4.1993 geboren. Der Kurs beginnt am Donnerstag, nicht am Dienstag.',
  fields: [
    { id: 'vorname', label: 'Vorname', meaning: t, kind: 'text', given: 'Deniz' },
    field('nachname', 'text', ['Aydın']),
    field('geburtsdatum', 'date', ['17.4.1993']),
    field('geburtsort', 'text', ['Izmir']),
    field('strasse', 'text', ['Gartenstraße 12', 'Gartenstr. 12']),
    field('plz', 'number', ['12043']),
    field('tag', 'text', ['Donnerstag']),
    field('kurs', 'choice', ['Abend'], ['Morgen', 'Abend']),
  ],
};
const right = { nachname: 'Aydın', geburtsdatum: '17.04.1993', geburtsort: 'Izmir', strasse: 'Gartenstraße 12', plz: '12043', tag: 'Donnerstag', kurs: 'Abend' };
const one = (id: string, value: string) => checkForm(form, { ...right, [id]: value }).find((r) => r.fieldId === id)!;

describe('form marking', () => {
  it('accepts a fully correct form', () => {
    expect(checkForm(form, right).every((r) => r.correct && !r.spelling)).toBe(true);
  });

  it.each(['Donerstach', 'donnastag', 'Donnerstg'])('forgives the spelling "%s"', (value) => {
    expect(one('tag', value)).toMatchObject({ correct: true, spelling: true });
  });

  it.each(['Dienstag', 'Sonntag', 'Samstag', 'Dinstag'])('does not take %s for Donnerstag', (value) => {
    expect(one('tag', value).correct).toBe(false);
  });

  it.each([['geburtsort', 'in Izmir'], ['geburtsort', 'aus Izmir'], ['strasse', 'in der Gartenstraße 12'], ['strasse', 'Gartenstraße Nr. 12'], ['strasse', 'Gartenstr. Nr 12'], ['tag', 'am Donnerstag'], ['nachname', 'Herr Aydın'], ['nachname', 'von Herrn Aydin'], ['nachname', 'Hr. Aydin']])(
    'accepts the answer of %s with the small words around it: "%s"',
    (id, value) => {
      expect(one(id, value)).toMatchObject({ correct: true, spelling: true });
    },
  );

  it.each([['geburtsort', 'in Berlin'], ['geburtsort', 'in'], ['strasse', 'Gartenstraße Nr. 21'], ['tag', 'am Dienstag'], ['nachname', 'von Deniz'], ['nachname', 'Herr Deniz'], ['nachname', 'Frau'], ['tag', 'Fr.']])(
    'small words around it do not make a wrong answer of %s right: "%s"',
    (id, value) => {
      expect(one(id, value).correct).toBe(false);
    },
  );

  it('accepts names typed without Turkish or German letters', () => {
    expect(one('nachname', 'Aydin').correct).toBe(true);
    expect(one('strasse', 'Gartenstrasse 12').correct).toBe(true);
  });

  it('recognises an answer that belongs in another field', () => {
    expect(one('nachname', 'Deniz')).toMatchObject({ correct: false, tag: 'form.wrong-field', belongsTo: 'vorname' });
    expect(one('geburtsort', '17.4.1993')).toMatchObject({ tag: 'form.wrong-field', belongsTo: 'geburtsdatum' });
    expect(one('plz', 'Izmir')).toMatchObject({ tag: 'form.wrong-field', belongsTo: 'geburtsort' });
  });

  it('is strict with numbers', () => {
    expect(one('plz', '12034')).toMatchObject({ correct: false, tag: 'form.number' });
    expect(one('strasse', 'Gartenstraße 21').correct).toBe(false);
    expect(one('geburtsdatum', '17.4.1983')).toMatchObject({ correct: false, tag: 'form.number' });
  });

  it('spots day and month in the wrong order', () => {
    expect(one('geburtsdatum', '4.17.1993')).toMatchObject({ correct: false, tag: 'form.date-order' });
  });

  it('marks empty fields and wrong choices', () => {
    expect(one('geburtsort', ' ')).toMatchObject({ correct: false, tag: 'form.empty' });
    expect(one('kurs', 'Morgen')).toMatchObject({ correct: false, tag: 'form.wrong-info' });
  });
});

// A second sheet for what the first one does not have: numbers as words, prices, times, phone numbers, short answers.
const sheet: FormExercise = {
  ...form,
  id: 'sheet',
  situation: 'Amira Haddad ist Lehrerin und verheiratet. Sie kommt mit vier Personen, isst keinen Fisch und zahlt 45 Euro. Der Kurs K 210 beginnt am 1. Februar um 16.30 Uhr.',
  fields: [
    field('personen', 'number', ['4', 'vier']),
    field('alter', 'number', ['10', 'zehn', 'zehn Jahre']),
    field('stock', 'number', ['3', 'dritter', 'dritten', 'dritter Stock', 'im dritten Stock']),
    field('allein', 'number', ['1', 'eine', 'eins', 'allein']),
    field('preis', 'number', ['45', '45 Euro', '45 €']),
    field('telefon', 'number', ['0151 2345678']),
    field('uhr', 'number', ['16.30', '16:30', '16.30 Uhr']),
    field('jahr', 'number', ['2015']),
    field('essen', 'text', ['Fisch', 'keinen Fisch']),
    field('stand', 'text', ['verheiratet']),
    field('grund', 'text', ['Kopfschmerzen', 'seit drei Tagen Kopfschmerzen']),
    field('vater', 'text', ['Emre Yıldız', 'Yıldız']),
    field('nummer', 'text', ['K 210', 'K210', '210']),
    field('haus', 'text', ['Lindenstraße 24', 'Lindenstr. 24']),
    field('ort', 'text', ['Hamburg']),
    field('beruf', 'text', ['Koch']),
    field('beginn', 'date', ['1.2.']),
    field('geburt', 'date', ['5.3.1994']),
  ],
};
const on = (id: string, value: string) => checkForm(sheet, { [id]: value }).find((r) => r.fieldId === id)!;

describe('numbers on a form', () => {
  it.each([
    ['personen', '4'], ['personen', 'vier'], ['personen', 'Vier'], ['personen', '4 Personen'], ['personen', 'vier Personen'],
    ['alter', '10 Jahre alt'], ['alter', 'zehn Jahre alt'], ['allein', 'eine Person'], ['allein', 'ein Person'], ['allein', 'allein'],
    ['stock', '3.'], ['stock', '3. Stock'], ['stock', 'im 3. Stock'], ['stock', 'dritte Etage'], ['stock', 'drei'],
    ['preis', '45 Euro'], ['preis', '45,00 €'], ['preis', '45.00'], ['preis', '45,- €'], ['preis', 'fünfundvierzig Euro'],
    ['telefon', '01512345678'], ['telefon', '0151/2345678'], ['telefon', '0151-234 56 78'], ['telefon', '+49 151 2345678'], ['telefon', '0049 151 2345678'], ['telefon', '+49 (0)151 2345678'],
    ['uhr', '16:30'], ['uhr', '16,30'], ['uhr', '16.30 Uhr'], ['uhr', '16 Uhr 30'], ['uhr', 'um 16:30 Uhr'],
    ['jahr', '2015'], ['jahr', 'seit 2015'],
  ])('%s: takes "%s"', (id, value) => {
    expect(on(id, value)).toMatchObject({ correct: true });
  });

  it.each([
    ['personen', '5'], ['personen', '3'], ['personen', '44'], ['personen', 'fünf'], ['personen', 'viel'], ['personen', 'hier'], ['personen', 'x'], ['personen', '?'],
    ['personen', 'vier oder fünf'], ['personen', '4 Erwachsene und 2 Kinder'],
    ['alter', 'neun'], ['alter', 'elf Jahre'], ['alter', 'zwei Jahre'], ['alter', '100'],
    ['stock', 'erster'], ['stock', 'erster Stock'], ['stock', 'im ersten Stock'], ['stock', '2. Stock'], ['allein', 'zwei'], ['allein', 'alle'],
    ['preis', '4,5'], ['preis', '4.5'], ['preis', '4 Euro 5'], ['preis', '45,50'], ['preis', '54'],
    ['telefon', '0151 2345679'], ['telefon', '151 2345678'],
    ['uhr', '1.630'], ['uhr', '163.0'], ['uhr', '6.30'], ['uhr', '16.03'],
    ['jahr', '20:15'], ['jahr', '20.15'], ['jahr', '2.015'], ['jahr', '2051'],
  ])('%s: does not take "%s"', (id, value) => {
    expect(on(id, value).correct).toBe(false);
  });

  it('forgives a missing umlaut in a number word, and says so', () => {
    expect(checkForm({ ...sheet, fields: [field('kinder', 'number', ['5', 'fünf'])] }, { kinder: 'funf' })[0]).toMatchObject({ correct: true });
    expect(checkForm({ ...sheet, fields: [field('kinder', 'number', ['5', 'fünf'])] }, { kinder: 'fuenf Kinder' })[0]).toMatchObject({ correct: true });
  });
});

describe('words on a form', () => {
  it.each([
    ['essen', 'Fich'], ['essen', 'keinen Fish'], ['stand', 'verheirated'], ['stand', 'verheiratet.'],
    ['grund', 'Kopfschmerzen seit drei Tagen'], ['grund', 'Kopfschmertzen'], ['vater', 'Yıldız Emre'], ['vater', 'Emre Yildiz'], ['vater', 'Emre Yildis'],
    ['nummer', 'k-210'], ['haus', 'Linden Straße 24'], ['haus', 'Lindenstrase 24'],
    ['ort', 'Hamburg'], ['ort', 'Hamburk'], ['ort', 'Amburg'], ['beruf', 'Coch'], ['beruf', 'Kohc'],
  ])('%s: takes "%s"', (id, value) => {
    expect(on(id, value)).toMatchObject({ correct: true });
  });

  it.each([
    ['essen', 'Fleisch'], ['essen', 'Milch'], ['essen', 'Tisch'], ['essen', 'keine Milch'],
    ['stand', 'unverheiratet'], ['stand', 'geheiratet'], ['stand', 'ledig'],
    ['grund', 'seit zwei Tagen Kopfschmerzen'], ['grund', 'seit vier Tagen Kopfschmerzen'], ['grund', 'Bauchschmerzen'],
    ['vater', 'Emre Yildirim'], ['vater', 'Emine Yildiz'], ['vater', 'Deniz Yildiz'], ['vater', 'Emre'],
    ['nummer', 'L 210'], ['nummer', 'A 210'], ['nummer', 'KK 210'], ['nummer', 'K 201'], ['nummer', 'K'],
    ['haus', 'Lindenstraße 24a'], ['haus', 'Lindenstraße 42'], ['haus', 'Lindenstraße'], ['haus', 'Gartenstraße 24'],
    ['ort', 'Homburg an der Saar'], ['ort', 'Berlin'], ['beruf', 'Loch'], ['beruf', 'Lehrerin'],
  ])('%s: does not take "%s"', (id, value) => {
    expect(on(id, value).correct).toBe(false);
  });

  it('does not blame a short answer on a number field', () => {
    expect(on('nummer', 'K').tag).toBe('form.wrong-info');
  });
});

describe('dates on a form', () => {
  it.each([
    ['beginn', '1.2.'], ['beginn', '01.02'], ['beginn', '1. Februar'], ['beginn', 'am 1. Februar'], ['beginn', 'ab 1.2.'], ['beginn', 'Montag, 1. Februar'], ['beginn', '1. Feb'],
    ['geburt', '5.3.1994'], ['geburt', 'am 5.3.1994'], ['geburt', '5.3.1994 in Ankara'], ['geburt', '5. März 1994'], ['geburt', '5 Mar 1994'], ['geburt', '5. März, 1994'], ['geburt', '05.03.94'],
  ])('%s: takes "%s"', (id, value) => {
    expect(on(id, value)).toMatchObject({ correct: true });
  });

  it.each([
    ['beginn', '2.1.'], ['beginn', '1. März'], ['beginn', 'am 2. Februar'], ['beginn', 'Februar'], ['beginn', '1.2. bis 3.2.'], ['beginn', '1. Februar um 16 Uhr'],
    ['geburt', '5.3.1995'], ['geburt', '3.5.1994'], ['geburt', '5.3.'], ['geburt', 'am 5.4.1994'],
  ])('%s: does not take "%s"', (id, value) => {
    expect(on(id, value).correct).toBe(false);
  });

  it('still names day and month in the wrong order when words stand around the date', () => {
    expect(on('geburt', 'am 3.5.1994')).toMatchObject({ correct: false, tag: 'form.date-order' });
  });
});

describe('date reading', () => {
  it.each(['17.4.1993', '17.04.1993', '17.04.93', '17/4/1993', '17. April 1993', '17 april 1993', '1993-04-17'])('reads %s', (value) => {
    expect(parseGermanDate(value)).toMatchObject({ day: 17, month: 4, year: 1993 });
  });

  it('takes a year with two digits for any century', () => {
    const wanted = (value: string) => parseGermanDate(value)!;
    // A birthday in 1935 and a passport that runs until 2035 are both written "35".
    expect(sameDate(wanted('12.03.35'), wanted('12.03.1935'))).toBe(true);
    expect(sameDate(wanted('12.03.35'), wanted('12.03.2035'))).toBe(true);
    expect(sameDate(wanted('12. März 35'), wanted('12.03.1935'))).toBe(true);
    expect(sameDate(wanted('12.03.36'), wanted('12.03.1935'))).toBe(false);
    // Four digits are taken as written.
    expect(sameDate(wanted('12.03.2035'), wanted('12.03.1935'))).toBe(false);
    expect(sameDate(wanted('12.04.35'), wanted('12.03.1935'))).toBe(false);
  });

  it('reads a date without a year', () => {
    expect(parseGermanDate('3. März')).toEqual({ day: 3, month: 3, year: undefined });
    expect(parseGermanDate('3.3.')).toEqual({ day: 3, month: 3, year: undefined });
  });

  it('rejects text', () => {
    expect(parseGermanDate('morgen')).toBeUndefined();
  });
});
