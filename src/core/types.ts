import type { ExamPart } from '@/content/schema';

export type Mode = 'practice' | 'mock' | 'check';

/** One answered exercise. Attempts are only ever added, never changed, so two devices can be merged safely. */
export interface Attempt {
  id: string;
  deviceId: string;
  at: number;
  track: 'a1' | 'lid';
  exerciseId: string;
  examPart: ExamPart;
  mode: Mode;
  points: number;
  maxPoints: number;
  responses: unknown;
  errorTags: string[];
  durationMs: number;
  selfRated: boolean;
}

/** 1 = did not know, 2 = almost, 3 = knew it */
export type VocabRating = 1 | 2 | 3;

export interface Review {
  id: string;
  deviceId: string;
  at: number;
  exerciseId: string;
  rating: VocabRating;
}
