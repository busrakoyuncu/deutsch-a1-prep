import { describe, expect, it } from 'vitest';
import telcJson from '../../content/exams/telc-a1.json';
import { exercises } from '../content/loader';
import { blueprint, type ExamPart, type MockExam } from '../content/schema';
import { introductionId, maxPointsOf, mostLost, pointsByPart, sectionName, sectionsOf, sittingsOf } from './mock';
import type { Attempt } from './types';

const telc = blueprint.parse(telcJson);
const said = { de: '-', meaning: { en: '-' } };
/** A whole exam of made-up steps: as many per part as the real one has. */
const mock: MockExam = {
  id: 'test',
  introduction: { spell: said, number: said },
  parts: {
    H1: ['h1-1', 'h1-2', 'h1-3', 'h1-4', 'h1-5', 'h1-6'], H2: ['h2-1', 'h2-2', 'h2-3', 'h2-4'], H3: ['h3-1', 'h3-2', 'h3-3', 'h3-4', 'h3-5'],
    L1: ['l1-1', 'l1-2'], L2: ['l2-1', 'l2-2', 'l2-3', 'l2-4', 'l2-5'], L3: ['l3-1', 'l3-2', 'l3-3', 'l3-4', 'l3-5'],
    S1: ['s1'], S2: ['s2'], P2: ['p2-1', 'p2-2'], P3: ['p3-1', 'p3-2'],
  },
};
const sections = sectionsOf(telc, mock);
const steps = sections.flatMap((section) => section.steps);
const full: Partial<Record<ExamPart, number>> = { H1: 6, H2: 4, H3: 5, L1: 5, L2: 5, L3: 5, S1: 5, S2: 10, P1: 3, P2: 6, P3: 6 };

let clock = 0;
const answer = (run: string | undefined, exerciseId: string, examPart: ExamPart, points: number, more: Partial<Attempt> = {}): Attempt => ({
  id: `${run}-${exerciseId}-${clock}`, deviceId: 'd', at: clock++, exerciseId, track: 'a1', examPart, mode: 'mock', points, maxPoints: 1, responses: null, errorTags: [], durationMs: 60_000, selfRated: false, run, ...more,
});
/** One sitting in which every part earns the given points. They are put on the first step of the part. */
const sitting = (run: string, points: Partial<Record<ExamPart, number>>, only: (part: ExamPart) => boolean = () => true): Attempt[] => {
  const given = new Set<ExamPart>();
  return steps.filter((step) => only(step.part)).map((step) => {
    const first = !given.has(step.part);
    given.add(step.part);
    return answer(run, step.id, step.part, first ? (points[step.part] ?? 0) : 0);
  });
};

describe('the layout of a mock exam', () => {
  it('has the three sections of the exam, in order, with their time and points', () => {
    expect(sections.map(sectionName)).toEqual(['Hören', 'Lesen und Schreiben', 'Sprechen']);
    expect(sections.map((section) => section.minutes)).toEqual([20, 45, 15]);
    expect(sections.map((section) => section.points)).toEqual([15, 30, 15]);
    expect(sections.map((section) => section.steps.length)).toEqual([15, 14, 5]);
  });

  it('puts the introduction first in speaking, as a step without an exercise', () => {
    expect(sections[2]!.steps[0]).toEqual({ id: introductionId(mock), part: 'P1' });
    expect(steps.filter((step) => !step.exercise)).toHaveLength(1);
  });

  it('gives a clock to everything but speaking', () => {
    expect(sections.map((section) => section.clock)).toEqual([true, true, false]);
  });
});

describe('the points of an exercise', () => {
  const first = (type: string) => exercises.find((item) => item.type === type)!;
  it('follow the exam: a point per answer, five for a form, ten for a message, three for a spoken card', () => {
    expect(maxPointsOf(first('sign_truefalse'))).toBe(1);
    expect(maxPointsOf(first('audio_choice'))).toBe(1);
    expect(maxPointsOf(first('form'))).toBe(5);
    expect(maxPointsOf(first('message'))).toBe(10);
    expect(maxPointsOf(first('speak_question'))).toBe(3);
    expect(maxPointsOf(first('speak_request'))).toBe(3);
    const text = exercises.find((item) => item.type === 'text_truefalse')!;
    expect(maxPointsOf(text)).toBe(text.type === 'text_truefalse' ? text.statements.length : 0);
  });
});

