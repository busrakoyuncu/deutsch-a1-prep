import { useNavigate } from 'react-router';
import { exerciseById, exerciseShown, practiceItems } from '@/content/loader';
import type { ExamPart, Exercise } from '@/content/schema';
import { switchRound } from '@/core/rounds';
import { levelCheck } from '@/core/suggest';
import type { Answer } from '@/core/states';
import { newId } from '@/db/id';
import { createStore } from '@/db/local';
import type { Progress } from '@/db/progress';
import { validOnly } from '@/db/records';
import { buildItems, isOpen, isSingle, keyOf as keyFrom, roundShape, type Round } from './round';

// The names in storage are from an earlier version of the code. They stay, so that rounds begun then can still be continued.
export const roundStore = createStore<Round | null>('a1.session', null, roundShape.nullable());
const waitingStore = createStore<Round[]>('a1.sessions-waiting', [], validOnly(roundShape));

export const keyOf = (round: Round) => keyFrom(round, (id) => exerciseById(id)?.examPart);
const nextOf = (round: Round) => exerciseById(round.items[round.results.length] ?? '');
/** Something was answered or written, and there is more to do. An exercise that no longer exists ends its round. */
const isBegun = (round: Round | null): round is Round => isOpen(round) && nextOf(round) !== undefined && (round.results.length > 0 || round.draft !== null);

/** The exercises that the learner rates. They follow the softer rule: right from a share of the points on. */
const selfRated: ReadonlySet<string> = new Set(['message', 'vocab', 'speak_question', 'speak_request']);

/** The results of a round as answers. */
export const answersOf = (round: Round): Answer[] => round.results.map((result) => ({ ...result, selfRated: selfRated.has(exerciseById(result.exerciseId)?.type ?? '') }));

export type OpenRound = {
  key: string;
  /** The part of the next exercise. */
  part: ExamPart;
  check: boolean;
  done: number;
  total: number;
};

/** All rounds that were begun and not finished, the latest first. */
export function useOpenRounds(): OpenRound[] {
  const round = roundStore.use();
  const waiting = waitingStore.use();
  return [round, ...waiting].filter(isBegun).map((round) => ({
    key: keyOf(round), part: nextOf(round)!.examPart, check: round.mode === 'check', done: round.results.length, total: round.items.length,
  }));
}

/** The open round of a part. Forms and messages have one round each, so there it is the latest one. */
export const roundOf = (rounds: OpenRound[], part: ExamPart) => rounds.find(({ key }) => key === part || (isSingle(part) && key.startsWith(`${part}:`)));

function itemsFor(key: string, progress: Progress): string[] {
  const build = (steps: { part: ExamPart; items?: number }[], itemsOf: (part: ExamPart) => Exercise[] = practiceItems) =>
    buildItems({ steps, itemsOf, ...progress, now: Date.now() });
  if (key === 'check') return build(levelCheck.steps);
  const [part, choice] = key.split(':') as [ExamPart, string | undefined];
  if (choice === undefined) return build([{ part }]);
  if (isSingle(part)) return [choice];
  return build([{ part }], () => practiceItems(part).filter((item) => item.topic === choice || ('rule' in item && item.rule === choice)));
}

/** The exercise of a round as the round shows it. */
export const shownIn = (round: Round, id: string) => exerciseShown(id, round.times?.[id]);

/**
 * How often the forms of a new round were answered before. It is settled when the round starts,
 * so a round that is left and continued shows the same text.
 */
function timesFor(items: string[], progress: Progress): Pick<Round, 'times'> {
  const times: Record<string, number> = {};
  for (const id of items) {
    const seen = exerciseById(id)?.type === 'form' ? progress.attempts.filter((attempt) => attempt.exerciseId === id).length : 0;
    if (seen > 0) times[id] = seen;
  }
  return Object.keys(times).length > 0 ? { times } : {};
}

/** Continues the round with this key where it was left, or starts a new one. With `items` it always starts again, with exactly those. */
export function useStartRound(progress: Progress | undefined) {
  const navigate = useNavigate();
  const rounds = useOpenRounds();
  return (wanted: string, again?: { items: string[] }) => {
    if (!progress) return;
    let key = wanted;
    if (isSingle(wanted as ExamPart)) key = roundOf(rounds, wanted as ExamPart)?.key ?? `${wanted}:${itemsFor(wanted, progress)[0]}`;
    const create = (): Round => {
      const items = again?.items ?? itemsFor(key, progress);
      return { id: newId(), key, mode: key === 'check' ? 'check' : 'practice', items, ...timesFor(items, progress), results: [], draft: null };
    };
    const desk = switchRound({ current: roundStore.get(), waiting: waitingStore.get() }, key, create, { keyOf, worthKeeping: isBegun }, again !== undefined);
    if (!desk.current?.items.length) return;
    waitingStore.set(desk.waiting);
    roundStore.set(desk.current);
    void navigate('/round');
  };
}
