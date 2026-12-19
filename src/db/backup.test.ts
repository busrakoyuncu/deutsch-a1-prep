import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Attempt, CivicsAttempt, Review } from '@/core/types';
import { joined, mergeBackup, NotABackup, readAll, toBackup } from './backup';
import { AppDatabase } from './db';
import { attempt as attemptShape, validOnly } from './records';

const attempt = (id: string, at: number): Attempt => ({
  id, deviceId: 'd', at, track: 'a1', exerciseId: 'form-fitness', examPart: 'S1', mode: 'practice', points: 4, maxPoints: 5,
  responses: { plz: '10969' }, errorTags: ['form.number'], durationMs: 1000, selfRated: false,
});
const civics = (id: string, at: number): CivicsAttempt => ({ ...attempt(id, at), track: 'lid', examPart: 'lid', exerciseId: 'lid-1', mode: 'mock' });
const review = (id: string, at: number): Review => ({ id, deviceId: 'd', at, exerciseId: 'v-name', rating: 3 });

const open: AppDatabase[] = [];
const create = (name: string) => {
  const db = new AppDatabase(name);
  open.push(db);
  return db;
};
afterEach(async () => {
  vi.restoreAllMocks();
  for (const db of open.splice(0)) await db.delete();
});
const createBackup = async (db: AppDatabase) => toBackup(await readAll(db));

describe('moving progress between devices', () => {
  it('merges both logs and gives the same result in either direction', async () => {
    const laptop = create('laptop');
    const phone = create('phone');
    await laptop.attempts.bulkAdd([attempt('a', 1), attempt('shared', 2)]);
    await phone.attempts.bulkAdd([attempt('b', 3), attempt('shared', 2)]);
    await phone.reviews.add(review('r', 4));

    expect(await mergeBackup(laptop, JSON.stringify(await createBackup(phone)))).toBe(2);
    expect(await mergeBackup(phone, JSON.stringify(await createBackup(laptop)))).toBe(1);

    expect(await laptop.attempts.orderBy('at').toArray()).toEqual(await phone.attempts.orderBy('at').toArray());
    expect(await laptop.attempts.count()).toBe(3);
    expect(await laptop.reviews.count()).toBe(1);
  });

  it('moves civics answers, too', async () => {
    const laptop = create('laptop');
    const phone = create('phone');
    await phone.attempts.add(civics('c', 5));
    expect(await mergeBackup(laptop, JSON.stringify(await createBackup(phone)))).toBe(1);
    expect(await laptop.attempts.toArray()).toEqual([civics('c', 5)]);
  });

  it('adds nothing when the same file is imported twice', async () => {
    const laptop = create('laptop');
    const phone = create('phone');
    await phone.attempts.add(attempt('b', 3));
    const file = JSON.stringify(await createBackup(phone));
    await mergeBackup(laptop, file);
    expect(await mergeBackup(laptop, file)).toBe(0);
  });

  it('rejects other files and leaves existing progress alone', async () => {
    const laptop = create('laptop');
    await laptop.attempts.add(attempt('a', 1));
    await expect(mergeBackup(laptop, '{"hello":"world"}')).rejects.toThrow(NotABackup);
    await expect(mergeBackup(laptop, 'not json')).rejects.toThrow(NotABackup);
    expect(await laptop.attempts.count()).toBe(1);
  });

  it('counts an entry once when a file names it twice', async () => {
    const laptop = create('laptop');
    const file = JSON.stringify({ app: 'german-a1', version: 1, attempts: [attempt('a', 1), attempt('a', 1), civics('c', 2)], reviews: [review('r', 3), review('r', 3)] });
    expect(await mergeBackup(laptop, file)).toBe(3);
    expect(await laptop.attempts.count()).toBe(2);
    expect(await laptop.reviews.count()).toBe(1);
  });

  it('tells a file that is not ours from a browser that cannot store it', async () => {
    const laptop = create('laptop');
    const file = JSON.stringify(await createBackup(laptop));
    vi.spyOn(laptop, 'transaction').mockRejectedValue(new Error('no database'));
    const failure: unknown = await mergeBackup(laptop, file).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(Error);
    expect(failure).not.toBeInstanceOf(NotABackup);
  });
});

describe('what is noted on the way into the database', () => {
  it('joins two lists without repeating an entry', () => {
    const stored = [attempt('a', 1)];
    expect(joined(stored, [])).toBe(stored);
    expect(joined(stored, [attempt('a', 1), attempt('b', 2)]).map(({ id }) => id)).toEqual(['a', 'b']);
  });

  it('keeps an answer whose response was not recorded', () => {
    const { responses: _, ...bare } = attempt('a', 1);
    expect(validOnly(attemptShape).parse([bare])).toHaveLength(1);
  });

  it('leaves out a damaged entry and keeps the others', () => {
    const list = validOnly(attemptShape).parse([attempt('a', 1), { id: 'broken' }, 'nothing', civics('c', 2)]);
    expect(list.map(({ id }) => id)).toEqual(['a', 'c']);
  });
});
