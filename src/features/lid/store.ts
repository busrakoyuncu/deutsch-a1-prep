import { useNavigate } from 'react-router';
import { z } from 'zod';
import { civicsById, civicsQuestions } from '@/content/civics';
import { drawTest, mistakesOf, pickQuestions, standings } from '@/core/civics';
import { switchRound } from '@/core/rounds';
import type { CivicsAttempt } from '@/core/types';
import { newId } from '@/db/id';
import { createStore } from '@/db/local';
import { validOnly } from '@/db/records';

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

const practiceRound: z.ZodType<PracticeRound> = z.object({
  id: z.string(),
  key: z.string().optional(),
  items: z.array(z.string()),
  answers: z.array(z.number()),
  draft: z.number().optional(),
});
const testRun: z.ZodType<TestRun> = z.object({
  id: z.string(),
  items: z.array(z.string()),
  answers: z.record(z.string(), z.number()),
  position: z.number(),
  seconds: z.number(),
  finished: z.boolean(),
  saveFailed: z.boolean().optional(),
});

export const practiceStore = createStore<PracticeRound | null>('a1.lid-practice', null, practiceRound.nullable());
export const testStore = createStore<TestRun | null>('a1.lid-test', null, testRun.nullable());
export const translationStore = createStore('a1.lid-translation', false, z.boolean());

const waitingStore = createStore<PracticeRound[]>('a1.lid-waiting', [], validOnly(practiceRound));

export const civicsKey = (round: PracticeRound) => round.key ?? 'all';
const isBegun = (round: PracticeRound | null): round is PracticeRound =>
  round !== null && civicsById(round.items[round.answers.length] ?? '') !== undefined && (round.answers.length > 0 || round.draft !== undefined);

/** All rounds that were begun and not finished, the latest first. */
export function useOpenCivics(): { key: string; done: number; total: number }[] {
  const round = practiceStore.use();
  const waiting = waitingStore.use();
  return [round, ...waiting].filter(isBegun).map((open) => ({ key: civicsKey(open), done: open.answers.length, total: open.items.length }));
}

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
