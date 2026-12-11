(() => {
  'use strict';

  // Text data lives in localStorage; photos, videos and custom stickers in IndexedDB.
  // (Phones that had the old app lock on are unscrambled once at start; see LOCK REMOVAL below.)
  // Nothing in this file talks to the internet.
  // Storage names (moved from the old 'dayzy-…' names by vault.js; falls back to the old name if a move couldn't happen).
  const KEY = window.PathwayKeys.data;
  const ENC_KEY = window.PathwayKeys.enc;
  const PREFS_KEY = window.PathwayKeys.prefs;
  const LockRemoval = window.PathwayLockRemoval; // only for the one-time removal of the old lock
  const MASCOTS = window.MASCOTS;
  const P = window.PathwayProgress;

  const MOODS = [
    { id: 'slay', e: '🤩', label: 'slay', c: '#ffb703' },
    { id: 'happy', e: '😊', label: 'happy', c: '#6cc96a' },
    { id: 'chill', e: '😌', label: 'chill', c: '#4fb8e0' },
    { id: 'meh', e: '😐', label: 'meh', c: '#a99fb8' },
    { id: 'sad', e: '😢', label: 'sad', c: '#6f7fe0' },
    { id: 'mad', e: '😤', label: 'mad', c: '#f0645a' },
    { id: 'stressed', e: '😰', label: 'stressed', c: '#b986ee' },
    { id: 'tired', e: '😴', label: 'tired', c: '#8f8f9c' }
  ];
  const moodOf = (id) => MOODS.find((m) => m.id === id);

  // Every month gets its own colour, floating decorations and quote.
  const MONTHS = [
    { h: 200, d: ['❄️', '✨', '🤍'], q: 'new chapter, same you, just upgraded.' },
    { h: 340, d: ['💌', '❤️', '🍫'], q: 'be kind to yourself first.' },
    { h: 120, d: ['🌱', '🌷', '🐣'], q: 'small steps still count as moving.' },
    { h: 210, d: ['🌧️', '☂️', '🌈'], q: 'rainy days grow the best flowers.' },
    { h: 45, d: ['🌼', '🐝', '☀️'], q: 'romanticise your ordinary days.' },
    { h: 30, d: ['☀️', '🍦', '🕶️'], q: 'main character energy only.' },
    { h: 160, d: ['🌦️', '☔', '🍃'], q: 'let it rain. you’re still glowing.' },
    { h: 50, d: ['🌻', '🍉', '🪁'], q: 'you are allowed to take up space.' },
    { h: 270, d: ['📚', '✏️', '🍂'], q: 'progress, not perfection.' },
    { h: 25, d: ['🪔', '🎃', '🍁'], q: 'light yourself up first.' },
    { h: 15, d: ['🍁', '☕', '🧣'], q: 'grateful for the little things (and snacks).' },
    { h: 250, d: ['✨', '🎄', '⭐'], q: 'look how far you’ve come this year.' }
  ];

  // Sticker packs for journal pages, covers and the junk journal (for everyone, not just cute stuff).
  const STICKER_PACKS = [
    ['favourites', ['⭐', '🔥', '✨', '💯', '🎉', '😎', '🥹', '🫶', '👑', '🌈', '☀️', '🌙', '☁️', '🍀', '❤️', '💙', '👍', '🤝']],
    ['sports & games', ['⚽', '🏀', '🏏', '🎾', '🏸', '🏐', '🏆', '🥇', '🎮', '🕹️', '🎯', '🛹', '🚴', '🏋️', '🏊', '♟️', '🎲', '🧩']],
    ['music & art', ['🎧', '🎸', '🎹', '🥁', '🎤', '🎨', '📷', '🎬', '✏️', '📚', '📝', '🖌️', '🎭', '💡']],
    ['food', ['🍕', '🍔', '🍟', '🌮', '🍜', '🍛', '🍩', '🍰', '🍦', '🧋', '☕', '🍓', '🍉', '🥭', '🍫', '🍿']],
    ['travel & nature', ['✈️', '🚗', '🚂', '🏕️', '🏖️', '⛰️', '🌊', '🌴', '🌸', '🌻', '🍂', '❄️', '🐶', '🐱', '🦋', '🐢', '🌍', '🗺️']],
    ['cute', ['🎀', '💖', '🧸', '🌷', '💅', '💌', '🫧', '🦄', '🌼', '🍒', '🐰', '🩷']]
  ];
  const WORD_STICKERS = [
    { t: 'W', c: '#2f9e44' }, { t: 'GG', c: '#1c7ed6' }, { t: 'let’s go!', c: '#f76707' }, { t: 'core memory', c: '#e8590c' },
    { t: 'no cap', c: '#0c8599' }, { t: 'big day', c: '#5f3dc4' }, { t: 'proud of me', c: '#2b8a3e' }, { t: 'bruh', c: '#868e96' },
    { t: 'vibes', c: '#c2255c' }, { t: 'iconic', c: '#364fc7' }, { t: 'main character', c: '#7048e8' }, { t: 'slay', c: '#e64980' },
    { t: 'we move', c: '#087f5b' }, { t: 'mood', c: '#495057' }
  ];

  // Journal prompts: a different one every day, and you can shuffle for another.
  const PROMPTS = [
    'What made you smile today?', 'What’s one thing you learned today?', 'Describe today in three words, then explain them.',
    'What are you looking forward to this week?', 'Who made your day better, and how?', 'What’s something you’re proud of lately?',
    'If today was a movie, what would its title be?', 'What’s a small win you had today?', 'What’s been on your mind a lot recently?',
    'Write about a place you’d love to be right now.', 'What would you tell yourself from one year ago?', 'What’s a song stuck in your head and why?',
    'What’s one thing you want to do differently tomorrow?', 'List five things you’re grateful for.', 'What’s the best thing you ate today?',
    'What challenged you today, and how did you handle it?', 'Describe your perfect weekend.', 'What’s a goal you’re working towards?',
    'What’s something that annoyed you today? Let it out.', 'Write about a friend you appreciate.', 'What’s a memory that always makes you laugh?',
    'What would your dream day look like, from morning to night?', 'What’s something new you tried recently?', 'How did you take care of yourself today?',
    'What’s one thing you’d like to get better at?', 'If you could talk to anyone in the world today, who would it be?', 'What made today different from yesterday?',
    'Write about something you’re worried about, and one thing you can do about it.', 'What’s a compliment you got (or want to give)?', 'What are three things that went right today?',
    'What’s a habit you want to build?', 'Describe the view from where you’re sitting.', 'What’s a question you can’t stop thinking about?',
    'Who do you want to be in five years?', 'What did you do today that future-you will thank you for?', 'What’s your current favourite thing, and why?',
    'Write a short letter to yourself.', 'What’s something you changed your mind about?', 'What’s the funniest thing that happened this week?',
    'What does a good day look like for you?', 'Rate today out of 10. What would have made it a 10?', 'What’s something you’re excited to learn?',
    'Write about a time you were brave.', 'What’s draining your energy lately? What gives it back?', 'Plan tomorrow in three bullet points.'
  ];

  // ---------- Dates ----------
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dayKey(d); };
  const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
  const isBirthday = (k) => !!state.birthday && k.slice(5) === state.birthday;

  // ---------- State ----------
  const prefs = () => { try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch (e) { return {}; } };
  // (Old saves may still have a 'fertile' field. Nothing reads it any more.)
  const freshCycle = () => ({ periods: [], log: {}, len: 28, plen: 5 });
  // The pet belongs to the USER, not to a mascot: switching mascots never touches it.
  const freshPet = () => ({ xp: 0, totalXp: 0, xpVersion: 2, happy: 70, bonusDay: '', league: 0, streak: 0, bestStreak: 0, lastActive: '', journalDay: '', moodDay: '', recordWeek: '', lastStage: 0, generation: 1, journeyStart: dayKey() });
  // Old saves: move the XP to the new, bigger numbers once (same level, same share of the way through it).
  const migratePet = (p) => {
    const old = p && typeof p === 'object' ? p : {};
    const m = old.xpVersion === 2 ? old : P.migratePet({ ...old, xp: Number.isFinite(old.xp) ? old.xp : 0 });
    const pet = { ...freshPet(), ...m };
    if (old.xpVersion !== 2) pet.lastStage = P.stageIndex(P.levelInfo(pet.xp).lvl);
    return pet;
  };
  // Hall of Fame: every mascot raised to Legend. Bad or unknown entries from old/edited saves are dropped.
  const cleanHall = (h) => (Array.isArray(h) ? h : []).filter((e) => e && MASCOTS[e.mascotId] && /^\d{4}-\d{2}-\d{2}$/.test(e.graduatedOn)).slice(0, 500)
    .map((e) => ({ mascotId: e.mascotId, graduatedOn: e.graduatedOn, daysTaken: Math.max(0, +e.daysTaken || 0), finalLevel: Math.max(27, +e.finalLevel || 27), generation: Math.max(1, +e.generation || 1) }));
  const freshProfile = () => ({ gender: '', name: '', avatar: 'mascot', photo: '' });
  const freshCovers = () => ({ front: { bg: 'leather-navy', items: [{ id: 'ct', k: 'txt', v: 'My Journal', x: 50, y: 30, r: 0, s: 1.4, c: '#f3e3c3', f: 'serif' }] }, back: { bg: 'leather-navy', items: [] } });
  const fresh = () => ({
    v: 1, lastDate: dayKey(), mascot: 'sprout', theme: prefs().theme || 'auto', palette: prefs().palette || 'classic', paperStyle: 'lined', font: 'hand',
    birthday: '', tasks: [], days: {}, customStickers: [], bdayPopped: '', cycle: freshCycle(), cycleOn: false,
    pet: freshPet(), profile: freshProfile(), notify: false, notifyNames: false, hourly: { on: false, from: 9, to: 21 }, doneLog: {}, xpLog: {}, covers: freshCovers(), junk: [], askedNotify: false, hallOfFame: []
  });
  // Fills in anything missing from older saves.
  const upgrade = (s) => ({ ...fresh(), ...s, pet: migratePet(s.pet), hallOfFame: cleanHall(s.hallOfFame), xpLog: s.xpLog && typeof s.xpLog === 'object' ? s.xpLog : {}, hourly: { on: false, from: 9, to: 21, ...(s.hourly || {}) }, profile: { ...freshProfile(), ...(s.profile || {}) },
    cycle: { ...freshCycle(), ...(s.cycle || {}) }, covers: s.covers && s.covers.front ? s.covers : freshCovers(),
    cycleOn: s.cycleOn !== undefined ? !!s.cycleOn : !!(s.cycle && s.cycle.periods && s.cycle.periods.length) });

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.tasks)) return upgrade(s);
    } catch (e) { /* fall through */ }
    // First time on this phone: bring over tasks and mascot from Little Tasks, if it was used here.
    try {
      const old = JSON.parse(localStorage.getItem('little-tasks-v1'));
      if (old && Array.isArray(old.tasks)) {
        return { ...fresh(), tasks: old.tasks, wilted: !!old.wilted, pet: migratePet(old.pet),
          mascot: MASCOTS[old.mascot] ? old.mascot : 'sprout',
          lastDate: /^\d{4}-\d{2}-\d{2}$/.test(old.lastDate) ? old.lastDate : dayKey() };
      }
    } catch (e) { /* fall through */ }
    return fresh();
  }

  // Until the data is loaded (or, for old lock users, unscrambled) `booted` is false and save() does
  // nothing, so an empty placeholder can never overwrite the real journal.
  let state = fresh();
  let booted = false;

  function save() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs(), theme: state.theme, palette: state.palette })); } catch (e) { /* ignore */ }
    if (!booted) return;
    if (!state.cycle) state.cycle = freshCycle();
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { toast('Couldn’t save. Your phone storage might be full.'); }
  }

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const getDay = (k) => state.days[k] || (state.days[k] = { text: '', mood: '', stickers: [], media: [] });
  const peekDay = (k) => state.days[k];
  const dayHasStuff = (d) => d && (d.text.trim() || d.mood || d.stickers.length || d.media.length);

  // ---------- Media store (IndexedDB) ----------
  const media = (() => {
    let dbp;
    const DB = 'pathway-media', OLD_DB = 'dayzy-media'; // photos and videos used to be saved under the old name
    // Opening can fail (private browsing, storage turned off, phone full). The error is passed on
    // instead of hanging, and the next try opens it again.
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      let r;
      try { r = indexedDB.open(DB, 1); } catch (e) { rej(Object.assign(new Error('storage'), { code: 'storage' })); return; }
      r.onupgradeneeded = () => r.result.createObjectStore('blobs');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(Object.assign(new Error('storage'), { code: 'storage' }));
      r.onblocked = () => rej(Object.assign(new Error('storage'), { code: 'storage' }));
    }).catch((e) => { dbp = null; throw e; }));
    // The old store, only if it exists (opening a missing one is cancelled, so it is never created).
    let oldp;
    const openOld = () => oldp || (oldp = new Promise((res) => {
      let r;
      try { r = indexedDB.open(OLD_DB); } catch (e) { res(null); return; }
      r.onupgradeneeded = () => { try { r.transaction.abort(); } catch (e) { /* ignore */ } };
      r.onsuccess = () => { const db = r.result; if (db.objectStoreNames.contains('blobs')) res(db); else { db.close(); res(null); } };
      r.onerror = () => res(null);
      r.onblocked = () => res(null);
    }));
    const runOn = (db, mode, fn) => new Promise((res, rej) => {
      let t;
      try { t = db.transaction('blobs', mode); } catch (e) { rej(Object.assign(new Error('storage'), { code: 'storage' })); return; }
      const req = fn(t.objectStore('blobs'));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(Object.assign(new Error('storage'), { code: 'storage', cause: t.error }));
      t.onabort = () => rej(Object.assign(new Error('storage'), { code: t.error && t.error.name === 'QuotaExceededError' ? 'full' : 'storage' }));
    });
    // Move every file from the old store to the new one, one at a time: copy, then delete the old copy.
    // If the phone is full a file just stays in the old store, where reads still find it. Runs once per app start.
    let movep;
    const moveOld = () => movep || (movep = (async () => {
      const old = await openOld();
      if (!old) return;
      const db = await open();
      let stuck = false;
      for (const id of await runOn(old, 'readonly', (s) => s.getAllKeys())) {
        try {
          const rec = await runOn(old, 'readonly', (s) => s.get(id));
          const have = await runOn(db, 'readonly', (s) => s.get(id));
          if (have === undefined && rec !== undefined) await runOn(db, 'readwrite', (s) => s.put(rec, id));
          await runOn(old, 'readwrite', (s) => s.delete(id));
        } catch (e) { stuck = true; break; }
      }
      if (!stuck && !(await runOn(old, 'readonly', (s) => s.count()))) { old.close(); oldp = Promise.resolve(null); try { indexedDB.deleteDatabase(OLD_DB); } catch (e) { /* ignore */ } }
    })().catch(() => {}));
    setTimeout(() => { moveOld(); }, 1500);
    const getAny = async (id) => {
      const rec = await run('readonly', (s) => s.get(id));
      if (rec !== undefined) return rec;
      const old = await openOld();
      return old ? runOn(old, 'readonly', (s) => s.get(id)).catch(() => undefined) : undefined;
    };
    const run = (mode, fn) => open().then((db) => new Promise((res, rej) => {
      let t;
      try { t = db.transaction('blobs', mode); } catch (e) { rej(Object.assign(new Error('storage'), { code: 'storage' })); return; }
      const req = fn(t.objectStore('blobs'));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(Object.assign(new Error('storage'), { code: 'storage', cause: t.error }));
      // A full phone ("quota exceeded") aborts the save instead of erroring. Before this fix the save just hung.
      t.onabort = () => rej(Object.assign(new Error('storage'), { code: t.error && t.error.name === 'QuotaExceededError' ? 'full' : 'storage' }));
    }));
    const urls = new Map();
    const get = (id) => getAny(id);
    const raw = (id, v) => run('readwrite', (s) => s.put(v, id));
    // A record is a plain Blob. ({enc:1, iv, data, type} records only exist on phones that still
    // have the old lock on; they're unscrambled by unscrambleAll() during the one-time lock removal.)
    const toBlob = async (rec) => (rec instanceof Blob ? rec : rec && rec.enc && LockRemoval.key ? LockRemoval.decryptBlob(rec) : null);
    return {
      put: (id, blob) => raw(id, blob),
      del: async (id) => {
        if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); }
        const old = await openOld(); if (old) await runOn(old, 'readwrite', (s) => s.delete(id)).catch(() => {});
        return run('readwrite', (s) => s.delete(id));
      },
      async blob(id) { try { return await toBlob(await get(id)); } catch (e) { return null; } },
      async url(id) {
        if (urls.has(id)) return urls.get(id);
        let blob = null;
        try { blob = await toBlob(await get(id)); } catch (e) { blob = null; }
        if (!blob) return '';
        const u = URL.createObjectURL(blob);
        urls.set(id, u);
        return u;
      },
      async clearAll() { this.forget(); const old = await openOld(); if (old) await runOn(old, 'readwrite', (s) => s.clear()).catch(() => {}); await run('readwrite', (s) => s.clear()); },
      forget() { urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); },
      // Every saved photo/video as { id, blob } (for moving to the new link and full backups).
      async allFiles() {
        await moveOld();
        const out = [];
        for (const id of await run('readonly', (s) => s.getAllKeys())) {
          if (String(id).startsWith('__')) continue;
          const rec = await get(id);
          if (rec instanceof Blob) out.push({ id, blob: rec });
        }
        return out;
      },
      // Lock removal: unscramble every scrambled photo/video and save it back as a normal file.
      // Each one is read back and checked (it's a file of the right size) before it counts as done.
      // A file that fails stays scrambled and untouched, and the count of failures is returned.
      async unscrambleAll(key) {
        await moveOld(); // finish moving files from the old store first
        const old = await openOld();
        const keys = [...new Set([...(await run('readonly', (s) => s.getAllKeys())), ...(old ? await runOn(old, 'readonly', (s) => s.getAllKeys()) : [])])];
        let done = 0, failed = 0;
        for (const id of keys) {
          if (String(id).startsWith('__')) continue; // the app's own temporary records
          const rec = await get(id);
          if (!rec || !rec.enc) continue;
          try {
            const blob = await LockRemoval.decryptBlob(rec, key);
            await raw(id, blob);
            const back = await get(id);
            if (back instanceof Blob && back.size === blob.size) done++;
            else { failed++; await raw(id, rec).catch(() => {}); }
          } catch (e) { failed++; }
        }
        return { done, failed };
      },
      // A temporary safe copy of the saved data, used while removing the lock on a nearly full phone.
      putTemp: (id, text) => raw(id, new Blob([text], { type: 'application/json' })),
      async getTemp(id) { const r = await get(id); return r instanceof Blob ? r.text() : null; },
      delTemp: (id) => run('readwrite', (s) => s.delete(id))
    };
  })();

  // Turns any photo into a small JPEG (longest side 1200px, quality 0.8) before it's saved.
  // Works with huge camera photos (decodes with createImageBitmap, falls back to <img>), and explains HEIC.
  const photoErr = (code) => Object.assign(new Error(code), { code });
  function decodeWithImg(file) {
    return new Promise((res) => {
      const img = new Image();
      const u = URL.createObjectURL(file);
      img.onload = () => { res({ src: img, w: img.naturalWidth, h: img.naturalHeight, done: () => URL.revokeObjectURL(u) }); };
      img.onerror = () => { URL.revokeObjectURL(u); res(null); };
      img.src = u;
    });
  }
  async function shrinkImage(file, max = 1200, type = 'image/jpeg', quality = 0.8) {
    if (!file || !file.size) throw photoErr('empty');
    const heic = /hei[cf]/i.test(file.type || '') || /\.hei[cf]$/i.test(file.name || '');
    let pic = null;
    if (window.createImageBitmap) {
      try { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }); pic = { src: b, w: b.width, h: b.height, done: () => b.close && b.close() }; }
      catch (e) {
        // Out of memory on a giant photo: ask the browser to decode it already shrunk.
        try { const b = await createImageBitmap(file, { resizeWidth: max, resizeQuality: 'high', imageOrientation: 'from-image' }); pic = { src: b, w: b.width, h: b.height, done: () => b.close && b.close() }; } catch (e2) { pic = null; }
      }
    }
    if (!pic) pic = await decodeWithImg(file);
    if (!pic || !pic.w) throw photoErr(heic ? 'heic' : 'decode');
    const toBlob = (size) => new Promise((res) => {
      const k = Math.min(1, size / Math.max(pic.w, pic.h));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(pic.w * k)); c.height = Math.max(1, Math.round(pic.h * k));
      const ctx = c.getContext('2d');
      if (type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
      ctx.drawImage(pic.src, 0, 0, c.width, c.height);
      c.toBlob((b) => res(b), type, quality);
    });
    try {
      let blob = await toBlob(max);
      if (!blob) blob = await toBlob(Math.round(max * 0.6)); // some phones refuse big canvases
      if (!blob) throw photoErr('decode');
      return blob;
    } finally { pic.done(); }
  }
  // Friendly words for anything that goes wrong with a photo.
  function photoErrorText(err) {
    const c = err && err.code;
    if (c === 'heic') return 'This photo is in HEIC format, which this browser can’t open. Pick a JPG photo, or set your camera to “Most compatible” / JPEG.';
    if (c === 'full') return 'Couldn’t save the photo: your phone’s storage is full. Free some space and try again.';
    if (c === 'storage') return 'Couldn’t save the photo. Your browser may be in private/incognito mode or blocking storage for this site.';
    if (c === 'locked') return 'Unlock the app first, then add the photo.';
    if (c === 'empty') return 'That photo came through empty. Try again, or pick it from the gallery.';
    return 'Couldn’t open that photo. Try a different one, or pick it from the gallery.';
  }
  // Wires a set of file inputs (camera + gallery) to one handler that gets a ready-to-save JPEG.
  function onPhoto(ids, handler, opts = {}) {
    ids.forEach((id) => $(id).addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try { await handler(await shrinkImage(file, opts.max || 1200, opts.type)); }
      catch (err) { toast(photoErrorText(err)); }
    }));
  }

  // ---------- Midnight reset (same rules as Little Tasks) ----------
  function rollover() {
    const today = dayKey();
    if (state.lastDate === today) return false;
    const gap = Math.max(1, daysBetween(state.lastDate, today));
    const dailies = state.tasks.filter((t) => t.type === 'daily' && !t.keep);
    state.wilted = dailies.length > 0 && (gap > 1 || dailies.some((t) => !t.done));
    // Buddy happiness: missed daily tasks make it sad, finishing them all cheers it up.
    if (dailies.length) {
      const missed = gap > 1 ? dailies.length : dailies.filter((t) => !t.done).length;
      let change = missed === 0 ? 5 : -10 * missed;
      if (gap > 1) change -= 15 * Math.min(gap - 1, 5);
      state.pet.happy = clamp(state.pet.happy + change);
    }
    state.tasks = state.tasks.filter((t) => {
      if (t.type === 'once') return !t.done;
      if (t.keep) { t.keep = false; return true; }
      if (t.done && gap === 1) t.streak = (t.streak || 0) + 1;
      else t.streak = 0;
      t.done = false;
      return true;
    });
    state.lastDate = today;
    save();
    return true;
  }

  // ---------- Helpers ----------
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  let undoFn = null, toastTimer = null;
  function toast(msg, undo) {
    undoFn = undo || null;
    $('toastText').textContent = msg;
    $('toastUndo').hidden = !undo;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').hidden = true; undoFn = null; }, 4500);
  }
  $('toastUndo').addEventListener('click', () => { if (undoFn) undoFn(); undoFn = null; $('toast').hidden = true; });

  // ---------- Confetti ----------
  const confetti = (() => {
    const cv = $('confetti');
    const ctx = cv.getContext('2d');
    let parts = [], running = false;
    const COLORS = ['#ff5c8a', '#ffb703', '#8d7bff', '#2ec4b6', '#6cc96a', '#ff9f43', '#4cc9f0'];
    function frame() {
      const w = cv.width = innerWidth * devicePixelRatio, h = cv.height = innerHeight * devicePixelRatio;
      ctx.clearRect(0, 0, w, h);
      parts = parts.filter((p) => p.y < h + 40 && p.life-- > 0);
      for (const p of parts) {
        p.vy += 0.25 * devicePixelRatio; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        if (p.emoji) { ctx.font = `${28 * devicePixelRatio}px serif`; ctx.fillText(p.emoji, -14, 10); }
        else { ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
        ctx.restore();
      }
      if (parts.length) requestAnimationFrame(frame); else { running = false; ctx.clearRect(0, 0, w, h); }
    }
    return function burst(emojis) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const dpr = devicePixelRatio, w = innerWidth * dpr, h = innerHeight * dpr;
      for (const side of [0, 1]) {
        for (let i = 0; i < 70; i++) {
          const ang = side ? Math.PI + 0.35 + Math.random() * 0.9 : -0.35 - Math.random() * 0.9;
          const sp = (9 + Math.random() * 12) * dpr;
          parts.push({
            x: side ? w : 0, y: h * 0.75, vx: Math.cos(ang) * sp * (side ? 1 : 1), vy: Math.sin(ang) * sp * 1.3,
            r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, s: (8 + Math.random() * 8) * dpr,
            c: pick(COLORS), life: 220, emoji: emojis && Math.random() < 0.18 ? pick(emojis) : null
          });
        }
      }
      if (!running) { running = true; requestAnimationFrame(frame); }
    };
  })();

  // ---------- Sheets (with phone back-button support) ----------
  const sheets = [];
  function openSheet(node) {
    node.hidden = false;
    sheets.push(node);
    document.body.classList.add('locked');
    history.pushState({ sheet: sheets.length }, '');
  }
  function closeSheet() { if (sheets.length) history.back(); }
  window.addEventListener('popstate', () => {
    const node = sheets.pop();
    if (!node) return;
    node.hidden = true;
    node.dispatchEvent(new Event('closed'));
    if (!sheets.length) document.body.classList.remove('locked');
  });

  // ---------- Tabs ----------
  // One row of tabs along the bottom: Today, Journal, Vibes, Cycle (only if turned on) and Junk journal.
  let currentSub = 'today';
  document.querySelectorAll('#meNav button').forEach((b) => b.addEventListener('click', () => showSub(b.dataset.sub)));
  function showSub(name, keepScroll) {
    if (name === 'cycle' && booted && !state.cycleOn) name = 'today';
    currentSub = name;
    document.querySelectorAll('#meNav button').forEach((b) => {
      if (b.dataset.sub === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    document.querySelectorAll('.sub').forEach((t) => { t.hidden = t.id !== 'sub-' + name; });
    if (!booted) return;
    if (name === 'journal') { renderCalendar(); if (window.PathwayCreate) window.PathwayCreate.renderCoverMini(); }
    if (name === 'vibes') renderVibes();
    if (name === 'cycle') renderCycle();
    if (name === 'junk' && window.PathwayCreate) window.PathwayCreate.renderJunk();
    if (!keepScroll) scrollTo(0, 0);
  }

  // ---------- Themes ----------
  // A colour theme (palette) for the whole app, on top of light / dark mode.
  // Neutral colours are made from the palette's hue, so every theme has matching paper, cards and lines.
  const PALETTES = [
    { id: 'classic', name: 'Ink & paper', h: 40, s: 30, acc: '#2f5d8a', acc2: '#d99a2b', dAcc: '#7fb0e0', dAcc2: '#f0b54f' },
    { id: 'ocean', name: 'Ocean', h: 195, s: 35, acc: '#0f7c8c', acc2: '#ff8a5b', dAcc: '#4cc3d3', dAcc2: '#ffa47f' },
    { id: 'forest', name: 'Forest', h: 100, s: 22, acc: '#3f7d4f', acc2: '#c98a2b', dAcc: '#7fc58f', dAcc2: '#e2ab52' },
    { id: 'sunset', name: 'Sunset', h: 25, s: 45, acc: '#d4552e', acc2: '#6a4c9c', dAcc: '#ff8a64', dAcc2: '#a98ce0' },
    { id: 'midnight', name: 'Midnight', h: 235, s: 30, acc: '#5b55e0', acc2: '#18b394', dAcc: '#8f8bff', dAcc2: '#3fd8b6' },
    { id: 'retro', name: 'Retro kraft', h: 35, s: 40, acc: '#b5532a', acc2: '#2a7f78', dAcc: '#e2875c', dAcc2: '#4fb5ad' },
    { id: 'mono', name: 'Mono', h: 0, s: 0, acc: '#222222', acc2: '#7a7a7a', dAcc: '#f2f2f2', dAcc2: '#a8a8a8' },
    { id: 'lavender', name: 'Lavender', h: 265, s: 35, acc: '#7357c4', acc2: '#e0739b', dAcc: '#a891ff', dAcc2: '#f29bbb' },
    { id: 'blossom', name: 'Blossom', h: 345, s: 55, acc: '#e8608a', acc2: '#8d7bff', dAcc: '#ff8fab', dAcc2: '#a597ff' }
  ];
  const PAPERS = [['lined', '📏 Lined'], ['dotted', '⠿ Dotted'], ['grid', '▦ Grid'], ['plain', '▢ Plain']];
  const FONTS = [['hand', 'Handwriting'], ['neat', 'Neat'], ['serif', 'Classic'], ['type', 'Typewriter']];
  const paletteOf = (id) => PALETTES.find((p) => p.id === id) || PALETTES[0];
  const isDark = () => state.theme === 'dark' || (state.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  function paletteVars(p, dark) {
    const h = p.h, s = p.s;
    const hsl = (sat, l) => `hsl(${h} ${Math.round(sat)}% ${l}%)`;
    if (!dark) return {
      '--bg': hsl(s, 94), '--bg2': hsl(s * 0.9, 89), '--card': hsl(s * 1.2, 99), '--ink': hsl(s * 0.5, 15), '--muted': hsl(s * 0.3, 46),
      '--line': hsl(s * 0.8, 86), '--accent': p.acc, '--accent-2': p.acc2, '--paper': hsl(s * 1.3, 98.5), '--paper-line': hsl(s * 0.9, 84),
      '--paper-margin': `color-mix(in srgb, ${p.acc2} 55%, white)`, '--keep': p.acc2,
      '--accent-soft': `color-mix(in srgb, ${p.acc} 14%, ${hsl(s * 1.2, 99)})`, '--keep-soft': `color-mix(in srgb, ${p.acc2} 18%, ${hsl(s * 1.2, 99)})`,
      '--shadow': '0 4px 18px rgba(40, 35, 25, 0.08)'
    };
    return {
      '--bg': hsl(s * 0.5, 9), '--bg2': hsl(s * 0.6, 13), '--card': hsl(s * 0.5, 14), '--ink': hsl(s * 0.4, 93), '--muted': hsl(s * 0.3, 64),
      '--line': hsl(s * 0.4, 23), '--accent': p.dAcc, '--accent-2': p.dAcc2, '--paper': hsl(s * 0.5, 16), '--paper-line': hsl(s * 0.4, 27),
      '--paper-margin': `color-mix(in srgb, ${p.dAcc2} 40%, black)`, '--keep': p.dAcc2,
      '--accent-soft': `color-mix(in srgb, ${p.dAcc} 22%, ${hsl(s * 0.5, 14)})`, '--keep-soft': `color-mix(in srgb, ${p.dAcc2} 22%, ${hsl(s * 0.5, 14)})`,
      '--shadow': '0 4px 18px rgba(0, 0, 0, 0.35)'
    };
  }
  const THEME_ICON = { auto: '🌓', light: '☀️', dark: '🌙' };
  function applyTheme() {
    const root = document.documentElement;
    if (state.theme === 'auto') delete root.dataset.theme; else root.dataset.theme = state.theme;
    const dark = isDark();
    const vars = paletteVars(paletteOf(state.palette), dark);
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
    root.style.colorScheme = dark ? 'dark' : 'light';
    $('themeBtn').textContent = THEME_ICON[state.theme];
    document.querySelectorAll('#themeSeg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === state.theme)));
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim() || (dark ? '#16181d' : '#f3efe6');
    const ta = $('pageText');
    ta.className = `paper-${state.paperStyle || 'lined'} font-${state.font || 'hand'}`;
  }
  function setTheme(t) { state.theme = t; save(); applyTheme(); }
  $('themeBtn').addEventListener('click', () => setTheme({ auto: 'light', light: 'dark', dark: 'auto' }[state.theme]));
  document.querySelectorAll('#themeSeg button').forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.v)));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

  function paletteButtons(box, onPick) {
    box.replaceChildren(...PALETTES.map((p) => {
      const b = el('button', 'pal');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(state.palette === p.id));
      b.setAttribute('aria-label', p.name + ' theme');
      const sw = el('span', 'pal-sw');
      sw.style.background = `linear-gradient(135deg, hsl(${p.h} ${p.s}% 92%) 0 40%, ${p.acc} 40% 72%, ${p.acc2} 72%)`;
      b.append(sw, el('small', '', p.name));
      b.addEventListener('click', () => { state.palette = p.id; save(); applyTheme(); onPick(); });
      return b;
    }));
  }

  // ---------- Mood buttons ----------
  function moodRow(box, current, onPick) {
    box.replaceChildren(...MOODS.map((m) => {
      const b = el('button');
      b.type = 'button';
      b.style.setProperty('--mc', m.c);
      b.setAttribute('aria-pressed', String(current === m.id));
      b.setAttribute('aria-label', m.label);
      b.append(el('span', '', m.e), document.createTextNode(m.label));
      b.addEventListener('click', () => onPick(current === m.id ? '' : m.id));
      return b;
    }));
  }

  // ---------- Buddy: mascot or your own photo, with XP, levels, life stages and leagues ----------
  // All the numbers are in progress.js (PathwayProgress.CONFIG).
  const levelInfo = (xp) => P.levelInfo(xp);
  const stageInfo = (lvl) => P.stageInfo(lvl);
  const clamp = (n) => Math.max(0, Math.min(100, n));
  // Lines used when you pick your own photo instead of a mascot.
  const SELF = {
    empty: ['Add a task and let’s get going.', 'Fresh page. What’s the plan today?'],
    start: ['Let’s do this. One task at a time.', 'Today’s list is ready when you are.'],
    some: ['{left} to go. You’re on a roll!', 'Nice! {left} left.'],
    done: ['All done! Legend behaviour 🏆', 'Everything ticked. Go enjoy your day.'],
    tap: ['Hey, that’s you! 👋', 'Looking good today.', 'Keep going!'],
    wilt: ['Yesterday got away from us. Fresh start today 💪']
  };
  const usePhoto = () => state.profile.avatar === 'photo' && !!state.profile.photo;
  const buddyName = () => (usePhoto() ? (state.profile.name || 'You') : (MASCOTS[state.mascot] || MASCOTS.sprout).name);
  // Adds (or, for an unticked task, removes) XP. Updates the level, lifetime total and today's XP log,
  // then celebrates level-ups, new life stages, league promotions and record weeks.
  function addXp(n) {
    if (!n) return;
    const pet = state.pet, k = dayKey();
    const before = levelInfo(pet.xp).lvl;
    pet.xp = Math.max(0, pet.xp + n);
    pet.totalXp = Math.max(0, (pet.totalXp || 0) + n);
    state.xpLog[k] = Math.max(0, (state.xpLog[k] || 0) + n);
    xpPop(n);
    if (n < 0) return;
    const after = levelInfo(pet.xp).lvl;
    const stageNow = stageInfo(after).i;
    if (stageNow > (pet.lastStage || 0)) {
      const from = pet.lastStage || 0;
      pet.lastStage = stageNow;
      setTimeout(() => evolve(from, stageNow), 300);
    } else if (after > before) {
      setTimeout(() => { confetti(['🎉', '⭐']); happyHop(); toast(`${buddyName()} reached level ${after}! 🎉`); }, 250);
    }
    const lg = P.leagueIndex(pet.totalXp);
    if (lg > (pet.league || 0)) { pet.league = lg; setTimeout(() => promote(lg), stageNow > from0(before) ? 2600 : 500); }
    // Record week: beat the best earlier week (only once per week, and only if there was an earlier week).
    const weeks = P.weekTotals(state.xpLog), wk = P.weekKey(k);
    const prevBest = Math.max(0, ...Object.entries(weeks).filter(([w]) => w !== wk).map(([, v]) => v));
    if (prevBest > 0 && weeks[wk] > prevBest && pet.recordWeek !== wk) { pet.recordWeek = wk; setTimeout(() => toast('New record week! 🔥'), 900); }
  }
  const from0 = (lvl) => stageInfo(lvl).i;
  // Streak: days in a row with at least one XP action. The bonus is given on the first action of each day.
  function markActive() {
    const today = dayKey(), p = state.pet;
    if (p.lastActive === today) return;
    p.streak = p.lastActive === addDays(today, -1) ? (p.streak || 0) + 1 : 1;
    p.lastActive = today;
    p.bestStreak = Math.max(p.bestStreak || 0, p.streak);
    const bonus = P.streakBonus(p.streak);
    if (bonus) { addXp(bonus); setTimeout(() => toast(`🔥 ${p.streak}-day streak! +${bonus} XP`), 1200); }
  }
  const currentStreak = () => { const p = state.pet, t = dayKey(); return p.lastActive === t || p.lastActive === addDays(t, -1) ? p.streak || 0 : 0; };
  // Once-a-day XP for writing and for logging the vibe.
  function journalXp(k) {
    const t = dayKey(), d = peekDay(t);
    if (k !== t || state.pet.journalDay === t || !d || d.text.trim().length < P.CONFIG.xp.journalMinChars) return;
    state.pet.journalDay = t; markActive(); addXp(P.CONFIG.xp.journal);
    toast(`✍️ +${P.CONFIG.xp.journal} XP for writing today`);
  }
  function moodXp(k, m) {
    const t = dayKey();
    if (!m || k !== t || state.pet.moodDay === t) return;
    state.pet.moodDay = t; markActive(); addXp(P.CONFIG.xp.mood);
  }
  // Little "+20 XP" that floats up from the buddy.
  function xpPop(n) {
    const card = document.querySelector('.mascot-card');
    if (!card || card.offsetParent === null) return;
    const s = el('span', 'xp-pop' + (n < 0 ? ' minus' : ''), `${n > 0 ? '+' : ''}${n} XP`);
    card.append(s); setTimeout(() => s.remove(), 1300);
  }
  // Shows the buddy (your photo, or the mascot at your current life stage) in a box. Used for the logo and settings.
  const Art = window.PathwayArt;
  const Motion = window.PathwayMotion; // how mascots move (style F "Cozy mix"), see motion.js
  const curStage = () => stageInfo(levelInfo(state.pet.xp).lvl);
  function mascotSvg(id = state.mascot, mood = 'happy', stage) {
    const st = curStage();
    return Art.svg(id, stage === undefined ? st.i : stage, { mood, stars: st.stars });
  }
  async function drawAvatar(box, mood = 'happy') {
    if (usePhoto() && booted) {
      const u = await media.url(state.profile.photo);
      if (u) { const img = el('img'); img.alt = ''; img.src = u; box.replaceChildren(img); return; }
    }
    box.innerHTML = mascotSvg(state.mascot, mood); // trusted: drawn by art.js, no user text inside
  }
  // One shared set of moods for every mascot.
  function buddyMood() {
    const total = state.tasks.length, done = state.tasks.filter((t) => t.done).length;
    const h = new Date().getHours();
    if (total && done === total) return 'done';
    if (h >= 22 || h < 6) return 'sleepy';
    if (state.pet.happy < 30) return 'sad';
    if (state.wilted && done === 0) return 'droopy';
    if (done > 0) return 'happy';
    return 'idle';
  }

  // ----- Life stage evolution: old look glows → flash → new look pops in, with confetti -----
  let evoTimer = 0;
  function evolve(from, to) {
    const box = $('evolve');
    if (!box) return;
    const st = P.CONFIG.stages[to];
    const name = buddyName();
    const finish = () => {
      $('evoText').textContent = `${name} grew into a ${st.name}! 🎉`;
      confetti(['🎉', '⭐', '✨']);
      toast(`${name} grew into a ${st.name}! 🎉`);
      renderMascot(true);
    };
    clearTimeout(evoTimer);
    $('evoText').textContent = `${name} is growing up…`;
    box.hidden = false;
    if (usePhoto()) { // no drawing to animate: just the words and confetti
      $('evoArt').textContent = '🌟';
      setTimeout(finish, 1200);
      evoTimer = setTimeout(() => { box.hidden = true; }, 4200);
      return;
    }
    // Style F evolution: the old look glows (1.8s) → soft flash → the new stage pops in (.9s).
    const mm = Motion.create($('evoArt'));
    mm.setArt(Art.svg(state.mascot, from, { mood: 'happy' }), `evo-${state.mascot}-${from}`);
    mm.setLoop('idle');
    setTimeout(() => mm.evolve(Art.svg(state.mascot, to, { mood: 'happy', stars: curStage().stars }), `evo-${state.mascot}-${to}`, { onSwap: finish }), 500);
    evoTimer = setTimeout(() => { box.hidden = true; }, 500 + Motion.DUR.evoOut + Motion.DUR.evoIn + 2400);
  }


  // ----- Leagues -----
  const LEAGUES = P.CONFIG.leagues;
  function leagueBadge(l, size = 44) {
    const id = 'lb' + Math.random().toString(36).slice(2, 8);
    return `<svg viewBox="0 0 48 52" width="${size}" height="${size * 52 / 48}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l.c2}"/><stop offset="1" stop-color="${l.c}"/></linearGradient></defs>`
      + `<path d="M24 2 L44 10 V26 C44 40 34 47 24 50 C14 47 4 40 4 26 V10 Z" fill="url(#${id})" stroke="#2b2730" stroke-width="2.4" stroke-linejoin="round"/>`
      + `<path d="M24 7 L39 13 V26 C39 36 32 42 24 44.5" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>`
      + `<text x="24" y="33" text-anchor="middle" font-size="18">${l.e}</text></svg>`;
  }
  const fmtXp = (n) => Math.round(n).toLocaleString();
  function weekStats() {
    const weeks = P.weekTotals(state.xpLog);
    const wk = P.weekKey(dayKey());
    const prev = addDays(wk, -7);
    return { weeks, wk, thisWeek: weeks[wk] || 0, lastWeek: weeks[prev] || 0 };
  }
  function renderLeague() {
    const card = $('leagueCard');
    if (!card) return;
    const L = P.leagueInfo(state.pet.totalXp || 0);
    const { thisWeek, lastWeek } = weekStats();
    const diff = lastWeek ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : null;
    $('lgBadge').innerHTML = leagueBadge(L.league, 44);
    $('lgName').textContent = `${L.league.name} league`;
    $('lgFill').style.width = `${L.pct * 100}%`;
    $('lgFill').style.background = `linear-gradient(90deg, ${L.league.c2}, ${L.league.c})`;
    $('lgNext').textContent = L.next ? `${fmtXp(L.toNext)} XP to ${L.next.name} ${L.next.e}` : 'Top league! 💎';
    $('lgWeek').textContent = `This week: ${fmtXp(thisWeek)} XP` + (diff === null ? '' : ` ${diff >= 0 ? '▲' : '▼'} ${Math.abs(diff)}%`);
    $('lgWeek').className = 'lg-week ' + (diff === null ? '' : diff >= 0 ? 'up' : 'down');
  }
  function promote(i) {
    const l = LEAGUES[i];
    $('promoBadge').innerHTML = leagueBadge(l, 120);
    $('promoTitle').textContent = `${l.name} league!`;
    $('promoText').textContent = `${buddyName()} is cheering! You climbed to ${l.name} ${l.e} with ${fmtXp(state.pet.totalXp)} lifetime XP.`;
    if (usePhoto()) $('promoArt').replaceChildren();
    else { const pm = Motion.create($('promoArt')); pm.setArt(mascotSvg(state.mascot, 'done'), `promo-${state.mascot}-${curStage().i}`); pm.setLoop('party'); }
    $('promo').style.setProperty('--lc', l.c);
    $('promo').hidden = false;
    confetti(['🎉', l.e, '⭐']);
    setTimeout(() => confetti([l.e, '✨']), 900);
  }
  $('promoClose').addEventListener('click', () => { $('promo').hidden = true; });

  function weekLabel(wk) {
    const a = parseKey(wk), b = parseKey(addDays(wk, 6));
    const f = (d) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    return `${f(a)} – ${f(b)}`;
  }
  function openLeaderboard() {
    const total = state.pet.totalXp || 0;
    const L = P.leagueInfo(total);
    const ladder = el('div', 'ladder');
    [...LEAGUES].map((l, i) => ({ l, i })).reverse().forEach(({ l, i }) => {
      const row = el('div', 'rung' + (i === L.i ? ' me' : i > L.i ? ' locked' : ' done'));
      row.style.setProperty('--lc', l.c);
      const b = el('span', 'rung-badge'); b.innerHTML = leagueBadge(l, 34);
      const info = el('span', 'rung-info');
      info.append(el('b', '', l.name), el('small', '', i > L.i ? `🔒 ${fmtXp(l.min - total)} XP to go` : i === L.i ? `You · ${fmtXp(total)} XP` : `✓ reached · ${fmtXp(l.min)} XP`));
      row.append(b, info);
      if (i === L.i) row.append(el('span', 'rung-you', 'YOU'));
      ladder.append(row);
    });
    const { weeks, wk } = weekStats();
    const ranked = Object.entries(weeks).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const list = el('ol', 'best-weeks');
    ranked.slice(0, 10).forEach(([w, v], i) => {
      const li = el('li', w === wk ? 'cur' : '');
      li.append(el('span', 'bw-rank', ['🥇', '🥈', '🥉'][i] || `#${i + 1}`), el('span', 'bw-week', weekLabel(w) + (w === wk ? ' · this week' : '')), el('b', '', `${fmtXp(v)} XP`));
      list.append(li);
    });
    const myRank = ranked.findIndex(([w]) => w === wk);
    const best = ranked[0] ? ranked[0][1] : 0;
    const weekNote = el('p', 'hint', !ranked.length ? 'Earn some XP and your weeks show up here.'
      : myRank === 0 ? '🔥 This is your best week ever. Keep it going!'
        : `This week: ${fmtXp(weeks[wk] || 0)} XP. ${fmtXp(best - (weeks[wk] || 0) + 1)} more XP beats your record.`);
    const lvl = levelInfo(state.pet.xp).lvl;
    const daysActive = new Set([...Object.keys(state.xpLog).filter((k) => state.xpLog[k] > 0), ...Object.keys(state.days).filter((k) => dayHasStuff(state.days[k]))]).size;
    const stat = (big, small) => { const d = el('div'); d.append(el('b', '', big), el('small', '', small)); return d; };
    const stats = el('div', 'lb-stats');
    stats.append(stat(fmtXp(total), 'lifetime XP'), stat(`Lv ${lvl}`, stageInfo(lvl).label), stat(`🔥 ${currentStreak()}`, 'current streak'),
      stat(`${state.pet.bestStreak || 0}`, 'longest streak'), stat(fmtXp(best), 'best week'), stat(String(daysActive), 'days active'));
    const sec = (title, ...kids) => { const c = el('section', 'card'); c.append(el('h3', '', title), ...kids); return c; };
    window.PathwayApp.openX('leagues & records', sec('🏆 your league ladder', el('p', 'hint', 'Climb by earning XP. It’s just you, beating your own record.'), ladder),
      sec('📅 my best weeks', weekNote, list), sec('📊 stats', stats), sec('👑 hall of fame', hallShelf()));
  }
  $('leagueCard').addEventListener('click', openLeaderboard);
  $('leaguesBtn').addEventListener('click', openLeaderboard);

  // ----- Life journey: all 9 stages for the chosen mascot -----
  function openJourney() {
    const lvl = levelInfo(state.pet.xp).lvl, cur = stageInfo(lvl).i;
    const row = el('div', 'journey');
    P.CONFIG.stages.forEach((s, i) => {
      const t = el('div', 'jr-stage' + (i < cur ? ' reached' : i === cur ? ' current' : ' locked'));
      const art = el('div', 'jr-art');
      if (i <= cur) { const jm = Motion.create(art); jm.setArt(Art.svg(state.mascot, i, { mood: 'happy' })); jm.setLoop('idle'); } // reached: gently alive
      else art.innerHTML = Art.svg(state.mascot, i, { mood: 'idle' }); // locked silhouette stays still
      t.append(art, el('b', '', s.name), el('small', '', i <= cur ? (i === cur ? 'now' : '✓') : `Lv ${s.min}`));
      row.append(t);
    });
    const next = P.CONFIG.stages[cur + 1];
    const note = next ? `${fmtXp(P.xpToStart(next.min) - state.pet.xp)} XP until ${buddyName()} becomes a ${next.name}.` : `${buddyName()} is a Legend! Every 3 more levels adds a star ★ and a bigger golden glow.`;
    const ready = next ? null : el('p', 'jr-note jr-ready', 'Ready for a new journey? Tap ↺ Reset journey to raise a new mascot.');
    window.PathwayApp.openX('life journey', el('p', 'hint', `Every mascot grows up the same way. Your progress belongs to you, so switching mascots keeps your stage.`), row, el('p', 'jr-note', note), ready);
    requestAnimationFrame(() => { const c = row.querySelector('.current'); if (c) c.scrollIntoView({ inline: 'center', block: 'nearest' }); });
  }
  $('journeyBtn').addEventListener('click', openJourney);

  // ----- Reset journey + Hall of Fame -----
  // Reset starts a NEW mascot at Baby (Level 1, 0 journey XP). Only state.pet.xp, the level and the life stage reset.
  // Lifetime XP (totalXp), league, weekly records, streaks, hearts and everything else stay exactly as they are.
  const LEGEND_LVL = P.CONFIG.stages[P.CONFIG.stages.length - 1].min;
  const nameOf = (id) => (MASCOTS[id] || MASCOTS.sprout).name;
  const fmtDate = (k) => parseKey(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  function hallShelf() {
    const list = state.hallOfFame || [];
    const box = el('div', 'hof-shelf');
    if (!list.length) { box.append(el('p', 'hint hof-empty', 'No Legends yet. Raise a mascot to Level 27 and it lives here forever 👑')); return box; }
    [...list].reverse().forEach((e) => {
      const card = el('button', 'hof-item'); card.type = 'button';
      const art = el('span', 'hof-art'); const hm = Motion.create(art); hm.setArt(Art.svg(e.mascotId, 8, { mood: 'happy', stars: stageInfo(e.finalLevel).stars })); hm.setLoop('idle');
      const say = el('span', 'hof-say');
      card.append(say, art, el('b', 'hof-badge', `Raised ${nameOf(e.mascotId)} to Legend 👑`),
        el('small', '', `${fmtDate(e.graduatedOn)} · ${e.daysTaken} day${e.daysTaken === 1 ? '' : 's'} · Lv ${e.finalLevel}${e.generation > 1 ? ` · Gen ${e.generation}` : ''}`));
      card.setAttribute('aria-label', `${nameOf(e.mascotId)}, Legend. Graduated ${fmtDate(e.graduatedOn)}.`);
      card.addEventListener('click', () => {
        const m = MASCOTS[e.mascotId] || MASCOTS.sprout;
        say.textContent = pick([...(m.tap || []), ...(m.done || [])]);
        card.classList.remove('hop'); void card.offsetWidth; card.classList.add('hop'); hm.play('tap');
      });
      box.append(card);
    });
    return box;
  }
  function renderHall() { const b = $('hofSettings'); if (b) b.replaceChildren(hallShelf()); }

  function startReset() {
    const { lvl } = levelInfo(state.pet.xp), st = stageInfo(lvl);
    const legend = lvl >= LEGEND_LVL;
    const who = usePhoto() ? 'Your buddy' : buddyName();
    const art = el('div', 'reset-art');
    if (!usePhoto()) { const rm = Motion.create(art); rm.setArt(mascotSvg(state.mascot, legend ? 'done' : 'happy')); rm.setLoop(legend ? 'party' : 'idle'); }
    const msg = legend
      ? el('p', 'reset-msg', `${who} is a Legend! 👑 Send ${who} to the Hall of Fame and raise a new mascot from Baby? Your league, lifetime XP and streaks stay.`)
      : el('p', 'reset-msg', `Start over from Baby? ${who}’s growth (Lv ${lvl} ${st.label}) will be lost. Your league, lifetime XP and streaks stay.`);
    const go = el('button', legend ? 'pill-btn reset-go' : 'danger-btn reset-go', legend ? `👑 Send ${who} to the Hall of Fame` : 'Start over');
    go.type = 'button';
    go.addEventListener('click', () => pickNewBaby(legend));
    const cancel = el('button', 'ghost reset-cancel', 'Cancel'); cancel.type = 'button';
    cancel.addEventListener('click', () => window.PathwayApp.closeX());
    const btns = el('div', 'reset-btns'); btns.append(go, cancel);
    window.PathwayApp.openX(legend ? 'hall of fame' : 'reset journey', art, msg, legend ? null : el('p', 'hint reset-warn', '⚠️ This can’t be undone.'), btns);
  }
  function pickNewBaby(legend) {
    const grid = el('div', 'mascot-picker');
    Object.entries(MASCOTS).forEach(([id, m]) => {
      const b = el('button'); b.type = 'button';
      const a = el('span', 'emo'); a.innerHTML = Art.svg(id, 0, { mood: 'happy' });
      b.append(a, el('span', 'nm', m.name));
      b.addEventListener('click', () => { window.PathwayApp.closeX(); doReset(id, legend); });
      grid.append(b);
    });
    const cancel = el('button', 'ghost reset-cancel', 'Cancel'); cancel.type = 'button';
    cancel.addEventListener('click', () => window.PathwayApp.closeX());
    window.PathwayApp.openX('pick a new buddy', el('p', 'hint', 'Who do you want to raise next? They start as a Baby at Level 1. The same mascot again is fine too.'), grid, cancel);
  }
  function doReset(newId, legend) {
    const pet = state.pet, today = dayKey();
    const oldId = state.mascot, oldStage = curStage(), photo = usePhoto();
    const lvl = levelInfo(pet.xp).lvl;
    if (legend && lvl >= LEGEND_LVL) {
      state.hallOfFame = [...(state.hallOfFame || []), { mascotId: oldId, graduatedOn: today, daysTaken: Math.max(0, daysBetween(pet.journeyStart || today, today)), finalLevel: lvl, generation: pet.generation || 1 }];
    }
    // Only the journey resets. totalXp, league, streaks, hearts, records: untouched.
    pet.xp = 0; pet.lastStage = 0;
    pet.generation = (pet.generation || 1) + 1;
    pet.journeyStart = today;
    state.mascot = newId; state.profile.avatar = 'mascot';
    save(); lastLine = '';
    farewell(oldId, oldStage, newId, legend && lvl >= LEGEND_LVL, photo);
    renderToday(); syncIcon(); renderPicker(); renderProfileUI(); renderHall();
  }
  // Goodbye + hatch: the old buddy waves (and floats up to the Hall of Fame if it was a Legend), then the baby appears.
  let fwTimers = [];
  function farewell(oldId, oldStage, newId, legend, photo) {
    const box = $('farewell');
    fwTimers.forEach(clearTimeout); fwTimers = [];
    const at = (ms, fn) => fwTimers.push(setTimeout(fn, ms));
    const oldName = photo ? 'Your old buddy' : nameOf(oldId), newName = nameOf(newId);
    $('fwOld').className = 'fw-art'; $('fwOld').hidden = false;
    $('fwNew').className = 'fw-art'; $('fwNew').hidden = true;
    let om = null;
    if (photo) $('fwOld').replaceChildren();
    else { om = Motion.create($('fwOld')); om.setArt(Art.svg(oldId, oldStage.i, { mood: 'happy', stars: oldStage.stars })); om.setLoop('idle'); }
    const nm = Motion.create($('fwNew')); nm.setArt(Art.svg(newId, 0, { mood: 'happy' })); nm.setLoop('idle');
    if (om) { at(300, () => om.play('tap')); at(1300, () => om.play('tap')); } // little goodbye hops
    $('fwWave').hidden = false;
    $('fwText').textContent = `Bye, ${oldName}! Thanks for everything 💛`;
    box.hidden = false;
    const close = () => { fwTimers.forEach(clearTimeout); fwTimers = []; box.hidden = true; };
    box.onclick = close;
    if (legend) at(1700, () => { $('fwWave').hidden = true; $('fwOld').classList.add('rise'); $('fwText').textContent = `${oldName} joined the Hall of Fame 👑`; confetti(['👑', '⭐', '✨']); });
    const hatch = legend ? 3400 : 1900;
    at(hatch, () => {
      $('fwWave').hidden = true; $('fwOld').hidden = true;
      $('fwNew').hidden = false; nm.play('evoIn'); // the baby pops in, style-F evolution "in" move
      $('fwText').textContent = `Welcome, baby ${newName}! 🐣`;
      confetti(['🐣', '✨', '💛']);
    });
    at(hatch + 2600, close);
  }
  $('resetJourneyBtn').addEventListener('click', startReset);

  // Developer tools. Visible ONLY to the admin, never to normal users.
  // Today the app has no sign-in, so nobody's email can be checked yet; until then the tools only show
  // when the app runs on your own computer (localhost / a local file), which normal users never do.
  // When Google sign-in is added, it only has to provide window.PathwayAuth.isAdmin() (true for the admin email).
  function isAdmin() {
    try { if (window.PathwayAuth && typeof window.PathwayAuth.isAdmin === 'function') return window.PathwayAuth.isAdmin() === true; } catch (e) { return false; }
    return location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  }
  $('jumpLegendBtn').addEventListener('click', () => {
    if (!isAdmin()) return;
    const pet = state.pet, target = P.xpToStart(LEGEND_LVL);
    const from = pet.lastStage || 0;
    if (pet.xp < target) pet.xp = target; // journey XP only: lifetime XP and league are not touched
    pet.lastStage = 8;
    save(); closeSheet();
    if (from < 8) setTimeout(() => evolve(from, 8), 300); else renderToday();
  });

  // ================= TODAY =================
  let lastMood = '', lastLine = '';

  function renderTask(t) {
    const li = el('li', 'task' + (t.done ? ' done' : '') + (t.keep ? ' kept' : ''));
    const check = el('button', 'check', t.done ? '✓' : '');
    check.type = 'button';
    check.setAttribute('aria-label', (t.done ? 'Untick ' : 'Tick ') + t.text);
    check.addEventListener('click', () => toggleTask(t.id));
    li.append(check, el('span', 'text', t.text));
    if (t.type === 'daily') {
      const streak = (t.streak || 0) + (t.done ? 1 : 0);
      if (streak > 0) { const s = el('span', 'streak', `🔥${streak}`); s.title = `${streak} day streak`; li.append(s); }
      const keep = el('button', 'icon-btn keep', '🔒');
      keep.type = 'button';
      keep.setAttribute('aria-pressed', String(!!t.keep));
      keep.setAttribute('aria-label', t.keep ? 'Will not reset tonight. Tap to undo' : 'Don’t reset this tonight');
      keep.addEventListener('click', () => toggleKeep(t.id));
      li.append(keep);
    }
    const del = el('button', 'icon-btn', '✕');
    del.type = 'button';
    del.setAttribute('aria-label', 'Delete ' + t.text);
    del.addEventListener('click', () => removeTask(t.id));
    li.append(del);
    return li;
  }

  function renderToday() {
    const daily = state.tasks.filter((t) => t.type === 'daily');
    const once = state.tasks.filter((t) => t.type === 'once');
    const order = (a, b) => Number(a.done) - Number(b.done);
    $('dailyList').replaceChildren(...[...daily].sort(order).map(renderTask));
    $('onceList').replaceChildren(...[...once].sort(order).map(renderTask));
    $('dailyEmpty').hidden = daily.length > 0;
    $('onceEmpty').hidden = once.length > 0;
    $('today').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    const tk = dayKey();
    moodRow($('todayMoods'), (peekDay(tk) || {}).mood, (m) => { getDay(tk).mood = m; moodXp(tk, m); save(); renderToday(); if (m) toast(`${moodOf(m).e} logged for today`); });
    $('bdayBanner').hidden = !isBirthday(tk);
    renderMascot();
    renderLive();
    if (typeof renderNotifAsk === 'function') renderNotifAsk();
    try { renderMoveCard(); } catch (e) { /* not ready yet during start-up */ }
  }

  // Live tracker line at the top of Today: progress, next task and time until reset.
  function renderLive() {
    const total = state.tasks.length, done = state.tasks.filter((t) => t.done).length;
    const next = state.tasks.find((t) => !t.done && t.type === 'daily') || state.tasks.find((t) => !t.done);
    const now = new Date();
    const mins = Math.max(0, Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 60000));
    const left = `${Math.floor(mins / 60)}h ${mins % 60}m`;
    let text;
    if (!booted) text = '';
    else if (!total) text = 'Live: add a task and your progress shows up here';
    else if (done === total) text = `Live: all ${total} done today 🎉 · resets in ${left}`;
    else text = `Live: ${done}/${total} done · next: ${next.text} · ${left} left today`;
    $('liveText').textContent = text;
    $('liveStrip').classList.toggle('all-done', total > 0 && done === total);
    $('liveStrip').hidden = !text;
  }

  function renderMascot(forceNew) {
    const m = MASCOTS[state.mascot] || MASCOTS.sprout;
    const lines = usePhoto() ? SELF : m;
    const total = state.tasks.length;
    const done = state.tasks.filter((t) => t.done).length;
    const left = total - done;
    const prog = total === 0 ? 'empty' : done === 0 ? 'start' : left === 0 ? 'done' : 'some';
    const wilted = !!state.wilted && prog !== 'done';
    const { lvl, into, need } = levelInfo(state.pet.xp);
    const st = stageInfo(lvl);
    const happy = state.pet.happy;
    const mood = buddyMood();
    const face = $('mascotFace');
    if (usePhoto()) { if (faceMotion) { faceMotion.destroy(); faceMotion = null; face.classList.remove('mm'); } drawAvatar(face); }
    else {
      if (!faceMotion || !faceMotion.alive()) faceMotion = Motion.create(face);
      // Only redraw when the look really changes, so the calm idle isn't restarted on every update.
      faceMotion.setArt(mascotSvg(state.mascot, mood), `${state.mascot}|${st.i}|${st.stars}|${mood}`);
      faceMotion.setLoop(mood === 'done' ? 'party' : mood === 'sleepy' ? 'sleep' : (mood === 'sad' || mood === 'droopy') ? 'sad' : 'idle');
    }
    face.classList.toggle('photo', usePhoto());
    $('mascotBadge').textContent = '';
    $('mascotZzz').hidden = !(usePhoto() && mood === 'sleepy');
    const box = $('mascot');
    box.classList.toggle('glow', mood === 'done'); // soft glow ring when everything is done
    box.classList.toggle('legend', st.i === 8);
    const who = usePhoto() ? (state.profile.name || 'You') : m.name;
    const gen = state.pet.generation || 1;
    $('mascotName').textContent = `${who}${gen > 1 ? ` · Gen ${gen}` : ''} · Lv ${lvl} ${st.label}`;
    const hearts = Math.ceil(happy / 20);
    $('petHearts').textContent = '❤️'.repeat(hearts) + '🤍'.repeat(5 - hearts);
    $('petHearts').setAttribute('aria-label', `Happiness ${happy} out of 100`);
    $('petXp').textContent = `${fmtXp(into)}/${fmtXp(need)} XP`;
    $('xpFill').style.width = `${(into / need) * 100}%`;
    const lineKey = prog + (wilted ? '-wilt' : '');
    if (forceNew || lineKey !== lastMood || !lastLine) {
      lastLine = pick(wilted && lines.wilt && prog !== 'empty' ? lines.wilt : lines[prog]);
      if (prog === 'done' && lastMood && !lastMood.startsWith('done')) { happyHop(); confetti(['🎉', '⭐']); }
    }
    lastMood = lineKey;
    const sadLine = happy < 30 && prog !== 'done' && prog !== 'empty' ? ' (feeling a bit low… a task would cheer me up)' : '';
    $('mascotLine').textContent = lastLine.replace('{left}', left) + sadLine;
    $('barFill').style.width = total ? `${(done / total) * 100}%` : '0';
    drawAvatar($('logoAv'), mood === 'sleepy' ? 'sleepy' : 'happy');
    renderLeague();
    scheduleNotify();
  }

  // The Today mascot's moves (style F): a small springy hop when tapped, a happy hop for a ticked task.
  let faceMotion = null;
  const tapHop = () => { if (faceMotion && !usePhoto()) faceMotion.play('tap'); };
  const happyHop = () => { if (faceMotion && !usePhoto()) faceMotion.play('yay'); };

  function updateCountdown() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const mins = Math.max(0, Math.ceil((midnight - now) / 60000));
    const h = Math.floor(mins / 60), mm = mins % 60;
    $('countdown').textContent = `Daily tasks reset in ${h ? h + 'h ' : ''}${mm}m`;
    if (booted) renderLive();
  }

  const findTask = (id) => state.tasks.find((t) => t.id === id);
  function toggleTask(id) {
    const t = findTask(id); if (!t) return;
    const today = dayKey();
    t.done = !t.done;
    // XP, happiness and the done-count for the monthly magazine. Unticking takes them back.
    const X = P.CONFIG.xp;
    if (t.done && t.xpOn !== today) {
      t.xpOn = today; state.pet.happy = clamp(state.pet.happy + 8); markActive(); addXp(X.task);
      state.doneLog[today] = (state.doneLog[today] || 0) + 1;
    } else if (!t.done && t.xpOn === today) {
      t.xpOn = ''; state.pet.happy = clamp(state.pet.happy - 8); addXp(-X.task);
      state.doneLog[today] = Math.max(0, (state.doneLog[today] || 1) - 1);
    }
    const allDone = state.tasks.length > 0 && state.tasks.every((x) => x.done);
    if (allDone && state.pet.bonusDay !== today) { state.pet.bonusDay = today; addXp(X.allDone); toast(`🎉 All done! +${X.allDone} XP bonus`); }
    else if (!allDone && state.pet.bonusDay === today && !t.done) { state.pet.bonusDay = ''; addXp(-X.allDone); }
    save(); renderToday();
    if (t.done && !allDone) happyHop();
  }
  function toggleKeep(id) {
    const t = findTask(id); if (!t) return;
    t.keep = !t.keep; save(); renderToday();
    if (t.keep) toast(`“${t.text}” won’t reset tonight.`);
  }
  function removeTask(id) {
    const i = state.tasks.findIndex((t) => t.id === id); if (i < 0) return;
    const [t] = state.tasks.splice(i, 1);
    save(); renderToday();
    toast(`Deleted “${t.text}”`, () => { state.tasks.splice(i, 0, t); save(); renderToday(); });
  }

  $('addForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('taskInput');
    const text = input.value.trim();
    if (!text) return;
    const type = document.querySelector('input[name="kind"]:checked').value;
    state.tasks.push({ id: uid(), text, type, done: false, keep: false, streak: 0 });
    input.value = '';
    save(); renderToday(); input.focus();
  });

  $('mascot').addEventListener('click', () => {
    const m = MASCOTS[state.mascot] || MASCOTS.sprout;
    tapHop();
    $('mascotLine').textContent = pick(usePhoto() ? SELF.tap : m.tap);
    setTimeout(() => renderMascot(true), 2200);
  });

  $('writeTodayBtn').addEventListener('click', () => openPage(dayKey()));

  // ---------- Live progress notification (from Little Tasks) ----------
  // Shown by the phone itself. The page leaves a small snapshot for the offline helper (sw.js).
  // With the lock on, task names are never put in the snapshot.
  const NOTE_CACHE = 'pathway-settings';
  // One-time move: the app used to be called Lore, and this small store was saved under 'lore-settings'.
  // Copy anything still there (chosen mascot, notification snapshot, pending ticks) to the new name, then remove the old one.
  // The offline helper (sw.js) does the same move; whichever runs first does it, the other finds nothing to move.
  const OLD_NOTE_CACHE = 'lore-settings';
  (async () => {
    try {
      if (!('caches' in window) || !(await caches.has(OLD_NOTE_CACHE))) return;
      const from = await caches.open(OLD_NOTE_CACHE), to = await caches.open(NOTE_CACHE);
      for (const req of await from.keys()) { if (!(await to.match(req))) { const r = await from.match(req); if (r) await to.put(req, r); } }
      await caches.delete(OLD_NOTE_CACHE);
    } catch (e) { /* not important enough to stop the app */ }
  })();
  const canNotify = () => 'Notification' in window && 'serviceWorker' in navigator && 'caches' in window;
  let notifyTimer = null;
  function scheduleNotify() { clearTimeout(notifyTimer); notifyTimer = setTimeout(updateNotification, 400); }
  // The notification icon: the mascot at its current stage and mood, drawn to a small PNG (cached).
  let iconCache = { key: '', url: '' };
  function mascotPng(mood) {
    const st = curStage();
    const key = `${state.mascot}-${st.i}-${st.stars}-${mood}`;
    if (iconCache.key === key) return Promise.resolve(iconCache.url);
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = c.height = 192;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#fbf6ec'; ctx.beginPath(); ctx.arc(96, 96, 96, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(img, 6, 6, 180, 180);
          iconCache = { key, url: c.toDataURL('image/png') };
          res(iconCache.url);
        } catch (e) { res(''); }
      };
      img.onerror = () => res('');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Art.svg(state.mascot, st.i, { mood, stars: st.stars }));
    });
  }
  async function updateNotification() {
    if (!canNotify() || !booted) return;
    try {
      const m = MASCOTS[state.mascot] || MASCOTS.sprout;
      const lvl = levelInfo(state.pet.xp).lvl, st = stageInfo(lvl);
      const hearts = Math.ceil(state.pet.happy / 20);
      const names = !!state.notifyNames;
      const L = P.leagueInfo(state.pet.totalXp || 0);
      const streak = currentStreak();
      const enabled = !!state.notify && Notification.permission === 'granted';
      const snap = {
        enabled, hourly: !!(state.hourly && state.hourly.on), names, date: dayKey(),
        mascotId: state.mascot, name: usePhoto() ? (state.profile.name || 'You') : m.name, lvl, stage: st.label,
        label: `${usePhoto() ? (state.profile.name || 'You') : m.name} · Lv ${lvl} ${st.label}`,
        hearts: '❤️'.repeat(hearts) + '🤍'.repeat(5 - hearts),
        league: L.next ? `${L.league.e} ${L.league.name}, ${fmtXp(L.toNext)} XP to ${L.next.name}` : `${L.league.e} ${L.league.name}`,
        streak: streak >= 2 ? `🔥 ${streak}-day streak` : '',
        icon: usePhoto() ? '' : await mascotPng(buddyMood() === 'sleepy' ? 'sleepy' : 'happy'),
        tasks: state.tasks.map((t) => ({ id: t.id, text: names ? t.text : '', type: t.type, done: !!t.done }))
      };
      await (await caches.open(NOTE_CACHE)).put('snapshot', new Response(JSON.stringify(snap)));
      const reg = await navigator.serviceWorker.ready;
      if (snap.enabled) { if (reg.active) reg.active.postMessage({ type: 'notify' }); }
      else if (snap.hourly) { /* hourly only: leave the last check-in where it is */ }
      else (await reg.getNotifications({ tag: 'progress' })).forEach((n) => n.close());
    } catch (e) { /* notifications are optional */ }
  }
  // Friendly "want me in your notification bar?" card, shown once after setup (and after installing on iPhone).
  function renderNotifAsk() {
    const box = $('notifAsk');
    const show = booted && prefs().onboarded && canNotify() && Notification.permission !== 'denied' && !(state.notify && Notification.permission === 'granted') && !state.askedNotify
      && !(isIOSDevice && !isStandalone());
    box.hidden = !show;
    if (!show) return;
    $('naTitle').textContent = `Want ${buddyName()} in your notification bar?`;
    $('naArt').innerHTML = usePhoto() ? '🔔' : mascotSvg(state.mascot, 'happy');
  }
  async function turnOnLive() {
    const perm = await Notification.requestPermission();
    state.notify = perm === 'granted';
    state.askedNotify = true;
    save(); renderNotifUI(); renderNotifAsk(); updateNotification();
    if (state.notify) {
      toast(`🔔 ${buddyName()} is in your notification bar now`);
      try { const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) await reg.periodicSync.register('refresh-progress', { minInterval: 6 * 3600 * 1000 }); } catch (e) { /* optional */ }
    } else toast('No problem. You can turn it on later in Settings → Notifications.');
  }
  $('naAllow').addEventListener('click', turnOnLive);
  $('naLater').addEventListener('click', () => { state.askedNotify = true; save(); renderNotifAsk(); });
  async function applyFromNotification() {
    if (!canNotify() || !booted) return;
    try {
      const c = await caches.open(NOTE_CACHE);
      const r = await c.match('pending');
      if (r) {
        const list = await r.json();
        await c.delete('pending');
        const today = dayKey();
        list.forEach((p) => { const t = findTask(p.id); if (t && !t.done && p.date === today) toggleTask(p.id); });
      }
      if (await c.match('notif-off')) { await c.delete('notif-off'); state.notify = false; state.hourly.on = false; save(); renderNotifUI(); renderHourlyUI(); }
    } catch (e) { /* ignore */ }
  }
  function renderNotifUI() {
    const btn = $('notifBtn'), st = $('notifStatus');
    $('notifNames').checked = !!state.notifyNames;
    const platform = isIOSDevice
      ? 'iPhone: works only when Pathway is added to your Home Screen (iOS 16.4+). It shows as a normal notification. Web apps can’t use the lock-screen Live Activity or Dynamic Island.'
      : 'Android: stays in your notification bar while Pathway is installed or open in Chrome, and updates as you go. You can still swipe it away.';
    if (!canNotify()) { btn.disabled = true; st.textContent = (isIOSDevice ? 'Add Pathway to your Home Screen first (Settings → Install the app). ' : 'This browser can’t show notifications. ') + platform; return; }
    const on = state.notify && Notification.permission === 'granted';
    btn.disabled = false;
    btn.textContent = on ? '🔕 Turn off' : '🔔 Turn on';
    st.textContent = (Notification.permission === 'denied' ? 'Notifications are blocked for this app. Allow them in your phone’s settings. '
      : on ? 'On. ' : 'Off. ') + platform;
  }
  $('notifBtn').addEventListener('click', async () => {
    if (!canNotify()) return;
    if (state.notify && Notification.permission === 'granted') { state.notify = false; save(); renderNotifUI(); updateNotification(); return; }
    turnOnLive();
  });
  $('notifNames').addEventListener('change', (e) => { state.notifyNames = e.target.checked; save(); updateNotification(); });

  // ---------- Hourly notification ----------
  // Phones only let a web app pop a notification while it's closed if a server "wakes" it (a push).
  // Our push server (push-server/) sends an empty push once an hour between the hours you choose.
  // It only knows your phone's push address, your time zone and those hours. Never your tasks.
  const CFG = window.PATHWAY_CONFIG || {};
  const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const hasPushServer = () => !!(CFG.pushServer && CFG.vapidPublicKey);
  const canPush = () => 'PushManager' in window && 'serviceWorker' in navigator && 'Notification' in window;
  const b64ToBytes = (b) => { const p = '='.repeat((4 - (b.length % 4)) % 4); return Uint8Array.from(atob((b + p).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); };
  const hourLabel = (h) => new Date(2000, 0, 1, h).toLocaleTimeString([], { hour: 'numeric' });
  (() => {
    const opts = () => Array.from({ length: 24 }, (_, h) => { const o = el('option', '', hourLabel(h)); o.value = String(h); return o; });
    $('hourlyFrom').replaceChildren(...opts()); $('hourlyTo').replaceChildren(...opts());
  })();
  function renderHourlyUI() {
    const h = state.hourly;
    $('hourlyFrom').value = String(h.from); $('hourlyTo').value = String(h.to);
    $('hourlyBtn').textContent = h.on ? '🔕 Turn off hourly' : '⏰ Turn on hourly';
    let msg;
    if (!canPush()) msg = isIOSDevice ? 'On iPhone, first add Pathway to your Home Screen (Settings → Install the app), then open it from there.' : 'This browser can’t do this. Try Chrome.';
    else if (Notification.permission === 'denied') msg = 'Notifications are blocked for this app. Allow them in your phone’s settings.';
    else if (!h.on) msg = 'Off.';
    else if (hasPushServer()) msg = `On: every hour from ${hourLabel(h.from)} until ${hourLabel(h.to)}, even when the app is closed.`;
    else msg = 'On, but the hourly server isn’t set up yet, so your phone decides when to show it (often only a few times a day). See push-server/README.md to make it exactly hourly.';
    $('hourlyStatus').textContent = msg;
  }
  async function pushSubscribe() {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(CFG.vapidPublicKey) });
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const r = await fetch(CFG.pushServer.replace(/\/$/, '') + '/subscribe', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), tz, from: state.hourly.from, to: state.hourly.to })
    });
    if (!r.ok) throw new Error('server');
  }
  async function pushUnsubscribe() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (!sub) return;
      if (hasPushServer()) await fetch(CFG.pushServer.replace(/\/$/, '') + '/unsubscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
      await sub.unsubscribe();
    } catch (e) { /* ignore */ }
  }
  async function hourlyOn() {
    if (!canPush()) { renderHourlyUI(); return; }
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { renderHourlyUI(); return; }
    state.hourly.on = true; save();
    try {
      if (hasPushServer()) await pushSubscribe();
      else {
        // No server yet: ask the phone to wake us about hourly. The phone decides (only works for installed apps on Android).
        try { const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) await reg.periodicSync.register('hourly-progress', { minInterval: 3600 * 1000 }); } catch (e) { /* phone said no */ }
      }
      toast('⏰ Hourly notifications are on');
    } catch (e) { toast('Couldn’t reach the hourly server. Check your internet and try again.'); state.hourly.on = false; save(); }
    updateNotification(); renderHourlyUI();
  }
  async function hourlyOff() {
    state.hourly.on = false; save();
    await pushUnsubscribe();
    try { const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) await reg.periodicSync.unregister('hourly-progress'); } catch (e) { /* ignore */ }
    updateNotification(); renderHourlyUI();
  }
  $('hourlyBtn').addEventListener('click', () => (state.hourly.on ? hourlyOff() : hourlyOn()));
  const hoursChanged = () => {
    state.hourly.from = +$('hourlyFrom').value; state.hourly.to = +$('hourlyTo').value; save(); renderHourlyUI();
    if (state.hourly.on && hasPushServer()) pushSubscribe().catch(() => toast('Couldn’t update the hours. Try again with internet.'));
  };
  $('hourlyFrom').addEventListener('change', hoursChanged);
  $('hourlyTo').addEventListener('change', hoursChanged);

  // Tells the offline helper which mascot to use for the home screen icon.
  function syncIcon() {
    // Browser tab icon, iPhone home-screen icon and the install manifest follow the chosen mascot
    // (the default Pathway icon until a mascot has been picked during setup).
    const picked = prefs().onboarded ? state.mascot : '';
    $('faviconLink').href = picked ? `m-${picked}-192.png` : 'pathway-192.png';
    $('appleIconLink').href = picked ? `m-${picked}-180.png` : 'pathway-180.png';
    $('manifestLink').href = `manifest.json?m=${picked || 'pathway'}`;
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.ready.then((reg) => { if (reg.active) reg.active.postMessage({ type: 'mascot', id: state.mascot }); }).catch(() => {});
  }

  // ================= JOURNAL CALENDAR =================
  let viewMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
  const monthName = (d) => d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  function shiftMonth(n) { viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + n, 1); }
  $('prevMonth').addEventListener('click', () => { shiftMonth(-1); renderCalendar(); });
  $('nextMonth').addEventListener('click', () => { shiftMonth(1); renderCalendar(); });
  $('vPrevMonth').addEventListener('click', () => { shiftMonth(-1); renderVibes(); });
  $('vNextMonth').addEventListener('click', () => { shiftMonth(1); renderVibes(); });

  // Builds the list of cells for the month: blanks first so the 1st lands on the right weekday (Mon start).
  function monthCells() {
    const y = viewMonth.getFullYear(), m = viewMonth.getMonth();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7;
    const count = new Date(y, m + 1, 0).getDate();
    const cells = Array(lead).fill(null);
    for (let d = 1; d <= count; d++) cells.push(dayKey(new Date(y, m, d)));
    return cells;
  }

  function renderCalendar() {
    const theme = MONTHS[viewMonth.getMonth()];
    $('monthCard').style.setProperty('--mh', theme.h);
    $('monthTitle').textContent = monthName(viewMonth);
    $('monthQuote').textContent = `“${theme.q}”`;
    const spots = [[4, 8], [86, 10], [10, 70], [80, 64], [50, 4]];
    $('monthDecor').replaceChildren(...spots.map(([x, y], i) => {
      const s = el('span', '', theme.d[i % theme.d.length]);
      s.style.left = x + '%'; s.style.top = y + '%'; s.style.animationDelay = `${i * 0.7}s`;
      return s;
    }));

    const today = dayKey();
    $('calGrid').replaceChildren(...monthCells().map((k, i) => {
      if (!k) return el('span', 'day blank');
      const d = peekDay(k);
      const b = el('button', 'day');
      b.type = 'button';
      b.style.animationDelay = `${i * 12}ms`;
      b.append(el('span', '', String(Number(k.slice(8)))));
      const mood = d && moodOf(d.mood);
      if (mood) { b.append(el('span', 'em', mood.e)); b.style.setProperty('--mc', mood.c); }
      if (dayHasStuff(d)) b.classList.add('filled');
      if (d && (d.text.trim() || d.media.length)) {
        const dots = (d.text.trim() ? '✎' : '') + (d.media.some((x) => x.kind === 'photo') ? '▣' : '') + (d.media.some((x) => x.kind === 'video') ? '▶' : '');
        b.append(el('span', 'dots', dots));
      }
      if (k === today) b.classList.add('today');
      if (k > today) b.classList.add('future');
      if (isBirthday(k)) b.classList.add('bday');
      b.setAttribute('aria-label', parseKey(k).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + (mood ? `, ${mood.label}` : ''));
      b.addEventListener('click', () => openPage(k));
      return b;
    }));
  }

  // ================= DAY PAGE =================
  let pageKey = dayKey();

  function openPage(k) {
    pageKey = k;
    $('tray').hidden = true;
    $('stickerBtn').setAttribute('aria-pressed', 'false');
    renderPage();
    openSheet($('pageSheet'));
    if (isBirthday(k) && k === dayKey() && state.bdayPopped !== k) {
      state.bdayPopped = k; save();
      setTimeout(() => confetti(['🎂', '🎈', '🎁']), 350);
    }
  }

  function flipTo(n) {
    pageKey = addDays(pageKey, n);
    const p = $('paper');
    p.classList.remove('flip-next', 'flip-prev'); void p.offsetWidth;
    p.classList.add(n > 0 ? 'flip-next' : 'flip-prev');
    setTimeout(renderPage, 200);
  }

  function renderPage() {
    const d = peekDay(pageKey) || { text: '', mood: '', stickers: [], media: [] };
    const date = parseKey(pageKey);
    $('pageDate').textContent = date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
    $('bdayNote').hidden = !isBirthday(pageKey);
    const ta = $('pageText');
    ta.value = d.text;
    growText();
    moodRow($('pageMoods'), d.mood, (m) => { getDay(pageKey).mood = m; moodXp(pageKey, m); save(); renderPage(); refreshBehind(); });
    renderPrompt();
    renderMedia(d);
    renderStickers();
  }

  // ----- Prompts -----
  let promptShift = 0;
  const promptFor = (k) => {
    let x = 0; for (const c of k) x = (x * 31 + c.charCodeAt(0)) >>> 0;
    return PROMPTS[(x + promptShift) % PROMPTS.length];
  };
  function renderPrompt() { $('promptText').textContent = promptFor(pageKey); }
  $('promptShuffle').addEventListener('click', () => { promptShift = (promptShift + 1 + Math.floor(Math.random() * 7)) % PROMPTS.length; renderPrompt(); });
  $('promptUse').addEventListener('click', () => {
    const ta = $('pageText');
    const q = promptFor(pageKey);
    ta.value = ta.value.trim() ? `${ta.value.replace(/\s+$/, '')}\n\n${q}\n` : `${q}\n`;
    getDay(pageKey).text = ta.value; journalXp(pageKey); save(); growText();
    ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    refreshBehind();
  });

  function refreshBehind() { renderToday(); if (currentSub === 'journal') renderCalendar(); if (currentSub === 'vibes') renderVibes(); }

  function growText() { const ta = $('pageText'); ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, innerHeight * 0.5) + 'px'; }
  let textTimer = null;
  $('pageText').addEventListener('input', () => {
    growText();
    clearTimeout(textTimer);
    textTimer = setTimeout(() => { getDay(pageKey).text = $('pageText').value; journalXp(pageKey); save(); }, 300);
  });
  function flushText() { clearTimeout(textTimer); const v = $('pageText').value; if (v !== (peekDay(pageKey) || { text: '' }).text) { getDay(pageKey).text = v; journalXp(pageKey); save(); } }

  $('pageClose').addEventListener('click', () => { flushText(); closeSheet(); });
  $('pageSheet').addEventListener('closed', () => { flushText(); selectSticker(null); refreshBehind(); });
  $('pagePrev').addEventListener('click', () => { flushText(); selectSticker(null); flipTo(-1); });
  $('pageNext').addEventListener('click', () => { flushText(); selectSticker(null); flipTo(1); });

  // ----- Photos & videos on the page -----
  async function renderMedia(d) {
    const box = $('pageMedia');
    const key = pageKey;
    const items = await Promise.all(d.media.map(async (m) => {
      const fig = el('figure');
      const u = await media.url(m.id);
      if (!u) return null;
      if (m.kind === 'photo') { const img = el('img'); img.src = u; img.alt = 'Photo'; fig.append(img); }
      else { const v = el('video'); v.src = u; v.controls = true; v.playsInline = true; v.preload = 'metadata'; fig.append(v); }
      fig.prepend(el('span', 'tape'));
      const rm = el('button', 'rm', '✕');
      rm.type = 'button';
      rm.setAttribute('aria-label', 'Remove ' + m.kind);
      rm.addEventListener('click', () => removeMedia(m.id));
      fig.append(rm);
      return fig;
    }));
    if (key === pageKey) box.replaceChildren(...items.filter(Boolean));
  }

  function removeMedia(id) {
    if (!confirm('Remove this from the page?')) return;
    const d = getDay(pageKey);
    d.media = d.media.filter((m) => m.id !== id);
    save(); media.del(id).catch(() => {});
    renderPage(); refreshBehind();
  }

  onPhoto(['photoCam', 'photoInput'], async (blob) => {
    flushText();
    const id = 'p_' + uid();
    await media.put(id, blob);
    getDay(pageKey).media.push({ id, kind: 'photo' });
    save(); renderPage(); refreshBehind();
    toast('📷 Photo stuck on the page');
  });

  $('popBtn').addEventListener('click', () => confetti(['🎉', '✨', '💖']));

  // ----- Stickers -----
  let selected = null; // sticker id

  function stickerNode(s) {
    let node;
    if (s.k === 'e') node = el('div', 'stk', s.v);
    else if (s.k === 'w') { node = el('div', 'stk word', s.v); node.style.setProperty('--wc', s.c || '#ff5c8a'); }
    else {
      node = el('div', 'stk');
      const img = el('img'); img.alt = 'sticker';
      media.url(s.v).then((u) => { img.src = u; });
      node.append(img);
    }
    node.dataset.id = s.id;
    place(node, s);
    return node;
  }
  function place(node, s) {
    node.style.left = s.x + '%';
    node.style.top = s.y + 'px';
    node.style.transform = `translate(-50%, -50%) rotate(${s.r}deg) scale(${s.s})`;
  }

  function renderStickers() {
    const layer = $('stickerLayer');
    const d = peekDay(pageKey);
    layer.replaceChildren(...(d ? d.stickers : []).map(stickerNode));
    if (selected) selectSticker(selected);
  }

  function addSticker(def) {
    const d = getDay(pageKey);
    const scroller = document.querySelector('.book-scroll');
    const s = { id: uid(), ...def, x: 30 + Math.random() * 40, y: scroller.scrollTop + 120 + Math.random() * 120, r: Math.round((Math.random() - 0.5) * 24), s: 1 };
    d.stickers.push(s);
    save();
    const node = stickerNode(s);
    node.classList.add('new');
    $('stickerLayer').append(node);
    refreshBehind();
  }

  function selectSticker(id) {
    selected = id;
    document.querySelectorAll('.stk').forEach((n) => n.classList.toggle('sel', n.dataset.id === id));
    document.querySelectorAll('.stk-ctrl').forEach((n) => n.remove());
    if (!id) return;
    const d = peekDay(pageKey);
    const s = d && d.stickers.find((x) => x.id === id);
    if (!s) { selected = null; return; }
    const ctrl = el('div', 'stk-ctrl');
    const btn = (label, aria, fn) => { const b = el('button', '', label); b.type = 'button'; b.setAttribute('aria-label', aria); b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); ctrl.append(b); };
    const update = () => { save(); const n = document.querySelector(`.stk[data-id="${id}"]`); if (n) place(n, s); position(); };
    const position = () => { const n = document.querySelector(`.stk[data-id="${id}"]`); if (!n) return; ctrl.style.left = s.x + '%'; ctrl.style.top = (s.y - n.offsetHeight * s.s / 2 - 10) + 'px'; };
    btn('−', 'Smaller', () => { s.s = Math.max(0.4, +(s.s - 0.2).toFixed(2)); update(); });
    btn('+', 'Bigger', () => { s.s = Math.min(3, +(s.s + 0.2).toFixed(2)); update(); });
    btn('↻', 'Rotate', () => { s.r = (s.r + 15) % 360; update(); });
    btn('🗑', 'Remove sticker', () => { d.stickers = d.stickers.filter((x) => x.id !== id); save(); selectSticker(null); renderStickers(); refreshBehind(); });
    $('stickerLayer').append(ctrl);
    position();
  }

  // Drag stickers around the page.
  (() => {
    const layer = $('stickerLayer');
    let drag = null;
    layer.addEventListener('pointerdown', (e) => {
      const node = e.target.closest('.stk');
      if (!node) return;
      e.preventDefault();
      const d = peekDay(pageKey);
      const s = d.stickers.find((x) => x.id === node.dataset.id);
      if (!s) return;
      node.setPointerCapture(e.pointerId);
      drag = { node, s, sx: e.clientX, sy: e.clientY, ox: s.x, oy: s.y, moved: false };
    });
    layer.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      if (!drag.moved) { drag.moved = true; selectSticker(null); }
      const w = $('paper').clientWidth, h = $('paper').clientHeight;
      drag.s.x = Math.min(98, Math.max(2, drag.ox + (dx / w) * 100));
      drag.s.y = Math.min(h - 10, Math.max(10, drag.oy + dy));
      place(drag.node, drag.s);
    });
    const end = () => {
      if (!drag) return;
      if (drag.moved) save(); else selectSticker(selected === drag.s.id ? null : drag.s.id);
      drag = null;
    };
    layer.addEventListener('pointerup', end);
    layer.addEventListener('pointercancel', end);
    $('paper').addEventListener('click', (e) => { if (!e.target.closest('.stk, .stk-ctrl')) selectSticker(null); });
  })();

  async function renderTray() {
    const grid = $('trayGrid');
    const parts = [];
    const button = (cls, content, def, aria) => {
      const b = el('button', cls);
      b.type = 'button';
      if (typeof content === 'string') b.textContent = content; else b.append(content);
      if (def.c) b.style.setProperty('--wc', def.c);
      b.setAttribute('aria-label', aria);
      b.addEventListener('click', () => addSticker(def));
      return b;
    };
    STICKER_PACKS.forEach(([name, list]) => {
      parts.push(el('p', 'tray-sub', name));
      list.forEach((e) => parts.push(button('', e, { k: 'e', v: e }, 'Sticker ' + e)));
    });
    parts.push(el('p', 'tray-sub', 'words'));
    WORD_STICKERS.forEach((w) => parts.push(button('w', w.t, { k: 'w', v: w.t, c: w.c }, 'Sticker ' + w.t)));
    parts.push(el('p', 'tray-sub', 'your stickers'));
    for (const id of state.customStickers) {
      const img = el('img'); img.alt = '';
      img.src = await media.url(id);
      const b = button('', img, { k: 'img', v: id }, 'Your sticker');
      let pressTimer;
      b.addEventListener('pointerdown', () => { pressTimer = setTimeout(() => deleteCustomSticker(id), 700); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => clearTimeout(pressTimer)));
      parts.push(b);
    }
    const up = el('label', 'up', '+ upload');
    const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
    inp.addEventListener('change', uploadSticker);
    up.append(inp);
    parts.push(up);
    grid.replaceChildren(...parts);
  }

  async function uploadSticker(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const blob = await shrinkImage(file, 320, 'image/png');
      const id = 's_' + uid();
      await media.put(id, blob);
      state.customStickers.push(id);
      save();
      await renderTray();
      addSticker({ k: 'img', v: id });
      toast('Sticker added to your collection ✨ (hold it in the tray to delete)');
    } catch (err) { toast(photoErrorText(err)); }
  }

  function deleteCustomSticker(id) {
    if (!confirm('Delete this sticker from your collection? It stays on pages you already used it on.')) return;
    state.customStickers = state.customStickers.filter((x) => x !== id);
    save(); renderTray();
  }

  $('stickerBtn').addEventListener('click', () => {
    const open = $('tray').hidden;
    $('tray').hidden = !open;
    $('stickerBtn').setAttribute('aria-pressed', String(open));
    if (open) renderTray();
  });

  // ================= VIDEO DIARY =================
  const FILTERS = [
    { id: 'none', label: 'no filter' },
    { id: 'bow', label: '🎀 bow' },
    { id: 'crown', label: '👑 crown' },
    { id: 'shades', label: '🕶️ shades' },
    { id: 'hearts', label: '💕 hearts' },
    { id: 'sparkle', label: '✨ sparkle' },
    { id: 'bunny', label: '🐰 ears' }
  ];
  const CHEERS = ['LET’S GOOO', 'SLAYYY', 'W MOMENT', 'ICONIC', 'PROUD OF ME', 'BIG WIN'];

  const rec = {
    stream: null, video: document.createElement('video'), facing: 'user', filter: 'none',
    recorder: null, chunks: [], startedAt: 0, raf: 0, timer: 0, particles: [], cheer: null, floaters: []
  };
  rec.video.playsInline = true; rec.video.muted = true;

  function pickMime() {
    if (!window.MediaRecorder) return null;
    const list = ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    return list.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  }

  function renderFilters() {
    $('filters').replaceChildren(...FILTERS.map((f) => {
      const b = el('button', '', f.label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(rec.filter === f.id));
      b.addEventListener('click', () => { rec.filter = f.id; renderFilters(); $('faceGuide').hidden = f.id === 'none' || !!rec.recorder; });
      return b;
    }));
  }

  async function startCamera() {
    stopCamera();
    $('recMsg').hidden = false;
    $('recMsg').textContent = 'Starting camera…';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('recMsg').textContent = 'This browser can’t use the camera. Try Chrome on Android or Safari on iPhone.';
      return;
    }
    try {
      // Ask for the camera's normal wide picture (not a cropped portrait size), so it isn't zoomed in.
      rec.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: rec.facing, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: true
      });
    } catch (err) {
      $('recMsg').textContent = 'Camera blocked. Allow camera and microphone for this site in your browser settings.';
      return;
    }
    // Zoom all the way out if the phone lets us.
    try {
      const track = rec.stream.getVideoTracks()[0];
      const caps = track.getCapabilities ? track.getCapabilities() : {};
      if (caps.zoom) await track.applyConstraints({ advanced: [{ zoom: caps.zoom.min }] });
    } catch (e) { /* not supported */ }
    rec.video.srcObject = rec.stream;
    await rec.video.play().catch(() => {});
    $('recMsg').hidden = true;
    const cv = $('recCanvas');
    const fit = () => { cv.width = rec.video.videoWidth || 720; cv.height = rec.video.videoHeight || 1280; };
    fit();
    rec.video.onloadedmetadata = fit;
    cancelAnimationFrame(rec.raf);
    drawLoop();
  }

  function stopCamera() {
    cancelAnimationFrame(rec.raf);
    if (rec.stream) rec.stream.getTracks().forEach((t) => t.stop());
    rec.stream = null;
  }

  // Draws the camera picture, the filter and the confetti onto one canvas, which is what gets recorded.
  function drawLoop() {
    const cv = $('recCanvas');
    const ctx = cv.getContext('2d');
    // Keep the canvas the same shape as the camera picture (no stretching or cropping).
    if (rec.video.videoWidth && (cv.width !== rec.video.videoWidth || cv.height !== rec.video.videoHeight) && !rec.recorder) {
      cv.width = rec.video.videoWidth; cv.height = rec.video.videoHeight;
    }
    const w = cv.width, h = cv.height, u = Math.min(w, h);
    ctx.save();
    if (rec.facing === 'user') { ctx.translate(w, 0); ctx.scale(-1, 1); }
    if (rec.video.readyState >= 2) ctx.drawImage(rec.video, 0, 0, w, h);
    ctx.restore();

    const t = performance.now() / 1000;
    const emoji = (ch, x, y, size, rot = 0) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.font = `${size}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ch, 0, 0); ctx.restore();
    };
    // Filters sit where a face usually is (the dashed guide shows where to put your face).
    const cx = w / 2, faceTop = h * 0.42 - u * 0.37, eyes = h * 0.38;
    const bob = Math.sin(t * 2) * u * 0.008;
    if (rec.filter === 'bow') emoji('🎀', cx + u * 0.12, faceTop + u * 0.04 + bob, u * 0.24, 0.25);
    if (rec.filter === 'crown') emoji('👑', cx, faceTop + bob, u * 0.3);
    if (rec.filter === 'shades') emoji('🕶️', cx, eyes, u * 0.42);
    if (rec.filter === 'bunny') { emoji('🐰', cx, faceTop - u * 0.02 + bob, u * 0.28); }
    if (rec.filter === 'hearts' || rec.filter === 'sparkle') {
      const ch = rec.filter === 'hearts' ? ['💕', '💖', '💗'] : ['✨', '⭐', '💫'];
      if (rec.floaters.length < 14 && Math.random() < 0.15) rec.floaters.push({ x: Math.random() * w, y: h + 20, v: 1.5 + Math.random() * 2.5, s: u * (0.05 + Math.random() * 0.06), ch: pick(ch), ph: Math.random() * 6 });
      rec.floaters = rec.floaters.filter((f) => f.y > -50);
      for (const f of rec.floaters) { f.y -= f.v * (u / 400); emoji(f.ch, f.x + Math.sin(t * 2 + f.ph) * u * 0.03, f.y, f.s); }
    } else rec.floaters = [];

    // Celebration confetti + big text
    rec.particles = rec.particles.filter((p) => p.y < h + 40 && p.life-- > 0);
    for (const p of rec.particles) {
      p.vy += u * 0.0009; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      if (p.ch) emoji(p.ch, p.x, p.y, u * 0.07, p.r);
      else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
    }
    if (rec.cheer) {
      const age = t - rec.cheer.at;
      if (age > 2.2) rec.cheer = null;
      else {
        const sc = age < 0.25 ? age / 0.25 * 1.2 : age < 0.4 ? 1.2 - (age - 0.25) : 1;
        const alpha = age > 1.8 ? 1 - (age - 1.8) / 0.4 : 1;
        ctx.save(); ctx.globalAlpha = Math.max(0, alpha); ctx.translate(cx, h * 0.72); ctx.scale(sc, sc); ctx.rotate(-0.06);
        ctx.font = `900 ${u * 0.11}px ui-rounded, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = u * 0.025; ctx.strokeStyle = '#fff'; ctx.strokeText(rec.cheer.text, 0, 0);
        ctx.fillStyle = '#ff4f86'; ctx.fillText(rec.cheer.text, 0, 0);
        ctx.restore();
      }
    }
    rec.raf = requestAnimationFrame(drawLoop);
  }

  function celebrate() {
    const cv = $('recCanvas'); const w = cv.width, h = cv.height, u = Math.min(w, h);
    const COLORS = ['#ff5c8a', '#ffb703', '#8d7bff', '#2ec4b6', '#6cc96a', '#4cc9f0'];
    for (const side of [0, 1]) {
      for (let i = 0; i < 60; i++) {
        const ang = side ? Math.PI + 0.3 + Math.random() * 0.9 : -0.3 - Math.random() * 0.9;
        const sp = u * (0.02 + Math.random() * 0.025);
        rec.particles.push({ x: side ? w : 0, y: h * 0.8, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 1.4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
          s: u * (0.02 + Math.random() * 0.02), c: pick(COLORS), life: 200, ch: Math.random() < 0.12 ? pick(['🎉', '🥳', '💸', '⭐']) : null });
      }
    }
    rec.cheer = { text: pick(CHEERS), at: performance.now() / 1000 };
    if (navigator.vibrate) navigator.vibrate(30);
  }

  function toggleRecording() {
    if (rec.recorder) { rec.recorder.stop(); return; }
    if (!rec.stream) return;
    const mime = pickMime();
    if (mime === null) { toast('Recording isn’t supported in this browser.'); return; }
    const out = $('recCanvas').captureStream(30);
    rec.stream.getAudioTracks().forEach((t) => out.addTrack(t));
    try { rec.recorder = new MediaRecorder(out, mime ? { mimeType: mime, videoBitsPerSecond: 2500000 } : undefined); }
    catch (err) { toast('Couldn’t start recording.'); return; }
    rec.chunks = [];
    rec.recorder.ondataavailable = (e) => { if (e.data && e.data.size) rec.chunks.push(e.data); };
    rec.recorder.onstop = saveRecording;
    rec.recorder.start(1000);
    rec.startedAt = Date.now();
    $('recBtn').classList.add('on');
    $('recBtn').setAttribute('aria-label', 'Stop recording');
    $('recTime').hidden = false;
    $('faceGuide').hidden = true;
    $('recClose').disabled = true; $('recFlip').disabled = true;
    rec.timer = setInterval(() => {
      const s = Math.floor((Date.now() - rec.startedAt) / 1000);
      $('recTime').textContent = `● ${Math.floor(s / 60)}:${pad(s % 60)}`;
      if (s >= 180) rec.recorder && rec.recorder.stop(); // 3 minute cap keeps files small
    }, 250);
  }

  async function saveRecording() {
    clearInterval(rec.timer);
    const type = (rec.recorder && rec.recorder.mimeType) || 'video/webm';
    rec.recorder = null;
    $('recBtn').classList.remove('on');
    $('recBtn').setAttribute('aria-label', 'Start recording');
    $('recTime').hidden = true; $('recTime').textContent = '● 0:00';
    $('recClose').disabled = false; $('recFlip').disabled = false;
    const blob = new Blob(rec.chunks, { type: type.split(';')[0] });
    rec.chunks = [];
    if (!blob.size) { toast('Nothing was recorded.'); return; }
    try {
      const id = 'v_' + uid();
      await media.put(id, blob);
      getDay(pageKey).media.push({ id, kind: 'video' });
      save();
      closeSheet(); // back to the page
      renderPage(); refreshBehind();
      toast('🎥 Video saved to this page');
    } catch (err) { toast('Couldn’t save the video. Storage might be full.'); }
  }

  $('videoBtn').addEventListener('click', () => {
    rec.filter = 'none';
    renderFilters();
    $('faceGuide').hidden = true;
    openSheet($('recorder'));
    startCamera();
  });
  $('recorder').addEventListener('closed', () => { if (rec.recorder) { rec.recorder.onstop = null; rec.recorder.stop(); rec.recorder = null; clearInterval(rec.timer); } stopCamera(); });
  $('recClose').addEventListener('click', closeSheet);
  $('recFlip').addEventListener('click', () => { rec.facing = rec.facing === 'user' ? 'environment' : 'user'; startCamera(); });
  $('recBtn').addEventListener('click', toggleRecording);
  $('celebrateBtn').addEventListener('click', celebrate);

  // ================= VIBES =================
  function renderVibes() {
    $('vMonthTitle').textContent = monthName(viewMonth);
    const cells = monthCells();
    const keys = cells.filter(Boolean);
    const counts = Object.fromEntries(MOODS.map((m) => [m.id, 0]));
    let logged = 0, written = 0;
    for (const k of keys) {
      const d = peekDay(k);
      if (!d) continue;
      if (d.mood) { counts[d.mood]++; logged++; }
      if (d.text.trim() || d.media.length) written++;
    }
    $('pixels').replaceChildren(...cells.map((k) => {
      if (!k) return el('span', 'blank');
      const s = el('span', '', String(Number(k.slice(8))));
      const m = moodOf((peekDay(k) || {}).mood);
      if (m) { s.classList.add('on'); s.style.setProperty('--mc', m.c); s.title = m.label; }
      return s;
    }));
    $('pixelHint').textContent = logged ? 'Each square is a day, coloured by your mood.' : 'Pick a mood on the Today tab and your month starts colouring in 🎨';

    const max = Math.max(1, ...Object.values(counts));
    $('moodBars').replaceChildren(...MOODS.map((m) => {
      const row = el('div', 'mbar');
      row.style.setProperty('--mc', m.c);
      const track = el('div', 'track'); const fill = el('div', 'fill'); track.append(fill);
      row.append(el('span', 'e', m.e), el('span', '', m.label), track, el('span', 'n', String(counts[m.id])));
      requestAnimationFrame(() => { fill.style.width = `${(counts[m.id] / max) * 100}%`; });
      return row;
    }));

    // Writing streak: days in a row (ending today or yesterday) with something on the page.
    let streak = 0, k = dayKey();
    if (!dayHasStuff(peekDay(k))) k = addDays(k, -1);
    while (dayHasStuff(peekDay(k))) { streak++; k = addDays(k, -1); }
    const top = logged ? MOODS.reduce((a, b) => (counts[b.id] > counts[a.id] ? b : a)) : null;
    const stat = (big, small) => { const d = el('div'); d.append(el('b', '', big), el('small', '', small)); return d; };
    $('stats').replaceChildren(stat(`🔥${streak}`, 'day streak'), stat(String(written), 'pages written'), stat(top ? top.e : '–', 'top mood'));
  }


  // ================= CYCLE (period tracker) =================
  // Lives inside the private state, so it is scrambled with everything else when the lock is on.
  const FLOWS = [{ id: 'spotting', e: '💧', l: 'spotting' }, { id: 'light', e: '🩸', l: 'light' }, { id: 'medium', e: '🩸🩸', l: 'medium' }, { id: 'heavy', e: '🩸🩸🩸', l: 'heavy' }];
  const SYMPTOMS = [['cramps', '😣'], ['bloating', '🎈'], ['headache', '🤕'], ['acne', '🫧'], ['cravings', '🍫'], ['tired', '😴'], ['back pain', '🦴'], ['tender chest', '💗'], ['mood swings', '🎢'], ['energetic', '⚡'], ['calm', '🧘']];
  let cycleMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
  let cycleSel = dayKey();
  const cyc = () => state.cycle || (state.cycle = freshCycle());
  const avg = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
  const fmt = (k, opts = { day: 'numeric', month: 'short' }) => parseKey(k).toLocaleDateString(undefined, opts);

  function cycleStats() {
    const c = cyc(), today = dayKey();
    const ps = [...c.periods].sort((a, b) => (a.s < b.s ? -1 : 1));
    const gaps = [];
    for (let i = 1; i < ps.length; i++) { const g = daysBetween(ps[i - 1].s, ps[i].s); if (g >= 18 && g <= 50) gaps.push(g); }
    const avgLen = gaps.length ? avg(gaps.slice(-6)) : c.len;
    const lens = ps.filter((p) => p.e).map((p) => daysBetween(p.s, p.e) + 1).filter((n) => n >= 1 && n <= 12);
    const avgP = lens.length ? avg(lens.slice(-6)) : c.plen;
    const last = ps.filter((p) => p.s <= today).pop() || null;
    const ongoing = !!last && !last.e && daysBetween(last.s, today) <= 9;
    const next = last ? addDays(last.s, avgLen) : null;
    return { ps, gaps, avgLen, avgP, last, ongoing, next, today };
  }
  // An open period (no end logged) counts as ongoing for up to 10 days, then we assume a usual length.
  function periodEnd(p, st) {
    if (p.e) return p.e;
    return daysBetween(p.s, st.today) <= 9 ? (st.today > p.s ? st.today : p.s) : addDays(p.s, st.avgP - 1);
  }
  const periodAt = (k, st) => st.ps.find((p) => p.s <= k && k <= periodEnd(p, st));

  function dayKind(k, st) {
    if (periodAt(k, st)) return 'period';
    if (!st.last) return '';
    for (let i = 1; i <= 4; i++) {
      const start = addDays(st.last.s, st.avgLen * i);
      if (k > st.today && k >= start && k <= addDays(start, st.avgP - 1)) return 'pred';
    }
    return '';
  }

  function renderCycle() {
    const c = cyc(), st = cycleStats();
    // Status ring
    let big = '🌸', line = 'Log your first period', sub = 'Tap a day in the calendar below, then “Period started”. Predictions appear after that.', pct = 0;
    if (st.last) {
      const cd = daysBetween(st.last.s, st.today) + 1;
      pct = Math.min(1, cd / st.avgLen);
      if (st.ongoing) { big = `Day ${cd}`; line = 'Period'; sub = `Usually lasts about ${st.avgP} days. Tap “Period ended” when it stops.`; }
      else {
        const until = daysBetween(st.today, st.next);
        big = `Day ${cd}`;
        line = until > 1 ? `Next period in ${until} days` : until === 1 ? 'Period expected tomorrow' : until === 0 ? 'Period expected today' : `Period is ${-until} day${until === -1 ? '' : 's'} late`;
        sub = `Expected around ${fmt(st.next, { weekday: 'short', day: 'numeric', month: 'short' })} · cycles average ${st.avgLen} days`;
      }
    }
    $('cycRing').style.setProperty('--p', pct);
    $('cycBig').textContent = big;
    $('cycLine').textContent = line;
    $('cycSub').textContent = sub;
    $('cycQuick').textContent = st.ongoing ? '✓ Period ended today' : '🩸 Period started today';

    // Calendar
    $('cycMonth').textContent = monthName(cycleMonth);
    const y = cycleMonth.getFullYear(), m = cycleMonth.getMonth();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7, count = new Date(y, m + 1, 0).getDate();
    const cells = Array(lead).fill(null);
    for (let d = 1; d <= count; d++) cells.push(dayKey(new Date(y, m, d)));
    $('cycGrid').replaceChildren(...cells.map((k) => {
      if (!k) return el('span', 'day blank');
      const b = el('button', 'day');
      b.type = 'button';
      b.append(el('span', '', String(Number(k.slice(8)))));
      const kind = dayKind(k, st);
      if (kind) b.classList.add(kind);
      const lg = c.log[k];
      if (lg && (lg.flow || (lg.sx && lg.sx.length))) b.append(el('span', 'dots', '•'));
      if (k === st.today) b.classList.add('today');
      if (k === cycleSel) b.classList.add('sel');
      b.setAttribute('aria-label', fmt(k, { weekday: 'long', day: 'numeric', month: 'long' }) + (kind === 'period' ? ', period' : kind === 'pred' ? ', predicted period' : ''));
      b.addEventListener('click', () => { cycleSel = k; renderCycle(); });
      return b;
    }));

    // Log for the selected day
    const k = cycleSel, inP = periodAt(k, st);
    $('cycDayTitle').textContent = k === st.today ? 'Today' : fmt(k, { weekday: 'long', day: 'numeric', month: 'long' });
    const acts = [];
    const act = (label, fn, cls) => { const b = el('button', cls || '', label); b.type = 'button'; b.addEventListener('click', fn); acts.push(b); };
    if (!inP && k <= st.today) act('🩸 Period started this day', () => markStart(k), 'primary');
    if (inP && !inP.e) act('✓ Period ended this day', () => markEnd(k), 'primary');
    if (inP && inP.e && k !== inP.e) act('✓ Ended this day instead', () => markEnd(k));
    if (inP) act('Remove this period', () => removePeriod(inP), 'ghost');
    if (k > st.today) acts.push(el('p', 'hint', 'This day hasn’t happened yet.'));
    $('cycActions').replaceChildren(...acts);

    const lg = c.log[k] || {};
    const setLog = (fn) => { const cur = c.log[k] || { flow: '', sx: [] }; fn(cur); if (!cur.flow && !cur.sx.length) delete c.log[k]; else c.log[k] = cur; save(); renderCycle(); };
    $('cycFlow').replaceChildren(...FLOWS.map((f) => {
      const b = el('button', 'chip', `${f.e} ${f.l}`); b.type = 'button';
      b.setAttribute('aria-pressed', String(lg.flow === f.id));
      b.addEventListener('click', () => setLog((cur) => { cur.flow = cur.flow === f.id ? '' : f.id; }));
      return b;
    }));
    $('cycSx').replaceChildren(...SYMPTOMS.map(([name, e]) => {
      const b = el('button', 'chip', `${e} ${name}`); b.type = 'button';
      const on = (lg.sx || []).includes(name);
      b.setAttribute('aria-pressed', String(on));
      b.addEventListener('click', () => setLog((cur) => { cur.sx = on ? cur.sx.filter((x) => x !== name) : [...cur.sx, name]; }));
      return b;
    }));

    // History
    const hist = [...st.ps].reverse().slice(0, 12).map((p, i, arr) => {
      const li = el('li');
      const end = periodEnd(p, st);
      const len = daysBetween(p.s, end) + 1;
      const prev = arr[i + 1];
      li.append(el('b', '', `${fmt(p.s)} – ${p.e || (st.ongoing && p === st.last) ? fmt(end) : fmt(end) + '?'}`));
      li.append(el('span', 'hint', ` ${len} day${len === 1 ? '' : 's'}${prev ? ` · cycle ${daysBetween(prev.s, p.s)} days` : ''}`));
      return li;
    });
    $('cycHist').replaceChildren(...hist);
    $('cycHistEmpty').hidden = hist.length > 0;
    $('cycAvg').textContent = st.ps.length ? `Average cycle ${st.avgLen} days · average period ${st.avgP} days${st.gaps.length ? '' : ' (from your settings until you log 2 periods)'}` : '';

    $('cycLen').value = String(c.len);
    $('cycPlen').value = String(c.plen);
  }

  function markStart(k) {
    const c = cyc(), st = cycleStats();
    if (periodAt(k, st)) { toast('That day is already in a period.'); return; }
    // Close an earlier open period so two never overlap.
    for (const p of c.periods) if (!p.e && p.s < k) p.e = [addDays(k, -1), addDays(p.s, st.avgP - 1)].sort()[0];
    c.periods.push({ s: k, e: '' });
    save(); renderCycle();
    toast(k === dayKey() ? '🩸 Logged. Take it easy today 🫶' : '🩸 Period start logged');
  }
  function markEnd(k) {
    const c = cyc();
    const p = [...c.periods].filter((x) => x.s <= k).sort((a, b) => (a.s < b.s ? -1 : 1)).pop();
    if (!p) return;
    if (daysBetween(p.s, k) > 14) { toast('That’s more than 2 weeks after it started. Check the dates?'); return; }
    p.e = k; save(); renderCycle(); toast('✓ Period end logged');
  }
  function removePeriod(p) {
    if (!confirm(`Remove the period that started ${fmt(p.s)}?`)) return;
    const c = cyc();
    c.periods = c.periods.filter((x) => x !== p);
    save(); renderCycle();
  }

  $('cycQuick').addEventListener('click', () => { const st = cycleStats(); if (st.ongoing) markEnd(st.today); else markStart(st.today); cycleSel = dayKey(); });
  $('cycPrev').addEventListener('click', () => { cycleMonth = new Date(cycleMonth.getFullYear(), cycleMonth.getMonth() - 1, 1); renderCycle(); });
  $('cycNext').addEventListener('click', () => { cycleMonth = new Date(cycleMonth.getFullYear(), cycleMonth.getMonth() + 1, 1); renderCycle(); });
  (() => {
    const opt = (v) => { const o = el('option', '', `${v} days`); o.value = String(v); return o; };
    $('cycLen').replaceChildren(...Array.from({ length: 25 }, (_, i) => opt(i + 20)));
    $('cycPlen').replaceChildren(...Array.from({ length: 9 }, (_, i) => opt(i + 2)));
  })();
  $('cycLen').addEventListener('change', (e) => { cyc().len = +e.target.value; save(); renderCycle(); });
  $('cycPlen').addEventListener('change', (e) => { cyc().plen = +e.target.value; save(); renderCycle(); });

  // ================= ME LOCK =================
  function pinPad(box, onSubmit, label) {
    let code = '', busy = false;
    const msg = el('p', 'hint center', label || '');
    const dots = el('div', 'pin-dots');
    const keys = el('div', 'pin-keys');
    const draw = () => dots.replaceChildren(...Array.from({ length: Math.max(4, code.length) }, (_, i) => el('span', i < code.length ? 'on' : '')));
    const press = async (k) => {
      if (busy) return;
      if (k === '⌫') code = code.slice(0, -1);
      else if (k === '✓') {
        if (code.length < 4) { msg.textContent = 'Use at least 4 digits'; return; }
        const c = code; code = ''; draw(); busy = true; msg.textContent = 'Checking…';
        const res = await onSubmit(c);
        busy = false;
        if (typeof res === 'string') msg.textContent = res;
        else if (res === false) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); msg.textContent = 'Wrong PIN. Try again.'; }
        return;
      } else if (code.length < 6) code += k;
      draw();
    };
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].forEach((k) => {
      const b = el('button', k === '✓' ? 'ok' : '', k); b.type = 'button';
      b.setAttribute('aria-label', k === '⌫' ? 'Delete' : k === '✓' ? 'Done' : k);
      b.addEventListener('click', () => press(k)); keys.append(b);
    });
    box.replaceChildren(msg, dots, keys); draw();
  }

  // ================= LOCK REMOVAL (one time, only for phones that had the old lock on) =================
  // Their data is scrambled. They unlock one last time; then everything is unscrambled, saved normally and checked.
  // Only after the checks pass are the scrambled copy and the lock settings deleted. If anything fails or they
  // cancel, nothing is deleted and they're asked again next time.
  const TEMP_ID = '__lock-removal-state';
  function showLocked(locked) {
    $('meLock').hidden = !locked;
    $('meBody').hidden = locked;
    document.body.classList.toggle('app-locked', locked);
    if (!locked) return;
    const pin = LockRemoval.method === 'pin';
    $('unlockBtn').hidden = pin;
    $('lockPad').hidden = !pin;
    $('lockHint').textContent = pin ? 'Enter your PIN one last time.' : 'Use Face ID, your fingerprint or your phone passcode one last time.';
    if (pin) pinPad($('lockPad'), async (code) => {
      if (!(await LockRemoval.unlockPin(code))) return false;
      return finishRemoval();
    }, 'Enter your PIN');
  }

  let unlocking = false;
  async function tryUnlock() {
    if (unlocking) return;
    unlocking = true; $('unlockBtn').disabled = true;
    const ok = await LockRemoval.unlockPasskey();
    if (ok) await finishRemoval();
    else toast('Not unlocked. Nothing was changed. Tap Unlock to try again.');
    unlocking = false; $('unlockBtn').disabled = false;
  }
  $('unlockBtn').addEventListener('click', tryUnlock);

  async function finishRemoval() {
    $('lockHint').textContent = 'Moving your journal, tasks, photos and videos back to normal storage… Please keep the app open.';
    try {
      await removeLock();
    } catch (e) {
      $('lockHint').textContent = 'Something went wrong, but nothing was deleted. Your data is still safe and locked.';
      toast('Couldn’t finish. Nothing was deleted. Try again, or try again next time you open the app.');
      return 'Couldn’t finish. Nothing was deleted. Try again.';
    }
    state = load();
    booted = true;
    rollover(); save(); lastLine = '';
    applyTheme(); applyProfile(); syncIcon(); renderToday(); updateCountdown();
    showLocked(false); showSub(currentSub, true);
    applyFromNotification(); updateNotification();
    toast('✓ Done! The lock is removed and all your data is here.');
    return true;
  }

  async function removeLock() {
    const key = LockRemoval.key;
    if (!key) throw new Error('not unlocked');
    // 1. Unscramble the saved data and check it's a real save.
    let text;
    const box = localStorage.getItem(ENC_KEY);
    if (box) text = await LockRemoval.decryptText(JSON.parse(box), key);
    else text = localStorage.getItem(KEY) || (await media.getTemp(TEMP_ID)); // lock was turned on mid-way, or an earlier try got this far
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.tasks) || typeof data.days !== 'object') throw new Error('bad data');
    const clean = JSON.stringify(data);
    // 2. Save it normally and read it back. If the phone is too full to hold two copies, a checked safe copy
    //    goes into the photo store first, so the data always exists in at least one checked place.
    let saved = false;
    try { localStorage.setItem(KEY, clean); saved = localStorage.getItem(KEY) === clean; } catch (e) { saved = false; }
    if (!saved) {
      await media.putTemp(TEMP_ID, clean);
      if ((await media.getTemp(TEMP_ID)) !== clean) throw new Error('temp copy failed');
      localStorage.removeItem(ENC_KEY); // safe: a checked copy now exists
      localStorage.setItem(KEY, clean);
      if (localStorage.getItem(KEY) !== clean) throw new Error('save failed');
    }
    // 3. Photos and videos.
    const r = await media.unscrambleAll(key);
    if (r.failed) throw new Error(`${r.failed} files failed`);
    // 4. Everything is unscrambled and checked: now remove the scrambled copy and the lock settings.
    localStorage.removeItem(ENC_KEY);
    await media.delTemp(TEMP_ID).catch(() => {});
    LockRemoval.finish();
  }

  // ================= SETTINGS =================
  function renderSettings() {
    // Settings that hold private stuff only show when the app is unlocked.
    document.querySelectorAll('.me-only').forEach((n) => { n.hidden = !booted; });
    $('settingsLockedNote').hidden = booted;
    if (booted) { renderPicker(); renderBirthday(); renderProfileUI(); renderLookUI(); renderNotifUI(); renderHourlyUI(); renderHall(); }
    $('devCard').hidden = !(booted && isAdmin());
    renderAccount();
  }

  // ----- Account (Google sign-in) and the developer's "who can use the app" list -----
  const Auth = window.PathwayAuth;
  function renderAccount() {
    const on = !!(Auth && Auth.configured && Auth.approved);
    $('accountCard').hidden = !on;
    if (!on) return;
    $('accountEmail').textContent = Auth.email;
    $('viewAsUserRow').hidden = !Auth.isRealAdmin();
    $('viewAsUser').checked = Auth.viewAsUser;
  }
  if (Auth) Auth.onChange(() => { if (!$('settingsSheet').hidden) renderSettings(); });
  $('signOutBtn').addEventListener('click', () => { if (confirm('Sign out? Your journal stays on this phone. You’ll need to sign in again to open the app.')) { closeSheet(); Auth.signOut(); } });
  $('viewAsUser').addEventListener('change', (e) => { Auth.viewAsUser = e.target.checked; renderSettings(); toast(e.target.checked ? 'Viewing as a normal user. Developer tools are hidden.' : 'Developer tools are back.'); });

  async function openAccess() {
    if (!isAdmin()) return;
    const search = el('input', 'text-in'); search.type = 'search'; search.placeholder = 'Search emails or notes…';
    const ta = el('textarea', 'text-in'); ta.rows = 3; ta.placeholder = 'One email, or paste many (one per line, e.g. copied from the form responses sheet)';
    const note = el('input', 'text-in'); note.placeholder = 'Note (optional), e.g. paid ₹99, 8 Dec'; note.maxLength = 80;
    const result = el('p', 'hint');
    const list = el('div', 'access-list');
    const count = el('p', 'hint');
    let all = [];
    const draw = () => {
      const q = search.value.trim().toLowerCase();
      const rows = all.filter((e) => !q || e.email.includes(q) || (e.note || '').toLowerCase().includes(q));
      count.textContent = `${all.length} approved${q ? ` · ${rows.length} shown` : ''}`;
      list.replaceChildren(...rows.map((e) => {
        const row = el('div', 'access-row');
        const info = el('span', 'access-info');
        const when = e.addedOn ? new Date(e.addedOn).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        info.append(el('b', '', e.email), el('small', '', [when, e.note].filter(Boolean).join(' · ')));
        const rm = el('button', 'icon-btn', '✕'); rm.type = 'button'; rm.setAttribute('aria-label', 'Remove ' + e.email);
        rm.addEventListener('click', async () => {
          if (!confirm(`Remove ${e.email}?\nThey’ll be locked out the next time they open the app online.`)) return;
          try { await Auth.removeEmail(e.email); all = all.filter((x) => x !== e); draw(); toast(`Removed ${e.email}`); }
          catch (err) { toast('Couldn’t remove it. Check your internet and try again.'); }
        });
        row.append(info, rm);
        return row;
      }));
      if (!rows.length) list.append(el('p', 'empty', all.length ? 'No matches.' : 'No approved emails yet.'));
    };
    const load = async () => {
      list.replaceChildren(el('p', 'hint', 'Loading…'));
      try { all = await Auth.listEmails(); draw(); } catch (e) { list.replaceChildren(el('p', 'hint', 'Couldn’t load the list. Check your internet, then close and open this again.')); }
    };
    const add = el('button', 'pill-btn', 'Add'); add.type = 'button';
    add.addEventListener('click', async () => {
      const found = Auth.parseEmails(ta.value);
      if (!found.length) { result.textContent = 'No email addresses found in what you typed.'; return; }
      add.disabled = true; result.textContent = 'Adding…';
      try {
        const r = await Auth.addEmails(ta.value, note.value.trim());
        result.textContent = `${r.added} added, ${r.existed} already existed.`;
        ta.value = '';
        await load();
      } catch (e) { result.textContent = 'Couldn’t add them. Check your internet and try again.'; }
      add.disabled = false;
    });
    search.addEventListener('input', draw);
    const sec = (title, ...kids) => { const c = el('section', 'card'); c.append(el('h3', '', title), ...kids); return c; };
    window.PathwayApp.openX('approved emails', sec('➕ add access', ta, note, add, result), sec('👥 approved', search, count, list));
    load();
  }
  $('accessBtn').addEventListener('click', openAccess);
  $('settingsBtn').addEventListener('click', () => { renderSettings(); openSheet($('settingsSheet')); });
  $('settingsClose').addEventListener('click', closeSheet);

  function mascotButtons(box, onPick) {
    box.replaceChildren(...Object.entries(MASCOTS).map(([id, m]) => {
      const b = el('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(id === state.mascot && !usePhoto()));
      const art = el('span', 'emo'); art.innerHTML = mascotSvg(id, 'happy');
      b.append(art, el('span', 'nm', m.name));
      b.addEventListener('click', () => {
        const changed = state.mascot !== id;
        // Only the look changes. XP, level, life stage and league belong to you and stay exactly the same.
        state.mascot = id; state.profile.avatar = 'mascot';
        save(); lastLine = ''; renderToday(); tapHop(); syncIcon(); onPick();
        if (changed) toast(`${m.name} is your buddy, logo and app icon now. The home screen icon can take up to a day to change.`);
      });
      return b;
    }));
  }
  function renderPicker() { mascotButtons($('mascotPicker'), () => { renderPicker(); renderProfileUI(); }); }

  // ----- Profile: name, own photo, girl / boy, period tracker on or off -----
  function applyProfile() {
    $('cycleTab').hidden = !state.cycleOn;
    $('meNav').style.setProperty('--tabs', state.cycleOn ? 5 : 4);
    if (currentSub === 'cycle' && !state.cycleOn) showSub('today');
  }
  function setGender(g) {
    state.profile.gender = g;
    state.cycleOn = g === 'girl';
    save(); applyProfile();
  }
  async function setPhoto(file) {
    try {
      const blob = await shrinkImage(file, 600);
      const id = 'a_' + uid();
      await media.put(id, blob);
      if (state.profile.photo) media.del(state.profile.photo).catch(() => {});
      state.profile.photo = id; state.profile.avatar = 'photo';
      save(); lastLine = ''; renderToday();
      return true;
    } catch (e) { toast(photoErrorText(e)); return false; }
  }
  function renderProfileUI() {
    drawAvatar($('profileAv'));
    $('profileName').value = state.profile.name;
    document.querySelectorAll('#avatarSeg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === (usePhoto() ? 'photo' : 'mascot'))));
    $('photoPickRow').hidden = !(state.profile.avatar === 'photo');
    document.querySelectorAll('#genderSeg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === state.profile.gender)));
    $('cycleToggle').checked = !!state.cycleOn;
  }
  $('profileName').addEventListener('input', (e) => { state.profile.name = e.target.value.trim().slice(0, 24); save(); renderMascot(); });
  document.querySelectorAll('#avatarSeg button').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.v === 'photo' && !state.profile.photo) { state.profile.avatar = 'photo'; renderProfileUI(); $('avatarInput').click(); return; }
    state.profile.avatar = b.dataset.v; save(); lastLine = ''; renderToday(); renderProfileUI(); renderPicker();
  }));
  ['avatarCam', 'avatarInput'].forEach((id) => $(id).addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (f && await setPhoto(f)) { renderProfileUI(); renderPicker(); toast('📷 Your photo is your buddy now'); }
  }));
  document.querySelectorAll('#genderSeg button').forEach((b) => b.addEventListener('click', () => {
    setGender(b.dataset.v); renderProfileUI();
    toast(b.dataset.v === 'girl' ? '🩸 Period tracker is on (Cycle tab). You can hide it below.' : 'Period tracker is hidden. You can turn it back on below.');
  }));
  $('cycleToggle').addEventListener('change', (e) => { state.cycleOn = e.target.checked; save(); applyProfile(); });

  // ----- Look: palette, paper, writing style -----
  function renderLookUI() {
    paletteButtons($('paletteGrid'), renderLookUI);
    const seg = (box, list, cur, onPick) => box.replaceChildren(...list.map(([v, label]) => {
      const b = el('button', '', label); b.type = 'button';
      b.setAttribute('aria-pressed', String(v === cur));
      b.addEventListener('click', () => { onPick(v); renderLookUI(); });
      return b;
    }));
    seg($('paperSeg'), PAPERS, state.paperStyle, (v) => { state.paperStyle = v; save(); applyTheme(); });
    seg($('fontSeg'), FONTS, state.font, (v) => { state.font = v; save(); applyTheme(); });
  }

  // ================= FIRST-TIME SETUP =================
  function showStep(n) { document.querySelectorAll('.ob-step').forEach((x) => { x.hidden = x.dataset.step !== String(n); }); }
  function startOnboarding() {
    $('onboard').hidden = false;
    document.body.classList.add('locked');
    showStep(1);
  }
  document.querySelectorAll('.ob-choice').forEach((b) => b.addEventListener('click', () => {
    setGender(b.dataset.gender);
    const drawStep2 = () => {
      paletteButtons($('obPalettes'), drawStep2);
      mascotButtons($('obMascots'), drawStep2);
    };
    drawStep2();
    showStep(2);
  }));
  ['obCam', 'obPhoto'].forEach((id) => $(id).addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (f && await setPhoto(f)) { toast('📷 Got it! Your photo will be your buddy.'); document.querySelectorAll('#obMascots button').forEach((x) => x.setAttribute('aria-pressed', 'false')); }
  }));
  $('obName').addEventListener('input', (e) => { state.profile.name = e.target.value.trim().slice(0, 24); save(); });
  $('obDone').addEventListener('click', () => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs(), onboarded: true })); } catch (e) { /* ignore */ }
    $('onboard').hidden = true;
    document.body.classList.remove('locked');
    syncIcon(); if (typeof renderInstall === 'function') renderInstall();
    lastLine = ''; renderToday(); showSub('today');
    confetti(['✨', '⭐']);
    toast(state.profile.name ? `Welcome, ${state.profile.name}! 👋` : 'Welcome! 👋');
  });

  function renderBirthday() {
    const [bm, bd] = state.birthday ? state.birthday.split('-') : ['', ''];
    const mSel = $('bdayMonth'), dSel = $('bdayDay');
    const opt = (v, t) => { const o = el('option', '', t); o.value = v; return o; };
    mSel.replaceChildren(opt('', 'Month'), ...Array.from({ length: 12 }, (_, i) => opt(pad(i + 1), new Date(2000, i, 1).toLocaleDateString(undefined, { month: 'long' }))));
    dSel.replaceChildren(opt('', 'Day'), ...Array.from({ length: 31 }, (_, i) => opt(pad(i + 1), String(i + 1))));
    mSel.value = bm; dSel.value = bd;
  }
  function onBirthdayChange() {
    const m = $('bdayMonth').value, d = $('bdayDay').value;
    const before = state.birthday;
    state.birthday = m && d ? `${m}-${d}` : '';
    save(); renderToday();
    if (state.birthday && state.birthday !== before) { toast('🎂 Birthday saved! Look for the cake in your calendar.'); confetti(['🎂', '🎈']); }
  }
  $('bdayMonth').addEventListener('change', onBirthdayChange);
  $('bdayDay').addEventListener('change', onBirthdayChange);

  // Backup holds text data only. Media ids are kept but the files themselves aren't included.
  $('exportBtn').addEventListener('click', async () => {
    flushText();
    const text = JSON.stringify(state, null, 2);
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pathway-backup-${dayKey()}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('importInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      let data = JSON.parse(await file.text());
      if (data && data.pathwayFull) { await restoreFull(data); return; }
      if (data && (data.pathwayEncrypted || data.dayzyEncrypted)) { // older backup files use the old label
        const pw = prompt('This backup has a password. Type it to restore:');
        if (!pw) return;
        try { data = JSON.parse(await LockRemoval.passwordDecrypt(data, pw)); }
        catch (err) { toast('Wrong password for this backup.'); return; }
      }
      if (!data || !Array.isArray(data.tasks)) throw new Error('bad');
      const tasks = data.tasks
        .filter((t) => t && typeof t.text === 'string' && (t.type === 'daily' || t.type === 'once'))
        .map((t) => ({ id: typeof t.id === 'string' ? t.id : uid(), text: t.text.slice(0, 200), type: t.type, done: !!t.done, keep: !!t.keep, streak: Number.isFinite(t.streak) ? t.streak : 0 }));
      const days = {};
      if (data.days && typeof data.days === 'object') {
        for (const [k, d] of Object.entries(data.days)) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !d) continue;
          days[k] = {
            text: typeof d.text === 'string' ? d.text : '',
            mood: moodOf(d.mood) ? d.mood : '',
            stickers: Array.isArray(d.stickers) ? d.stickers.filter((s) => s && (s.k === 'e' || s.k === 'w') && typeof s.v === 'string')
              .map((s) => ({ id: uid(), k: s.k, v: s.v.slice(0, 40), c: typeof s.c === 'string' && /^#[0-9a-f]{3,8}$/i.test(s.c) ? s.c : undefined, x: +s.x || 50, y: +s.y || 100, r: +s.r || 0, s: Math.min(3, Math.max(0.4, +s.s || 1)) })) : [],
            media: []
          };
        }
      }
      const cycle = freshCycle();
      const dk = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
      if (data.cycle && typeof data.cycle === 'object') {
        const c = data.cycle;
        if (Array.isArray(c.periods)) cycle.periods = c.periods.filter((p) => p && dk(p.s)).map((p) => ({ s: p.s, e: dk(p.e) ? p.e : '' }));
        if (c.log && typeof c.log === 'object') {
          for (const [k, v] of Object.entries(c.log)) {
            if (!dk(k) || !v) continue;
            cycle.log[k] = { flow: FLOWS.some((f) => f.id === v.flow) ? v.flow : '', sx: Array.isArray(v.sx) ? v.sx.filter((x) => SYMPTOMS.some(([n]) => n === x)) : [] };
          }
        }
        if (+c.len >= 20 && +c.len <= 44) cycle.len = +c.len;
        if (+c.plen >= 2 && +c.plen <= 10) cycle.plen = +c.plen;
      }
      // Covers and junk journal pages: keep stickers, words, text and tape (photos aren't in backups).
      const cleanBoard = (b) => {
        if (!b || typeof b !== 'object') return null;
        const items = Array.isArray(b.items) ? b.items.filter((i) => i && ['e', 'w', 'txt', 'tape'].includes(i.k) && typeof i.v === 'string').slice(0, 200)
          .map((i) => ({ id: uid(), k: i.k, v: i.v.slice(0, 300), x: Math.min(100, Math.max(0, +i.x || 50)), y: Math.min(100, Math.max(0, +i.y || 50)),
            r: +i.r || 0, s: Math.min(5, Math.max(0.2, +i.s || 1)), c: typeof i.c === 'string' && /^#[0-9a-f]{3,8}$/i.test(i.c) ? i.c : undefined,
            f: ['hand', 'serif', 'mono', 'bold', 'neat'].includes(i.f) ? i.f : undefined, w: Math.min(90, Math.max(5, +i.w || 30)) })) : [];
        return { bg: typeof b.bg === 'string' && /^[a-z0-9-]{1,30}$/.test(b.bg) ? b.bg : 'kraft', items };
      };
      const covers = freshCovers();
      if (data.covers) { const f = cleanBoard(data.covers.front), bk = cleanBoard(data.covers.back); if (f) covers.front = f; if (bk) covers.back = bk; }
      const junk = Array.isArray(data.junk) ? data.junk.map((pg) => ({ id: uid(), at: dk(pg && pg.at) ? pg.at : dayKey(), board: cleanBoard(pg && pg.board) })).filter((pg) => pg.board).slice(0, 200) : [];
      const prof = data.profile || {};
      const n = Object.keys(days).length;
      if (!confirm(`Replace everything with this backup? (${tasks.length} tasks, ${n} journal days)`)) return;
      state = {
        ...fresh(),
        mascot: MASCOTS[data.mascot] ? data.mascot : state.mascot,
        theme: ['auto', 'light', 'dark'].includes(data.theme) ? data.theme : state.theme,
        birthday: /^\d{2}-\d{2}$/.test(data.birthday) ? data.birthday : '',
        lastDate: /^\d{4}-\d{2}-\d{2}$/.test(data.lastDate) ? data.lastDate : dayKey(),
        tasks, days, cycle, covers, junk,
        palette: PALETTES.some((x) => x.id === data.palette) ? data.palette : state.palette,
        paperStyle: PAPERS.some(([v]) => v === data.paperStyle) ? data.paperStyle : 'lined',
        font: FONTS.some(([v]) => v === data.font) ? data.font : 'hand',
        cycleOn: data.cycleOn !== undefined ? !!data.cycleOn : cycle.periods.length > 0,
        profile: { ...freshProfile(), gender: ['girl', 'boy'].includes(prof.gender) ? prof.gender : state.profile.gender, name: typeof prof.name === 'string' ? prof.name.slice(0, 24) : '' },
        pet: data.pet && Number.isFinite(data.pet.xp) ? migratePet({
          xp: Math.max(0, data.pet.xp), happy: clamp(Number(data.pet.happy) || 70), bonusDay: String(data.pet.bonusDay || ''),
          ...(data.pet.xpVersion === 2 ? { xpVersion: 2, totalXp: Math.max(0, +data.pet.totalXp || 0), league: Math.max(0, Math.min(9, +data.pet.league || 0)),
            streak: Math.max(0, +data.pet.streak || 0), bestStreak: Math.max(0, +data.pet.bestStreak || 0), lastActive: dk(data.pet.lastActive) ? data.pet.lastActive : '',
            lastStage: Math.max(0, Math.min(8, +data.pet.lastStage || 0)), generation: Math.max(1, +data.pet.generation || 1),
            journeyStart: dk(data.pet.journeyStart) ? data.pet.journeyStart : dayKey() } : {})
        }) : state.pet,
        xpLog: data.xpLog && typeof data.xpLog === 'object' ? Object.fromEntries(Object.entries(data.xpLog).filter(([k, v]) => dk(k) && Number.isFinite(v) && v >= 0)) : state.xpLog,
        hallOfFame: cleanHall(data.hallOfFame),
        notify: state.notify, notifyNames: state.notifyNames, hourly: state.hourly
      };
      rollover(); save(); lastLine = ''; applyTheme(); applyProfile(); renderToday(); renderPicker(); renderBirthday(); syncIcon();
      toast('Backup restored ✓');
    } catch (err) { toast('That file isn’t a backup from this app.'); }
  });

  $('wipeBtn').addEventListener('click', () => {
    if (!confirm('Delete EVERYTHING: tasks, journal pages, photos and videos? This can’t be undone.')) return;
    media.clearAll().catch(() => {});
    state = { ...fresh(), mascot: state.mascot, theme: state.theme, palette: state.palette, profile: { ...freshProfile(), gender: state.profile.gender, name: state.profile.name }, cycleOn: state.cycleOn, hourly: state.hourly, notify: state.notify };
    save(); lastLine = ''; renderToday(); renderPicker(); renderBirthday();
    toast('All cleared. Fresh start 🌱');
  });

  // ================= START =================
  function tick() {
    if (booted && rollover()) { lastLine = ''; renderToday(); }
    updateCountdown();
  }

  // Little helpers create.js uses (diary covers, junk journal, monthly magazine).
  // ================= MOVING TO THE NEW LINK =================
  // Pathway now lives at NEW_HOME. On the old link, a card offers to copy everything (journal, tasks, period
  // tracker, photos, videos) to the new link in one tap (received by move.js there), or to download it all.
  const NEW_HOME = 'https://pathway-6303d.web.app';
  const onOldLink = location.hostname === 'backwithsnacks.github.io';
  function renderMoveCard() {
    const show = onOldLink && booted;
    $('moveCard').hidden = !show;
    if (!show) return;
    const moved = !!prefs().movedAt;
    $('moveTitle').textContent = moved ? '✓ Your data is on the new link' : '📦 Pathway has a new home';
    $('moveText').textContent = moved ? 'Use the new link from now on and add it to your Home Screen. This old link will stop working soon.'
      : 'Move your journal, tasks, period tracker, photos and videos to the new link in one tap. Nothing is deleted here.';
    $('moveBtn').textContent = moved ? 'Move again' : '📦 Move my data now';
  }
  const dataUrlToBlob = (u) => {
    const [head, b64] = u.split(',');
    const bin = atob(b64); const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: (head.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream' });
  };
  const fileToDataUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  async function moveNow() {
    flushText(); save();
    const files = await media.allFiles().catch(() => []);
    const payload = { kind: 'pathway-move', v: 1, data: localStorage.getItem(KEY), prefs: localStorage.getItem(PREFS_KEY), media: files };
    const w = window.open(`${NEW_HOME}/?receive=1`, '_blank');
    if (!w) { toast('Your browser blocked the new tab. Allow pop-ups, or use “Download everything” instead.'); return; }
    toast('Opening the new link… keep both tabs open.');
    let sent = false;
    const done = setTimeout(() => { window.removeEventListener('message', onMsg); if (!sent) toast('The new link didn’t answer. Try again, or use “Download everything”.'); }, 90000);
    function onMsg(e) {
      if (e.origin !== NEW_HOME || !e.data) return;
      if (e.data.type === 'pathway-ready' && !sent) { sent = true; w.postMessage(payload, NEW_HOME); }
      if (e.data.type === 'pathway-done') {
        clearTimeout(done); window.removeEventListener('message', onMsg);
        try { localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs(), movedAt: Date.now() })); } catch (err) { /* ignore */ }
        renderMoveCard(); confetti(['📦', '✨']); toast(`✓ Moved! ${e.data.files || 0} photos/videos included. Use the new link from now on.`);
      }
      if (e.data.type === 'pathway-failed' || e.data.type === 'pathway-cancelled') {
        clearTimeout(done); window.removeEventListener('message', onMsg);
        toast(e.data.type === 'pathway-failed' ? 'Moving didn’t work. Nothing was changed. Try “Download everything” instead.' : 'Moving was cancelled. Nothing was changed.');
      }
    }
    window.addEventListener('message', onMsg);
  }
  // A full backup file with photos and videos inside (for moving by hand, or keeping a copy).
  async function downloadEverything() {
    flushText(); save();
    toast('Preparing your file… this can take a moment with videos.');
    try {
      const files = await media.allFiles();
      const out = { pathwayFull: 1, v: 1, at: new Date().toISOString(), state, prefs: prefs(), media: [] };
      for (const f of files) out.media.push({ id: f.id, data: await fileToDataUrl(f.blob) });
      const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `pathway-everything-${dayKey()}.json`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(`Saved, with ${files.length} photos/videos. Open the new link → Settings → Restore, and pick this file.`);
    } catch (e) { toast('Couldn’t make the file. Your phone may be low on space.'); }
  }
  async function restoreFull(data) {
    const s = data.state;
    if (!s || !Array.isArray(s.tasks) || typeof s.days !== 'object') throw new Error('bad');
    const n = Object.keys(s.days).length;
    if (!confirm(`Replace everything with this file? (${s.tasks.length} tasks, ${n} journal days, ${(data.media || []).length} photos/videos)`)) return;
    for (const m of data.media || []) {
      if (!m || typeof m.id !== 'string' || typeof m.data !== 'string' || !m.data.startsWith('data:')) continue;
      await media.put(m.id, dataUrlToBlob(m.data));
    }
    state = upgrade(s);
    if (data.prefs && typeof data.prefs === 'object') { try { localStorage.setItem(PREFS_KEY, JSON.stringify({ ...data.prefs, onboarded: true })); } catch (e) { /* ignore */ } }
    rollover(); save(); lastLine = ''; media.forget(); applyTheme(); applyProfile(); renderToday(); renderPicker(); renderBirthday(); syncIcon();
    toast('Everything restored ✓');
  }
  $('moveBtn').addEventListener('click', moveNow);
  $('moveDownloadBtn').addEventListener('click', downloadEverything);
  $('everythingBtn').addEventListener('click', downloadEverything);

  window.PathwayApp = {
    MOODS, moodOf, el, $, toast, confetti, openSheet, closeSheet, dayKey, parseKey, addDays, shrinkImage, photoErrorText, uid, pick, STICKER_PACKS, WORD_STICKERS,
    get unlocked() { return booted; },
    get state() { return state; },
    save,
    media,
    get customStickers() { return booted ? state.customStickers : []; },
    // Everything the monthly magazine needs for one month ("YYYY-MM").
    monthStats(prefix) {
      const entries = booted ? Object.entries(state.days).filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => (a < b ? -1 : 1)) : [];
      const counts = {};
      entries.forEach(([, d]) => { if (d.mood) counts[d.mood] = (counts[d.mood] || 0) + 1; });
      const moods = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).map((id) => ({ ...moodOf(id), n: counts[id] }));
      const written = entries.filter(([, d]) => dayHasStuff(d));
      const words = entries.reduce((n, [, d]) => n + (d.text.trim() ? d.text.trim().split(/\s+/).length : 0), 0);
      const sentences = entries.flatMap(([, d]) => d.text.split(/(?<=[.!?])\s+|\n+/)).map((x) => x.trim())
        .filter((x) => x.length > 12 && x.length < 90 && !PROMPTS.includes(x));
      let best = 0, run = 0;
      const [yy, mm] = prefix.split('-').map(Number);
      const daysIn = new Date(yy, mm, 0).getDate();
      for (let d = 1; d <= daysIn; d++) { if (dayHasStuff(peekDay(`${prefix}-${pad(d)}`))) { run++; best = Math.max(best, run); } else run = 0; }
      const goodIds = ['slay', 'happy', 'chill'];
      const bestDay = written.filter(([, d]) => goodIds.includes(d.mood)).sort(([, a], [, b]) => b.text.length - a.text.length)[0];
      const tasksDone = Object.entries(state.doneLog || {}).filter(([k]) => k.startsWith(prefix)).reduce((n, [, v]) => n + v, 0);
      const stickers = {};
      entries.forEach(([, d]) => d.stickers.forEach((st) => { if (st.k !== 'img') stickers[st.v] = (stickers[st.v] || 0) + 1; }));
      const favSticker = Object.keys(stickers).sort((a, b) => stickers[b] - stickers[a])[0] || '';
      const photos = entries.flatMap(([k, d]) => d.media.filter((m) => m.kind === 'photo').map((m) => ({ day: k, id: m.id })));
      const videos = entries.reduce((n, [, d]) => n + d.media.filter((m) => m.kind === 'video').length, 0);
      return { pages: written.length, words, moods, top: moods[0] || null, line: sentences.length ? pick(sentences) : '', streak: best,
        bestDay: bestDay ? bestDay[0] : '', tasksDone, favSticker, photos, videos, daysIn, level: levelInfo(state.pet.xp).lvl };
    },
    get displayName() { return state.profile.name || ''; },
    // One shared pop-up sheet.
    openX(title, ...nodes) { $('xSheetTitle').textContent = title; $('xSheetBody').replaceChildren(...nodes.filter(Boolean)); $('xSheetBody').scrollTop = 0; if ($('xSheet').hidden) openSheet($('xSheet')); },
    closeX() { if (!$('xSheet').hidden) closeSheet(); }
  };
  $('xSheetClose').addEventListener('click', closeSheet);

  applyTheme();
  if (window.PathwayMoving) { /* move.js is receiving data from the old link: don't start the app */ }
  else if (LockRemoval.pending) showLocked(true); // old lock users: unlock once, then the lock is removed
  else {
    state = load(); booted = true; showLocked(false); rollover(); save(); applyTheme(); applyProfile();
    if (!prefs().onboarded) startOnboarding();
    syncIcon();
  }
  renderToday();
  updateCountdown();
  showSub('today');
  setInterval(tick, 20000);
  setInterval(() => { if (booted) renderMascot(); }, 5 * 60000); // sleepy look at night
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (!$('pageSheet').hidden) flushText(); } else { applyFromNotification(); tick(); updateNotification(); renderNotifAsk(); }
  });

  // Long-press shortcuts on the home screen icon open the app with ?add=daily or ?add=once
  const addKind = new URLSearchParams(location.search).get('add');
  if (addKind === 'daily' || addKind === 'once') {
    const radio = document.querySelector(`input[name="kind"][value="${addKind}"]`);
    if (radio) radio.checked = true;
    if (booted) $('taskInput').focus();
    history.replaceState(null, '', location.pathname);
  }

  // ================= INSTALL AS AN APP (PWA) =================
  const APP_VERSION = '18';
  $('appVersion').textContent = APP_VERSION;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let installEvent = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; renderInstall(); });
  window.addEventListener('appinstalled', () => { installEvent = null; renderInstall(); toast('📲 Pathway is installed! Find it on your home screen.'); });
  function renderInstall() {
    const installed = isStandalone();
    const dismissed = prefs().installDismissed;
    // Only offer installing after a mascot is picked, so the app icon is the right one from the start.
    $('installBanner').hidden = installed || !!dismissed || !prefs().onboarded || !(installEvent || isIOS);
    $('installState').textContent = installed ? '✓ You’re using the installed app.'
      : installEvent ? 'Tap below to add Pathway to your home screen.'
        : isIOS ? 'On iPhone, apps like this are added from Safari’s Share menu. Tap below for the steps.'
          : 'Use your browser menu to install, tap below for the steps.';
    $('installBtn2').hidden = installed;
  }
  async function doInstall() {
    if (installEvent) {
      installEvent.prompt();
      const { outcome } = await installEvent.userChoice.catch(() => ({ outcome: '' }));
      installEvent = null;
      if (outcome !== 'accepted') toast('No problem. You can install it later from Settings.');
      renderInstall();
      return;
    }
    $('stepsIos').hidden = !isIOS;
    $('stepsAndroid').hidden = isIOS;
    openSheet($('installSheet'));
  }
  $('installBtn').addEventListener('click', doInstall);
  $('installBtn2').addEventListener('click', doInstall);
  $('installSheetClose').addEventListener('click', closeSheet);
  $('installDismiss').addEventListener('click', () => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs(), installDismissed: true })); } catch (e) { /* ignore */ }
    renderInstall();
  });
  renderInstall();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'pending') applyFromNotification(); });
    // When a new version takes over, reload once so the new name, look and features show up straight away.
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      if (!$('pageSheet').hidden) flushText();
      location.reload();
    });
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
        if (booted) { syncIcon(); applyFromNotification(); updateNotification(); }
      }).catch(() => {}));
  }
})();
