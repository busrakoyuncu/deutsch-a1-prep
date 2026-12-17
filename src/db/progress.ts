import { useLiveQuery } from 'dexie-react-hooks';
import type { Exercise } from '@/content/schema';
import type { Attempt, CivicsAttempt, Mode, Review, StoredAttempt, VocabRating } from '@/core/types';
import { db, type AppDatabase } from './db';
import { newId } from './id';
import { createStore, deviceId } from './local';

export interface Result {
  points: number;
  maxPoints: number;
  responses: unknown;
  errorTags?: string[];
  selfRated?: boolean;
  /** Vocabulary only: schedules when the word comes back. */
  rating?: VocabRating;
}

interface Entries {
  attempts: StoredAttempt[];
  reviews: Review[];
}

/**
 * Answers on their way into the database, which takes a moment. They are noted here at once, so closing the page
 * right after an answer does not lose it: what is left over is added before the database is used the next time.
 */
const unsaved = createStore<Entries>('a1.unsaved', { attempts: [], reviews: [] });

async function write(database: AppDatabase, { attempts, reviews }: Entries): Promise<void> {
  await database.transaction('rw', database.attempts, database.reviews, async () => {
    await database.attempts.bulkPut(attempts);
    await database.reviews.bulkPut(reviews);
  });
  const done = new Set([...attempts, ...reviews].map(({ id }) => id));
  const left = unsaved.get();
  unsaved.set({ attempts: left.attempts.filter(({ id }) => !done.has(id)), reviews: left.reviews.filter(({ id }) => !done.has(id)) });
}

async function save(entries: Entries): Promise<void> {
  const { attempts, reviews } = unsaved.get();
  unsaved.set({ attempts: [...attempts, ...entries.attempts], reviews: [...reviews, ...entries.reviews] });
  await write(db, entries);
}

db.on('ready', async (database) => {
  const left = unsaved.get();
  if (left.attempts.length + left.reviews.length === 0) return;
  // If this fails, the answers stay noted and the app works with what is in the database.
  await write(database as AppDatabase, left).catch(() => undefined);
}, true);

export async function recordResult(exercise: Exercise, result: Result, durationMs: number, mode: Mode = 'practice'): Promise<void> {
  const shared = { deviceId: deviceId(), at: Date.now(), exerciseId: exercise.id };
  const { points, maxPoints, responses, errorTags = [], selfRated = false, rating } = result;
  await save({
    attempts: [{ ...shared, id: newId(), track: exercise.track, examPart: exercise.examPart, mode, points, maxPoints, responses, errorTags, durationMs, selfRated }],
    reviews: rating ? [{ ...shared, id: newId(), rating }] : [],
  });
}

/** Saves "Leben in Deutschland" answers. Answers saved together form one test simulation. */
export async function recordCivics(answers: { questionId: string; right: boolean; response: number | null; durationMs: number }[], mode: 'practice' | 'mock'): Promise<void> {
  const shared = { deviceId: deviceId(), at: Date.now(), track: 'lid', examPart: 'lid', mode, maxPoints: 1, selfRated: false } as const;
  await save({
    attempts: answers.map(({ questionId, right, response, durationMs }) => ({ ...shared, errorTags: [], id: newId(), exerciseId: questionId, points: right ? 1 : 0, responses: response, durationMs })),
    reviews: [],
  });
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
