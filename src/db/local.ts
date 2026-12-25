import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import type { IntroductionData } from '@/core/introduction';
import { newId } from './id';

export interface Store<T> {
  get: () => T;
  /** False when the browser refused to keep the value. It is still used until the page is closed. */
  set: (value: T) => boolean;
  /**
   * Changes the value as it is stored at this moment, not as this tab last saw it. A second tab learns of a change
   * a moment late, and a change worked out from the older value in between would take the other tab's change back.
   */
  update: (change: (stored: T) => T) => boolean;
  use: () => T;
}

/** How the app is set up on this device. Starting from zero leaves these alone. */
const SETUP: readonly string[] = ['a1.settings', 'a1.device', 'a1.lid-translation'];
const isProgress = (key: string) => key.startsWith('a1.') && !SETUP.includes(key);

/** Every store that this page has made, each with the way to put it back to its first value. */
const made: { key: string; forget: () => void }[] = [];

/**
 * Forgets what was begun and what was noted: rounds, tests, mock exams and answers on their way into the database.
 * A part of the app that was not opened yet has made no store on this page, so storage is emptied by name as well.
 */
export function forgetProgress(): void {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? '');
    keys.filter(isProgress).forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage is switched off, so nothing is kept there.
  }
  made.filter(({ key }) => isProgress(key)).forEach(({ forget }) => forget());
}

/**
 * A small value in localStorage. It is written at once, so closing the tab never loses a half-written answer.
 * `shape` says what a stored value must look like. Anything else, such as an entry from an older version or a damaged one,
 * counts as not there, so it can never break a screen.
 */
export function createStore<T>(key: string, initial: T, shape: z.ZodType<T>): Store<T> {
  const listeners = new Set<() => void>();
  const read = (): T => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return initial;
      const parsed = shape.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : initial;
    } catch {
      return initial;
    }
  };
  let value = read();
  // Once the browser has refused a value, only this tab has the latest one. From then on storage is not asked again.
  let inStorage = true;
  const notify = () => listeners.forEach((listener) => listener());
  window.addEventListener('storage', (event) => {
    if (event.key !== key) return;
    value = read();
    notify();
  });
  made.push({
    key,
    forget: () => {
      value = initial;
      notify();
    },
  });

  const get = () => value;
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const set = (next: T) => {
    value = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
      inStorage = true;
    } catch {
      // Storage is full or switched off, as in some private windows.
      inStorage = false;
    }
    notify();
    return inStorage;
  };
  return { get, set, update: (change) => set(change(inStorage ? read() : value)), use: () => useSyncExternalStore(subscribe, get) };
}

export interface Settings {
  provider: 'telc' | 'goethe';
  introduction: IntroductionData;
  /** True once the microphone was used here. Until then the speaking exercises say where the sound goes. */
  micUsed: boolean;
}

export const emptyIntroduction: IntroductionData = { name: '', age: '', country: '', city: '', languages: '', job: '', hobby: '' };

/** A field that is missing or damaged falls back on its own, so the rest of the settings is kept. */
const text = z.string().catch('');
const settings: z.ZodType<Settings> = z.object({
  provider: z.enum(['telc', 'goethe']).catch('telc'),
  introduction: z.object({ name: text, age: text, country: text, city: text, languages: text, job: text, hobby: text }).catch(emptyIntroduction),
  micUsed: z.boolean().catch(false),
});

export const settingsStore = createStore<Settings>('a1.settings', { provider: 'telc', introduction: emptyIntroduction, micUsed: false }, settings);
export const updateSettings = (change: Partial<Settings>) => settingsStore.update((settings) => ({ ...settings, ...change }));

/** The words the learner has saved, each by its dictionary form: "der Tisch", "gehen". They belong to the progress. */
export const wordsStore = createStore<string[]>('a1.words', [], z.array(z.string()));

const deviceStore = createStore<string>('a1.device', '', z.string());
export function deviceId(): string {
  if (!deviceStore.get()) deviceStore.set(newId());
  return deviceStore.get();
}
