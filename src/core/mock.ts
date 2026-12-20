import type { Blueprint, ExamPart, Exercise, MockExam } from '@/content/schema';
import { openFields } from './form';
import { MESSAGE_MAX, scoreExam, type ExamResult, type PartPoints } from './scoring';
import { SPEAK_MAX } from './speaking';
import type { Attempt } from './types';

/** Speaking part 1, the introduction, is worth three points. */
export const INTRODUCTION_MAX = 3;

/** One thing to do in a mock exam: an exercise, or the introduction, which has none. */
export interface MockStep {
  id: string;
  part: ExamPart;
  /** Missing for the introduction. */
  exercise?: string;
}

/** What is sat in one go: Hören, then Lesen and Schreiben on one clock, then Sprechen. */
export interface MockSection {
  id: string;
  /** The German names of its skills, as on the answer sheet. */
  names: string[];
  minutes: number;
  /** False for speaking: its minutes are for a group of up to four people, so one person alone has no clock. */
  clock: boolean;
  points: number;
  steps: MockStep[];
}

/** "Lesen und Schreiben": the section as the exam calls it. */
export const sectionName = (section: MockSection): string => section.names.join(' und ');

/** The introduction is saved like an exercise, under a name of its own. */
export const introductionId = (mock: MockExam): string => `${mock.id}-p1`;

/** A mock exam laid out along the blueprint: its sections in order, each with its steps. */
export function sectionsOf(blueprint: Blueprint, mock: MockExam): MockSection[] {
  return blueprint.blocks.map((block) => {
    const parts = block.modules.flatMap((module) => module.parts);
    return {
      id: block.id,
      names: block.modules.map((module) => module.name),
      minutes: block.minutes,
      clock: parts.some((part) => !part.id.startsWith('P')),
      points: parts.reduce((sum, part) => sum + part.points, 0),
      steps: parts.flatMap((part): MockStep[] =>
        part.id === 'P1' ? [{ id: introductionId(mock), part: 'P1' }] : (mock.parts[part.id] ?? []).map((id) => ({ id, part: part.id, exercise: id })),
      ),
    };
  });
}

/** The points an exercise is worth in the exam. */
export function maxPointsOf(exercise: Exercise): number {
  switch (exercise.type) {
    case 'form': return openFields(exercise).length;
    case 'message': return MESSAGE_MAX;
    case 'text_truefalse': return exercise.statements.length;
    case 'speak_question':
    case 'speak_request': return SPEAK_MAX;
    default: return 1;
  }
}

/** Adds up the points of the steps, part by part. A step without points counts as nothing. */
export function pointsByPart(steps: MockStep[], pointsOf: (id: string) => number | undefined): PartPoints {
  const points: PartPoints = {};
  for (const step of steps) points[step.part] = (points[step.part] ?? 0) + (pointsOf(step.id) ?? 0);
  return points;
}

/** The part of the exam where most points were lost: the first one to practise. Nothing when no point was lost. */
export function mostLost(blueprint: Blueprint, points: PartPoints): ExamPart | undefined {
  const lost = blueprint.blocks
    .flatMap((block) => block.modules)
    .flatMap((module) => module.parts)
    .map((part) => ({ part: part.id, lost: part.points - Math.min(points[part.id] ?? 0, part.points) }))
    .filter((entry) => entry.lost > 0)
    // The sort keeps the order of the exam among parts that lost the same.
    .sort((a, b) => b.lost - a.lost);
  return lost[0]?.part;
}

/** One finished mock exam, read from the answers that were saved for it. */
export interface Sitting {
  run: string;
  mock: string;
  /** When its last answer was saved. Only for the order: the app never shows it. */
  at: number;
  points: PartPoints;
  result: ExamResult;
  /** The time spent on each section, in the order of the exam. */
  ms: number[];
}

/**
 * Every mock exam that was sat to the end, the latest first. A sitting counts once every one of its steps has an answer.
 * It is worked out from the saved answers alone, so it comes along when progress moves to another device.
 */
export function sittingsOf(attempts: Attempt[], mocks: MockExam[], blueprint: Blueprint): Sitting[] {
  const layouts = mocks.map((mock) => ({ mock, sections: sectionsOf(blueprint, mock) }));
  const runs = new Map<string, Attempt[]>();
  for (const attempt of attempts) {
    if (attempt.mode !== 'mock' || !attempt.run) continue;
    runs.set(attempt.run, [...(runs.get(attempt.run) ?? []), attempt]);
  }
  const sittings: Sitting[] = [];
  for (const [run, answers] of runs) {
    const layout = layouts.find(({ sections }) => sections.some((section) => section.steps.some((step) => answers.some((answer) => answer.exerciseId === step.id))));
    if (!layout) continue;
    // A step saved twice counts once, with its latest answer.
    const latest = new Map<string, Attempt>();
    for (const answer of [...answers].sort((a, b) => a.at - b.at)) latest.set(answer.exerciseId, answer);
    // Only a whole exam is a result. One that was left after a section has none yet.
    if (layout.sections.some((section) => section.steps.some((step) => !latest.has(step.id)))) continue;
    const answered = layout.sections.map((section) => section.steps.flatMap((step) => latest.get(step.id) ?? []));
    const points = pointsByPart(layout.sections.flatMap((section) => section.steps), (id) => latest.get(id)?.points);
    sittings.push({
      run,
      mock: layout.mock.id,
      at: Math.max(...answers.map((answer) => answer.at)),
      points,
      result: scoreExam(blueprint, points),
      ms: answered.map((section) => section.reduce((sum, answer) => sum + answer.durationMs, 0)),
    });
  }
  return sittings.sort((a, b) => b.at - a.at);
}
