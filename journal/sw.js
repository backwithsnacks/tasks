// Replaces the old offline helper of the /journal copy: it removes itself and its saved files.
// (Journal data lives in browser storage shared with the main app, so nothing is lost.)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    await self.registration.unregister();
    const wins = await self.clients.matchAll({ type: 'window' });
    wins.forEach((w) => w.navigate(new URL('../', self.registration.scope).href).catch(() => {}));
  })());
});
