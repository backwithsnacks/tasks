// move.js: receives a person's Pathway data on the NEW link (https://pathway-6303d.web.app).
//
// The old link (backwithsnacks.github.io/tasks) keeps its data in that site's browser storage, which the new
// link can't read. So the old app opens the new link with ?receive=1 and sends everything over with
// postMessage: the saved journal/tasks/period data and every photo and video. Only messages from the old
// link are accepted. Nothing goes through any server.
//
// While receiving, the app itself doesn't start (window.PathwayMoving), so it can't overwrite anything.
(() => {
  'use strict';
  const OLD_ORIGIN = 'https://backwithsnacks.github.io';
  if (new URLSearchParams(location.search).get('receive') !== '1') return;
  window.PathwayMoving = true;
  const KEYS = window.PathwayKeys || { data: 'pathway-v1', prefs: 'pathway-prefs' };

  const box = document.createElement('div');
  box.className = 'move-screen';
  const card = document.createElement('div'); card.className = 'gate-card';
  const h = document.createElement('h1'); const p = document.createElement('p'); p.className = 'hint';
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'big-btn'; btn.hidden = true;
  card.append(h, p, btn); box.append(card);
  const say = (title, text, button, onClick) => {
    h.textContent = title; p.textContent = text;
    btn.hidden = !button; btn.textContent = button || ''; btn.onclick = onClick || null;
  };
  const openApp = () => location.replace(location.pathname);
  const mount = () => document.body.append(box);
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  say('Moving your Pathway…', 'Getting your journal, tasks, photos and videos from the old link. Keep both tabs open.');
  if (!window.opener) {
    say('Open this from the old link', 'Go to the old Pathway link and tap “Move my data now” there. (Or use “Download everything” there and Restore here in Settings.)', 'Open Pathway', openApp);
    return;
  }

  const idb = () => new Promise((res, rej) => {
    const r = indexedDB.open('pathway-media', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('blobs');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const tx = (db, mode, fn) => new Promise((res, rej) => {
    const t = db.transaction('blobs', mode); const q = fn(t.objectStore('blobs'));
    t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abort'));
  });
  const hasData = (text) => { try { const s = JSON.parse(text); return !!(s && ((s.tasks && s.tasks.length) || (s.days && Object.keys(s.days).length))); } catch (e) { return false; } };

  let started = false;
  const ping = setInterval(() => { try { window.opener.postMessage({ type: 'pathway-ready' }, OLD_ORIGIN); } catch (e) { /* ignore */ } }, 800);
  window.addEventListener('message', async (e) => {
    if (e.origin !== OLD_ORIGIN || !e.data || e.data.kind !== 'pathway-move' || started) return;
    started = true; clearInterval(ping);
    const reply = (type, extra) => { try { e.source.postMessage({ type, ...(extra || {}) }, OLD_ORIGIN); } catch (err) { /* ignore */ } };
    try {
      const { data, prefs, media } = e.data;
      const parsed = JSON.parse(data);
      if (!parsed || !Array.isArray(parsed.tasks) || typeof parsed.days !== 'object') throw new Error('bad data');
      if (hasData(localStorage.getItem(KEYS.data)) && !confirm('This phone already has Pathway data on the new link. Replace it with the data from the old link?')) {
        reply('pathway-cancelled'); say('Nothing was changed', 'Your data on the new link was kept.', 'Open Pathway', openApp); return;
      }
      say('Moving your Pathway…', `Saving ${media.length} photo${media.length === 1 ? '' : 's'}/video${media.length === 1 ? '' : 's'}…`);
      const db = await idb();
      for (const m of media) {
        await tx(db, 'readwrite', (s) => s.put(m.blob, m.id));
        const back = await tx(db, 'readonly', (s) => s.get(m.id));
        if (!(back instanceof Blob) || back.size !== m.blob.size) throw new Error('photo check failed');
      }
      localStorage.setItem(KEYS.data, data);
      if (localStorage.getItem(KEYS.data) !== data) throw new Error('save check failed');
      let pr = {}; try { pr = JSON.parse(prefs) || {}; } catch (err) { pr = {}; }
      localStorage.setItem(KEYS.prefs, JSON.stringify({ ...pr, onboarded: true }));
      reply('pathway-done', { files: media.length });
      say('Done! 🎉', 'Everything is here on the new link. Use this link from now on, and add it to your Home Screen.', 'Open Pathway', openApp);
    } catch (err) {
      reply('pathway-failed');
      say('That didn’t work', 'Nothing on the old link was changed. Try again, or use “Download everything” on the old link and Restore it here in Settings.', 'Open Pathway', openApp);
    }
  });
})();
