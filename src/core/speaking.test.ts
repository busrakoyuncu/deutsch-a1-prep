import { describe, expect, it } from 'vitest';
import { checkTurn, isReaction, isRequest, joinHeard, questionKind, replyTo, SPEAK_MAX, speakLevels, usesWord, type SpeakFinding } from './speaking';

const of = (findings: SpeakFinding[], kind: SpeakFinding['kind']) => findings.find((finding) => finding.kind === kind);

describe('the kind of question', () => {
  it.each([
    ['Was essen Sie zum Frühstück?', 'was'],
    ['was essen sie zum frühstück', 'was'],
    ['Wann frühstückst du', 'wann'],
    ['Um wie viel Uhr stehen Sie auf?', 'wann'],
    ['Wie spät ist es?', 'wann'],
    ['Wo ist hier ein Supermarkt', 'wo'],
    ['Wohin fahren Sie im Sommer?', 'wohin'],
    ['Wie groß ist Ihre Wohnung', 'wie'],
    ['Wie viele Kinder hast du?', 'wie-viel'],
    ['Wie lange dauert der Deutschkurs', 'wie-lange'],
    ['Seit wann lernen Sie Deutsch?', 'wie-lange'],
    ['Wie oft gehst du ins Restaurant', 'wie-oft'],
    ['Welche Sprachen sprechen Sie?', 'welche'],
    ['In welcher Stadt wohnen Sie?', 'welche'],
    ['Mit wem wohnen Sie?', 'wer'],
    ['Warum lernen Sie Deutsch', 'warum'],
    ['Haben Sie Kinder', 'ja-nein'],
    ['Entschuldigung, haben Sie ein Auto?', 'ja-nein'],
    ['Ist das dein Fahrrad', 'ja-nein'],
    ['Kommt Ihre Familie aus Polen', 'ja-nein'],
    ['Woher kommen Sie?', 'other'],
    ['Sie kochen gern?', 'other'],
  ])('%s is "%s"', (text, kind) => expect(questionKind(text)).toBe(kind));

  it.each(['Ich esse Brot mit Käse', 'Um sieben Uhr', 'Trinke gern Kaffee', 'Am Montag arbeite ich', 'Heute koche ich', 'Leider habe ich kein Auto', 'Nein, ich habe kein Auto', 'Ja, gern', 'Brot und Käse'])(
    '"%s" is no question',
    (text) => expect(questionKind(text)).toBeUndefined(),
  );

  it('takes a verb in front as a question only where a question is meant', () => {
    expect(questionKind('Kostet Brot viel')).toBeUndefined();
    expect(questionKind('Kostet Brot viel', true)).toBe('ja-nein');
    expect(questionKind('Kostet Brot viel?')).toBe('ja-nein');
  });
});

describe('the word on the card', () => {
  it('is found in every form', () => {
    expect(usesWord('Wann frühstücken Sie?', ['frühstück'])).toBe(true);
    expect(usesWord('was essen sie zum fruhstuck', ['frühstück'])).toBe(true);
    expect(usesWord('Was essen Sie zum Fruehstueck', ['frühstück'])).toBe(true);
    expect(usesWord('Machen Sie bitte die Haustür zu', ['tür'])).toBe(true);
    // Heard by a speech program, which writes numbers as digits.
    expect(usesWord('Können wir uns um halb 10 treffen?', ['zehn'])).toBe(true);
    expect(usesWord('Kommen Sie bitte um 9:30 Uhr.', ['zehn', 'halb', 'dreißig'])).toBe(true);
    expect(usesWord('Kommen Sie bitte um 8 Uhr.', ['zehn', 'halb', 'dreißig'])).toBe(false);
    expect(usesWord('Wann stehst du auf', ['aufsteh', 'stehe', 'stehst', 'steht'])).toBe(true);
  });
  it('is found with one slip', () => {
    expect(usesWord('Wo ist ein Supermakt', ['supermarkt'])).toBe(true);
    expect(usesWord('Geben Sie mir den Kugelschreber', ['kugelschreiber', 'stift'])).toBe(true);
  });
  it('is not found inside another word', () => {
    expect(usesWord('Ja, natürlich', ['tür'])).toBe(false);
    expect(usesWord('Was essen Sie gern?', ['frühstück'])).toBe(false);
    expect(usesWord('Ich trinke Kaffee', ['tee'])).toBe(false);
  });
});

