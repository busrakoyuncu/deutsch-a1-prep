import { useNavigate } from 'react-router';
import { civicsById, civicsQuestions } from '@/content/civics';
import { drawTest, mistakesOf, pickQuestions, standings } from '@/core/civics';
import { switchRound } from '@/core/rounds';
import type { CivicsAttempt } from '@/core/types';
import { newId } from '@/db/id';
import type { TileState } from '@/core/tiles';
import { createStore } from '@/db/local';

/** Questions in one round of practice. */
export const ROUND = 10;

/** A round of practice. Answers are option numbers in the official order. */
export interface PracticeRound {
  id: string;
  /** A topic, `mistakes`, or `all`. Missing in rounds from older versions. */
  key?: string;
  items: string[];
  /** One answer per finished question, in the order of `items`. */
  answers: number[];
  /** Chosen, but not checked yet. */
  draft?: number;
}

export interface TestRun {
  id: string;
  items: string[];
  answers: Record<string, number>;
  position: number;
  /** Time spent with the test on screen. */
  seconds: number;
  finished: boolean;
  /** The browser refused to store the answers. */
  saveFailed?: boolean;
}

export const practiceStore = createStore<PracticeRound | null>('a1.lid-practice', null);
export const testStore = createStore<TestRun | null>('a1.lid-test', null);
export const translationStore = createStore('a1.lid-translation', false);
/** Off until someone wants it. */
export const timerStore = createStore('a1.lid-timer', false);

const waitingStore = createStore<PracticeRound[]>('a1.lid-waiting', []);

export const civicsKey = (round: PracticeRound) => round.key ?? 'all';
const isBegun = (round: PracticeRound | null): round is PracticeRound =>
  round !== null && civicsById(round.items[round.answers.length] ?? '') !== undefined && (round.answers.length > 0 || round.draft !== undefined);

/** All rounds that were begun and not finished, the latest first. */
export function useOpenCivics(): { key: string; done: number; total: number; marks: TileState[] }[] {
  const round = practiceStore.use();
  const waiting = waitingStore.use();
  return [round, ...waiting].filter(isBegun).map((open) => ({ key: civicsKey(open), done: open.answers.length, total: open.items.length, marks: marksOf(open) }));
}

/** One tile for every finished question of a round. */
export const marksOf = (round: PracticeRound): TileState[] => round.answers.map((answer, i) => (civicsById(round.items[i] ?? '')?.correct === answer ? 'whole' : 'half'));

const poolFor = (key: string, attempts: CivicsAttempt[]) =>
  key === 'all' ? civicsQuestions : key === 'mistakes' ? mistakesOf(civicsQuestions, standings(attempts)) : civicsQuestions.filter((question) => question.topic === key);

export function useStartCivics(attempts: CivicsAttempt[] | undefined) {
  const navigate = useNavigate();
  return {
    /** Continues the round with this key where it was left, or starts a new one. With `items` it always starts again, with exactly those. */
    practise: (key: string, again?: { items: string[] }) => {
      const create = (): PracticeRound => {
        const id = newId();
        return { id, key, items: again?.items ?? pickQuestions(poolFor(key, attempts ?? []), attempts ?? [], ROUND, id), answers: [] };
      };
      const desk = switchRound({ current: practiceStore.get(), waiting: waitingStore.get() }, key, create, { keyOf: civicsKey, worthKeeping: isBegun }, again !== undefined);
      if (!desk.current?.items.length) return;
      waitingStore.set(desk.waiting);
      practiceStore.set(desk.current);
      void navigate('/lid/practice');
    },
    test: () => {
      const id = newId();
      testStore.set({ id, items: drawTest(civicsQuestions, id), answers: {}, position: 0, seconds: 0, finished: false });
      void navigate('/lid/test');
    },
  };
}
