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

/** Estimates how well one or more parts are known, with a range that gets narrower the more has been answered. */
export function masteryOf(attempts: Attempt[], ...parts: ExamPart[]): Mastery {
  const relevant = attempts.filter((a) => parts.includes(a.examPart) && a.maxPoints > 0).sort((a, b) => b.at - a.at);
  let age = 0;
  let won = 1;
  let lost = 1;
  let answered = 0;
  for (const attempt of relevant) {
    const weight = 0.5 ** (age / HALF_LIFE);
    // A damaged progress file may hold points outside 0 to the maximum. They count as none or all.
    const share = Math.min(1, Math.max(0, attempt.points / attempt.maxPoints));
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

export interface ModuleEstimate {
  id: string;
  name: string;
  points: number;
  /** Range of expected points, only for the parts with enough answers. */
  low: number;
  high: number;
  /** Points those parts are worth. */
  outOf: number;
  parts: { id: ExamPart; points: number; mastery: Mastery }[];
}

export interface ScoreEstimate {
  low: number;
  high: number;
  /** 60 once every part has been practised. */
  outOf: number;
  total: number;
  modules: ModuleEstimate[];
}

const toHalf = (value: number) => Math.round(value * 2) / 2;
const sum = <T>(items: T[], value: (item: T) => number) => items.reduce((total, item) => total + value(item), 0);

/** A part with only a few answers borrows from the rest of its module, so that a short level check is enough for a first estimate. */
function partMasteries(attempts: Attempt[], parts: ExamPart[]): Map<ExamPart, Mastery> {
  const own = new Map(parts.map((part) => [part, masteryOf(attempts, part)]));
  const tried = parts.filter((part) => own.get(part)!.answered > 0);
  const together = masteryOf(attempts, ...tried);
  for (const part of tried) if (!own.get(part)!.enough && together.enough) own.set(part, { ...together, answered: own.get(part)!.answered });
  return own;
}

export function estimateScore(blueprint: Blueprint, attempts: Attempt[]): ScoreEstimate {
  const modules = blueprint.blocks.flatMap((block) => block.modules).map(({ id, name, parts }): ModuleEstimate => {
    const masteries = partMasteries(attempts, parts.map((part) => part.id));
    const estimates = parts.map((part) => ({ id: part.id, points: part.points, mastery: masteries.get(part.id)! }));
    const known = estimates.filter((part) => part.mastery.enough);
    return {
      id,
      name,
      points: sum(parts, (part) => part.points),
      low: toHalf(sum(known, (part) => part.mastery.low * part.points)),
      high: toHalf(sum(known, (part) => part.mastery.high * part.points)),
      outOf: sum(known, (part) => part.points),
      parts: estimates,
    };
  });
  return { low: sum(modules, (m) => m.low), high: sum(modules, (m) => m.high), outOf: sum(modules, (m) => m.outOf), total: blueprint.rawTotal, modules };
}

/** Counts the most frequent error tags among the most recent attempts. */
export function weakSpots(attempts: Attempt[], limit = 3, window = 60): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const attempt of [...attempts].sort((a, b) => b.at - a.at).slice(0, window)) {
    for (const tag of attempt.errorTags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts].map(([tag, count]) => ({ tag, count })).filter((spot) => spot.count >= 2).sort((a, b) => b.count - a.count).slice(0, limit);
}
