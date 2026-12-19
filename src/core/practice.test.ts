import { describe, expect, it } from 'vitest';
import telcJson from '../../content/exams/telc-a1.json';
import { blueprint, type ExamPart } from '../content/schema';
import { estimateScore, masteryOf, weakSpots } from './mastery';
import { cardsFrom, pickCards } from './srs';
import { levelCheck, pickItems, suggest } from './suggest';
import type { Attempt, Review } from './types';

const telc = blueprint.parse(telcJson);
const available: ExamPart[] = ['S1', 'S2', 'L1', 'L2', 'L3', 'grammar', 'vocab'];
let clock = 0;
const attempt = (examPart: ExamPart, points: number, maxPoints: number, extra: Partial<Attempt> = {}): Attempt => ({
  id: `a${++clock}`, deviceId: 'd', at: clock * 1000, track: 'a1', exerciseId: `${examPart}-${clock}`, examPart, mode: 'practice',
  points, maxPoints, responses: null, errorTags: [], durationMs: 0, selfRated: false, ...extra,
});
const many = (n: number, make: () => Attempt) => Array.from({ length: n }, make);

describe('estimate', () => {
  it('says there is not enough data at the start', () => {
    const score = estimateScore(telc, []);
    expect(score).toMatchObject({ outOf: 0, low: 0, high: 0, total: 60 });
    expect(masteryOf([], 'S1').enough).toBe(false);
  });

  it('gets narrower with more answers and weights new answers more', () => {
    const few = masteryOf(many(2, () => attempt('L3', 5, 5)), 'L3');
    const lots = masteryOf(many(12, () => attempt('L3', 5, 5)), 'L3');
    expect(lots.high - lots.low).toBeLessThan(few.high - few.low);
    const improved = [...many(6, () => attempt('L1', 0, 5)), ...many(6, () => attempt('L1', 5, 5))];
    expect(masteryOf(improved, 'L1').estimate).toBeGreaterThan(0.7);
  });

  it('stays a number when a damaged file holds points outside 0 to the maximum', () => {
    const damaged = [...many(6, () => attempt('L1', -40, 1)), ...many(6, () => attempt('L2', 99, 1))];
    for (const part of ['L1', 'L2'] as const) {
      const { estimate, low, high } = masteryOf(damaged, part);
      for (const value of [estimate, low, high]) expect(value >= 0 && value <= 1).toBe(true);
    }
    expect(masteryOf(damaged, 'L1').estimate).toBeLessThan(0.2);
    expect(masteryOf(damaged, 'L2').estimate).toBeGreaterThan(0.8);
    const score = estimateScore(telc, damaged);
    expect(Number.isFinite(score.low) && Number.isFinite(score.high)).toBe(true);
  });

  it('only counts parts that were practised', () => {
    const score = estimateScore(telc, many(3, () => attempt('S1', 5, 5)));
    expect(score.outOf).toBe(5);
    expect(score.high).toBeLessThanOrEqual(5);
  });

  it('gives a first estimate after one level check, but not for parts the check leaves out', () => {
    const worth: Partial<Record<ExamPart, number>> = { L1: 3, S1: 5 };
    const attempts = levelCheck.steps.flatMap(({ part, items }) => many(items, () => attempt(part, worth[part] ?? 1, worth[part] ?? 1, { mode: 'check' })));
    const { modules, outOf, low, high } = estimateScore(telc, attempts);
    expect(modules.map((m) => [m.id, m.outOf])).toEqual([['hoeren', 15], ['lesen', 15], ['schreiben', 5], ['sprechen', 0]]);
    expect(outOf).toBe(35);
    expect(low).toBeGreaterThan(15);
    expect(high).toBeLessThanOrEqual(35);
  });

  it('keeps the own result of a part once it has enough answers', () => {
    const attempts = [...many(8, () => attempt('L2', 1, 1)), ...many(8, () => attempt('L3', 0, 1)), attempt('L1', 1, 2)];
    const parts = estimateScore(telc, attempts).modules.find(({ id }) => id === 'lesen')!.parts;
    const estimates = Object.fromEntries(parts.map(({ id, mastery }) => [id, mastery.estimate]));
    expect(estimates.L2).toBeGreaterThan(0.8);
    expect(estimates.L3).toBeLessThan(0.2);
    expect(estimates.L1).toBeGreaterThan(0.3);
    expect(estimates.L1).toBeLessThan(0.7);
  });
});

