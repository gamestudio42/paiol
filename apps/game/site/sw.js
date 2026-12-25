// Keeps the whole game on the computer, to open without internet. tools/site.mjs fills in the list of files.
// The address is shared with the other games of the studio: only the folder and the cache of this game are touched.
// What the player builds is in localStorage, which this file can not reach.

/** Path of each file, and the start of the SHA-256 of what is in it. */
const FILES = __FILES__;
const CACHE = 'paiol-files';
const BASE = self.registration.scope;
const keyOf = (path) => `${BASE}${path}?h=${FILES[path]}`;

/** Brings a file and makes sure it is the right one: just after a release the server may still hand out the old one. */
async function bring(cache, path) {
  const key = keyOf(path);
  if (await cache.match(key)) return;
  const answer = await fetch(key, { cache: 'reload' });
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
  const bytes = await answer.arrayBuffer();
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (!digest.startsWith(FILES[path])) throw new Error(`${path}: from another version`);
  await cache.put(key, new Response(bytes, { headers: { 'Content-Type': answer.headers.get('Content-Type') ?? '' } }));
}

// One at a time. If the internet drops, what has arrived stays, and the next visit goes on from there.
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  for (const path of Object.keys(FILES)) await bring(cache, path);
  await self.skipWaiting(); // The open page is already whole in memory, so nobody is interrupted.
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  const current = new Set(Object.keys(FILES).map(keyOf));
  for (const { url } of await cache.keys()) if (!current.has(url)) await cache.delete(url);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const { method, url, headers } = e.request;
  if (method !== 'GET' || !url.startsWith(BASE)) return;
  const { origin, pathname } = new URL(url);
  const path = decodeURI((origin + pathname).slice(BASE.length)) || 'index.html';
  if (Object.hasOwn(FILES, path)) e.respondWith(answer(path, e.request, headers.get('Range')));
});

async function answer(path, request, range) {
  const kept = await (await caches.open(CACHE)).match(keyOf(path));
  if (!kept) return fetch(request);
  const asked = /^bytes=(\d+)-(\d*)$/.exec(range ?? '');
  if (!asked) return kept;
  // Sound and video ask for pieces of the file.
  const bytes = await kept.arrayBuffer();
  const from = Number(asked[1]);
  const to = Math.min(asked[2] ? Number(asked[2]) : Infinity, bytes.byteLength - 1);
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${bytes.byteLength}` } });
  return new Response(bytes.slice(from, to + 1), {
    status: 206,
    headers: { 'Content-Type': kept.headers.get('Content-Type') ?? '', 'Content-Range': `bytes ${from}-${to}/${bytes.byteLength}`, 'Accept-Ranges': 'bytes' },
  });
}
