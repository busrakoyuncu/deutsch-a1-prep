import { describe, expect, it } from 'vitest';
import en from './en.json';
import tr from './tr.json';

const flatten = (value: unknown, path = ''): Record<string, string> =>
  typeof value === 'string'
    ? { [path]: value }
    : Object.assign({}, ...Object.entries(value as object).map(([key, child]) => flatten(child, path ? `${path}.${key}` : key)));

const placeholders = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

describe('interface languages', () => {
  const english = flatten(en);
  const turkish = flatten(tr);

  it('have the same texts', () => {
    expect(Object.keys(turkish).sort()).toEqual(Object.keys(english).sort());
  });

  it('use the same placeholders', () => {
    for (const [key, text] of Object.entries(english)) expect([key, placeholders(turkish[key] ?? '')]).toEqual([key, placeholders(text)]);
  });

  it('never mention streaks, missed days or a guaranteed pass', () => {
    const forbidden = /streak|overdue|missed|daily goal|days? left|guarantee|gecikmiş|kaçırdı|günlük hedef|garanti/i;
    for (const text of [...Object.values(english), ...Object.values(turkish)]) expect(text).not.toMatch(forbidden);
  });
});
