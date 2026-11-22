/* Change the release whenever files in APP_SHELL change. Install only after every file is available. */
const RELEASE = '1.0.0-v23-1';
const PREFIX = 'kovka-shell:' + self.registration.scope + ':';
const CACHE = PREFIX + RELEASE;
const APP_SHELL = [
  'index.html', 'style.css', 'app.mjs', 'ui.mjs', 'programme.mjs', 'schedule.mjs',
  'loading.mjs', 'storage.mjs', 'review.mjs', 'settings.mjs', 'workouts.mjs', 'calendar-view.mjs',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
];
const urls = APP_SHELL.map(name => new URL(name, self.registration.scope).href);
const allowed = new Set(urls);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await cache.addAll(urls.map(url => new Request(url, { cache:'reload' })));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
  // The browser activates updates after all windows using the older release are closed.
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let key = req.url;
  if (req.mode === 'navigate' && req.url.startsWith(self.registration.scope)) key = urls[0];
  if (!allowed.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(key);
    return hit || fetch(req);
  })());
});

