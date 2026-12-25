import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { z } from 'zod';
import type { ExamPart, Exercise } from '@/content/schema';
import type { Attempt, CivicsAttempt, CourseAttempt, Mode, Review, VocabRating } from '@/core/types';
import { joined, mergeBackup, readAll, toBackup, wordsIn, type Backup } from './backup';
import { db, type AppDatabase } from './db';
import { newId } from './id';
import { createStore, deviceId, forgetProgress, wordsStore } from './local';
import { attempt, review, validOnly, type Entries } from './records';

export interface Result {
  points: number;
  maxPoints: number;
  responses: unknown;
  errorTags?: string[];
  selfRated?: boolean;
  /** Vocabulary only: schedules when the word comes back. */
  rating?: VocabRating;
}

/**
 * Answers on their way into the database, which takes a moment. They are noted here at once, so closing the page
 * right after an answer does not lose it. As long as an answer is noted it counts like any other, and every later
 * start and every later answer tries again to put it into the database.
 * A list that is missing or damaged counts as empty on its own, so it never costs the answers in the other list.
 */
const unsaved = createStore<Entries>('a1.unsaved', { attempts: [], reviews: [] }, z.object({ attempts: validOnly(attempt).catch([]), reviews: validOnly(review).catch([]) }));

/**
 * A database that failed to open stays closed until it is opened again. Every reading and every answer tries once more,
 * so one bad moment does not leave the page without its progress until it is loaded anew.
 */
async function reopened(database: AppDatabase): Promise<void> {
  if (database.hasFailed()) await database.open();
}

/** Puts everything that is noted into the database and takes it off the note. */
async function flush(database: AppDatabase): Promise<void> {
  const { attempts, reviews } = unsaved.get();
  if (attempts.length + reviews.length === 0) return;
  await reopened(database);
  await database.transaction('rw', database.attempts, database.reviews, async () => {
    await database.attempts.bulkPut(attempts);
    await database.reviews.bulkPut(reviews);
  });
  const done = new Set([...attempts, ...reviews].map(({ id }) => id));
  unsaved.update((left) => ({ attempts: left.attempts.filter(({ id }) => !done.has(id)), reviews: left.reviews.filter(({ id }) => !done.has(id)) }));
}

/**
 * The answers given since the page was opened. The note loses an answer the moment the database has it, and the
 * database reports it a moment later. In between, this list keeps the answer on the screen, so a bar never steps back.
 */
let sinceOpened: Entries = { attempts: [], reviews: [] };

/** Fails only when an answer could be kept nowhere: not in the database and not on the note. */
async function save(entries: Entries): Promise<void> {
  sinceOpened = { attempts: [...sinceOpened.attempts, ...entries.attempts], reviews: [...sinceOpened.reviews, ...entries.reviews] };
  const noted = unsaved.update(({ attempts, reviews }) => ({ attempts: [...attempts, ...entries.attempts], reviews: [...reviews, ...entries.reviews] }));
  try {
    await flush(db);
  } catch (error) {
    if (!noted) throw error;
  }
}

// If this fails, the answers stay noted and still count.
db.on('ready', (database) => flush(database as AppDatabase).catch(() => undefined), true);

/** What the database holds. A browser that refuses the database gives nothing, and the app goes on with what is noted. */
async function stored(): Promise<Entries & { readable: boolean }> {
  try {
    await reopened(db);
    return { ...(await readAll(db)), readable: true };
  } catch {
    return { attempts: [], reviews: [], readable: false };
  }
}

/** Every answer, once, wherever it is at this moment. */
const everything = (kept: Entries, noted: Entries): Entries => ({
  attempts: joined(joined(kept.attempts, noted.attempts), sinceOpened.attempts),
  reviews: joined(joined(kept.reviews, noted.reviews), sinceOpened.reviews),
});

/** `undefined` only for the moment until the database has answered. */
function useEntries(): Entries | undefined {
  // Every new answer changes the note, so this is worked out again whenever `sinceOpened` has grown.
  const noted = unsaved.use();
  const kept = useLiveQuery(stored, []);
  return useMemo(() => kept && everything(kept, noted), [kept, noted]);
}

