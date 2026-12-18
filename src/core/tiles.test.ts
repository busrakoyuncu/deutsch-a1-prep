import { describe, expect, it } from 'vitest';
import { countTiles, groupTiles, isComplete, shareOf, stateOf, tilesOf, tileStates, whereAmI, withoutRound, withResults, type Answer, type TileState } from './tiles';

const answer = (exerciseId: string, points: number, maxPoints = 1, selfRated = false): Answer => ({ exerciseId, points, maxPoints, selfRated });
const tiles = (text: string): TileState[] => [...text].map((letter) => (letter === 'w' ? 'whole' : letter === 'h' ? 'half' : 'open'));

describe('one tile', () => {
  it('is whole only when a checked exercise was completely right in one attempt', () => {
    expect(stateOf({ points: 5, maxPoints: 5 })).toBe('whole');
    expect(stateOf({ points: 4, maxPoints: 5 })).toBe('half');
    expect(stateOf({ points: 0, maxPoints: 1 })).toBe('half');
  });

  it('is whole for a self-rated task from 60% of the points', () => {
    expect(stateOf({ points: 6, maxPoints: 10, selfRated: true })).toBe('whole');
    expect(stateOf({ points: 5.5, maxPoints: 10, selfRated: true })).toBe('half');
  });

  it('is whole for a word that was known, and half for "almost"', () => {
    expect(stateOf({ points: 1, maxPoints: 1, selfRated: true })).toBe('whole');
    expect(stateOf({ points: 0.5, maxPoints: 1, selfRated: true })).toBe('half');
    expect(stateOf({ points: 0, maxPoints: 1, selfRated: true })).toBe('half');
  });

  it('never goes back', () => {
    const states = tileStates([answer('a', 1), answer('a', 0), answer('b', 0), answer('b', 0)]);
    expect(states.get('a')).toBe('whole');
    expect(states.get('b')).toBe('half');
    expect(states.get('c')).toBeUndefined();
  });

  it('does not add up two half-right attempts', () => {
    expect(tileStates([answer('a', 3, 5), answer('a', 4, 5)]).get('a')).toBe('half');
  });
});

describe('a station', () => {
  it('keeps the order of its exercises and counts them', () => {
    const station = tilesOf(['a', 'b', 'c', 'd'], tileStates([answer('c', 1), answer('a', 0)]));
    expect(station).toEqual(tiles('howo'));
    expect(countTiles(station)).toEqual({ whole: 1, half: 1, open: 2, total: 4 });
    expect(shareOf(station)).toBe(0.25);
    expect(shareOf([])).toBe(0);
  });

  it('is complete when every tile is whole, and never when it has none', () => {
    expect(isComplete(tiles('www'))).toBe(true);
    expect(isComplete(tiles('wwh'))).toBe(false);
    expect(isComplete([])).toBe(false);
  });
});

describe('a row on the home page', () => {
  it('shows every tile up to 30', () => {
    expect(groupTiles(tiles('w'.repeat(30)))).toHaveLength(30);
  });

  it('puts longer stations into the smallest groups that fit', () => {
    expect(groupTiles(tiles('o'.repeat(31)))).toHaveLength(16);
    expect(groupTiles(tiles('o'.repeat(80)))).toHaveLength(16);
    expect(groupTiles(tiles('o'.repeat(200)))).toHaveLength(20);
    expect(groupTiles(tiles('o'.repeat(2000)))).toHaveLength(30);
  });

  it('makes a group whole only when all of it is whole, and half as soon as one was tried', () => {
    const row = groupTiles(tiles(`${'w'.repeat(10)}${'w'.repeat(9)}o${'o'.repeat(9)}h${'o'.repeat(171)}`));
    expect(row.slice(0, 4)).toEqual(tiles('whho'));
  });
});

describe('the end of a round', () => {
  const log = [
    { ...answer('a', 0), at: 1 },
    { ...answer('b', 1), at: 2 },
    { ...answer('a', 1), at: 3 },
    { ...answer('c', 0), at: 4 },
  ];

  it('finds the tiles as they were before', () => {
    const before = tileStates(withoutRound(log, ['a', 'c']));
    expect(before.get('a')).toBe('half');
    expect(before.get('b')).toBe('whole');
    expect(before.get('c')).toBeUndefined();
  });

  it('takes away one answer for every result, also when an exercise came twice', () => {
    expect(withoutRound(log, ['a', 'a'])).toHaveLength(2);
    expect(withoutRound(log, ['x'])).toHaveLength(4);
  });

  it('counts results that are not in the log yet', () => {
    const after = withResults(tileStates(log.slice(0, 2)), [answer('a', 1), answer('d', 0)]);
    expect(after.get('a')).toBe('whole');
    expect(after.get('d')).toBe('half');
  });
});

describe('you are here', () => {
  const line = ['H1', 'H2', 'L1', 'vocab'];
  const none = () => false;

  it('starts at the first station', () => {
    expect(whereAmI({ line, visits: [], open: [], complete: none })).toEqual({ station: 'H1', first: true, before: [] });
  });

  it('is the station practised last, with the two before it', () => {
    const visits = [{ station: 'H2', at: 1 }, { station: 'vocab', at: 2 }, { station: 'H1', at: 3 }, { station: 'L1', at: 4 }, { station: 'L1', at: 5 }];
    expect(whereAmI({ line, visits, open: [], complete: none })).toEqual({ station: 'L1', first: false, before: ['H1', 'vocab'] });
  });

  it('is the open round, wherever the last answer was', () => {
    const visits = [{ station: 'H2', at: 1 }, { station: 'L1', at: 2 }];
    expect(whereAmI({ line, visits, open: ['H2', 'vocab'], complete: none })).toEqual({ station: 'H2', first: false, before: ['L1'] });
  });

  it('moves on from a complete station, around the end of the line', () => {
    const visits = [{ station: 'vocab', at: 1 }];
    expect(whereAmI({ line, visits, open: [], complete: (station) => station === 'vocab' || station === 'H1' }).station).toBe('H2');
    expect(whereAmI({ line, visits, open: [], complete: () => true }).station).toBe('vocab');
  });

  it('ignores stations that are not on this line', () => {
    expect(whereAmI({ line, visits: [{ station: 'P9', at: 9 }], open: ['P9'], complete: none })).toEqual({ station: 'H1', first: true, before: [] });
  });
});
