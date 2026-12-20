/**
 * Progress, exercise by exercise. Every exercise is in one of three states: open, tried, or right (answered right
 * at least once). The screen shows them as bars that fill. A state never goes back, so everything here only looks
 * for the best answer ever given.
 */
export type ExerciseState = 'open' | 'tried' | 'right';

/** What progress needs to know about an answer. Exam answers and civics answers both fit. */
export interface Answer {
  exerciseId: string;
  points: number;
  maxPoints: number;
  selfRated?: boolean;
}

/** A self-rated task (a message, a spoken answer, a word) counts as right from this share of its points. */
export const SELF_RATED_SHARE = 0.6;

const rank: Record<ExerciseState, number> = { open: 0, tried: 1, right: 2 };
const better = (a: ExerciseState, b: ExerciseState): ExerciseState => (rank[a] >= rank[b] ? a : b);

/** The state one answer gives an exercise. A checked exercise needs everything right, in that one attempt. */
export function stateOf({ points, maxPoints, selfRated = false }: Omit<Answer, 'exerciseId'>): ExerciseState {
  if (maxPoints <= 0) return 'tried';
  return (selfRated ? points / maxPoints >= SELF_RATED_SHARE : points >= maxPoints) ? 'right' : 'tried';
}

/** The state of every exercise that was ever answered. */
export function statesOf(answers: Answer[]): Map<string, ExerciseState> {
  const states = new Map<string, ExerciseState>();
  for (const answer of answers) states.set(answer.exerciseId, better(states.get(answer.exerciseId) ?? 'open', stateOf(answer)));
  return states;
}

/** The states of some exercises, in the order given. */
export const statesFor = (ids: string[], states: Map<string, ExerciseState>): ExerciseState[] => ids.map((id) => states.get(id) ?? 'open');

export interface StateCount {
  right: number;
  tried: number;
  open: number;
  total: number;
}

export function countStates(states: ExerciseState[]): StateCount {
  const count = { right: 0, tried: 0, open: 0, total: states.length };
  for (const state of states) count[state] += 1;
  return count;
}

/** Share of the exercises that were answered right, from 0 to 1. */
export const shareOf = (states: ExerciseState[]): number => (states.length === 0 ? 0 : countStates(states).right / states.length);

export const isComplete = (states: ExerciseState[]): boolean => states.length > 0 && states.every((state) => state === 'right');

/** True once something was tried. Before that there is no progress to draw. */
export const isBegun = (states: ExerciseState[]): boolean => states.some((state) => state !== 'open');

/**
 * The answers as they were before a round: for every result of the round, its newest answer is taken away again.
 * Used at the end of a round to see what the round has added.
 */
export function withoutRound<T extends Answer & { at: number }>(answers: T[], roundIds: string[]): T[] {
  const left = [...answers].sort((a, b) => b.at - a.at);
  for (const id of roundIds) {
    const index = left.findIndex((answer) => answer.exerciseId === id);
    if (index >= 0) left.splice(index, 1);
  }
  return left;
}

/** The states after some more results, which may not be in the log yet. */
export function withResults(states: Map<string, ExerciseState>, results: Answer[]): Map<string, ExerciseState> {
  const after = new Map(states);
  for (const result of results) after.set(result.exerciseId, better(after.get(result.exerciseId) ?? 'open', stateOf(result)));
  return after;
}

/**
 * Where the learner left off: the place of an open round, or else the one practised last. When that one is complete,
 * the next place in the list that is not. A place is an exam part or a civics topic. Time only puts things in order
 * here. How long ago something was is never used.
 */
export function whereLeftOff<S extends string>({ places, visits, open, complete }: {
  /** Every place, in the order of the page. */
  places: S[];
  /** Every answer given, with its place. */
  visits: { place: S; at: number }[];
  /** Places with a round that was begun and not finished, the latest first. */
  open: S[];
  complete: (place: S) => boolean;
}): { place: S | undefined; first: boolean; before: S[] } {
  const known = new Set(places);
  const recent = [...new Set([...visits].sort((a, b) => b.at - a.at).map((visit) => visit.place))].filter((place) => known.has(place));
  const resting = open.find((place) => known.has(place));
  let place = resting ?? recent[0];
  if (place !== undefined && resting === undefined && complete(place)) {
    const start = places.indexOf(place);
    place = places.map((_, i) => places[(start + 1 + i) % places.length]!).find((next) => !complete(next)) ?? place;
  }
  if (place === undefined) return { place: places[0], first: true, before: [] };
  return { place, first: false, before: recent.filter((other) => other !== place).slice(0, 2) };
}