/**
 * The file for another device: everything in the database and everything that is not in it yet.
 * `complete` is false when the database could not be read. The file then holds only what was kept outside it.
 */
export async function backupOf(): Promise<{ backup: Backup; complete: boolean }> {
  const kept = await stored();
  return { backup: toBackup(everything(kept, unsaved.get()), wordsStore.get()), complete: kept.readable };
}

/** Takes in a progress file. Nothing on this device is changed or removed. Returns how many answers and words are new. */
export async function takeIn(json: string): Promise<number> {
  const count = await mergeBackup(db, json);
  const own = wordsStore.get();
  const words = [...new Set(wordsIn(json))].filter((word) => !own.includes(word));
  if (words.length > 0) wordsStore.update((all) => [...all, ...words.filter((word) => !all.includes(word))]);
  return count + words.length;
}

/**
 * Starts this device from zero: every answer goes, and with it every round, test and mock exam that was begun.
 * How the app is set up stays. The database is emptied first. When that fails, this fails and nothing else is touched,
 * so progress is never half gone.
 */
export async function eraseProgress(): Promise<void> {
  await reopened(db);
  await db.transaction('rw', db.attempts, db.reviews, async () => {
    await db.attempts.clear();
    await db.reviews.clear();
  });
  sinceOpened = { attempts: [], reviews: [] };
  forgetProgress();
}

/** `variant` says which text of a form was answered, when it was not the first one. */
export async function recordResult(exercise: Exercise, result: Result, durationMs: number, mode: Mode = 'practice', variant?: number): Promise<void> {
  const shared = { deviceId: deviceId(), at: Date.now(), exerciseId: exercise.id };
  const { points, maxPoints, responses, errorTags = [], selfRated = false, rating } = result;
  await save({
    attempts: [{ ...shared, id: newId(), track: exercise.track, examPart: exercise.examPart, mode, points, maxPoints, responses, errorTags, durationMs, selfRated, ...(variant !== undefined && { variant }) }],
    reviews: rating ? [{ ...shared, id: newId(), rating }] : [],
  });
}

/** Saves one section of a mock exam. `run` ties the sections of one sitting together, because they are handed in one after the other. */
export async function recordMock(run: string, answers: { exerciseId: string; examPart: ExamPart; result: Result; durationMs: number }[]): Promise<void> {
  const shared = { deviceId: deviceId(), at: Date.now(), track: 'a1', mode: 'mock', run } as const;
  await save({
    attempts: answers.map(({ exerciseId, examPart, durationMs, result: { points, maxPoints, responses, errorTags = [], selfRated = false } }) => ({
      ...shared, id: newId(), exerciseId, examPart, points, maxPoints, responses, errorTags, durationMs, selfRated,
    })),
    reviews: [],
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

/** Saves one answer in the A1 topics. */
export async function recordCourse(exerciseId: string, right: boolean, response: string): Promise<void> {
  await save({
    attempts: [{ id: newId(), deviceId: deviceId(), at: Date.now(), track: 'course', examPart: 'course', mode: 'practice', exerciseId, points: right ? 1 : 0, maxPoints: 1, responses: response, errorTags: [], durationMs: 0, selfRated: false }],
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
  const entries = useEntries();
  return useMemo(() => entries && { attempts: entries.attempts.filter((one): one is Attempt => one.track === 'a1'), reviews: entries.reviews }, [entries]);
}

export function useCivicsAttempts(): CivicsAttempt[] | undefined {
  const entries = useEntries();
  return useMemo(() => entries?.attempts.filter((one): one is CivicsAttempt => one.track === 'lid'), [entries]);
}

export function useCourseAttempts(): CourseAttempt[] | undefined {
  const entries = useEntries();
  return useMemo(() => entries?.attempts.filter((one): one is CourseAttempt => one.track === 'course'), [entries]);
}
