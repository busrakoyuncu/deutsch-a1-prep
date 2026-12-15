import { z } from 'zod';
import { examPart } from '@/content/schema';
import type { AppDatabase } from './db';

const answered = {
  id: z.string().min(1),
  deviceId: z.string(),
  at: z.number(),
  exerciseId: z.string(),
  mode: z.enum(['practice', 'mock', 'check']),
  points: z.number(),
  maxPoints: z.number(),
  responses: z.unknown(),
  errorTags: z.array(z.string()),
  durationMs: z.number(),
  selfRated: z.boolean(),
};
const attempt = z.discriminatedUnion('track', [
  z.object({ ...answered, track: z.literal('a1'), examPart }),
  z.object({ ...answered, track: z.literal('lid'), examPart: z.literal('lid') }),
]);

const review = z.object({
  id: z.string().min(1),
  deviceId: z.string(),
  at: z.number(),
  exerciseId: z.string(),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

const backup = z.object({ app: z.literal('german-a1'), version: z.literal(1), attempts: z.array(attempt), reviews: z.array(review) });

export type Backup = z.infer<typeof backup>;

export async function createBackup(db: AppDatabase): Promise<Backup> {
  const [attempts, reviews] = await Promise.all([db.attempts.toArray(), db.reviews.toArray()]);
  return { app: 'german-a1', version: 1, attempts, reviews } as Backup;
}

/** Adds everything that is not known yet. Nothing on this device is changed or removed. Returns the number of new entries. */
export async function mergeBackup(db: AppDatabase, json: string): Promise<number> {
  const data = backup.parse(JSON.parse(json));
  return db.transaction('rw', db.attempts, db.reviews, async () => {
    const knownAttempts = new Set(await db.attempts.toCollection().primaryKeys());
    const knownReviews = new Set(await db.reviews.toCollection().primaryKeys());
    const attempts = data.attempts.filter((item) => !knownAttempts.has(item.id));
    const reviews = data.reviews.filter((item) => !knownReviews.has(item.id));
    await db.attempts.bulkPut(attempts);
    await db.reviews.bulkPut(reviews);
    return attempts.length + reviews.length;
  });
}
