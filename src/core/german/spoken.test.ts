import { describe, expect, it } from 'vitest';
import { numberWord, ordinalStem, spoken } from './spoken';

describe('number words', () => {
  it.each([
    [0, 'null'], [1, 'eins'], [16, 'sechzehn'], [17, 'siebzehn'], [21, 'einundzwanzig'], [30, 'dreißig'], [45, 'fünfundvierzig'], [66, 'sechsundsechzig'], [77, 'siebenundsiebzig'],
    [100, 'einhundert'], [101, 'einhunderteins'], [118, 'einhundertachtzehn'], [180, 'einhundertachtzig'], [210, 'zweihundertzehn'], [1990, 'eintausendneunhundertneunzig'],
  ])('%i is %s', (value, word) => expect(numberWord(value)).toBe(word));

  it.each([[1, 'erst'], [3, 'dritt'], [7, 'siebt'], [8, 'acht'], [13, 'dreizehnt'], [20, 'zwanzigst'], [31, 'einunddreißigst']])('%i. is %s-', (value, stem) => expect(ordinalStem(value)).toBe(stem));
});

describe('text as it is said', () => {
  it.each([
    ['um 14.20 Uhr', 'um vierzehn Uhr zwanzig'],
    ['um 9.05 Uhr', 'um neun Uhr fünf'],
    ['um 1 Uhr', 'um ein Uhr'],
    ['um 20.00 Uhr', 'um zwanzig Uhr'],
    ['von 10 bis 19 Uhr', 'von zehn bis neunzehn Uhr'],
    ['für 1,99 Euro', 'für ein Euro neunundneunzig'],
    ['3,50 Euro', 'drei Euro fünfzig'],
    ['0,80 Euro', 'achtzig Cent'],
    ['Am 13. Mai.', 'Am dreizehnten Mai.'],
    ['Das ist der 3. Mai.', 'Das ist der dritte Mai.'],
    ['vom 3. bis zum 6. August', 'vom dritten bis zum sechsten August'],
    ['0151 30 72 64', 'null eins fünf eins, drei null, sieben zwei, sechs vier'],
    ['die U7 nicht', 'die U sieben nicht'],
    ['zu Ausgang B 12.', 'zu Ausgang B zwölf.'],
    ['nicht 54. 45!', 'nicht vierundfünfzig. fünfundvierzig!'],
    ['Wir sind um 8 da.', 'Wir sind um acht da.'],
    ['Ich suche Herrn Can.', 'Ich suche Herrn Dschan.'],
    ['Das kann er.', 'Das kann er.'],
  ])('%s', (text, said) => expect(spoken(text)).toBe(said));
});
