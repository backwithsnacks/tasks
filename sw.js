// Offline helper: keeps a copy of the app's own files on the phone so it opens without internet.
// It never sends your journal anywhere. It only stores this app's code files, one tiny note saying
// which mascot you picked (so the home screen icon can match it), and the progress-notification snapshot.
const VERSION = '18';
const CACHE = 'pathway-v' + VERSION;
const SETTINGS = 'pathway-settings';
// The app used to be called Lore. These two old names are only used to move and clean up what older versions saved.
const OLD_SETTINGS = 'lore-settings';
const OLD_PREFIXES = ['dayzy-', 'folio-', 'lore-'];
// Every file sits in the same folder (no sub-folders), so an upload can't put a file in the wrong place.
const FILES = ['./', 'index.html', 'style.css?v=18', 'app.js?v=18', 'progress.js?v=18', 'art.js?v=18', 'motion.js?v=18', 'mascots.js?v=18', 'vault.js?v=18', 'create.js?v=18', 'config.js?v=18', 'auth.js?v=18', 'move.js?v=18', 'firebase-app-compat.js?v=18', 'firebase-auth-compat.js?v=18',
  'manifest.json', 'pathway-192.png', 'pathway-512.png', 'pathway-maskable.png', 'pathway-180.png', 'badge.png'];
const MASCOTS = ['sprout', 'iris', 'momo', 'potato', 'penguin', 'sloth', 'ghost', 'cloud', 'moon', 'dragon', 'frog', 'plant'];

