// Offline helper: keeps a copy of the app's own files on the phone so it opens without internet.
// It never sends your journal anywhere. It only stores this app's code files, one tiny note saying
// which mascot you picked (so the home screen icon can match it), and the progress-notification snapshot.
const CACHE = 'lore-v6';
const SETTINGS = 'lore-settings';
const FILES = ['./', 'index.html', 'style.css?v=4', 'app.js?v=4', 'mascots.js?v=4', 'vault.js?v=4', 'create.js?v=4', 'manifest.json', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'icons/badge.png'];
const MASCOTS = ['sprout', 'iris', 'momo', 'potato', 'penguin', 'sloth', 'ghost', 'cloud', 'moon', 'dragon', 'frog', 'plant'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => (k.startsWith('dayzy-') || k.startsWith('folio-') || k.startsWith('lore-')) && k !== CACHE && k !== SETTINGS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// The page tells us which mascot is chosen. Saved on the phone only.
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type === 'mascot' && MASCOTS.includes(d.id)) {
    e.waitUntil(caches.open(SETTINGS).then((c) => c.put('mascot', new Response(d.id))));
  }
  if (d.type === 'notify') e.waitUntil(showProgress());
});

async function chosenMascot() {
  try {
    const r = await (await caches.open(SETTINGS)).match('mascot');
    const id = r && (await r.text());
    return MASCOTS.includes(id) ? id : 'sprout';
  } catch (e) { return 'sprout'; }
}

// Serve the app's manifest with icons that match the chosen mascot.
// Chrome reads this when it checks for app updates, and then updates the home screen icon.
async function manifestFor(request) {
  let res;
  try { res = await fetch(request); (await caches.open(CACHE)).put(request, res.clone()); }
  catch (e) { res = await caches.match(request, { ignoreSearch: true }); }
  if (!res) return Response.error();
  const m = await res.json();
  const id = await chosenMascot();
  m.icons = [
    { src: `icons/m/${id}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: `icons/m/${id}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: `icons/m/${id}-maskable.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ];
  return new Response(JSON.stringify(m), { headers: { 'Content-Type': 'application/manifest+json' } });
}

// ---------- Progress notification ----------
// Drawn by the phone from a snapshot the app saved on the phone. No internet involved.
const pad = (n) => String(n).padStart(2, '0');
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

async function readJSON(key, fallback) {
  try { const r = await (await caches.open(SETTINGS)).match(key); return r ? await r.json() : fallback; }
  catch (e) { return fallback; }
}
async function writeJSON(key, value) {
  await (await caches.open(SETTINGS)).put(key, new Response(JSON.stringify(value)));
}

async function showProgress() {
  const s = await readJSON('snapshot', null);
  if (!s || !s.enabled) return;
  const today = todayKey();
  let tasks = s.tasks;
  // If midnight has passed since the app was last open, show the list as it will look after the reset.
  if (s.date !== today) {
    tasks = tasks.filter((t) => !(t.type === 'once' && t.done)).map((t) => (t.type === 'daily' ? { ...t, done: false } : t));
  }
  const pending = (await readJSON('pending', [])).filter((p) => p.date === today).map((p) => p.id);
  tasks = tasks.map((t) => (pending.includes(t.id) ? { ...t, done: true } : t));

  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  const old = await self.registration.getNotifications({ tag: 'progress' });
  if (!total) { old.forEach((n) => n.close()); return; }
  const left = total - done;
  const next = tasks.find((t) => !t.done && t.type === 'daily') || tasks.find((t) => !t.done);
  const dots = total <= 10 ? '●'.repeat(done) + '○'.repeat(left) : `${Math.round((done / total) * 100)}%`;

  const title = left ? `${s.name}: ${left} task${left > 1 ? 's' : ''} to go` : `${s.name}: all done today! 🎉`;
  let body = `${dots}  ${done} of ${total} done\nLv ${s.lvl} ${s.stage}  ${s.hearts}`;
  if (s.names && next && next.text) body += `\nNext: ${next.text}`;
  const actions = next
    ? [{ action: 'tick', title: s.names && next.text ? '✓ Done' : '✓ Tick next task' }, { action: 'hide', title: 'Turn off' }]
    : [{ action: 'hide', title: 'Turn off' }];

  await self.registration.showNotification(title, {
    body, tag: 'progress', renotify: false, silent: true,
    icon: `icons/m/${s.mascotId}-192.png`, badge: 'icons/badge.png',
    actions, data: { nextId: next ? next.id : null }
  });
}

self.addEventListener('notificationclick', (e) => {
  const n = e.notification;
  if (e.action === 'hide') {
    n.close();
    e.waitUntil(writeJSON('notif-off', true).then(async () => {
      const s = await readJSON('snapshot', null);
      if (s) { s.enabled = false; await writeJSON('snapshot', s); }
    }));
    return;
  }
  if (e.action === 'tick') {
    const id = n.data && n.data.nextId;
    e.waitUntil((async () => {
      if (id) { const list = await readJSON('pending', []); list.push({ id, date: todayKey() }); await writeJSON('pending', list); }
      await showProgress();
      // Tell an open copy of the app, so it updates straight away.
      (await self.clients.matchAll({ type: 'window' })).forEach((c) => c.postMessage({ type: 'pending' }));
    })());
    return;
  }
  // Tapping the notification itself opens the app.
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins.length) return wins[0].focus();
    return self.clients.openWindow('./');
  })());
});

// Chrome may wake the helper now and then (it decides when) to refresh the notification, e.g. after midnight.
self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'refresh-progress') e.waitUntil(showProgress());
});

// Network first (so updates arrive), fall back to the saved copy when offline.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/manifest.json')) { e.respondWith(manifestFor(e.request)); return; }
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
