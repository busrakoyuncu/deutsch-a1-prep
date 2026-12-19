import { describe, expect, it } from 'vitest';
import { formDraft, listeningDraft, orderDraft, textDraft } from './drafts';

describe('what was written before leaving', () => {
  it('comes back as it was written', () => {
    expect(formDraft({ name: 'Elif', plz: '10115' })).toEqual({ name: 'Elif', plz: '10115' });
    expect(listeningDraft({ plays: 1, choice: 'b' })).toEqual({ plays: 1, choice: 'b' });
    expect(textDraft(['true', null, 'false'], 3)).toEqual(['true', null, 'false']);
    expect(orderDraft([0, 2, 1], 4, [0])).toEqual([0, 2, 1]);
    expect(orderDraft([3, 1], 4, [])).toEqual([3, 1]);
  });

  it('counts as nothing written when there is nothing', () => {
    expect(formDraft(null)).toEqual({});
    expect(listeningDraft(null)).toEqual({ plays: 0, choice: null });
    expect(textDraft(null, 2)).toEqual([null, null]);
    expect(orderDraft(null, 4, [0])).toEqual([0]);
  });

  it('counts as nothing written when a form field is not text', () => {
    for (const damaged of [{ name: 5 }, { name: null }, ['Elif'], 'Elif', 7]) expect(formDraft(damaged)).toEqual({});
  });

  it('keeps the number of plays when only the chosen answer is damaged', () => {
    expect(listeningDraft({ plays: 2, choice: 5 })).toEqual({ plays: 2, choice: null });
    for (const damaged of [{ plays: '2', choice: 'a' }, { plays: -1, choice: 'a' }, { plays: 1.5, choice: 'a' }, { choice: 'a' }, 'twice']) {
      expect(listeningDraft(damaged)).toEqual({ plays: 0, choice: null });
    }
  });

  it('counts as nothing written when the answers do not fit the statements', () => {
    for (const damaged of [['true'], ['true', 'false', 'true'], [true, false], { 0: 'true', 1: 'false' }]) expect(textDraft(damaged, 2)).toEqual([null, null]);
  });

  it('counts as nothing written when a tile is unknown, placed twice, or the fixed tile is not first', () => {
    for (const damaged of [[0, 4], [0, 1, 1], [0, -1], [0, 1.5], [0, '1'], [1, 0], [], 'tiles']) expect(orderDraft(damaged, 4, [0])).toEqual([0]);
    expect(orderDraft([], 4, [])).toEqual([]);
  });
});
