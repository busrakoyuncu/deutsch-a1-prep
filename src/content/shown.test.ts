import { describe, expect, it } from 'vitest';
import { checkForm } from '@/core/form';
import { roundShape } from '@/features/round/round';
import { exerciseById, exerciseShown, exercises } from './loader';
import type { FormExercise } from './schema';

const forms = exercises.filter((item): item is FormExercise => item.type === 'form');
const practice = forms.filter((form) => form.pool === 'practice');
const answers = (form: FormExercise) => Object.fromEntries(form.fields.flatMap((field) => (field.accepted ? [[field.id, field.accepted[0]!]] : [])));
const rightIn = (form: FormExercise, responses: Record<string, string>) => checkForm(form, responses).filter((result) => result.correct).length;

describe('a form that comes back', () => {
  it('is shown as it was written the first time', () => {
    for (const form of forms) {
      expect(exerciseShown(form.id)).toBe(form);
      expect(exerciseShown(form.id, 0)).toBe(form);
    }
  });

  it('has other details every time after that, in all thirty practice forms', () => {
    expect(practice).toHaveLength(30);
    for (const form of practice) {
      for (const time of [1, 2, 3, 7]) {
        const shown = exerciseShown(form.id, time) as FormExercise;
        expect(shown.id).toBe(form.id);
        expect(shown.situation, `${form.id}, time ${time}`).not.toBe(form.situation);
        // Its own answers are all right, and it still asks for five things.
        expect(rightIn(shown, answers(shown)), `${form.id}, time ${time}`).toBe(5);
      }
    }
  });

  it('cannot be answered from memory: the answers of the first text are not all right any more', () => {
    for (const form of practice) {
      const fromMemory = [1, 2, 3, 4, 5, 6].map((time) => rightIn(exerciseShown(form.id, time) as FormExercise, answers(form)));
      expect(Math.min(...fromMemory), form.id).toBeLessThan(5);
    }
  });

  it('reads the same when the round is opened again', () => {
    expect(exerciseShown('form-hotel', 2)).toBe(exerciseShown('form-hotel', 2));
    expect(exerciseShown('form-hotel', 2)).not.toBe(exerciseShown('form-hotel', 3));
  });

  it('never changes a form of a mock exam, or an exercise that is not a form', () => {
    const mock = forms.filter((form) => form.pool === 'mock');
    expect(mock.length).toBeGreaterThan(0);
    for (const form of mock) expect(exerciseShown(form.id, 4)).toBe(form);
    expect(exerciseShown('l3-baeckerei', 4)).toBe(exerciseById('l3-baeckerei'));
    expect(exerciseShown('nothing', 4)).toBeUndefined();
  });

  it('is remembered by its round, and a round from before still opens', () => {
    const round = { id: 'r', items: ['form-hotel'], results: [], draft: null };
    expect(roundShape.parse({ ...round, times: { 'form-hotel': 2 } }).times).toEqual({ 'form-hotel': 2 });
    expect(roundShape.parse(round).times).toBeUndefined();
  });
});
