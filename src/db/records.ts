import { z } from 'zod';
import { examPart } from '@/content/schema';
import type { Review, StoredAttempt } from '@/core/types';

/** The shape of everything that is stored or moved between devices. Whatever does not fit is never taken in. */
const answered = {
  id: z.string().min(1),
  deviceId: z.string(),
  at: z.number(),
  exerciseId: z.string(),
  mode: z.enum(['practice', 'mock', 'check']),
  points: z.number(),
  maxPoints: z.number(),
  // A file and the browser's small storage drop a value that is `undefined`. Such an answer is still an answer.
  responses: z.unknown().optional().transform((value) => value ?? null),
  errorTags: z.array(z.string()),
  durationMs: z.number(),
  selfRated: z.boolean(),
  run: z.string().optional(),
  variant: z.number().optional(),
};

export const attempt: z.ZodType<StoredAttempt> = z.discriminatedUnion('track', [
  z.object({ ...answered, track: z.literal('a1'), examPart }),
  z.object({ ...answered, track: z.literal('lid'), examPart: z.literal('lid') }),
  z.object({ ...answered, track: z.literal('course'), examPart: z.literal('course') }),
]);

export const review: z.ZodType<Review> = z.object({
  id: z.string().min(1),
  deviceId: z.string(),
  at: z.number(),
  exerciseId: z.string(),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

/** A list in which one damaged entry does not cost the others: it is left out. */
export const validOnly = <T>(item: z.ZodType<T>): z.ZodType<T[]> =>
  z.array(z.unknown()).transform((items) => items.flatMap((one) => {
    const parsed = item.safeParse(one);
    return parsed.success ? [parsed.data] : [];
  }));

export interface Entries {
  attempts: StoredAttempt[];
  reviews: Review[];
}