describe('suggestion', () => {
  it('starts with the part worth the most points', () => {
    expect(suggest({ attempts: [], blueprint: telc, available })).toEqual({ part: 'S2', minutes: 12 });
  });

  it('prefers parts where points are lost', () => {
    const attempts = [...many(4, () => attempt('S2', 9.5, 10)), ...many(4, () => attempt('L2', 5, 5)), ...many(4, () => attempt('L1', 0, 5)), ...many(3, () => attempt('S1', 5, 5)), ...many(3, () => attempt('L3', 5, 5)), ...many(8, () => attempt('grammar', 1, 1)), ...many(10, () => attempt('vocab', 1, 1))];
    expect(suggest({ attempts, blueprint: telc, available })?.part).toBe('L1');
  });

  it('does not offer the same part again and again', () => {
    const attempts = [attempt('S2', 3, 10)];
    expect(suggest({ attempts, blueprint: telc, available })?.part).not.toBe('S2');
  });

  it('raises word-order drills after word-order mistakes in messages', () => {
    const base = many(6, () => attempt('S2', 10, 10));
    const tagged = many(6, () => attempt('S2', 10, 10, { errorTags: ['order.verb-second'] }));
    expect(suggest({ attempts: base, blueprint: telc, available })?.part).not.toBe('grammar');
    expect(suggest({ attempts: tagged, blueprint: telc, available })?.part).toBe('grammar');
  });

  it('is the same whenever it is asked: time passing creates no pressure', () => {
    const attempts = [attempt('S1', 2, 5), attempt('L1', 3, 5)];
    const later = attempts.map((a) => ({ ...a, at: a.at - 90 * 86_400_000 }));
    expect(suggest({ attempts: later, blueprint: telc, available })).toEqual(suggest({ attempts, blueprint: telc, available }));
  });
});

it('picks new exercises first, then failed ones, then the oldest', () => {
  const items = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  const attempts = [attempt('L3', 1, 1, { exerciseId: 'a' }), attempt('L3', 0, 1, { exerciseId: 'b' }), attempt('L3', 1, 1, { exerciseId: 'c' })];
  expect(pickItems(items, attempts, 4).map((i) => i.id)).toEqual(['d', 'b', 'a', 'c']);
});

it('reports error tags that happen at least twice', () => {
  const attempts = [attempt('S1', 1, 5, { errorTags: ['form.number'] }), attempt('S1', 1, 5, { errorTags: ['form.number', 'form.empty'] })];
  expect(weakSpots(attempts)).toEqual([{ tag: 'form.number', count: 2 }]);
});

describe('vocabulary', () => {
  const items = ['eins', 'zwei', 'drei', 'vier'].map((id) => ({ id }));
  const review = (exerciseId: string, rating: Review['rating'], day: number): Review => ({ id: `${exerciseId}${day}`, deviceId: 'd', at: day * 86_400_000, exerciseId, rating });

  it('gives the same cards whatever order the log is in', () => {
    const log = [review('eins', 3, 0), review('eins', 1, 3), review('eins', 3, 4)];
    expect(cardsFrom([...log].reverse()).get('eins')).toEqual(cardsFrom(log).get('eins'));
  });

  it('shows words about to be forgotten before new ones', () => {
    const log = [review('zwei', 3, 0), review('drei', 1, 0)];
    const ids = pickCards(items, log, 30 * 86_400_000, 3).map((i) => i.id);
    expect(ids.slice(0, 2).sort()).toEqual(['drei', 'zwei']);
    expect(ids[2]).toBe('eins');
  });

  it('always fills the set, even when nothing is due', () => {
    const log = items.map((i) => review(i.id, 3, 0));
    expect(pickCards(items, log, 1, 3)).toHaveLength(3);
  });
});
