const CACHE_NAME = 'zapshare-v1';

const ASSETS = [
  '/',
  '/static/style.css',
  '/static/app.js',
  '/static/lucide.min.js',
  '/static/socket.io.min.js',
  '/static/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});