describe('points by part', () => {
  it('adds up the steps of each part and counts a step without points as nothing', () => {
    const points = pointsByPart(steps, (id) => (id.startsWith('h1') ? 1 : id === 's2' ? 7.5 : undefined));
    expect(points).toMatchObject({ H1: 6, H2: 0, S2: 7.5, P1: 0 });
  });
});

describe('where most points were lost', () => {
  it('names the part with the biggest loss', () => {
    expect(mostLost(telc, { ...full, S2: 4, H1: 3 })).toBe('S2');
  });
  it('takes the earlier part when two lost the same', () => {
    expect(mostLost(telc, { ...full, L2: 3, H3: 3 })).toBe('H3');
  });
  it('names nothing after a perfect exam', () => {
    expect(mostLost(telc, full)).toBeUndefined();
  });
});

describe('finished mock exams, read from the saved answers', () => {
  it('scores a whole sitting with half points: 36 passes and 35.5 does not', () => {
    const at36 = { H1: 6, H2: 4, H3: 5, L1: 5, L2: 5, L3: 5, S1: 5, S2: 1 };
    const [passed] = sittingsOf(sitting('a', at36), [mock], telc);
    expect(passed).toMatchObject({ run: 'a', mock: 'test', result: { reported: 36, passed: true } });
    const [failed] = sittingsOf(sitting('b', { ...at36, S2: 0.5 }), [mock], telc);
    expect(failed!.result).toMatchObject({ reported: 35.5, passed: false });
  });

  it('gives the four skills their points', () => {
    const [one] = sittingsOf(sitting('a', { ...full, H2: 1, S2: 6.5, P1: 1.5 }), [mock], telc);
    expect(one!.result.modules.map((module) => module.points)).toEqual([12, 15, 11.5, 13.5]);
  });

  it('leaves out an exam that was not sat to the end', () => {
    const withoutSpeaking = sitting('a', full, (part) => !part.startsWith('P'));
    expect(sittingsOf(withoutSpeaking, [mock], telc)).toEqual([]);
    const oneCardMissing = sitting('b', full).slice(0, -1);
    expect(sittingsOf(oneCardMissing, [mock], telc)).toEqual([]);
  });

  it('lists the latest sitting first', () => {
    const all = [...sitting('old', { H1: 2 }), ...sitting('new', full)];
    expect(sittingsOf(all, [mock], telc).map((one) => one.run)).toEqual(['new', 'old']);
  });

  it('counts a step that was saved twice once, with its latest answer', () => {
    const all = [...sitting('a', { H1: 1 }), answer('a', 'h1-2', 'H1', 1)];
    expect(sittingsOf(all, [mock], telc)[0]!.points.H1).toBe(2);
    const corrected = [...sitting('b', { H1: 1 }), answer('b', 'h1-1', 'H1', 0)];
    expect(sittingsOf(corrected, [mock], telc)[0]!.points.H1).toBe(0);
  });

  it('adds up the time of each section', () => {
    const [one] = sittingsOf(sitting('a', full), [mock], telc);
    expect(one!.ms).toEqual([15 * 60_000, 14 * 60_000, 5 * 60_000]);
  });

  it('ignores practice, answers without a sitting and exams it does not know', () => {
    const practice = sitting('a', full).map((one) => ({ ...one, mode: 'practice' as const }));
    const loose = sitting('b', full).map((one) => ({ ...one, run: undefined }));
    expect(sittingsOf([...practice, ...loose], [mock], telc)).toEqual([]);
    expect(sittingsOf(sitting('c', full), [], telc)).toEqual([]);
  });
});
