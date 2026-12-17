import { describe, expect, it } from 'vitest';
import { exercises, practiceItems } from '@/content/loader';
import { buildItems, isOpen, keyOf, mixKinds, type Session } from './session';

const build = (steps: Parameters<typeof buildItems>[0]['steps']) => buildItems({ steps, itemsOf: practiceItems, attempts: [], reviews: [], now: 0 });

describe('building a session', () => {
  it('fills one round per step, in order', () => {
    const ids = build([{ part: 'S1' }, { part: 'L2' }]);
    expect(ids).toHaveLength(6);
    expect(ids[0]).toMatch(/^form-/);
    expect(ids.slice(1).every((id) => id.startsWith('l2-'))).toBe(true);
  });

  it('mixes the rules within a round of word-order drills', () => {
    const picked = build([{ part: 'grammar' }]).map((id) => exercises.find((item) => item.id === id));
    const kinds = new Set(picked.map((item) => (item && 'rule' in item ? `${item.rule} ${item.type}` : '')));
    expect(kinds.size).toBe(8);
  });

  it('keeps every drill when mixing', () => {
    const drills = practiceItems('grammar');
    expect(new Set(mixKinds(drills))).toEqual(new Set(drills));
  });

  it('is open until the last exercise has a result', () => {
    const result = { exerciseId: 'a', points: 1, maxPoints: 1 };
    expect(isOpen(null)).toBe(false);
    expect(isOpen({ id: 's', items: ['a', 'b'], results: [result], draft: null })).toBe(true);
    expect(isOpen({ id: 's', items: ['a'], results: [result], draft: null })).toBe(false);
  });

  it('knows what a round from an older version was about', () => {
    const partOf = (id: string) => exercises.find((item) => item.id === id)?.examPart;
    const key = (session: Partial<Session>) => keyOf({ id: 's', items: [], results: [], draft: null, ...session }, partOf);
    expect(key({ items: ['l3-baeckerei', 'l3-praxis'] })).toBe('L3');
    expect(key({ items: ['msg-geburtstag'] })).toBe('S2:msg-geburtstag');
    expect(key({ items: ['l3-baeckerei'], mode: 'check' })).toBe('check');
    expect(key({ items: ['v-wohnung'], key: 'vocab:wohnen' })).toBe('vocab:wohnen');
    expect(key({ items: ['gone'] })).toBe('');
  });
});
