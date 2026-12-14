import { describe, expect, it } from 'vitest';
import type { MessageExercise } from '../content/schema';
import { checkMessage, countWords, type MessageFinding } from './message';

const t = { tr: '-', en: '-' };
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
