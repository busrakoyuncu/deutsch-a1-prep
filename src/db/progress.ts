import { useLiveQuery } from 'dexie-react-hooks';
import type { Exercise } from '@/content/schema';
import type { Attempt, CivicsAttempt, Mode, Review, VocabRating } from '@/core/types';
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

export async function recordResult(exercise: Exercise, result: Result, durationMs: number, mode: Mode = 'practice'): Promise<void> {
  const shared = { deviceId: deviceId(), at: Date.now(), exerciseId: exercise.id };
  const { points, maxPoints, responses, errorTags = [], selfRated = false, rating } = result;
  await db.transaction('rw', db.attempts, db.reviews, async () => {
    await db.attempts.add({
      ...shared, id: newId(), track: exercise.track, examPart: exercise.examPart, mode, points, maxPoints, responses, errorTags, durationMs, selfRated,
    });
    if (rating) await db.reviews.add({ ...shared, id: newId(), rating });
  });
}

/** Saves "Leben in Deutschland" answers. Answers saved together form one test simulation. */
export async function recordCivics(answers: { questionId: string; right: boolean; response: number | null; durationMs: number }[], mode: 'practice' | 'mock'): Promise<void> {
  const shared = { deviceId: deviceId(), at: Date.now(), track: 'lid', examPart: 'lid', mode, maxPoints: 1, selfRated: false } as const;
  await db.attempts.bulkAdd(
    answers.map(({ questionId, right, response, durationMs }) => ({ ...shared, errorTags: [], id: newId(), exerciseId: questionId, points: right ? 1 : 0, responses: response, durationMs })),
  );
}

/** Progress for the A1 exam. The civics test is counted separately and never affects it. */
export interface Progress {
  attempts: Attempt[];
  reviews: Review[];
}

/** `undefined` only for the moment until the database has answered. */
export function useProgress(): Progress | undefined {
  return useLiveQuery(async () => {
    const [attempts, reviews] = await Promise.all([db.attempts.toArray(), db.reviews.toArray()]);
    return { attempts: attempts.filter((attempt): attempt is Attempt => attempt.track === 'a1'), reviews };
  }, []);
}

export function useCivicsAttempts(): CivicsAttempt[] | undefined {
  return useLiveQuery(async () => (await db.attempts.toArray()).filter((attempt): attempt is CivicsAttempt => attempt.track === 'lid'), []);
}
