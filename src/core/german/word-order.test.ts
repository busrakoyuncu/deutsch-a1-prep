import { describe, expect, it } from 'vitest';
import { checkWordOrder, splitClauses } from './word-order';

const correct = [
  'In meiner Freizeit spiele ich Schach.',
  'Ich spiele in meiner Freizeit Schach.',
  'Am Samstag habe ich Geburtstag.',
  'Heute kann ich leider nicht kommen.',
  'Leider bin ich krank.',
  'Um acht Uhr beginnt der Kurs.',
  'Nach der Arbeit gehe ich nach Hause.',
  'Am Montag arbeite ich bis 18 Uhr.',
  'Wo wohnen Sie?',
  'Wie viel kostet das Brot?',
  'Um wie viel Uhr kommst du?',
  'Welche Sprachen sprechen Sie?',
  'Kommst du am Samstag?',
  'Können Sie mir bitte helfen?',
  'Ich möchte am Samstag ein Auto kaufen.',
  'Ich möchte gehen.',
  'Wir können zusammen essen gehen.',
  'Ich kann nicht kommen, weil ich krank bin.',
  'Ich möchte kochen und essen.',
  'Kannst du kommen und einen Kuchen mitbringen?',
  'Mein Bruder wohnt in Izmir.',
  'Für sie ist das kein Problem.',
  'Mit ihr gehe ich ins Kino.',
  'Das Essen ist sehr gut.',
  'Das Arbeiten macht Spaß.',
  'Danke, ich komme gern.',
  'Aber am Sonntag habe ich Zeit.',
  'Dort kann man gut essen.',
  'Bitte bringen Sie Ihren Ausweis mit.',
  'Im Sommer fahren wir in die Türkei.',
  'Wann beginnt der Kurs?',
  'Jeden Morgen trinke ich Kaffee.',
  'Wenn du Zeit hast, komm bitte.',
];

const wrong: [string, string][] = [
  ['In meiner Freizeit ich spiele Schach.', 'verb-second'],
  ['Am Samstag ich habe Geburtstag.', 'verb-second'],
  ['Heute ich kann nicht kommen.', 'verb-second'],
  ['Leider ich bin krank.', 'verb-second'],
  ['Nach der Arbeit ich gehe nach Hause.', 'verb-second'],
  ['Aber am Sonntag ich habe Zeit.', 'verb-second'],
  ['Jeden Morgen ich trinke Kaffee.', 'verb-second'],
  ['Im Sommer wir fahren in die Türkei.', 'verb-second'],
  ['Ich heute komme nicht.', 'verb-second'],
  ['Ich gerne spiele Schach.', 'verb-second'],
  ['Wo du wohnst?', 'question-order'],
  ['Wann du kommst nach Hause?', 'question-order'],
  ['Wie viel Geld du brauchst?', 'question-order'],
  ['Ich möchte kaufen ein Auto.', 'infinitive-end'],
  ['Können Sie helfen mir bitte?', 'infinitive-end'],
  ['Wir können essen zusammen Pizza.', 'infinitive-end'],
];

describe('word order', () => {
  it.each(correct)('does not complain about "%s"', (sentence) => {
    expect(checkWordOrder(sentence).status).not.toBe('error');
  });

  it.each(wrong)('finds the mistake in "%s"', (sentence, issue) => {
    expect(checkWordOrder(sentence)).toMatchObject({ status: 'error', issue });
  });

  it('suggests the repaired sentence', () => {
    expect(checkWordOrder('In meiner Freizeit ich spiele Schach.').suggestion).toBe('In meiner Freizeit spiele ich Schach.');
    expect(checkWordOrder('Ich heute komme nicht.').suggestion).toBe('Ich komme heute nicht.');
  });

  it('is confident about the basic correct patterns', () => {
    const sure = correct.slice(0, 15).map((sentence) => checkWordOrder(sentence).status);
    expect(sure.filter((status) => status === 'ok').length).toBeGreaterThanOrEqual(13);
  });
});

it('splits a message into clauses', () => {
  expect(splitClauses('Hallo Anna,\nich bin krank. Ich kann nicht kommen, aber am Montag habe ich Zeit.\nBis bald')).toEqual([
    'Hallo Anna,', 'ich bin krank.', 'Ich kann nicht kommen', 'aber am Montag habe ich Zeit.', 'Bis bald',
  ]);
});