self.addEventListener('install', (e) => {
  // Each file is saved on its own, so one missing file can't stop the app from installing or updating.
  e.waitUntil(caches.open(CACHE)
    .then((c) => Promise.all(FILES.map((f) => fetch(f, { cache: 'reload' }).then((r) => (r.ok ? c.put(f, r) : null)).catch(() => null))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    moveOldSettings()
      .then(() => caches.keys())
      .then((keys) => Promise.all(keys.filter((k) => [...OLD_PREFIXES, 'pathway-'].some((p) => k.startsWith(p)) && k !== CACHE && k !== SETTINGS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// One-time move of the small settings store from its old name (copies only what the new one doesn't have yet).
async function moveOldSettings() {
  try {
    if (!(await caches.has(OLD_SETTINGS))) return;
    const from = await caches.open(OLD_SETTINGS), to = await caches.open(SETTINGS);
    for (const req of await from.keys()) { if (!(await to.match(req))) { const r = await from.match(req); if (r) await to.put(req, r); } }
    await caches.delete(OLD_SETTINGS);
  } catch (e) { /* ignore */ }
}

// The page tells us which mascot is chosen. Saved on the phone only.
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type === 'mascot' && MASCOTS.includes(d.id)) {
    e.waitUntil(caches.open(SETTINGS).then((c) => c.put('mascot', new Response(d.id))));
  }
  if (d.type === 'notify') e.waitUntil(showProgress());
});

async function chosenMascot(request) {
  // The page also puts the mascot in the manifest link (manifest.json?m=pip), which works on the very first visit too.
  const q = request && new URL(request.url).searchParams.get('m');
  if (q === 'pathway') return null;
  if (MASCOTS.includes(q)) return q;
  try {
    const r = await (await caches.open(SETTINGS)).match('mascot');
    const id = r && (await r.text());
    return MASCOTS.includes(id) ? id : null;
  } catch (e) { return null; }
}

// Serve the app's manifest with icons that match the chosen mascot (before one is chosen: the Pathway icon).
// Why this didn't work before: the old helper never finished installing (its file list pointed at icon
// files that weren't on the site), so it never got to answer the manifest request.
// Note: Android only picks up a changed icon when it re-checks the app (can take a day or more), and
// iPhone keeps the icon it saw when the app was added to the Home Screen.
async function manifestFor(request) {
  let res;
  try { res = await fetch(request, { cache: 'no-cache' }); (await caches.open(CACHE)).put(request, res.clone()); }
  catch (e) { res = await caches.match(request, { ignoreSearch: true }); }
  if (!res) return Response.error();
  const m = await res.json();
  const id = await chosenMascot(request);
  if (id) m.icons = [
    { src: `m-${id}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: `m-${id}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: `m-${id}-maskable.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }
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

// pop = true for the hourly check-in: it makes a sound / vibrates and pops up again.
// Otherwise the notification just updates quietly in place.
async function showProgress(pop = false) {
  const s = await readJSON('snapshot', null);
  if (!s || !(s.enabled || (pop && s.hourly))) {
    // A push always has to show something (phones require it).
    if (pop) await self.registration.showNotification('Pathway: quick check-in ✍️', { body: 'How’s your day going? Tick a task or write a line.', tag: 'progress', icon: 'pathway-192.png', badge: 'badge.png' });
    return;
  }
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
  if (!total) {
    if (!pop) { old.forEach((n) => n.close()); return; }
    await self.registration.showNotification(`${s.label || s.name}: hourly check-in ✍️`, { body: 'No tasks yet today. Add one, or write a line in your journal.', tag: 'progress', renotify: true, icon: s.icon || `m-${s.mascotId}-192.png`, badge: 'badge.png' });
    return;
  }
  const left = total - done;
  const next = tasks.find((t) => !t.done && t.type === 'daily') || tasks.find((t) => !t.done);
  const dots = total <= 10 ? '●'.repeat(done) + '○'.repeat(left) : `${Math.round((done / total) * 100)}%`;

  const hour = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  // Title: "Pip · Lv 12 Tween — 3 tasks to go". Body: dots, hearts, league, streak (short, for the notification bar).
  const who = s.label || `${s.name} · Lv ${s.lvl} ${s.stage}`;
  const title = (pop ? `${hour} · ` : '') + `${who} — ` + (left ? `${left} task${left > 1 ? 's' : ''} to go` : 'all done today! 🎉');
  let body = [`${dots} ${done}/${total}`, s.hearts, s.league, s.streak].filter(Boolean).join(' · ');
  if (s.names && next && next.text) body += `\nNext: ${next.text}`;
  const actions = next
    ? [{ action: 'tick', title: s.names && next.text ? '✓ Done' : '✓ Tick next task' }, { action: 'hide', title: 'Turn off' }]
    : [{ action: 'hide', title: 'Turn off' }];

  await self.registration.showNotification(title, {
    // One notification only (same tag, replaced in place). Silent on updates; it only buzzes for the hourly check-in.
    // requireInteraction keeps it in the notification bar on Android instead of timing out.
    body, tag: 'progress', renotify: pop, silent: !pop, vibrate: pop ? [80, 40, 80] : undefined, requireInteraction: true,
    icon: s.icon || `m-${s.mascotId}-192.png`, badge: 'badge.png',
    actions, data: { nextId: next ? next.id : null }
  });
}

self.addEventListener('notificationclick', (e) => {
  const n = e.notification;
  if (e.action === 'hide') {
    n.close();
    e.waitUntil(writeJSON('notif-off', true).then(async () => {
      const s = await readJSON('snapshot', null);
      if (s) { s.enabled = false; s.hourly = false; await writeJSON('snapshot', s); }
      // Stop the hourly pushes too (the server forgets this phone the next time it tries).
      const sub = await self.registration.pushManager.getSubscription().catch(() => null);
      if (sub) await sub.unsubscribe().catch(() => {});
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
  if (e.tag === 'hourly-progress') e.waitUntil(showProgress(true));
});

// Hourly check-in. The push server only sends an empty "wake up" signal once an hour, during the hours
// you picked. It never sees your tasks: the notification is built here, on the phone, from the snapshot.
self.addEventListener('push', (e) => { e.waitUntil(showProgress(true)); });

// Network first (so updates arrive), fall back to the saved copy when offline.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Google sign-in pages (on Firebase Hosting they live under /__/) must always come straight from the server.
  if (url.pathname.startsWith('/__/')) return;
  if (url.pathname.endsWith('/manifest.json')) { e.respondWith(manifestFor(e.request)); return; }
  // Always ask the server for the newest copy first (so a new version shows up straight away),
  // and fall back to the saved copy when there's no internet.
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
