// Palabras service worker.
//
// It has one job: when a navigation cannot reach the network, show the offline
// page. Nothing user-specific is cached — Supabase is cross-origin and `/api/*`
// is skipped, and documents themselves are never cached because every page here
// is per-user. `/_next/static/*` is left to the browser's HTTP cache, since Next
// already serves those fingerprinted files as immutable.

// Bump the version whenever the precached page changes: navigations are
// network-first, so a cached offline page is only replaced on activate.
const CACHE = 'palabras-v2';
const OFFLINE_URL = '/offline.html';
// The offline page is self-contained (inline styles and logo), so it is the only
// file that has to be precached.
const PRECACHE = [OFFLINE_URL];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(PRECACHE);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  event.respondWith(
    (async () => {
      try {
        return await fetch(request);
      } catch (error) {
        const offline = await caches.match(OFFLINE_URL);
        if (offline) return offline;
        throw error;
      }
    })(),
  );
});
