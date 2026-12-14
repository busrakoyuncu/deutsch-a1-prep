import { describe, expect, it } from 'vitest';
import goetheJson from '../../content/exams/goethe-a1.json';
import telcJson from '../../content/exams/telc-a1.json';
import { blueprint } from '../content/schema';
import { roundHalfUp, scoreExam, scoreMessage } from './scoring';

const telc = blueprint.parse(telcJson);
const goethe = blueprint.parse(goetheJson);
const full = { H1: 6, H2: 4, H3: 5, L1: 5, L2: 5, L3: 5, S1: 5, S2: 10, P1: 3, P2: 6, P3: 6 };

describe('telc scoring', () => {
  it('gives 60 for a perfect exam and keeps every module at 15', () => {
    const result = scoreExam(telc, full);
    expect(result.reported).toBe(60);
    expect(result.modules.map((m) => m.max)).toEqual([15, 15, 15, 15]);
    expect(result.grade).toBe('sehr gut');
  });

  it('passes at 36 and fails at 35.5 without rounding', () => {
    const at36 = { H1: 6, H2: 4, H3: 5, L1: 5, L2: 5, L3: 5, S1: 5, S2: 1 };
    expect(scoreExam(telc, at36)).toMatchObject({ reported: 36, passed: true, grade: 'ausreichend' });
    expect(scoreExam(telc, { ...at36, S2: 0.5 })).toMatchObject({ reported: 35.5, passed: false, grade: 'teilgenommen' });
  });

  it('lets strong modules make up for an empty one', () => {
    const result = scoreExam(telc, { ...full, H1: 0, H2: 0, H3: 0 });
    expect(result).toMatchObject({ reported: 45, passed: true });
  });

  it('keeps half points and uses the published grade limits', () => {
    expect(scoreExam(telc, { ...full, S2: 3.5 }).reported).toBe(53.5);
    expect(scoreExam(telc, { ...full, S2: 3.5 }).grade).toBe('gut');
    expect(scoreExam(telc, { ...full, S2: 4 }).grade).toBe('sehr gut');
  });

  it('ignores points above the maximum of a part', () => {
    expect(scoreExam(telc, { ...full, S1: 9 }).reported).toBe(60);
  });
});

describe('Goethe scoring', () => {
  it('converts 60 raw points to 100 and 36 to the pass mark', () => {
    expect(scoreExam(goethe, full).reported).toBe(100);
    const at36 = { H1: 6, H2: 4, H3: 5, L1: 5, L2: 5, L3: 5, S1: 5, S2: 1 };
    expect(scoreExam(goethe, at36)).toMatchObject({ raw: 36, reported: 60, passed: true });
    expect(scoreExam(goethe, { ...at36, S2: 0 })).toMatchObject({ raw: 35, reported: 58, passed: false });
  });

  it('rounds the message and the speaking module to whole points', () => {
    expect(scoreExam(goethe, { S2: 6.5 }).raw).toBe(7);
    expect(scoreExam(goethe, { P1: 1.5, P2: 3, P3: 3 }).raw).toBe(8);
  });
});

describe('message rubric', () => {
  it('adds three content points and style', () => {
    expect(scoreMessage({ content: [3, 3, 3], style: 1 })).toBe(10);
    expect(scoreMessage({ content: [3, 1.5, 1.5], style: 0.5 })).toBe(6.5);
    expect(scoreMessage({ content: [0, 0, 0], style: 0 })).toBe(0);
  });
});

it('rounds halves up', () => {
  expect([0.49, 0.5, 1.5, 59.76].map(roundHalfUp)).toEqual([0, 1, 2, 60]);
});
