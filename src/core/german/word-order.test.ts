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
  // The word in front belongs to the subject.
  'Auch ich komme gern.',
  'Nur du kannst mir helfen.',
  // Side clauses: the verb at the end is right there.
  'Da ich krank bin, kann ich nicht kommen.',
  'Seit ich hier bin, lerne ich Deutsch.',
  'Bis du kommst, warte ich.',
  'Wie du weißt, habe ich am Samstag Geburtstag.',
  'Wie du willst.',
  'Was ich mitbringen soll, weiß ich nicht.',
  'Wenn ich Zeit habe komme ich.',
  // A polite word after the infinitive, and a side clause without its comma.
  'Können Sie mir helfen bitte?',
  'Kannst du mich anrufen bitte?',
  'Ich möchte bezahlen bitte.',
  'Ich möchte wissen wann der Kurs beginnt.',
  'Können Sie mir sagen wie viel der Kurs kostet?',
  'Kannst du mir sagen ob du kommst?',
  'Du kannst kommen wann du willst.',
  // Short answers without a verb.
  'Ich auch, danke.',
  'Ich gerne, danke!',
  'Da wohne ich seit drei Jahren.',
  'Seit Montag bin ich krank.',
  'Bis Samstag bleibe ich in Berlin.',
  'Ich hätte gern einen Kaffee.',
  'Einen Kaffee hätte ich gern.',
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
  ['Er auch kommt.', 'verb-second'],
  ['Was es kostet?', 'question-order'],
  ['Seit Montag ich bin krank.', 'verb-second'],
  ['Ich gern hätte einen Kaffee.', 'verb-second'],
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

  it('leaves the full stop and the question mark at the end of the repaired sentence', () => {
    expect(checkWordOrder('Er auch kommt.').suggestion).toBe('Er kommt auch.');
    expect(checkWordOrder('Was es kostet?').suggestion).toBe('Was kostet es?');
    expect(checkWordOrder('Wann du kommst?').suggestion).toBe('Wann kommst du?');
  });

  it('is confident about the basic correct patterns', () => {
    const sure = correct.slice(0, 15).map((sentence) => checkWordOrder(sentence).status);
    expect(sure.filter((status) => status === 'ok').length).toBeGreaterThanOrEqual(13);
  });
});

describe('splitting a message into clauses', () => {
  it('ends a sentence at a full stop and at a line break', () => {
    expect(splitClauses('Hallo Anna,\nIch bin krank. Ich kann nicht kommen, aber am Montag habe ich Zeit.\nBis bald')).toEqual([
      'Hallo Anna,', 'Ich bin krank.', 'Ich kann nicht kommen', 'aber am Montag habe ich Zeit.', 'Bis bald',
    ]);
  });

  it('keeps a line that goes on in small letters with the line before it', () => {
    expect(splitClauses('Liebe Anna,\nich komme am Samstag. Ich hoffe, dass\ndu auch kommst.\nViele Grüße\nDeniz')).toEqual([
      'Liebe Anna, ich komme am Samstag.', 'Ich hoffe, dass du auch kommst.', 'Viele Grüße', 'Deniz',
    ]);
    expect(splitClauses('Ich komme morgen.\nkannst du auch kommen?')).toEqual(['Ich komme morgen.', 'kannst du auch kommen?']);
  });

  it('does not end a sentence at the point of a date', () => {
    expect(splitClauses('Kannst du am 5. Mai kommen? Ich habe am 3. Geburtstag.')).toEqual(['Kannst du am 5. Mai kommen?', 'Ich habe am 3. Geburtstag.']);
  });
});
