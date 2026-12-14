import { useLiveQuery } from 'dexie-react-hooks';
import type { Exercise } from '@/content/schema';
import type { Attempt, Review, VocabRating } from '@/core/types';
import { db } from './db';
import { newId } from './id';
import { deviceId } from './local';

export interface Result {
  points: number;
  maxPoints: number;
  responses: unknown;
  errorTags?: string[];
  selfRated?: boolean;
  /** Vocabulary only: schedules when the word comes back. */
  rating?: VocabRating;
}

export async function recordResult(exercise: Exercise, result: Result, durationMs: number): Promise<void> {
  const shared = { deviceId: deviceId(), at: Date.now(), exerciseId: exercise.id };
  const { points, maxPoints, responses, errorTags = [], selfRated = false, rating } = result;
  await db.transaction('rw', db.attempts, db.reviews, async () => {
    await db.attempts.add({
      ...shared, id: newId(), track: exercise.track, examPart: exercise.examPart, mode: 'practice', points, maxPoints, responses, errorTags, durationMs, selfRated,
    });
    if (rating) await db.reviews.add({ ...shared, id: newId(), rating });
  });
}

export interface Progress {
  attempts: Attempt[];
  reviews: Review[];
}

/** `undefined` only for the moment until the database has answered. */
export function useProgress(): Progress | undefined {
  return useLiveQuery(async () => ({ attempts: await db.attempts.toArray(), reviews: await db.reviews.toArray() }), []);
}
