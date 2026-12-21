import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

// A stand-in for the browser's storage that can be told to refuse, like a full disk or a private window.
const kept = new Map<string, string>();
let refuse = false;
vi.stubGlobal('window', { addEventListener: () => undefined });
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => {
    if (refuse) throw new Error('refused');
    kept.set(key, value);
  },
  removeItem: (key: string) => void kept.delete(key),
  key: (index: number) => [...kept.keys()][index] ?? null,
  get length() {
    return kept.size;
  },
});
// Settings from an older version: one field of the introduction, the others not there yet.
kept.set('a1.settings', JSON.stringify({ provider: 'goethe', introduction: { name: 'Elif', age: 7 } }));
const { createStore, emptyIntroduction, forgetProgress, settingsStore } = await import('./local');

const round = z.object({ id: z.string(), items: z.array(z.string()) });

beforeEach(() => {
  refuse = false;
});

describe('a small stored value', () => {
  it('comes back as it was stored', () => {
    kept.set('one', JSON.stringify({ id: 'a', items: ['x'] }));
    expect(createStore('one', null, round.nullable()).get()).toEqual({ id: 'a', items: ['x'] });
  });

  it('counts as not there when it is damaged or has another shape', () => {
    kept.set('two', '{"id": "a", "items"');
    kept.set('three', JSON.stringify({ id: 'a', items: 'x' }));
    kept.set('four', JSON.stringify('a round'));
    for (const key of ['two', 'three', 'four']) expect(createStore(key, null, round.nullable()).get()).toBeNull();
  });

  it('is still used when the browser refuses to keep it, and says so', () => {
    const store = createStore('five', null, round.nullable());
    refuse = true;
    expect(store.set({ id: 'b', items: [] })).toBe(false);
    expect(store.get()).toEqual({ id: 'b', items: [] });
    expect(kept.has('five')).toBe(false);
    refuse = false;
    expect(store.set({ id: 'c', items: [] })).toBe(true);
  });

  it('is changed as it is stored now, not as this tab last saw it', () => {
    // Two tabs. Each has its own copy, and here neither ever hears of the other's change.
    const list = z.array(z.string());
    const one = createStore<string[]>('six', [], list);
    const other = createStore<string[]>('six', [], list);
    one.update((stored) => [...stored, 'a']);
    other.update((stored) => [...stored, 'b']);
    one.update((stored) => [...stored, 'c']);
    expect(JSON.parse(kept.get('six') ?? '')).toEqual(['a', 'b', 'c']);
    expect(one.get()).toEqual(['a', 'b', 'c']);
  });

  it('is changed from the copy of this tab once the browser has refused to keep it', () => {
    const store = createStore<string[]>('seven', [], z.array(z.string()));
    refuse = true;
    expect(store.update((stored) => [...stored, 'a'])).toBe(false);
    expect(store.update((stored) => [...stored, 'b'])).toBe(false);
    expect(store.get()).toEqual(['a', 'b']);
    refuse = false;
    expect(store.update((stored) => [...stored, 'c'])).toBe(true);
    expect(JSON.parse(kept.get('seven') ?? '')).toEqual(['a', 'b', 'c']);
  });

  it('keeps the good fields of settings when others are missing or damaged', () => {
    expect(settingsStore.get()).toEqual({ provider: 'goethe', introduction: { ...emptyIntroduction, name: 'Elif' }, micUsed: false });
  });
});

describe('starting from zero', () => {
  it('forgets what was begun, on this page and in storage, and keeps how the app is set up', () => {
    const begun = createStore<string[]>('a1.session', [], z.array(z.string()));
    const shown = createStore('a1.lid-translation', false, z.boolean());
    begun.set(['x']);
    shown.set(true);
    // A part of the app that was not opened on this page: its value is in storage, and no store was made for it.
    kept.set('a1.mock', '[{"id":"m"}]');
    kept.set('a1.device', '"this one"');
    kept.set('another app', '"theirs"');
    const settings = kept.get('a1.settings');

    forgetProgress();
    expect(begun.get()).toEqual([]);
    expect(shown.get()).toBe(true);
    expect([...kept.keys()].filter((key) => key.startsWith('a1.')).sort()).toEqual(['a1.device', 'a1.lid-translation', 'a1.settings']);
    expect(kept.get('a1.settings')).toBe(settings);
    expect(kept.get('another app')).toBe('"theirs"');
  });

  it('still empties this page when the browser has switched storage off', () => {
    const begun = createStore<string[]>('a1.sessions-waiting', [], z.array(z.string()));
    begun.set(['x']);
    vi.spyOn(localStorage, 'key').mockImplementationOnce(() => {
      throw new Error('switched off');
    });
    forgetProgress();
    expect(begun.get()).toEqual([]);
  });
});
