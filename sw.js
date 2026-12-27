const CACHE_NAME = 'focusflow-v4-cache';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './css/style.css',
  './js/config.js',
  './js/supabaseClient.js',
  './js/authService.js',
  './js/dbService.js',
  './js/audio.js',
  './js/contextEngine.js',
  './js/persuasiveEngine.js',
  './js/accessibilityEngine.js',
  './js/app.js',
  './favicon.svg',
  './favicon.ico',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Never cache Supabase API/Auth requests or other non-origin API calls
  if (url.origin !== self.location.origin || url.hostname.endsWith('.supabase.co')) {
    return;
  }

  // Network-first with cache fallback so updates arrive promptly while keeping offline support
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          const acceptHeader = event.request.headers.get('accept') || '';
          if (event.request.mode === 'navigate' || acceptHeader.includes('text/html')) {
            return caches.match('./index.html');
          }
          return Response.error();
        });
      })
  );
});
