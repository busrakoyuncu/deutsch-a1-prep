import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The browser's small storage, shared by every tab.
const kept = new Map<string, string>();
vi.stubGlobal('window', { addEventListener: () => undefined });
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => void kept.set(key, value),
});

const attempt = (id: string) => ({
  id, deviceId: 'd', at: 1, track: 'lid', exerciseId: id, examPart: 'lid', mode: 'practice', points: 1, maxPoints: 1, responses: 1, errorTags: [], durationMs: 10, selfRated: false,
});
const answer = (questionId: string) => [{ questionId, right: true, response: 1, durationMs: 10 }];
const noted = () => (JSON.parse(kept.get('a1.unsaved') ?? '{"attempts":[]}') as { attempts: { exerciseId: string }[] }).attempts.map((one) => one.exerciseId);

/** A tab of its own: it has its own copy of what is stored, and here it never hears of another tab's change. */
const tab = () => {
  vi.resetModules();
  return import('./progress');
};

afterEach(() => {
  vi.restoreAllMocks();
  kept.clear();
});

describe('the note of answers on their way into the database', () => {
  it('keeps the answers of one list when the other list is damaged or missing', async () => {
    for (const damaged of [{ attempts: [attempt('kept')], reviews: null }, { attempts: [attempt('kept')] }, { attempts: [attempt('kept')], reviews: 'none' }]) {
      kept.set('a1.unsaved', JSON.stringify(damaged));
      const { backupOf } = await tab();
      expect((await backupOf()).backup.attempts.map((one) => one.exerciseId)).toContain('kept');
    }
  });

  it('keeps the answers of two tabs when there is no database', async () => {
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new Error('The database is switched off.');
    });
    const first = await tab();
    const second = await tab();
    await first.recordCivics(answer('first tab'), 'practice');
    await second.recordCivics(answer('second tab'), 'practice');
    await first.recordCivics(answer('first tab again'), 'practice');
    expect(noted()).toEqual(['first tab', 'second tab', 'first tab again']);
  });
});
