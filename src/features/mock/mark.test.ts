import { describe, expect, it } from 'vitest';
import { practiceItems } from '@/content/loader';
import type { Exercise } from '@/content/schema';
import { openFields } from '@/core/form';
import { isAnswered, markStep } from './mark';

const of = <T extends Exercise['type']>(part: Parameters<typeof practiceItems>[0], type: T) => practiceItems(part).find((item): item is Extract<Exercise, { type: T }> => item.type === type)!;
const sign = of('L3', 'sign_truefalse');
const ad = of('L2', 'ad_choice');
const text = of('L1', 'text_truefalse');
const conversation = of('H1', 'audio_choice');
const announcement = of('H2', 'audio_truefalse');
const form = of('S1', 'form');
const message = of('S2', 'message');
const card = of('P2', 'speak_question');
const rightForm = Object.fromEntries(openFields(form).map((field) => [field.id, field.accepted![0]!]));

describe('marking what was left on screen', () => {
  it('gives the point for the right option and none for another', () => {
    expect(markStep(sign, String(sign.correct))).toMatchObject({ points: 1, maxPoints: 1, responses: String(sign.correct) });
    expect(markStep(sign, String(!sign.correct))).toMatchObject({ points: 0, maxPoints: 1 });
    expect(markStep(ad, String(ad.correct)).points).toBe(1);
    expect(markStep(ad, String(1 - ad.correct)).points).toBe(0);
  });

  it('reads the answer to a recording next to its plays', () => {
    expect(markStep(conversation, { plays: 2, choice: String(conversation.correct) }).points).toBe(1);
    expect(markStep(announcement, { plays: 1, choice: String(!announcement.correct) }).points).toBe(0);
    // Listened to, but nothing chosen.
    expect(markStep(conversation, { plays: 2, choice: null })).toMatchObject({ points: 0, responses: null });
  });

  it('counts every statement of a text on its own', () => {
    const right = text.statements.map((statement) => String(statement.correct));
    expect(markStep(text, right)).toMatchObject({ points: right.length, maxPoints: right.length });
    expect(markStep(text, [right[0]!, ...right.slice(1).map(() => null)])).toMatchObject({ points: 1, maxPoints: right.length });
  });

  it('marks a form field by field, like the practice screen', () => {
    expect(markStep(form, rightForm)).toMatchObject({ points: 5, maxPoints: 5, errorTags: [] });
    const [first] = openFields(form);
    const oneEmpty = markStep(form, { ...rightForm, [first!.id]: '' });
    expect(oneEmpty).toMatchObject({ points: 4, maxPoints: 5, errorTags: ['form.empty'] });
  });

  it('counts what is open as wrong, without calling it a weak spot', () => {
    for (const exercise of [sign, ad, conversation, announcement]) expect(markStep(exercise, null)).toMatchObject({ points: 0, maxPoints: 1, errorTags: [] });
    expect(markStep(text, null)).toMatchObject({ points: 0, maxPoints: text.statements.length });
    expect(markStep(form, null)).toMatchObject({ points: 0, maxPoints: 5, errorTags: [] });
  });

  it('gives a message or a spoken card no points of its own', () => {
    expect(markStep(message, 'Liebe Anna, …')).toMatchObject({ points: 0, maxPoints: 10 });
    expect(markStep(card, null)).toMatchObject({ points: 0, maxPoints: 3 });
  });

  it('survives a damaged value', () => {
    expect(markStep(text, 'x').points).toBe(0);
    expect(markStep(form, [1, 2]).points).toBe(0);
    expect(markStep(conversation, { plays: 'many' }).points).toBe(0);
  });
});

describe('what counts as answered', () => {
  it('is an option, every statement, every open field, or a text', () => {
    expect(isAnswered(sign, 'true')).toBe(true);
    expect(isAnswered(sign, null)).toBe(false);
    expect(isAnswered(conversation, { plays: 1, choice: null })).toBe(false);
    expect(isAnswered(conversation, { plays: 1, choice: '0' })).toBe(true);
    expect(isAnswered(text, text.statements.map(() => 'true'))).toBe(true);
    expect(isAnswered(text, text.statements.map((_, i) => (i === 0 ? null : 'true')))).toBe(false);
    expect(isAnswered(form, rightForm)).toBe(true);
    expect(isAnswered(form, { ...rightForm, [openFields(form)[0]!.id]: ' ' })).toBe(false);
    expect(isAnswered(message, '  ')).toBe(false);
    expect(isAnswered(message, 'Hallo')).toBe(true);
  });
});
