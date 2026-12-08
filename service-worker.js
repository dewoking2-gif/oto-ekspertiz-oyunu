/* Oto Ekspertiz PWA - çevrimdışı destek + sürüm güncelleme */
const CACHE_NAME = 'oto-ekspertiz-pwa-v4';
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', THREE_URL];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Three.js is required for the 3D world; save it during the first online install.
    await cache.addAll(APP_SHELL);
    // Keep the new version waiting until the player chooses "Şimdi güncelle".
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(key => key.startsWith('oto-ekspertiz-pwa-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Cache the 3D engine from its CDN and use the saved copy without internet.
  if (url.href === THREE_URL) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const saved = await cache.match(THREE_URL);
      if (saved) return saved;
      const response = await fetch(req);
      if (response && response.ok) await cache.put(THREE_URL, response.clone());
      return response;
    })());
    return;
  }

  // Only handle this game's own GitHub Pages files below.
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(CACHE_NAME);
        await cache.put('./index.html', fresh.clone());
        return fresh;
      } catch (_) {
        return (await caches.match(req)) ||
               (await caches.match('./index.html')) ||
               Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const saved = await cache.match(req);
    if (saved) return saved;
    try {
      const response = await fetch(req);
      if (response && response.ok) await cache.put(req, response.clone());
      return response;
    } catch (_) {
      return saved || Response.error();
    }
  })());
});
