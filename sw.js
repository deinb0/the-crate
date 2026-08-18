// The Crate — service worker
// Caches the app shell so it opens instantly (and offline) after the first
// visit. API calls to your Apps Script backend always go to the network —
// your recs should never be served from a stale cache.

const CACHE_NAME = 'the-crate-shell-v1';
const SHELL_FILES = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // Never cache calls to the Apps Script backend or third-party APIs —
  // always hit the network for live data.
  if (url.indexOf('script.google.com') !== -1 ||
      url.indexOf('omdbapi.com') !== -1 ||
      url.indexOf('itunes.apple.com') !== -1 ||
      url.indexOf('drive.google.com') !== -1){
    event.respondWith(fetch(event.request).catch(() => new Response('', { status: 503 })));
    return;
  }

  // App shell: cache-first, falling back to network.
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
