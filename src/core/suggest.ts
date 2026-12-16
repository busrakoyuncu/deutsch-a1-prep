import { partPointsOf } from './scoring';
import { masteryOf } from './mastery';
import type { Attempt } from './types';
import type { Blueprint, ExamPart } from '@/content/schema';

export interface Step {
  part: ExamPart;
  minutes: number;
}

/** What one round of practice contains and about how long it takes. */
export const rounds: Partial<Record<ExamPart, { items: number; minutes: number }>> = {
  H1: { items: 5, minutes: 5 },
  H2: { items: 4, minutes: 3 },
  H3: { items: 5, minutes: 5 },
  S1: { items: 1, minutes: 4 },
  S2: { items: 1, minutes: 12 },
  L1: { items: 2, minutes: 5 },
  L2: { items: 5, minutes: 5 },
  L3: { items: 5, minutes: 3 },
  grammar: { items: 8, minutes: 4 },
  vocab: { items: 10, minutes: 4 },
};

/** A short look at every part that the app can score on its own. Messages and speaking take too long or are self-rated. */
export const levelCheck: { minutes: number; steps: { part: ExamPart; items: number }[] } = {
  minutes: 15,
  steps: [
    { part: 'H1', items: 2 }, { part: 'H2', items: 2 }, { part: 'H3', items: 2 },
    { part: 'L1', items: 1 }, { part: 'L2', items: 2 }, { part: 'L3', items: 2 },
    { part: 'S1', items: 1 }, { part: 'grammar', items: 4 },
  ],
};

/** Grammar and vocabulary earn no points themselves, but support writing and speaking. */
const SUPPORT_VALUE = { grammar: 3, vocab: 2 } as const;
const ORDER_ERROR_BONUS = 1.5;
/** A part practised in the last rounds becomes less attractive, so practice stays varied. */
const REPEAT_FACTORS = [0.25, 0.5, 0.75];

/** How useful a round of this part is right now: the points it is worth times the share still being lost. */
function valueOf(part: ExamPart, attempts: Attempt[], blueprint: Blueprint, recentParts: ExamPart[]): number {
  const mastery = masteryOf(attempts, part);
  let points = partPointsOf(blueprint, part);
  if (part === 'vocab') points = SUPPORT_VALUE.vocab;
  if (part === 'grammar') {
    const recent = [...attempts].sort((a, b) => b.at - a.at).slice(0, 40);
    const orderErrors = recent.filter((a) => a.examPart !== 'grammar' && a.errorTags.some((tag) => tag.startsWith('order.'))).length;
    points = SUPPORT_VALUE.grammar + ORDER_ERROR_BONUS * Math.min(orderErrors, 4);
  }
  const lost = points * (1 - mastery.low);
  const repeated = recentParts.indexOf(part);
  return lost * (repeated === -1 ? 1 : (REPEAT_FACTORS[repeated] ?? 1));
}

/** The parts practised most recently, newest first, without duplicates. */
function partsByRecency(attempts: Attempt[]): ExamPart[] {
  return [...new Set([...attempts].sort((a, b) => b.at - a.at).map((a) => a.examPart))];
}

/**
 * Picks what to practise next. Without a time limit it returns one round.
 * With one, it fills the time with the most useful different rounds. Dates and goals play no role.
 */
export function suggest(options: { attempts: Attempt[]; blueprint: Blueprint; available: ExamPart[]; minutes?: number; skip?: ExamPart[] }): Step[] {
  const { attempts, blueprint, available, minutes, skip = [] } = options;
  const recent = partsByRecency(attempts);
  const open = available.filter((part) => rounds[part]);
  const wanted = open.filter((part) => !skip.includes(part));
  const ranked = (wanted.length > 0 ? wanted : open)
    .map((part) => ({ part, minutes: rounds[part]!.minutes, value: valueOf(part, attempts, blueprint, recent) }))
    .sort((a, b) => b.value - a.value);

  if (minutes === undefined) return ranked.slice(0, 1).map(({ part, minutes: m }) => ({ part, minutes: m }));

  const steps: Step[] = [];
  let left = minutes;
  for (const candidate of ranked) {
    if (candidate.minutes > left) continue;
    steps.push({ part: candidate.part, minutes: candidate.minutes });
    left -= candidate.minutes;
  }
  return steps;
}

/** Chooses exercises for one round: new ones first, then those that went worst, then those not seen for longest. */
export function pickItems<T extends { id: string }>(items: T[], attempts: Attempt[], count: number): T[] {
  const last = new Map<string, Attempt>();
  for (const attempt of attempts) {
    const known = last.get(attempt.exerciseId);
    if (!known || attempt.at > known.at) last.set(attempt.exerciseId, attempt);
  }
  const share = (a: Attempt) => (a.maxPoints > 0 ? a.points / a.maxPoints : 1);
  return items
    .map((item, index) => ({ item, index, attempt: last.get(item.id) }))
    .sort((a, b) => {
      if (!a.attempt || !b.attempt) return a.attempt ? 1 : b.attempt ? -1 : a.index - b.index;
      const byResult = Number(share(a.attempt) === 1) - Number(share(b.attempt) === 1);
      return byResult || a.attempt.at - b.attempt.at;
    })
    .slice(0, count)
    .map(({ item }) => item);
}
