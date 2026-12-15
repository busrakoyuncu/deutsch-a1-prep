import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import type { Attempt, CivicsAttempt, Review } from '@/core/types';
import { createBackup, mergeBackup } from './backup';
import { AppDatabase } from './db';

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
  for (const db of open.splice(0)) await db.delete();
});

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
    await expect(mergeBackup(laptop, '{"hello":"world"}')).rejects.toThrow();
    await expect(mergeBackup(laptop, 'not json')).rejects.toThrow();
    expect(await laptop.attempts.count()).toBe(1);
  });
});
