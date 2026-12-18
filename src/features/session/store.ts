import { useNavigate } from 'react-router';
import { exerciseById, practiceItems } from '@/content/loader';
import type { ExamPart, Exercise } from '@/content/schema';
import { switchRound } from '@/core/rounds';
import { levelCheck } from '@/core/suggest';
import { stateOf, type Answer, type TileState } from '@/core/tiles';
import { createStore } from '@/db/local';
import { newId } from '@/db/id';
import type { Progress } from '@/db/progress';
import { buildItems, isOpen, isSingle, keyOf as keyFrom, type Session } from './session';

export const sessionStore = createStore<Session | null>('a1.session', null);
const waitingStore = createStore<Session[]>('a1.sessions-waiting', []);

export const keyOf = (session: Session) => keyFrom(session, (id) => exerciseById(id)?.examPart);
const nextOf = (session: Session) => exerciseById(session.items[session.results.length] ?? '');
/** Something was answered or written, and there is more to do. An exercise that no longer exists ends its round. */
const isBegun = (session: Session | null): session is Session => isOpen(session) && nextOf(session) !== undefined && (session.results.length > 0 || session.draft !== null);

/** The results of a round as answers. Messages and words are rated by the learner, so they follow the softer rule. */
export const answersOf = (session: Session): Answer[] =>
  session.results.map((result) => {
    const type = exerciseById(result.exerciseId)?.type;
    return { ...result, selfRated: type === 'message' || type === 'vocab' };
  });

export type OpenRound = {
  key: string;
  /** The part of the next exercise. */
  part: ExamPart;
  check: boolean;
  done: number;
  total: number;
  /** One tile for every finished exercise. */
  marks: TileState[];
};

/** All rounds that were begun and not finished, the latest first. */
export function useOpenRounds(): OpenRound[] {
  const session = sessionStore.use();
  const waiting = waitingStore.use();
  return [session, ...waiting].filter(isBegun).map((round) => ({
    key: keyOf(round), part: nextOf(round)!.examPart, check: round.mode === 'check', done: round.results.length, total: round.items.length, marks: answersOf(round).map(stateOf),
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

/** Continues the round with this key where it was left, or starts a new one. With `items` it always starts again, with exactly those. */
export function useStartRound(progress: Progress | undefined) {
  const navigate = useNavigate();
  const rounds = useOpenRounds();
  return (wanted: string, again?: { items: string[] }) => {
    if (!progress) return;
    let key = wanted;
    if (isSingle(wanted as ExamPart)) key = roundOf(rounds, wanted as ExamPart)?.key ?? `${wanted}:${itemsFor(wanted, progress)[0]}`;
    const create = (): Session => ({ id: newId(), key, mode: key === 'check' && !again ? 'check' : 'practice', items: again?.items ?? itemsFor(key, progress), results: [], draft: null });
    const desk = switchRound({ current: sessionStore.get(), waiting: waitingStore.get() }, key, create, { keyOf, worthKeeping: isBegun }, again !== undefined);
    if (!desk.current?.items.length) return;
    waitingStore.set(desk.waiting);
    sessionStore.set(desk.current);
    void navigate('/session');
  };
}
