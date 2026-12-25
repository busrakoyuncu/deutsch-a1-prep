import { z } from 'zod';
import type { AppDatabase } from './db';
import { attempt, review, type Entries } from './records';

/** The file is not one of this app's. Any other failure of an import is the browser's: it could not store the entries. */
export class NotABackup extends Error {}

const backup = z.object({ app: z.literal('german-a1'), version: z.literal(1), attempts: z.array(attempt), reviews: z.array(review), words: z.array(z.string()).optional() });

export type Backup = z.infer<typeof backup>;

/** Everything the database holds. */
export async function readAll(db: AppDatabase): Promise<Entries> {
  const [attempts, reviews] = await Promise.all([db.attempts.toArray(), db.reviews.toArray()]);
  return { attempts, reviews };
}

/** The content of the file that moves progress to another device. */
export const toBackup = ({ attempts, reviews }: Entries, words: string[] = []): Backup => ({ app: 'german-a1', version: 1, attempts, reviews, ...(words.length > 0 && { words }) });

/** Two lists as one, every entry once. */
export function joined<T extends { id: string }>(stored: T[], noted: T[]): T[] {
  if (noted.length === 0) return stored;
  const known = new Set(stored.map(({ id }) => id));
  return [...stored, ...noted.filter(({ id }) => !known.has(id))];
}

function read(json: string): Backup {
  try {
    return backup.parse(JSON.parse(json));
  } catch (error) {
    throw new NotABackup('not a progress file', { cause: error });
  }
}

/** The saved words in a progress file. A file from an earlier version has none. */
export const wordsIn = (json: string): string[] => read(json).words ?? [];

/** The entries that are not known yet, each once. A file changed by hand may name one twice. */
function fresh<T extends { id: string }>(items: T[], known: Set<string>): T[] {
  const seen = new Set(known);
  return items.filter(({ id }) => !seen.has(id) && seen.add(id));
}

/** Adds everything that is not known yet. Nothing on this device is changed or removed. Returns the number of new entries. */
export async function mergeBackup(db: AppDatabase, json: string): Promise<number> {
  const data = read(json);
  return db.transaction('rw', db.attempts, db.reviews, async () => {
    const attempts = fresh(data.attempts, new Set(await db.attempts.toCollection().primaryKeys()));
    const reviews = fresh(data.reviews, new Set(await db.reviews.toCollection().primaryKeys()));
    await db.attempts.bulkPut(attempts);
    await db.reviews.bulkPut(reviews);
    return attempts.length + reviews.length;
  });
}