describe('a question about a card', () => {
  const card = { word: 'Frühstück', stems: ['frühstück'] };

  it('is good with a question form and the word', () => {
    const { findings, errorTags } = checkTurn('question', 'was essen sie zum Frühstück', card, 3000);
    expect(findings.map((finding) => finding.verdict)).toEqual(['good', 'good', 'good']);
    expect(errorTags).toEqual([]);
  });
  it('says so when it was a statement', () => {
    const { findings, errorTags } = checkTurn('question', 'Ich esse Frühstück', card);
    expect(of(findings, 'form')).toEqual({ kind: 'form', verdict: 'look', turn: 'question', seen: 'statement' });
    expect(errorTags).toEqual(['speaking.no-question']);
  });
  it('is unsure about anything else, and blames nothing', () => {
    const { findings, errorTags } = checkTurn('question', 'Frühstück gut', card);
    expect(of(findings, 'form')).toEqual({ kind: 'form', verdict: 'look', turn: 'question', seen: undefined });
    expect(errorTags).toEqual([]);
  });
  it('misses the word of the card', () => {
    const { findings, errorTags } = checkTurn('question', 'Was essen Sie gern?', card);
    expect(of(findings, 'word')).toEqual({ kind: 'word', verdict: 'look', word: 'Frühstück' });
    expect(errorTags).toEqual(['speaking.word-missing']);
  });
  it('finds the verb in the wrong place, also without a question mark', () => {
    const { findings, errorTags } = checkTurn('question', 'Was Sie essen zum Frühstück', card);
    expect(of(findings, 'order')).toMatchObject({ verdict: 'fix', issue: 'question-order', suggestion: 'Was essen Sie zum Frühstück?' });
    expect(errorTags).toContain('order.question-order');
  });
});

describe('an answer', () => {
  it('may be short', () => expect(checkTurn('answer', 'Um sieben Uhr.').findings).toEqual([]));
  it('is praised as a whole sentence', () => expect(of(checkTurn('answer', 'Ich esse gern Suppe').findings, 'form')?.verdict).toBe('good'));
  it('is not a question', () => {
    expect(of(checkTurn('answer', 'Was essen Sie gern?').findings, 'form')).toEqual({ kind: 'form', verdict: 'look', turn: 'answer', seen: 'question' });
    expect(checkTurn('answer', 'Wie bitte?').findings).toEqual([]);
  });
  it('gets the verb checked', () => {
    expect(of(checkTurn('answer', 'Am Wochenende ich treffe Freunde').findings, 'order')).toMatchObject({ issue: 'verb-second' });
    expect(of(checkTurn('answer', 'Ich möchte kaufen ein Auto').findings, 'order')).toMatchObject({ issue: 'infinitive-end' });
  });
});

describe('a request', () => {
  it.each([
    'Geben Sie mir bitte den Kugelschreiber.',
    'geben sie mir bitte den kugelschreiber',
    'Kann ich bitte deinen Stift haben?',
    'Können Sie bitte die Tür schließen',
    'Ich möchte bitte ein Glas Wasser',
    'Ich hätte gern einen Tee',
    'Ich brauche einen Stift, bitte.',
    'Mach bitte die Tür auf',
    'Bitte rauch nicht im Zimmer',
    'Die Rechnung, bitte.',
    'Eine Fahrkarte nach Hamburg, bitte',
    'Rufst du bitte ein Taxi',
    'Entschuldigung, haben Sie einen Stift?',
  ])('"%s" has a request form', (text) => expect(isRequest(text)).toBe(true));

  it.each(['Der Kugelschreiber ist schön', 'Wo ist die Tür', 'Ich habe keinen Stift', 'Kugelschreiber'])('"%s" has none', (text) => expect(isRequest(text)).toBe(false));

  it('wants "bitte"', () => {
    const card = { word: 'der Kugelschreiber', stems: ['kugelschreiber', 'stift'] };
    expect(checkTurn('request', 'Geben Sie mir bitte den Stift', card).errorTags).toEqual([]);
    const blunt = checkTurn('request', 'Geben Sie mir den Stift', card);
    expect(of(blunt.findings, 'polite')?.verdict).toBe('look');
    expect(blunt.errorTags).toEqual(['speaking.no-bitte']);
    expect(checkTurn('request', 'Der Stift ist schön', card).errorTags).toEqual(['speaking.no-request', 'speaking.no-bitte']);
  });
});

