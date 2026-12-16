const CACHE_PREFIX = 'animal-kiss-shell-';
const CACHE_NAME = CACHE_PREFIX + '2';
const base = new URL(self.registration.scope);
const shell = new Map(
  ['index.html', 'styles.css', 'app.js', 'photo-deck.js', 'kiss.svg', 'photo-credits.html', 'privacy.html']
    .map((path) => {
      const url = new URL(path, base);
      return [url.pathname, url.href];
    }),
);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll([...shell.values()])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== base.origin) return;
  const path = url.pathname === base.pathname ? new URL('index.html', base).pathname : url.pathname;
  const asset = shell.get(path);
  if (!asset) return;
  event.respondWith(fetch(event.request).catch(() => caches.open(CACHE_NAME).then((cache) => cache.match(asset))));
});
