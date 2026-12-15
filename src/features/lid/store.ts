import { useNavigate } from 'react-router';
import { civicsQuestions } from '@/content/civics';
import { drawTest } from '@/core/civics';
import { newId } from '@/db/id';
import { createStore } from '@/db/local';

/** Questions in one round of practice. */
export const ROUND = 10;

/** A round of practice. Answers are option numbers in the official order. */
export interface PracticeRound {
  id: string;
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

export function useStartCivics() {
  const navigate = useNavigate();
  return {
    practise: (items: string[], id = newId()) => {
      if (items.length === 0) return;
      practiceStore.set({ id, items, answers: [] });
      void navigate('/lid/practice');
    },
    test: () => {
      const id = newId();
      testStore.set({ id, items: drawTest(civicsQuestions, id), answers: {}, position: 0, seconds: 0, finished: false });
      void navigate('/lid/test');
    },
  };
}
