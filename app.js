(() => {
  'use strict';

  // Text data lives in localStorage; photos, videos and custom stickers in IndexedDB.
  // When the Me lock is on (see vault.js) both are stored scrambled.
  // Nothing in this file talks to the internet.
  const KEY = 'dayzy-v1';
  const ENC_KEY = 'dayzy-v1-enc';
  const PREFS_KEY = 'dayzy-prefs';
  const Vault = window.Vault;
  const MASCOTS = window.MASCOTS;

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
    { h: 340, d: ['💌', '💗', '🌷'], q: 'be the love letter you keep waiting for.' },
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

  const EMOJI_STICKERS = ['🌸', '💖', '⭐', '🌈', '🦋', '🍓', '☁️', '🔥', '✨', '🎀', '🍰', '🧸', '🌙', '☀️', '🍀', '💅', '📚', '🎧', '☕', '🐱', '🐶', '👑', '💯', '🫶', '🥹', '😎', '🎉', '💌', '🌻', '🪩', '🍕', '🧋'];
  const WORD_STICKERS = [
    { t: 'slay', c: '#ff5c8a' }, { t: 'main character', c: '#8d7bff' }, { t: 'core memory', c: '#ff9f43' },
    { t: 'no cap', c: '#2ec4b6' }, { t: 'vibes ✨', c: '#f15bb5' }, { t: 'iconic', c: '#4361ee' },
    { t: 'it’s giving', c: '#e76f51' }, { t: 'we move', c: '#06a77d' }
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
  const freshCycle = () => ({ periods: [], log: {}, len: 28, plen: 5, fertile: false });
  const fresh = () => ({ v: 1, lastDate: dayKey(), mascot: 'sprout', theme: prefs().theme || 'auto', birthday: '', tasks: [], days: {}, customStickers: [], bdayPopped: '', cycle: freshCycle() });

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.tasks)) return { ...fresh(), ...s };
    } catch (e) { /* fall through */ }
    // First time on this phone: bring over tasks and mascot from Little Tasks, if it was used here.
    try {
      const old = JSON.parse(localStorage.getItem('little-tasks-v1'));
      if (old && Array.isArray(old.tasks)) {
        return { ...fresh(), tasks: old.tasks, wilted: !!old.wilted,
          mascot: MASCOTS[old.mascot] ? old.mascot : 'sprout',
          lastDate: /^\d{4}-\d{2}-\d{2}$/.test(old.lastDate) ? old.lastDate : dayKey() };
      }
    } catch (e) { /* fall through */ }
    return fresh();
  }

  // With the lock on, the real data is only loaded after unlocking. Until then `booted` is false
  // and save() does nothing, so an empty placeholder can never overwrite the real journal.
  async function loadAsync() {
    if (!Vault.on) return load();
    let s = null;
    try {
      const box = JSON.parse(localStorage.getItem(ENC_KEY));
      if (box) s = JSON.parse(await Vault.decryptText(box));
    } catch (e) { s = null; }
    if (s && Array.isArray(s.tasks)) { localStorage.removeItem(KEY); return { ...fresh(), ...s }; }
    // Lock was switched on but the scrambled copy was never written (app closed mid-way): use the plain copy once.
    const plain = load();
    return plain;
  }

  let state = fresh();
  let booted = false;
  let saveChain = Promise.resolve();

  function save() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: state.theme })); } catch (e) { /* ignore */ }
    if (!booted) return;
    if (!state.cycle) state.cycle = freshCycle();
    if (Vault.on) {
      const key = Vault.key;
      if (!key) return;
      const json = JSON.stringify(state);
      saveChain = saveChain
        .then(() => Vault.encryptText(json, key))
        .then((box) => { localStorage.setItem(ENC_KEY, JSON.stringify(box)); localStorage.removeItem(KEY); })
        .catch(() => toast('Couldn’t save. Your phone storage might be full.'));
      return;
    }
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
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open('dayzy-media', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('blobs');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
    const run = (mode, fn) => open().then((db) => new Promise((res, rej) => {
      const t = db.transaction('blobs', mode);
      const req = fn(t.objectStore('blobs'));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    }));
    const urls = new Map();
    const get = (id) => run('readonly', (s) => s.get(id));
    const raw = (id, v) => run('readwrite', (s) => s.put(v, id));
    // A record is either a plain Blob, or {enc:1, iv, data, type} when the Me lock is on.
    const toBlob = async (rec) => (rec instanceof Blob ? rec : rec && rec.enc ? Vault.decryptBlob(rec) : null);
    return {
      async put(id, blob) {
        if (Vault.on && !Vault.key) throw new Error('locked');
        return raw(id, Vault.on ? await Vault.encryptBlob(blob) : blob);
      },
      del: (id) => { if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); } return run('readwrite', (s) => s.delete(id)); },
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
      // Forget every unscrambled copy kept in memory (used when the lock closes).
      forget() { urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); },
      // Scramble (toEnc = true) or unscramble every stored file with the given key.
      async migrate(toEnc, key) {
        const keys = await run('readonly', (s) => s.getAllKeys());
        for (const id of keys) {
          const rec = await get(id);
          if (toEnc && rec instanceof Blob) await raw(id, await Vault.encryptBlob(rec, key));
          else if (!toEnc && rec && rec.enc) await raw(id, await Vault.decryptBlob(rec, key));
        }
      }
    };
  })();

  // Shrinks photos so they don't eat the phone's storage.
  function shrinkImage(file, max, type = 'image/jpeg') {
    return new Promise((res, rej) => {
      const img = new Image();
      const u = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        c.toBlob((b) => (b ? res(b) : rej(new Error('no blob'))), type, 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('bad image')); };
      img.src = u;
    });
  }

  // ---------- Midnight reset (same rules as Little Tasks) ----------
  function rollover() {
    const today = dayKey();
    if (state.lastDate === today) return false;
    const gap = Math.max(1, daysBetween(state.lastDate, today));
    const dailies = state.tasks.filter((t) => t.type === 'daily' && !t.keep);
    state.wilted = dailies.length > 0 && (gap > 1 || dailies.some((t) => !t.done));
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
  // Five main tabs along the bottom. "Me" has its own row of small tabs (Today, Journal, Vibes, Cycle, Create).
  let currentTab = 'me';
  let currentSub = 'today';
  const tabListeners = [];
  document.querySelectorAll('.tabbar button').forEach((b) => b.addEventListener('click', () => {
    showTab(b.dataset.tab);
    if (b.dataset.tab === 'me' && Vault.on && !Vault.unlocked && Vault.method === 'passkey') tryUnlock();
  }));
  function showTab(name) {
    currentTab = name;
    document.querySelectorAll('.tabbar button').forEach((b) => {
      if (b.dataset.tab === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    document.querySelectorAll('.tab').forEach((t) => { t.hidden = t.id !== 'tab-' + name; });
    if (name === 'me') showSub(currentSub, true);
    tabListeners.forEach((fn) => fn(name));
    scrollTo(0, 0);
  }
  document.querySelectorAll('#meNav button').forEach((b) => b.addEventListener('click', () => showSub(b.dataset.sub)));
  function showSub(name, keepScroll) {
    currentSub = name;
    document.querySelectorAll('#meNav button').forEach((b) => {
      if (b.dataset.sub === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    document.querySelectorAll('.sub').forEach((t) => { t.hidden = t.id !== 'sub-' + name; });
    if (!booted) return;
    if (name === 'journal') renderCalendar();
    if (name === 'vibes') renderVibes();
    if (name === 'cycle') renderCycle();
    if (name === 'create' && window.DayzyCreate) window.DayzyCreate.render();
    if (!keepScroll) scrollTo(0, 0);
  }

  // ---------- Theme ----------
  const THEME_ICON = { auto: '🌓', light: '☀️', dark: '🌙' };
  function applyTheme() {
    const root = document.documentElement;
    if (state.theme === 'auto') delete root.dataset.theme; else root.dataset.theme = state.theme;
    $('themeBtn').textContent = THEME_ICON[state.theme];
    document.querySelectorAll('#themeSeg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === state.theme)));
    const dark = state.theme === 'dark' || (state.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name="theme-color"]').content = dark ? '#1b1724' : '#fdf1ea';
  }
  function setTheme(t) { state.theme = t; save(); applyTheme(); }
  $('themeBtn').addEventListener('click', () => setTheme({ auto: 'light', light: 'dark', dark: 'auto' }[state.theme]));
  document.querySelectorAll('#themeSeg button').forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.v)));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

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
    moodRow($('todayMoods'), (peekDay(tk) || {}).mood, (m) => { getDay(tk).mood = m; save(); renderToday(); if (m) toast(`${moodOf(m).e} logged for today`); });
    $('bdayBanner').hidden = !isBirthday(tk);
    renderMascot();
  }

  function renderMascot(forceNew) {
    const m = MASCOTS[state.mascot] || MASCOTS.sprout;
    const total = state.tasks.length;
    const done = state.tasks.filter((t) => t.done).length;
    const left = total - done;
    const mood = total === 0 ? 'empty' : done === 0 ? 'start' : left === 0 ? 'done' : 'some';
    const best = Math.max(0, ...state.tasks.filter((t) => t.type === 'daily').map((t) => (t.streak || 0) + (t.done ? 1 : 0)));
    const wilted = !!state.wilted && mood !== 'done';
    $('mascot').textContent = (m.face && m.face(mood, { best, wilted })) || m.emoji;
    $('mascotName').textContent = m.name;
    const lineKey = mood + (wilted ? '-wilt' : '');
    if (forceNew || lineKey !== lastMood || !lastLine) {
      lastLine = pick(wilted && m.wilt && mood !== 'empty' ? m.wilt : m[mood]);
      if (mood === 'done' && lastMood && lastMood !== 'done') { bounce(); confetti(['🎉', m.emoji]); }
    }
    lastMood = lineKey;
    $('mascotLine').textContent = lastLine.replace('{left}', left);
    $('barFill').style.width = total ? `${(done / total) * 100}%` : '0';
  }

  function bounce() { const e = $('mascot'); e.classList.remove('bounce'); void e.offsetWidth; e.classList.add('bounce'); }

  function updateCountdown() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const mins = Math.max(0, Math.ceil((midnight - now) / 60000));
    const h = Math.floor(mins / 60), mm = mins % 60;
    $('countdown').textContent = `Daily tasks reset in ${h ? h + 'h ' : ''}${mm}m`;
  }

  const findTask = (id) => state.tasks.find((t) => t.id === id);
  function toggleTask(id) { const t = findTask(id); if (!t) return; t.done = !t.done; save(); renderToday(); }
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
    bounce();
    $('mascotLine').textContent = pick(m.tap);
    setTimeout(() => renderMascot(true), 2200);
  });

  $('writeTodayBtn').addEventListener('click', () => openPage(dayKey()));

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
    moodRow($('pageMoods'), d.mood, (m) => { getDay(pageKey).mood = m; save(); renderPage(); refreshBehind(); });
    renderMedia(d);
    renderStickers();
  }

  function refreshBehind() { renderToday(); if (currentSub === 'journal') renderCalendar(); if (currentSub === 'vibes') renderVibes(); }

  function growText() { const ta = $('pageText'); ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, innerHeight * 0.5) + 'px'; }
  let textTimer = null;
  $('pageText').addEventListener('input', () => {
    growText();
    clearTimeout(textTimer);
    textTimer = setTimeout(() => { getDay(pageKey).text = $('pageText').value; save(); }, 300);
  });
  function flushText() { clearTimeout(textTimer); const v = $('pageText').value; if (v !== (peekDay(pageKey) || { text: '' }).text) { getDay(pageKey).text = v; save(); } }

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

  $('photoInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const blob = await shrinkImage(file, 1400);
      const id = 'p_' + uid();
      await media.put(id, blob);
      getDay(pageKey).media.push({ id, kind: 'photo' });
      save(); renderPage(); refreshBehind();
      toast('📷 Photo stuck on the page');
    } catch (err) { toast('Couldn’t add that photo.'); }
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
    parts.push(el('p', 'tray-sub', 'cute'));
    EMOJI_STICKERS.forEach((e) => parts.push(button('', e, { k: 'e', v: e }, 'Sticker ' + e)));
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
    } catch (err) { toast('Couldn’t use that image.'); }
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
      rec.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: rec.facing, width: { ideal: 720 }, height: { ideal: 1280 } },
        audio: true
      });
    } catch (err) {
      $('recMsg').textContent = 'Camera blocked. Allow camera and microphone for this site in your browser settings.';
      return;
    }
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
      if (cyc().fertile) {
        const ov = addDays(start, -14);
        if (k >= addDays(ov, -5) && k <= addDays(ov, 1)) return k === ov ? 'ovul' : 'fert';
      }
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
      b.setAttribute('aria-label', fmt(k, { weekday: 'long', day: 'numeric', month: 'long' }) + (kind === 'period' ? ', period' : kind === 'pred' ? ', predicted period' : kind ? ', fertile window estimate' : ''));
      b.addEventListener('click', () => { cycleSel = k; renderCycle(); });
      return b;
    }));
    $('cycLegendFert').hidden = !c.fertile;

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
    $('cycFertile').checked = !!c.fertile;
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
  $('cycFertile').addEventListener('change', (e) => { cyc().fertile = e.target.checked; save(); renderCycle(); });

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

  // Asks for a new PIN twice. Resolves with the PIN, or null if the sheet is closed.
  function askNewPin() {
    return new Promise((resolve) => {
      let first = null, done = false;
      const sheet = $('pinSheet');
      const finish = (v) => { if (done) return; done = true; resolve(v); };
      sheet.addEventListener('closed', () => finish(null), { once: true });
      const step = () => pinPad($('pinSheetPad'), async (code) => {
        if (!first) { first = code; pinPad($('pinSheetPad'), check, 'Type the same PIN again'); return true; }
        return true;
      }, 'Choose a 4–6 digit PIN (6 is safer)');
      const check = async (code) => {
        if (code !== first) { first = null; step(); return 'They didn’t match. Start again.'; }
        finish(code); closeSheet(); return true;
      };
      step();
      openSheet(sheet);
    });
  }

  function showLocked(locked) {
    $('meLock').hidden = !locked;
    $('meBody').hidden = locked;
    if (!locked) return;
    const pin = Vault.method === 'pin';
    $('unlockBtn').hidden = pin;
    $('lockPad').hidden = !pin;
    $('lockHint').textContent = pin ? 'Enter your Dayzy PIN to open your journal, tasks and cycle.' : 'Use Face ID, your fingerprint or your phone passcode.';
    if (pin) pinPad($('lockPad'), async (code) => { if (!(await Vault.unlockPin(code))) return false; await afterUnlock(); return true; });
  }

  let unlocking = false;
  async function tryUnlock() {
    if (unlocking || Vault.unlocked) return;
    unlocking = true; $('unlockBtn').disabled = true;
    const ok = await Vault.unlockPasskey();
    unlocking = false; $('unlockBtn').disabled = false;
    if (ok) await afterUnlock(); else toast('Still locked. Tap Unlock to try again.');
  }
  $('unlockBtn').addEventListener('click', tryUnlock);

  async function afterUnlock() {
    state = await loadAsync();
    booted = true;
    rollover(); save(); lastLine = '';
    applyTheme(); renderToday(); updateCountdown();
    showLocked(false); showSub(currentSub, true);
    if (!$('settingsSheet').hidden) renderSettings();
  }

  Vault.onLock(() => {
    // Save the latest writing while the key still exists, then drop everything from memory.
    if (!$('pageSheet').hidden) flushText();
    save();
    booted = false;
    while (sheets.length) { const n = sheets.pop(); n.hidden = true; n.dispatchEvent(new Event('closed')); }
    document.body.classList.remove('locked');
    state = fresh(); media.forget();
    ['calGrid', 'pixels', 'pageMedia', 'stickerLayer', 'cycGrid', 'cycHist', 'trayGrid'].forEach((id) => $(id).replaceChildren());
    $('pageText').value = '';
    if (window.DayzyCreate) window.DayzyCreate.clear();
    renderToday(); showLocked(true);
  });

  async function turnLockOn() {
    let res = null;
    if (await Vault.passkeyAvailable()) {
      res = await Vault.setupPasskey();
      if (!res.ok && res.reason === 'cancelled') { toast('Lock not turned on.'); return; }
      if (!res.ok) toast('This phone can’t use Face ID for this yet, so let’s set a PIN instead.');
    }
    if (!res || !res.ok) {
      const pin = await askNewPin();
      if (!pin) { toast('Lock not turned on.'); return; }
      res = await Vault.setupPin(pin);
    }
    flushText();
    // Order matters: save the wrapped key first, then the scrambled copies, then delete the plain copy.
    Vault.commit(res.cfg, res.key);
    const box = await Vault.encryptText(JSON.stringify(state), res.key);
    localStorage.setItem(ENC_KEY, JSON.stringify(box));
    try { await media.migrate(true, res.key); } catch (e) { /* the rest get scrambled next time */ }
    localStorage.removeItem(KEY);
    renderSettings();
    confetti(['🔒', '✨']);
    toast('🔒 Me is locked and scrambled on this phone.');
  }

  async function turnLockOff() {
    if (!Vault.unlocked) { toast('Unlock Me first.'); return; }
    if (!confirm('Turn off the lock? Your journal, tasks, cycle, photos and videos will be stored unscrambled again.')) return;
    const key = Vault.key;
    await saveChain;
    localStorage.setItem(KEY, JSON.stringify(state));
    await media.migrate(false, key);
    Vault.turnOff();
    localStorage.removeItem(ENC_KEY);
    renderSettings();
    toast('Lock turned off.');
  }

  $('lockToggle').addEventListener('click', () => (Vault.on ? turnLockOff() : turnLockOn()));
  $('lockNow').addEventListener('click', () => { closeSheet(); setTimeout(() => { Vault.lock(); showTab('me'); }, 50); });
  $('lockTimeout').addEventListener('change', (e) => { Vault.timeout = +e.target.value; });

  // ================= SETTINGS =================
  function renderSettings() {
    // Settings that hold private stuff only show when Me is open.
    document.querySelectorAll('.me-only').forEach((n) => { n.hidden = !booted; });
    $('settingsLockedNote').hidden = booted;
    if (booted) { renderPicker(); renderBirthday(); }
    const on = Vault.on;
    $('lockState').textContent = !on ? 'Off. Anyone holding your unlocked phone can open Me.'
      : Vault.method === 'passkey' ? 'On. Me opens with Face ID, your fingerprint or your phone passcode. Everything in Me is scrambled on this phone.'
        : 'On. Me opens with your Dayzy PIN. Everything in Me is scrambled on this phone.';
    $('lockToggle').textContent = on ? 'Turn lock off' : '🔒 Turn lock on';
    $('lockToggle').disabled = on && !booted;
    $('lockNow').hidden = !on || !booted;
    $('lockTimeoutRow').hidden = !on;
    $('lockTimeout').value = String(Vault.timeout);
  }
  $('settingsBtn').addEventListener('click', () => { renderSettings(); openSheet($('settingsSheet')); });
  $('settingsClose').addEventListener('click', closeSheet);

  function renderPicker() {
    const box = $('mascotPicker');
    box.replaceChildren(...Object.entries(MASCOTS).map(([id, m]) => {
      const b = el('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(id === state.mascot));
      b.append(el('span', 'emo', m.emoji), el('span', 'nm', m.name));
      b.addEventListener('click', () => { state.mascot = id; save(); lastLine = ''; renderPicker(); renderToday(); bounce(); });
      return b;
    }));
  }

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
    let text = JSON.stringify(state, null, 2);
    if (Vault.on) {
      // A locked journal never leaves the phone unscrambled: the backup gets its own password.
      const pw = prompt('Choose a password for this backup file. You’ll need it to restore. (It can be different from your lock.)');
      if (!pw) return;
      text = JSON.stringify(await Vault.passwordEncrypt(text, pw));
    }
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `dayzy-backup-${dayKey()}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('importInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      let data = JSON.parse(await file.text());
      if (data && data.dayzyEncrypted) {
        const pw = prompt('This backup has a password. Type it to restore:');
        if (!pw) return;
        try { data = JSON.parse(await Vault.passwordDecrypt(data, pw)); }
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
        cycle.fertile = !!c.fertile;
      }
      const n = Object.keys(days).length;
      if (!confirm(`Replace everything with this backup? (${tasks.length} tasks, ${n} journal days)`)) return;
      state = {
        ...fresh(),
        mascot: MASCOTS[data.mascot] ? data.mascot : state.mascot,
        theme: ['auto', 'light', 'dark'].includes(data.theme) ? data.theme : state.theme,
        birthday: /^\d{2}-\d{2}$/.test(data.birthday) ? data.birthday : '',
        lastDate: /^\d{4}-\d{2}-\d{2}$/.test(data.lastDate) ? data.lastDate : dayKey(),
        tasks, days, cycle
      };
      rollover(); save(); lastLine = ''; applyTheme(); renderToday(); renderPicker(); renderBirthday();
      toast('Backup restored ✓');
    } catch (err) { toast('That file isn’t a Dayzy backup.'); }
  });

  $('wipeBtn').addEventListener('click', () => {
    if (!confirm('Delete EVERYTHING: tasks, journal pages, photos and videos? This can’t be undone.')) return;
    const ids = [...state.customStickers, ...Object.values(state.days).flatMap((d) => d.media.map((m) => m.id))];
    ids.forEach((id) => media.del(id).catch(() => {}));
    state = { ...fresh(), mascot: state.mascot, theme: state.theme };
    save(); lastLine = ''; renderToday(); renderPicker(); renderBirthday();
    toast('All cleared. Fresh start 🌱');
  });

  // ================= START =================
  function tick() {
    if (booted && rollover()) { lastLine = ''; renderToday(); }
    updateCountdown();
  }

  // Little helpers other files (create.js, social.js) use.
  window.Dayzy = {
    MOODS, moodOf, el, $, toast, confetti, openSheet, closeSheet, dayKey, parseKey, shrinkImage, uid, pick,
    get unlocked() { return booted; },
    todayMood: () => (booted ? (peekDay(dayKey()) || {}).mood || '' : ''),
    journalPhotos(prefix = '') {
      if (!booted) return [];
      return Object.entries(state.days).filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => (a < b ? 1 : -1))
        .flatMap(([k, d]) => d.media.filter((m) => m.kind === 'photo').map((m) => ({ day: k, id: m.id })));
    },
    monthSummary(prefix) {
      const days = booted ? Object.entries(state.days).filter(([k]) => k.startsWith(prefix)).map(([, d]) => d) : [];
      const counts = {};
      days.forEach((d) => { if (d.mood) counts[d.mood] = (counts[d.mood] || 0) + 1; });
      const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
      const sentences = days.flatMap((d) => d.text.split(/(?<=[.!?])\s+|\n+/)).map((x) => x.trim()).filter((x) => x.length > 12 && x.length < 90);
      return { pages: days.filter(dayHasStuff).length, top: top ? moodOf(top) : null, line: sentences.length ? pick(sentences) : '', photos: days.reduce((n, d) => n + d.media.filter((m) => m.kind === 'photo').length, 0) };
    },
    mediaUrl: (id) => media.url(id),
    mediaBlob: (id) => media.blob(id),
    async addPhotoToDay(blob, k = dayKey()) {
      if (!booted) throw new Error('locked');
      const id = 'p_' + uid();
      await media.put(id, blob);
      getDay(k).media.push({ id, kind: 'photo' });
      save(); refreshBehind();
    },
    onTab(fn) { tabListeners.push(fn); },
    showTab,
    // One shared pop-up sheet for the other tabs.
    openX(title, ...nodes) { $('xSheetTitle').textContent = title; $('xSheetBody').replaceChildren(...nodes.filter(Boolean)); $('xSheetBody').scrollTop = 0; if ($('xSheet').hidden) openSheet($('xSheet')); },
    closeX() { if (!$('xSheet').hidden) closeSheet(); }
  };
  $('pinSheetClose').addEventListener('click', closeSheet);
  $('xSheetClose').addEventListener('click', closeSheet);

  applyTheme();
  if (Vault.on) showLocked(true);
  else { state = load(); booted = true; showLocked(false); rollover(); save(); }
  renderToday();
  updateCountdown();
  showTab('me');
  setInterval(tick, 20000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!$('pageSheet').hidden) flushText(); } else tick(); });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
