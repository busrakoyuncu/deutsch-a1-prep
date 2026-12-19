import { describe, expect, it } from 'vitest';
import type { MessageExercise } from '../content/schema';
import { checkMessage, countWords, type MessageFinding } from './message';

const t = { en: '-' };
const base: MessageExercise = {
  id: 'test', type: 'message', track: 'a1', level: 'A1', examPart: 'S2', topic: 'freizeit', tags: [], difficulty: 1, pool: 'practice', reviewStatus: 'draft',
  title: 'Einladung', register: 'du', situation: '', situationHelp: t, explanation: t,
  points: [
    { text: 'Warum?', help: t, cues: [['geburtstag', 'party']] },
    { text: 'Wann und wo?', help: t, cues: [['uhr', 'samstag'], ['bei mir', 'park', 'wohnung']] },
    { text: 'Was mitbringen?', help: t, cues: [['mitbring', 'bring']] },
  ],
  phrases: [], samples: [],
};
const good = `Liebe Anna,
am Samstag habe ich Geburtstag. Ich mache eine Party. Die Party beginnt um 18 Uhr bei mir.
Kannst du bitte einen Salat mitbringen? Ich freue mich!
Viele Grüße
Deniz`;
const find = <K extends MessageFinding['kind']>(text: string, kind: K, exercise = base) =>
  checkMessage(exercise, text).findings.filter((f): f is Extract<MessageFinding, { kind: K }> => f.kind === kind);

