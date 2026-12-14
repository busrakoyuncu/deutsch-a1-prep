import { describe, expect, it } from 'vitest';
import type { FormExercise, FormField } from '../content/schema';
import { checkForm } from './form';
import { parseGermanDate } from './german/dates';

const t = { tr: '-', en: '-' };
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

describe('date reading', () => {
  it.each(['17.4.1993', '17.04.1993', '17.04.93', '17/4/1993', '17. April 1993', '17 april 1993', '1993-04-17'])('reads %s', (value) => {
    expect(parseGermanDate(value)).toEqual({ day: 17, month: 4, year: 1993 });
  });

  it('reads a date without a year', () => {
    expect(parseGermanDate('3. März')).toEqual({ day: 3, month: 3, year: undefined });
    expect(parseGermanDate('3.3.')).toEqual({ day: 3, month: 3, year: undefined });
  });

  it('rejects text', () => {
    expect(parseGermanDate('morgen')).toBeUndefined();
  });
});
