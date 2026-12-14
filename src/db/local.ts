import { useSyncExternalStore } from 'react';
import type { IntroductionData } from '@/core/introduction';
import { newId } from './id';

export interface Store<T> {
  get: () => T;
  set: (value: T) => void;
  use: () => T;
}

/** A small value in localStorage. It is written at once, so closing the tab never loses a half-written answer. */
export function createStore<T>(key: string, initial: T): Store<T> {
  const listeners = new Set<() => void>();
  const read = (): T => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  };
  let value = read();
  const notify = () => listeners.forEach((listener) => listener());
  window.addEventListener('storage', (event) => {
    if (event.key !== key) return;
    value = read();
    notify();
  });

  const get = () => value;
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return {
    get,
    set: (next) => {
      value = next;
      localStorage.setItem(key, JSON.stringify(next));
      notify();
    },
    use: () => useSyncExternalStore(subscribe, get),
  };
}

export interface Settings {
  welcomed: boolean;
  provider: 'telc' | 'goethe';
  introduction: IntroductionData;
}

export const emptyIntroduction: IntroductionData = { name: '', age: '', country: '', city: '', languages: '', job: '', hobby: '' };

export const settingsStore = createStore<Settings>('a1.settings', { welcomed: false, provider: 'telc', introduction: emptyIntroduction });
export const updateSettings = (change: Partial<Settings>) => settingsStore.set({ ...settingsStore.get(), ...change });

const deviceStore = createStore<string>('a1.device', '');
export function deviceId(): string {
  if (!deviceStore.get()) deviceStore.set(newId());
  return deviceStore.get();
}