describe('message check', () => {
  it('finds nothing to fix in a good message', () => {
    const feedback = checkMessage(base, good);
    expect(feedback.findings.filter((f) => f.verdict !== 'good')).toEqual([]);
    expect(feedback.errorTags).toEqual([]);
  });

  it('asks to look again when a point seems to be missing', () => {
    const text = good.replace('Kannst du bitte einen Salat mitbringen? ', '');
    expect(find(text, 'point').map((f) => f.verdict)).toEqual(['good', 'good', 'look']);
  });

  it('notices a missing greeting, closing and name', () => {
    expect(find('Ich habe Geburtstag.\nViele Grüße\nDeniz', 'greeting')[0]).toMatchObject({ verdict: 'fix', reason: 'missing' });
    expect(find('Liebe Anna,\nich habe Geburtstag. Kommst du?', 'closing')[0]).toMatchObject({ verdict: 'fix', reason: 'missing' });
    expect(find('Liebe Anna,\nich habe Geburtstag.\nViele Grüße', 'closing')[0]).toMatchObject({ reason: 'no-name' });
  });

  it('accepts closing and name on one line and without umlauts', () => {
    expect(find('Hallo Anna,\nich bin krank.\nViele Gruesse, Deniz', 'closing')[0]?.verdict).toBe('good');
  });

  it('finds the closing in a message typed as one paragraph', () => {
    const paragraph = 'Liebe Anna, am Samstag habe ich Geburtstag. Die Party ist um 18 Uhr bei mir. Kannst du einen Salat mitbringen?';
    expect(find(`${paragraph} Viele Grüße Deniz`, 'closing')[0]?.verdict).toBe('good');
    expect(find(`${paragraph} Viele Grüße, Deniz`, 'closing')[0]?.verdict).toBe('good');
    expect(find(`${paragraph} Bis bald! Deniz`, 'closing')[0]?.verdict).toBe('good');
    expect(find(`${paragraph} Viele Grüße`, 'closing')[0]).toMatchObject({ verdict: 'fix', reason: 'no-name' });
    expect(find(paragraph, 'closing')[0]).toMatchObject({ verdict: 'fix', reason: 'missing' });
    expect(find(`${paragraph} Viele Grüße Deniz`, 'greeting')[0]?.verdict).toBe('good');
  });

  it.each([
    'Viele Grusse\nDeniz', 'Tschüs\nDeniz', 'Tschuess, Deniz', 'Gruß\nDeniz', 'Mit herzlichen Grüßen\nDeniz',
    'Bis Samstag!\nDeniz', 'Bis später\nDeniz', 'Danke und bis Samstag!\nDeniz', 'Herzliche Grüße\nDeniz\nPS: Ich bringe Saft mit.', 'Viele Grüße\nDeniz Kaya\nTel. 0151 2345678',
  ])('knows the closing "%s"', (closing) => {
    expect(find(`Liebe Anna,\nich komme am Samstag.\n${closing}`, 'closing')[0]?.verdict).toBe('good');
  });

  it('knows formal closings without umlauts in a formal message', () => {
    const formal = { ...base, register: 'sie' as const };
    for (const closing of ['Mit freundlichen Grussen\nDeniz Kaya', 'Mit freundlichem Gruß\nDeniz Kaya', 'Hochachtungsvoll\nDeniz Kaya']) {
      expect(find(`Sehr geehrte Frau Weber,\nich bin krank.\n${closing}`, 'closing', formal)[0]?.verdict).toBe('good');
    }
    expect(find('Sehr geehrte Frau Weber,\nich bin krank.\nLiebe Grüße\nDeniz', 'closing', formal)[0]).toMatchObject({ verdict: 'look', reason: 'too-casual' });
  });

  it('asks instead of complaining when a name stands at the end without a closing it knows', () => {
    expect(find('Liebe Anna,\nich komme am Samstag.\nIch freue mich auf dich!\nElif', 'closing')[0]).toMatchObject({ verdict: 'look', reason: 'unclear' });
    expect(checkMessage(base, 'Liebe Anna,\nich komme am Samstag.\nIch freue mich auf dich!\nElif').errorTags).not.toContain('message.closing');
  });

  it('does not take a time for a closing', () => {
    expect(find('Liebe Anna,\nich arbeite bis Samstag. Kommst du?', 'closing')[0]).toMatchObject({ verdict: 'fix', reason: 'missing' });
  });

  it.each(['Liebes Team,', 'Servus Anna,', 'Meine liebe Anna,', 'Moin Anna!', 'Betreff: Samstag\nLiebe Anna,'])('knows the greeting "%s"', (greeting) => {
    expect(find(`${greeting}\nich komme am Samstag.\nViele Grüße\nDeniz`, 'greeting')[0]?.verdict).toBe('good');
  });

  it('asks instead of complaining about a first line that looks like a greeting', () => {
    expect(find('Grüß dich, Anna!\nich komme am Samstag.\nViele Grüße\nDeniz', 'greeting')[0]).toMatchObject({ verdict: 'look', reason: 'unclear' });
    expect(find('Na Anna,\nich komme am Samstag.\nViele Grüße\nDeniz', 'greeting')[0]).toMatchObject({ verdict: 'look', reason: 'unclear' });
  });

  it.each([
    'Meine Schwester kommt auch… Sie bringt Saft mit.', 'Meine Schwester kommt auch 🙂 Sie bringt Saft mit.', 'Meine Schwester kommt auch – Sie bringt Saft mit.',
    'Meine Schwester kommt auch.  Sie bringt Saft mit.', 'Meine Schwester sagt: „Ich komme.“ Sie bringt Saft mit.', 'Meine Eltern kommen auch. Ihr Auto ist neu.', 'Meine Schwester kommt auch.\n  Sie bringt Saft mit.',
  ])('does not take "Sie" at the start of a sentence for the formal address: %s', (sentence) => {
    expect(find(`Liebe Anna,\nich komme am Samstag.\n${sentence}\nViele Grüße\nDeniz`, 'register')).toEqual([]);
  });

  it('does not check a sentence that is broken over two lines as two sentences', () => {
    expect(find('Liebe Anna,\nich komme am Samstag. Ich hoffe, dass\ndu auch kommst.\nViele Grüße\nDeniz', 'order')).toEqual([]);
    expect(find('Liebe Anna,\nam Samstag ich\nkomme zu dir.\nViele Grüße\nDeniz', 'order')[0]).toMatchObject({ issue: 'verb-second', suggestion: 'am Samstag komme ich zu dir.' });
  });

  it('takes "Dein" as a closing only where it signs the message', () => {
    expect(find('Liebe Anna,\nich bin krank.\nDein Deniz', 'closing')[0]?.verdict).toBe('good');
    expect(find('Liebe Anna, ich bin krank. Deine Elif', 'closing')[0]?.verdict).toBe('good');
    expect(find('Liebe Anna,\nwie ist deine Adresse?', 'closing')[0]).toMatchObject({ verdict: 'fix', reason: 'missing' });
    expect(find('Liebe Anna, ich komme gern. Danke für deine Hilfe.', 'closing')[0]).toMatchObject({ verdict: 'fix', reason: 'missing' });
  });

  it('notices du and Sie in one message', () => {
    expect(find(good.replace('Kannst du', 'Können Sie'), 'register')[0]).toMatchObject({ verdict: 'fix', found: ['Sie'], expected: 'du' });
    const formal = { ...base, register: 'sie' as const };
    expect(find('Sehr geehrte Frau Klein,\nkannst du mir helfen?\nMit freundlichen Grüßen\nDeniz', 'register', formal)[0]).toMatchObject({ found: ['du'] });
    expect(find('Sehr geehrte Frau Klein,\nkönnen Sie mir helfen?\nMit freundlichen Grüßen\nDeniz', 'register', formal)).toEqual([]);
  });

  it('reports word order with the repaired sentence', () => {
    const [finding] = find(good.replace('am Samstag habe ich', 'am Samstag ich habe'), 'order');
    expect(finding).toMatchObject({ issue: 'verb-second', suggestion: 'am Samstag habe ich Geburtstag.' });
  });

  it('checks the first sentence too when the greeting stands in front of it', () => {
    const [finding] = find('Liebe Anna, am Samstag ich habe Geburtstag. Die Party ist um 18 Uhr bei mir. Viele Grüße Deniz', 'order');
    expect(finding).toMatchObject({ issue: 'verb-second', suggestion: 'am Samstag habe ich Geburtstag.' });
    expect(find('Hallo Anna, am Samstag habe ich Geburtstag. Die Party ist um 18 Uhr bei mir. Viele Grüße Deniz', 'order')).toEqual([]);
    expect(find('Sehr geehrte Frau Klein, morgen ich kann nicht kommen. Mit freundlichen Grüßen Deniz Kaya', 'order', { ...base, register: 'sie' })[0]).toMatchObject({ issue: 'verb-second' });
  });

  it('hints at umlauts, small nouns and question marks without calling them errors', () => {
    const feedback = checkMessage(base, 'Hallo Anna,\nich mochte am samstag feiern. Kommst du auch.\nViele Grüße\nDeniz');
    expect(feedback.findings.filter((f) => f.kind === 'spelling').map((f) => f.suggestion)).toEqual(['möchte', 'Samstag']);
    expect(feedback.findings.some((f) => f.kind === 'question-mark')).toBe(true);
    expect(feedback.errorTags).toEqual([]);
  });
});

it('counts words, not punctuation', () => {
  expect(countWords('Liebe Anna, - ich komme um 18 Uhr!')).toBe(7);
  expect(countWords('  ')).toBe(0);
});
