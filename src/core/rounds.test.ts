import { describe, expect, it } from 'vitest';
import { switchRound, type Desk } from './rounds';

interface Round { key: string; id: number; begun: boolean }
const rules = { keyOf: (round: Round) => round.key, worthKeeping: (round: Round) => round.begun };
const round = (key: string, id: number, begun = true): Round => ({ key, id, begun });
const desk = (current: Round | null, ...waiting: Round[]): Desk<Round> => ({ current, waiting });
const create = () => round('signs', 99, false);

describe('switching between rounds', () => {
  it('keeps a round that was begun when another one starts', () => {
    expect(switchRound(desk(round('message', 1)), 'signs', create, rules)).toEqual(desk(create(), round('message', 1)));
  });

  it('comes back to a round that waits', () => {
    expect(switchRound(desk(round('message', 1), round('signs', 2)), 'signs', create, rules)).toEqual(desk(round('signs', 2), round('message', 1)));
  });

  it('continues the round that is already on screen', () => {
    const open = desk(round('signs', 2), round('message', 1));
    expect(switchRound(open, 'signs', create, rules)).toEqual(open);
  });

  it('does not collect finished or untouched rounds', () => {
    expect(switchRound(desk(round('message', 1, false)), 'signs', create, rules)).toEqual(desk(create()));
    expect(switchRound(desk(null), 'signs', create, rules)).toEqual(desk(create()));
  });

  it('starts again only when asked to, and then replaces nothing but this round', () => {
    expect(switchRound(desk(round('signs', 2), round('message', 1)), 'signs', create, rules, true)).toEqual(desk(create(), round('message', 1)));
    expect(switchRound(desk(round('message', 1), round('signs', 2)), 'signs', create, rules, true)).toEqual(desk(create(), round('message', 1)));
  });
});
