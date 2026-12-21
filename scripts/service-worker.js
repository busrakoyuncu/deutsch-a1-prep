/*
 * Lets the app start and run without a network. `scripts/offline-plugin.ts` fills in the three lists at build time
 * and writes the result as /sw.js. Plain JavaScript on purpose: the browser runs this file as it is.
 */
const VERSION = '__VERSION__';
/** The app itself: page, code, styles, fonts, icons. Fetched once when this version is installed. */
const SHELL = __SHELL__;
/** The recordings. Each is kept once it was heard, or all of them from Settings. */
const RECORDINGS = new Set(__RECORDINGS__);

const SHELL_CACHE = `a1-shell-${VERSION}`;
/** The name is also used by the page, see src/providers/offline.ts. */
const RECORDINGS_CACHE = 'a1-recordings';

self.addEventListener('install', (event) => {
  // "reload" skips the browser's own cache, so a new version never installs old files.
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith('a1-shell-') && name !== SHELL_CACHE) await caches.delete(name);
      // A recording that was made again has a new name. The old file is of no use any more.
      const kept = await caches.open(RECORDINGS_CACHE);
      for (const request of await kept.keys()) if (!RECORDINGS.has(new URL(request.url).pathname)) await kept.delete(request);
      await self.clients.claim();
    })(),
  );
});

// A new version waits until the page asks for it at its next start, so nothing changes in the middle of an exercise.
self.addEventListener('message', (event) => {
  if (event.data === 'activate') void self.skipWaiting();
});

/** The bytes a media element asked for. Safari plays nothing unless a range request gets a partial answer. */
async function partOf(response, range) {
  const bytes = await response.arrayBuffer();
  const size = bytes.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!match || (match[1] === '' && match[2] === '')) return new Response(bytes, { status: 200, headers: response.headers });
  // "bytes=-500" asks for the last 500 bytes.
  const start = match[1] === '' ? Math.max(0, size - Number(match[2])) : Number(match[1]);
  const end = match[1] === '' || match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1);
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function recording(request) {
  const kept = await caches.open(RECORDINGS_CACHE);
  let whole = await kept.match(request.url, { ignoreVary: true });
  if (!whole) {
    // Always the whole file, also when only a part was asked for: only a whole file can be kept.
    const fetched = await fetch(request.url);
    if (!fetched.ok) return fetched;
    await kept.put(request.url, fetched.clone());
    whole = fetched;
  }
  const range = request.headers.get('range');
  return range ? partOf(whole, range) : whole;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (RECORDINGS.has(url.pathname)) return event.respondWith(recording(request));
  // Every page of the app is the same file. Without a network it comes from here.
  const key = request.mode === 'navigate' ? '/' : request;
  // The files never differ by who asks, so a "Vary" header of the server (for scripts and fonts it names the origin) must not hide them.
  event.respondWith(caches.open(SHELL_CACHE).then((cache) => cache.match(key, { ignoreVary: true })).then((hit) => hit ?? fetch(request)));
});
