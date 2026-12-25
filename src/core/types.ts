import type { ExamPart } from '@/content/schema';

export type Mode = 'practice' | 'mock' | 'check';

interface Answered {
  id: string;
  deviceId: string;
  at: number;
  exerciseId: string;
  mode: Mode;
  points: number;
  maxPoints: number;
  responses: unknown;
  errorTags: string[];
  durationMs: number;
  selfRated: boolean;
  /** Mock exam only: the sitting this answer belongs to. Its three sections are saved at different moments. */
  run?: string;
  /** Forms only: which text was answered, when the form came back with other details. See `src/core/variants.ts`. */
  variant?: number;
}

/** One answered exercise. Attempts are only ever added, never changed, so two devices can be merged safely. */
export interface Attempt extends Answered {
  track: 'a1';
  examPart: ExamPart;
}

/** One answered "Leben in Deutschland" question. All answers of one test simulation share the same `at`. */
export interface CivicsAttempt extends Answered {
  track: 'lid';
  examPart: 'lid';
}

/** One answer in the A1 topics. They have their own count and change neither the exam nor the civics test. */
export interface CourseAttempt extends Answered {
  track: 'course';
  examPart: 'course';
}

export type StoredAttempt = Attempt | CivicsAttempt | CourseAttempt;

/** 1 = did not know, 2 = almost, 3 = knew it */
export type VocabRating = 1 | 2 | 3;

export interface Review {
  id: string;
  deviceId: string;
  at: number;
  exerciseId: string;
  rating: VocabRating;
}
