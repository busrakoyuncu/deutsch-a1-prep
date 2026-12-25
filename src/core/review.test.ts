import { describe, expect, it } from 'vitest';
import { pickReview } from './review';

const answer = (exerciseId: string, at: number, right = true) => ({ exerciseId, at, points: right ? 1 : 0, maxPoints: 1 });
const place = (id: string) => (id === 'gone' ? undefined : id.split('-')[0]);

describe('a mixed review', () => {
  it('takes the wrong ones first, then those not seen for longest, and lets the topics take turns', () => {
    const answers = [answer('a-1', 1), answer('a-2', 2), answer('a-3', 3), answer('b-1', 4), answer('b-2', 5, false), answer('c-1', 6)];
    expect(pickReview(answers, place, 10)).toEqual(['b-2', 'a-1', 'b-1', 'c-1', 'a-2', 'a-3']);
    expect(pickReview(answers, place, 2)).toEqual(['b-2', 'a-1']);
  });
  it('goes by the last answer, in whatever order the answers come', () => {
    expect(pickReview([answer('a-1', 9), answer('a-1', 1, false), answer('a-2', 2)], place, 10)).toEqual(['a-2', 'a-1']);
    expect(pickReview([answer('a-1', 1), answer('a-1', 9, false), answer('a-2', 2)], place, 1)).toEqual(['a-1']);
  });
  it('leaves out what no longer exists', () => {
    expect(pickReview([answer('gone', 1)], place, 10)).toEqual([]);
    expect(pickReview([], place, 10)).toEqual([]);
  });
});
