import { expect, it } from 'vitest';
import en from './en.json';

it('never mentions streaks, missed days or a guaranteed pass', () => {
  expect(JSON.stringify(en)).not.toMatch(/streak|overdue|missed|daily goal|days? left|guarantee/i);
});
