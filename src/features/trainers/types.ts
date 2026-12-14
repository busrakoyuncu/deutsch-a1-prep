import type { Exercise } from '@/content/schema';
import type { VocabRating } from '@/core/types';
import type { Result } from '@/db/progress';

export interface TrainerProps<T extends Exercise> {
  exercise: T;
  /** Keeps shuffled answers in the same place when an exercise is reopened. */
  seed: string;
  /** What was typed or chosen before leaving, or `null`. */
  draft: unknown;
  onDraft: (draft: unknown) => void;
  /** Called once, as soon as the exercise has been marked. */
  onResult: (result: Result) => void;
  next: { label: string; go: () => void };
  /** Vocabulary only. */
  lastRating?: VocabRating;
}