describe('a reaction', () => {
  it.each(['Ja, gern. Hier, bitte.', 'ja gern', 'Natürlich, bitte schön.', 'Einen Moment, bitte.', 'Tut mir leid, ich habe keinen Kaffee.', 'Ja, sofort.', 'Kein Problem', 'Ja, das mache ich.', 'In Ordnung.', 'Ja, gern. Mit Milch?', 'Oh, Entschuldigung.'])(
    '"%s" is one',
    (text) => {
      expect(isReaction(text)).toBe(true);
      expect(of(checkTurn('reaction', text).findings, 'form')?.verdict).toBe('good');
    },
  );
  it('is not found in other sentences', () => {
    expect(of(checkTurn('reaction', 'Das Buch ist neu').findings, 'form')).toEqual({ kind: 'form', verdict: 'look', turn: 'reaction', seen: undefined });
    expect(of(checkTurn('reaction', 'Wo ist das Buch?').findings, 'form')).toMatchObject({ verdict: 'look', seen: 'question' });
  });
});

describe('the time until the first word', () => {
  const start = (ms: number) => checkTurn('answer', 'Ja.', undefined, ms);
  it('is good when it was quick', () => expect(start(2400).findings).toEqual([{ kind: 'start', verdict: 'good', seconds: 2 }]));
  it('never shows less than a second', () => expect(of(start(200).findings, 'start')).toMatchObject({ seconds: 1 }));
  it('is worth a look when it was longer', () => {
    expect(start(11_000)).toEqual({ findings: [{ kind: 'start', verdict: 'look', seconds: 11 }], errorTags: [] });
    expect(start(20_000).errorTags).toEqual(['speaking.slow-start']);
  });
  it('says nothing after a break', () => expect(start(120_000)).toEqual({ findings: [], errorTags: [] }));
});

describe('what the partner says back', () => {
  const replies = [{ on: ['was', 'welche'] as const, de: 'Brot.' }, { on: ['wann'] as const, de: 'Um sieben.' }, { on: ['ja-nein'] as const, de: 'Ja.' }, { de: 'Ich frühstücke um sieben.' }].map((reply) => ({ ...reply, on: reply.on && [...reply.on] }));
  it.each([
    ['Was essen Sie zum Frühstück?', 0],
    ['wann frühstückst du', 1],
    ['Trinken Sie Kaffee zum Frühstück', 2],
    ['Frühstückst du gern', 2],
    ['Warum frühstücken Sie nicht?', 3],
    ['Ich esse Frühstück', 3],
  ])('"%s" gets reply %i', (question, index) => expect(replyTo(question, replies)).toBe(index));
});

describe('points', () => {
  it('are three for a card: two for the first turn and one for the second', () => {
    expect(SPEAK_MAX).toBe(3);
    expect(speakLevels(2)).toEqual([2, 1, 0]);
    expect(speakLevels(1)).toEqual([1, 0.5, 0]);
  });
});

describe('what was heard', () => {
  it('is put together from its pieces', () => expect(joinHeard(['Was essen Sie', ' zum Frühstück '])).toBe('Was essen Sie zum Frühstück'));
  it('does not say twice what a phone repeats', () => expect(joinHeard(['was', 'was essen', 'Was essen Sie'])).toBe('Was essen Sie'));
  it('is empty when nothing was heard', () => expect(joinHeard(['', ' '])).toBe(''));
});
