// Offline helper: keeps a copy of the app's own files so it opens without internet.
// It never sends your journal anywhere. It only stores this app's code files.
// Links that open other sites (Spotify, YouTube, Google) are normal links and are not touched here.
const CACHE = 'dayzy-v4';
const FILES = ['./', 'index.html', 'style.css?v=3', 'app.js?v=3', 'mascots.js?v=3', 'vault.js?v=3', 'data.js?v=3', 'create.js?v=3', 'social.js?v=3', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('dayzy-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first (so updates arrive), fall back to the saved copy when offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
