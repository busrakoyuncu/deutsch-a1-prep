import { describe, expect, it } from 'vitest';
import { countStates, isBegun, isComplete, shareOf, stateOf, statesFor, statesOf, whereLeftOff, withoutRound, withResults, type Answer, type ExerciseState } from './states';

const answer = (exerciseId: string, points: number, maxPoints = 1, selfRated = false): Answer => ({ exerciseId, points, maxPoints, selfRated });
/** A row of states, one letter each: r for right, t for tried, o for open. */
const row = (text: string): ExerciseState[] => [...text].map((letter) => (letter === 'r' ? 'right' : letter === 't' ? 'tried' : 'open'));

describe('one exercise', () => {
  it('is right only when a checked exercise was completely right in one attempt', () => {
    expect(stateOf({ points: 5, maxPoints: 5 })).toBe('right');
    expect(stateOf({ points: 4, maxPoints: 5 })).toBe('tried');
    expect(stateOf({ points: 0, maxPoints: 1 })).toBe('tried');
  });

  it('is right for a self-rated task from 60% of the points', () => {
    expect(stateOf({ points: 6, maxPoints: 10, selfRated: true })).toBe('right');
    expect(stateOf({ points: 5.5, maxPoints: 10, selfRated: true })).toBe('tried');
  });

  it('is right for a word that was known, and tried for "almost"', () => {
    expect(stateOf({ points: 1, maxPoints: 1, selfRated: true })).toBe('right');
    expect(stateOf({ points: 0.5, maxPoints: 1, selfRated: true })).toBe('tried');
    expect(stateOf({ points: 0, maxPoints: 1, selfRated: true })).toBe('tried');
  });

  it('never goes back', () => {
    const states = statesOf([answer('a', 1), answer('a', 0), answer('b', 0), answer('b', 0)]);
    expect(states.get('a')).toBe('right');
    expect(states.get('b')).toBe('tried');
    expect(states.get('c')).toBeUndefined();
  });

  it('does not add up two half-right attempts', () => {
    expect(statesOf([answer('a', 3, 5), answer('a', 4, 5)]).get('a')).toBe('tried');
  });
});

describe('the exercises of a part', () => {
  it('keeps the order of its exercises and counts them', () => {
    const part = statesFor(['a', 'b', 'c', 'd'], statesOf([answer('c', 1), answer('a', 0)]));
    expect(part).toEqual(row('toro'));
    expect(countStates(part)).toEqual({ right: 1, tried: 1, open: 2, total: 4 });
    expect(shareOf(part)).toBe(0.25);
    expect(shareOf([])).toBe(0);
  });

  it('is complete when every exercise is right, and never when there is none', () => {
    expect(isComplete(row('rrr'))).toBe(true);
    expect(isComplete(row('rrt'))).toBe(false);
    expect(isComplete([])).toBe(false);
  });

  it('is begun with the first exercise that was tried, right or not', () => {
    expect(isBegun(row('ooo'))).toBe(false);
    expect(isBegun([])).toBe(false);
    expect(isBegun(row('oto'))).toBe(true);
    expect(isBegun(row('oor'))).toBe(true);
  });
});

describe('the end of a round', () => {
  const log = [
    { ...answer('a', 0), at: 1 },
    { ...answer('b', 1), at: 2 },
    { ...answer('a', 1), at: 3 },
    { ...answer('c', 0), at: 4 },
  ];

  it('finds the states as they were before', () => {
    const before = statesOf(withoutRound(log, ['a', 'c']));
    expect(before.get('a')).toBe('tried');
    expect(before.get('b')).toBe('right');
    expect(before.get('c')).toBeUndefined();
  });

  it('takes away one answer for every result, also when an exercise came twice', () => {
    expect(withoutRound(log, ['a', 'a'])).toHaveLength(2);
    expect(withoutRound(log, ['x'])).toHaveLength(4);
  });

  it('counts results that are not in the log yet', () => {
    const after = withResults(statesOf(log.slice(0, 2)), [answer('a', 1), answer('d', 0)]);
    expect(after.get('a')).toBe('right');
    expect(after.get('d')).toBe('tried');
  });
});

describe('where the learner left off', () => {
  const places = ['H1', 'H2', 'L1', 'vocab'];
  const none = () => false;

  it('starts at the first place', () => {
    expect(whereLeftOff({ places, visits: [], open: [], complete: none })).toEqual({ place: 'H1', first: true, before: [] });
  });

  it('is the place practised last, with the two before it', () => {
    const visits = [{ place: 'H2', at: 1 }, { place: 'vocab', at: 2 }, { place: 'H1', at: 3 }, { place: 'L1', at: 4 }, { place: 'L1', at: 5 }];
    expect(whereLeftOff({ places, visits, open: [], complete: none })).toEqual({ place: 'L1', first: false, before: ['H1', 'vocab'] });
  });

  it('is the open round, wherever the last answer was', () => {
    const visits = [{ place: 'H2', at: 1 }, { place: 'L1', at: 2 }];
    expect(whereLeftOff({ places, visits, open: ['H2', 'vocab'], complete: none })).toEqual({ place: 'H2', first: false, before: ['L1'] });
  });

  it('moves on from a complete place, around the end of the list', () => {
    const visits = [{ place: 'vocab', at: 1 }];
    expect(whereLeftOff({ places, visits, open: [], complete: (place) => place === 'vocab' || place === 'H1' }).place).toBe('H2');
    expect(whereLeftOff({ places, visits, open: [], complete: () => true }).place).toBe('vocab');
  });

  it('ignores places that are not in this list', () => {
    expect(whereLeftOff({ places, visits: [{ place: 'P9', at: 9 }], open: ['P9'], complete: none })).toEqual({ place: 'H1', first: true, before: [] });
  });
});
