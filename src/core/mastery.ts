import type { Blueprint, ExamPart } from '@/content/schema';
import type { Attempt } from './types';

export interface Mastery {
  /** Expected share of points, 0 to 1. */
  estimate: number;
  low: number;
  high: number;
  /** Points' worth of answers seen so far. */
  answered: number;
  enough: boolean;
}

/** Newer answers count more: after this many answered points, an old answer has half its weight. */
const HALF_LIFE = 15;
export const ENOUGH_ANSWERS = 5;

/** Estimates how well a part is known, with a range that gets narrower the more has been answered. */
export function masteryOf(attempts: Attempt[], part: ExamPart): Mastery {
  const relevant = attempts.filter((a) => a.examPart === part && a.maxPoints > 0).sort((a, b) => b.at - a.at);
  let age = 0;
  let won = 1;
  let lost = 1;
  let answered = 0;
  for (const attempt of relevant) {
    const weight = 0.5 ** (age / HALF_LIFE);
    const share = attempt.points / attempt.maxPoints;
    won += weight * attempt.maxPoints * share;
    lost += weight * attempt.maxPoints * (1 - share);
    age += attempt.maxPoints;
    answered += attempt.maxPoints;
  }
  const total = won + lost;
  const estimate = won / total;
  const spread = 1.28 * Math.sqrt((won * lost) / (total * total * (total + 1)));
  return {
    estimate,
    low: Math.max(0, estimate - spread),
    high: Math.min(1, estimate + spread),
    answered,
    enough: answered >= ENOUGH_ANSWERS,
  };
}

export interface ScoreEstimate {
  /** Range of expected points, only for the parts with enough answers. */
  low: number;
  high: number;
  /** Points those parts are worth. 60 once every part has been practised. */
  outOf: number;
  total: number;
  parts: { id: ExamPart; name: string; module: string; points: number; mastery: Mastery }[];
}

const toHalf = (value: number) => Math.round(value * 2) / 2;

export function estimateScore(blueprint: Blueprint, attempts: Attempt[]): ScoreEstimate {
  const parts = blueprint.blocks.flatMap((block) =>
    block.modules.flatMap((module) =>
      module.parts.map((part) => ({ id: part.id, name: part.name, module: module.name, points: part.points, mastery: masteryOf(attempts, part.id) })),
    ),
  );
  const known = parts.filter((part) => part.mastery.enough);
  return {
    low: toHalf(known.reduce((sum, part) => sum + part.mastery.low * part.points, 0)),
    high: toHalf(known.reduce((sum, part) => sum + part.mastery.high * part.points, 0)),
    outOf: known.reduce((sum, part) => sum + part.points, 0),
    total: blueprint.rawTotal,
    parts,
  };
}

/** Counts the most frequent error tags among the most recent attempts. */
export function weakSpots(attempts: Attempt[], limit = 3, window = 60): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const attempt of [...attempts].sort((a, b) => b.at - a.at).slice(0, window)) {
    for (const tag of attempt.errorTags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts].map(([tag, count]) => ({ tag, count })).filter((spot) => spot.count >= 2).sort((a, b) => b.count - a.count).slice(0, limit);
}
