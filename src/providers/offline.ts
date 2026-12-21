/**
 * Use without a network. The built app registers a service worker (`scripts/service-worker.js`) that keeps the app itself,
 * and every recording once it was heard. From Settings all recordings can be kept at once.
 */

/** The service worker uses the same name. */
const RECORDINGS_CACHE = 'a1-recordings';

/** Only the built app has a service worker, and browsers allow one only at a secure address or on localhost. */
export const offlineAvailable = (): boolean => import.meta.env.PROD && 'serviceWorker' in navigator && 'caches' in window;

export function registerOffline(): void {
  if (!offlineAvailable()) return;
  const hadOne = navigator.serviceWorker.controller !== null;
  // A new version that arrived during the last visit takes over now, at the start: never in the middle of an exercise.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadOne) window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(
      (registration) => {
        if (hadOne) registration.waiting?.postMessage('activate');
      },
      () => undefined,
    );
  });
}

/** How many of these recordings are on the device. */
export async function keptRecordings(urls: string[]): Promise<number> {
  try {
    const kept = new Set((await (await caches.open(RECORDINGS_CACHE)).keys()).map((request) => new URL(request.url).pathname));
    return urls.filter((url) => kept.has(new URL(url, window.location.origin).pathname)).length;
  } catch {
    return 0;
  }
}

/** Fetches every recording that is not on the device yet, a few at a time. Resolves to how many are there in the end. */
export async function keepRecordings(urls: string[], onProgress: (kept: number) => void): Promise<number> {
  // Asks the browser not to clear this site's storage when space gets short. Browsers may say no, and nothing depends on it.
  void navigator.storage?.persist?.().catch(() => undefined);
  const cache = await caches.open(RECORDINGS_CACHE);
  const there = new Set((await cache.keys()).map((request) => new URL(request.url).pathname));
  const open = urls.filter((url) => !there.has(new URL(url, window.location.origin).pathname));
  let kept = urls.length - open.length;
  onProgress(kept);
  const next = async (): Promise<void> => {
    for (let url = open.shift(); url !== undefined; url = open.shift()) {
      await cache.add(url);
      onProgress(++kept);
    }
  };
  // One failure ends the others soon: without a network nothing more will arrive.
  await Promise.allSettled(Array.from({ length: 4 }, next));
  return kept;
}
