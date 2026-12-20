import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';

// A stand-in for the browser's small storage that can be told to refuse, like a full disk or a private window.
const kept = new Map<string, string>();
let refuse = false;
vi.stubGlobal('window', { addEventListener: () => undefined });
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => {
    if (refuse) throw new Error('refused');
    kept.set(key, value);
  },
});
const { db } = await import('./db');
const { backupOf, recordCivics, recordMock } = await import('./progress');

const answer = (questionId: string) => [{ questionId, right: true, response: 1, durationMs: 10 }];
const noted = () => (JSON.parse(kept.get('a1.unsaved') ?? '{"attempts":[]}') as { attempts: { exerciseId: string }[] }).attempts.map((one) => one.exerciseId);
const inDatabase = async () => (await db.attempts.toArray()).map((one) => one.exerciseId).sort();
const withoutDatabase = () => vi.spyOn(db, 'transaction').mockRejectedValue(new Error('no database'));

afterEach(() => {
  vi.restoreAllMocks();
  refuse = false;
});

describe('saving an answer', () => {
  it('puts it into the database and takes it off the note', async () => {
    await recordCivics(answer('one'), 'practice');
    expect(await inDatabase()).toEqual(['one']);
    expect(noted()).toEqual([]);
  });

  it('keeps it on the note when the database fails, and that is no failure', async () => {
    withoutDatabase();
    await expect(recordCivics(answer('two'), 'practice')).resolves.toBeUndefined();
    expect(noted()).toEqual(['two']);
    expect(await inDatabase()).toEqual(['one']);
  });

  it('puts the file for another device together from both places', async () => {
    const { backup, complete } = await backupOf();
    expect(backup.attempts.map((one) => one.exerciseId).sort()).toEqual(['one', 'two']);
    expect(complete).toBe(true);
  });

  it('writes what was left on the note with the next answer', async () => {
    await recordCivics(answer('three'), 'practice');
    expect(await inDatabase()).toEqual(['one', 'three', 'two']);
    expect(noted()).toEqual([]);
  });

  it('still reaches the database when the note is refused', async () => {
    refuse = true;
    await expect(recordCivics(answer('four'), 'practice')).resolves.toBeUndefined();
    expect(await inDatabase()).toEqual(['four', 'one', 'three', 'two']);
  });

  it('still makes the file from what is noted when the database cannot be read, and says that it is not everything', async () => {
    withoutDatabase();
    await recordCivics(answer('kept outside'), 'practice');
    vi.spyOn(db.attempts, 'toArray').mockRejectedValue(new Error('no database'));
    const { backup, complete } = await backupOf();
    expect(backup.attempts.map((one) => one.exerciseId)).toContain('kept outside');
    expect(complete).toBe(false);
  });

  it('keeps the answers of a mock exam together by their sitting, and takes them along to another device', async () => {
    const result = { points: 0.5, maxPoints: 1, responses: null, selfRated: true };
    await recordMock('sitting-1', [{ exerciseId: 'mock-a', examPart: 'H1', result, durationMs: 10 }, { exerciseId: 'mock-b', examPart: 'P1', result, durationMs: 10 }]);
    const { backup } = await backupOf();
    const saved = backup.attempts.filter((one) => one.exerciseId.startsWith('mock-'));
    expect(saved).toHaveLength(2);
    for (const one of saved) expect(one).toMatchObject({ run: 'sitting-1', mode: 'mock', track: 'a1', points: 0.5, selfRated: true, errorTags: [] });
    await db.attempts.bulkDelete(saved.map((one) => one.id));
  });

  it('fails only when the answer could be kept nowhere', async () => {
    refuse = true;
    withoutDatabase();
    await expect(recordCivics(answer('five'), 'practice')).rejects.toThrow('no database');
  });

  it('opens the database again after it could not be opened once', async () => {
    db.close({ disableAutoOpen: false });
    vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
      throw new Error('a bad moment');
    });
    await expect(db.open()).rejects.toThrow();
    expect(db.hasFailed()).toBe(true);
    // Reading works again, and so does an answer.
    const { backup, complete } = await backupOf();
    expect(complete).toBe(true);
    expect(backup.attempts.map((one) => one.exerciseId)).toContain('one');
    db.close({ disableAutoOpen: false });
    vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
      throw new Error('a bad moment');
    });
    await expect(db.open()).rejects.toThrow();
    await recordCivics(answer('after a bad moment'), 'practice');
    expect(await inDatabase()).toContain('after a bad moment');
    expect(noted()).toEqual([]);
  });
});
