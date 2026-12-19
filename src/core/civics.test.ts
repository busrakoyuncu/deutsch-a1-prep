import { describe, expect, it } from 'vitest';
import type { CivicsQuestion } from '@/content/schema';
import { civicsTest, drawTest, expectedRight, isRight, joinCivics, optionOrder, pastTests, pickQuestions, standings, verdictOf } from './civics';
import type { CivicsAttempt } from './types';

const text = { en: 'x' };
const question = (id: string, change: Partial<CivicsQuestion> = {}): CivicsQuestion => ({
  id, number: 1, question: 'Frage?', options: ['eins', 'zwei', 'drei', 'vier'], translation: { en: { question: 'x' } },
  correct: 0, topic: 'staat', explanation: text, ...change,
});
let next = 0;
const attempt = (exerciseId: string, points: number, at: number, mode: CivicsAttempt['mode'] = 'practice', deviceId = 'a'): CivicsAttempt => ({
  id: String((next += 1)), deviceId, at, track: 'lid', examPart: 'lid', exerciseId, mode, points, maxPoints: 1, responses: 0, errorTags: [], durationMs: 0, selfRated: false,
});

const general = Array.from({ length: 300 }, (_, i) => question(`lid-${i + 1}`));
const berlin = Array.from({ length: 10 }, (_, i) => question(`lid-berlin-${i + 1}`, { state: 'berlin', topic: 'berlin' }));
const all = [...general, ...berlin];

describe('joining the official text and our answers', () => {
  const { correct, topic, explanation, ...official } = question('lid-1');
  it('gives every question its answer', () => {
    expect(joinCivics([official], { 'lid-1': { correct, topic, explanation } })).toEqual([question('lid-1')]);
  });
  it('refuses a question without an answer', () => {
    expect(() => joinCivics([official], {})).toThrow('lid-1 has no answer');
  });
});

describe('one answer', () => {
  it('is right only when it was given and is the right one', () => {
    expect(isRight(0, question('lid-1'))).toBe(true);
    expect(isRight(2, question('lid-1'))).toBe(false);
    expect(isRight(undefined, question('lid-1'))).toBe(false);
  });
  it('is never right for a question that is no longer in the catalogue', () => {
    expect(isRight(undefined, undefined)).toBe(false);
    expect(isRight(0, undefined)).toBe(false);
  });
});

describe('the estimate for a test', () => {
  it('is rounded down, so it never lands on a pass mark by rounding', () => {
    // 4 of 9 known is 14.67 of 33: not yet 15.
    expect(expectedRight(4, 9)).toBe(14);
    // 17 of 33 known is exactly 17.
    expect(expectedRight(17, 33)).toBe(17);
    expect(expectedRight(50, 100)).toBe(16);
    expect(expectedRight(0, 0)).toBe(0);
  });
});

describe('pass marks', () => {
  it.each([[0, 'notYet'], [14, 'notYet'], [15, 'passed'], [16, 'passed'], [17, 'citizenship'], [33, 'citizenship']] as const)('%i right answers: %s', (right, verdict) => {
    expect(verdictOf(right)).toBe(verdict);
  });
});

describe('standings', () => {
  it('counts only the latest answer, whatever order they are stored in', () => {
    const standing = standings([attempt('lid-1', 1, 20), attempt('lid-1', 0, 10), attempt('lid-2', 1, 10), attempt('lid-2', 0, 20)]);
    expect(standing.get('lid-1')?.right).toBe(true);
    expect(standing.get('lid-2')?.right).toBe(false);
    expect(standing.has('lid-3')).toBe(false);
  });
});

describe('a round of practice', () => {
  it('has the wanted length and no question twice', () => {
    const round = pickQuestions(all, [], 10, 'seed');
    expect(new Set(round).size).toBe(10);
  });

  it('mixes a few earlier mistakes with new questions', () => {
    const wrong = general.slice(0, 20).map((q, i) => attempt(q.id, 0, i));
    const round = pickQuestions(all, wrong, 10, 'seed');
    const repeated = round.filter((id) => wrong.some((a) => a.exerciseId === id));
    expect(repeated.sort()).toEqual(['lid-1', 'lid-2', 'lid-3']);
  });

  it('brings back mistakes before known questions once everything has been seen', () => {
    const pool = general.slice(0, 12);
    const attempts = pool.map((q, i) => attempt(q.id, i < 8 ? 0 : 1, i));
    const round = pickQuestions(pool, attempts, 10, 'seed');
    expect(round).toEqual(expect.arrayContaining(pool.slice(0, 10).map((q) => q.id)));
  });

  it('is shorter when there are fewer questions', () => {
    expect(pickQuestions(berlin.slice(0, 4), [], 10, 'seed')).toHaveLength(4);
  });
});

describe('test simulation', () => {
  it('draws 30 general questions and then 3 about the state', () => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const test = drawTest(all, seed);
      expect(test).toHaveLength(civicsTest.total);
      expect(new Set(test).size).toBe(civicsTest.total);
      expect(test.map((id) => id.startsWith('lid-berlin'))).toEqual([...Array<boolean>(30).fill(false), ...Array<boolean>(3).fill(true)]);
    }
    expect(drawTest(all, 'a')).not.toEqual(drawTest(all, 'b'));
    expect(drawTest(all, 'a')).toEqual(drawTest(all, 'a'));
  });

  it('lists finished tests, newest first, and ignores practice', () => {
    const tests = pastTests([
      attempt('lid-1', 1, 100, 'mock'), attempt('lid-2', 0, 100, 'mock'),
      attempt('lid-1', 1, 200, 'mock'), attempt('lid-2', 1, 200, 'mock'),
      attempt('lid-3', 1, 200, 'mock', 'b'), attempt('lid-3', 1, 300),
    ]);
    expect(tests.map(({ right, total }) => [right, total])).toEqual([[2, 2], [1, 1], [1, 2]]);
  });
});

describe('order of the options', () => {
  it('is mixed, but stays the same for the same round', () => {
    const orders = ['a', 'b', 'c', 'd', 'e'].map((seed) => optionOrder(question('lid-1'), seed).join(''));
    expect(new Set(orders).size).toBeGreaterThan(1);
    expect(optionOrder(question('lid-1'), 'a')).toEqual(optionOrder(question('lid-1'), 'a'));
  });

  it.each([[['Bild 1', 'Bild 2', 'Bild 3', 'Bild 4']], [['1933', '1945', '1949', '1961']], [['1', '2', '3', '4']]] as const)('keeps %j as it is', (options) => {
    for (const seed of ['a', 'b', 'c']) expect(optionOrder(question('lid-1', { options: [...options] }), seed)).toEqual([0, 1, 2, 3]);
  });
});
