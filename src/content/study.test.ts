import { describe, expect, it } from 'vitest';
import { exercises } from './loader';
import { drillRules, topics } from './schema';
import { studyOf } from './study';

describe('study material', () => {
  it('exists for every part with a page, every topic with words and every rule with exercises', () => {
    for (const part of ['H1', 'H2', 'H3', 'L1', 'L2', 'L3', 'S1', 'S2', 'P1'] as const) expect(studyOf(part), part).toBeDefined();
    for (const topic of topics) if (exercises.some((item) => item.type === 'vocab' && item.topic === topic)) expect(studyOf('vocab', topic), topic).toBeDefined();
    for (const rule of drillRules) if (exercises.some((item) => 'rule' in item && item.rule === rule)) expect(studyOf('grammar', rule), rule).toBeDefined();
  });
  it('gives a topic or a rule its German name and a summary', () => {
    expect(studyOf('vocab', 'wohnen')).toMatchObject({ de: 'Wohnen', summary: { en: expect.any(String) } });
    expect(studyOf('grammar', 'modal')?.de).toBe('Modalverben');
  });
  it('is not mixed up between parts and groups', () => {
    expect(studyOf('vocab')).toBeUndefined();
    expect(studyOf('grammar', 'wohnen')).toBeUndefined();
  });
});
