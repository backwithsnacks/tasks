// For You, Style, Explore and Friends.
// Phase 1: everything here is stored only on this phone. Sample content (places, reviews, shared outfits,
// friends) comes from data.js. In phase 2 the shared parts move to a server.
(() => {
  'use strict';
  const D = window.Dayzy, DATA = window.DAYZY_DATA;
  const { el, $, toast } = D;
  const KEY = 'dayzy-social-v1';

  const fresh = () => ({
    mood: '', fySeg: 'movies', styleSeg: 'closet', exSeg: 'cafe', occ: 'college',
    ratings: {}, pantry: [], closet: [], savedLooks: [], posts: [], liked: {},
    reviews: {}, mustVotes: {}, extraMusts: {}, userPlaces: [],
    anon: 'anon ' + D.pick(['🦊', '🐼', '🐰', '🦉', '🐝', '🐨', '🐙', '🦋', '🐸', '🌙', '🐧', '🐣']),
    code: 'DZY-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
    friends: [], groups: [], msgs: {}
  });
  let S;
  try { S = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) { S = fresh(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Couldn’t save. Storage might be full.'); } };
  save();

  // ---------- small helpers ----------
  const btn = (label, cls, fn, aria) => { const b = el('button', cls || '', label); b.type = 'button'; if (aria) b.setAttribute('aria-label', aria); if (fn) b.addEventListener('click', fn); return b; };
  const link = (label, href, cls) => { const a = el('a', cls || 'link-btn', label); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
  const card = (...kids) => { const c = el('section', 'card'); c.append(...kids.filter(Boolean)); return c; };
  const h = (tag, text, cls) => el(tag, cls || '', text);
  function seg(options, current, onPick, cls = 'seg-tabs') {
    const box = el('div', cls);
    options.forEach(([id, label]) => {
      const b = btn(label, '', () => onPick(id));
      b.setAttribute('aria-pressed', String(current === id));
      box.append(b);
    });
    return box;
  }
  function chips(options, isOn, onToggle) {
    const box = el('div', 'chips');
    options.forEach(([id, label]) => {
      const b = btn(label, 'chip', () => onToggle(id));
      b.setAttribute('aria-pressed', String(!!isOn(id)));
      box.append(b);
    });
    return box;
  }
  function stars(value, onPick, label) {
    const box = el('div', 'stars');
    box.setAttribute('role', 'radiogroup');
    box.setAttribute('aria-label', label || 'Your rating');
    for (let i = 1; i <= 5; i++) {
      const b = btn(i <= value ? '★' : '☆', i <= value ? 'on' : '', () => onPick(i === value ? 0 : i), `${i} star${i > 1 ? 's' : ''}`);
      box.append(b);
    }
    return box;
  }
  // A steady made-up "community" score per title, clearly labelled as a sample.
  const sampleScore = (s) => { let x = 0; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return { r: (3.9 + (x % 10) / 10).toFixed(1), n: 40 + (x % 900) }; };
  const enc = encodeURIComponent;
  const banner = (text) => { const p = el('p', 'preview-note', text); return p; };

  // ---------- plain photo store for Style (not part of the private Me lock) ----------
  const pics = (() => {
    let dbp; const urls = new Map();
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open('dayzy-style', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('blobs');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    }));
    const run = (mode, fn) => open().then((db) => new Promise((res, rej) => {
      const t = db.transaction('blobs', mode); const q = fn(t.objectStore('blobs'));
      t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error);
    }));
    return {
      put: (id, b) => run('readwrite', (s) => s.put(b, id)),
      del: (id) => { if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); } return run('readwrite', (s) => s.delete(id)); },
      async url(id) { if (urls.has(id)) return urls.get(id); const b = await run('readonly', (s) => s.get(id)); if (!b) return ''; const u = URL.createObjectURL(b); urls.set(id, u); return u; }
    };
  })();
  const imgOf = (id, alt) => { const i = el('img'); i.alt = alt || ''; i.loading = 'lazy'; pics.url(id).then((u) => { if (u) i.src = u; }); return i; };
  function pickFile(cb) {
    const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.addEventListener('change', () => { const f = inp.files[0]; if (f) cb(f); });
    inp.click();
  }

  // =====================================================================
  // FOR YOU
  // =====================================================================
  function currentMood() { return S.mood || D.todayMood() || 'happy'; }

  function renderForYou() {
    const root = $('tab-foryou');
    const mood = currentMood();
    const m = D.moodOf(mood);
    const moodBox = el('div', 'mood-row');
    D.MOODS.forEach((x) => {
      const b = btn('', '', () => { S.mood = x.id; save(); renderForYou(); });
      b.style.setProperty('--mc', x.c);
      b.setAttribute('aria-pressed', String(x.id === mood));
      b.setAttribute('aria-label', x.label);
      b.append(el('span', '', x.e), document.createTextNode(x.label));
      moodBox.append(b);
    });
    const head = card(h('h2', 'what are you in the mood for?'),
      el('p', 'hint', D.todayMood() && !S.mood ? `Picked from today’s journal mood (${m.e} ${m.label}). Tap another to change.` : 'Pick a mood and everything below changes.'),
      moodBox);

    const tabs = seg([['movies', '🎬 Movies'], ['books', '📚 Books'], ['music', '🎧 Music'], ['meals', '🍳 Meals']], S.fySeg, (id) => { S.fySeg = id; save(); renderForYou(); });
    let body;
    if (S.fySeg === 'movies') body = movieList(mood);
    else if (S.fySeg === 'books') body = bookList(mood);
    else if (S.fySeg === 'music') body = musicList(mood);
    else body = mealMaker(mood);
    root.replaceChildren(head, tabs, body);
  }

  function rateRow(kind, title) {
    const r = (S.ratings[kind] || {})[title] || 0;
    const sc = sampleScore(title);
    const row = el('div', 'rate-row');
    row.append(stars(r, (v) => { S.ratings[kind] = S.ratings[kind] || {}; if (v) S.ratings[kind][title] = v; else delete S.ratings[kind][title]; save(); renderForYou(); if (v) toast(`Rated ${'★'.repeat(v)}`); }, `Rate ${title}`),
      el('span', 'hint', `community ${sc.r}★ · ${sc.n} ratings (sample)`));
    return row;
  }

  function movieList(mood) {
    const list = el('div', 'stack');
    DATA.movies[mood].forEach((mv) => {
      const c = el('article', 'pick-card');
      c.append(el('div', 'pick-ico', '🎬'));
      const info = el('div', 'pick-info');
      info.append(h('h3', mv.t), el('p', 'hint', `${mv.y} · ${mv.l} · ${mv.why}`), rateRow('movie', mv.t),
        link('🔍 Where to watch', `https://www.google.com/search?q=${enc(`${mv.t} ${mv.y} movie where to watch`)}`));
      c.append(info);
      list.append(c);
    });
    return list;
  }

  function bookList(mood) {
    const list = el('div', 'stack');
    DATA.books[mood].forEach((bk) => {
      const c = el('article', 'pick-card');
      c.append(el('div', 'pick-ico book', '📖'));
      const info = el('div', 'pick-info');
      info.append(h('h3', bk.t), el('p', 'hint', `${bk.a} · ${bk.why}`), rateRow('book', bk.t),
        link('🔍 Look it up', `https://www.google.com/search?tbm=bks&q=${enc(`${bk.t} ${bk.a}`)}`));
      c.append(info);
      list.append(c);
    });
    return list;
  }

  function musicList(mood) {
    const list = el('div', 'stack');
    const m = D.moodOf(mood);
    list.append(el('p', 'hint', `${m.e} songs for feeling ${m.label}. Each button opens a search in that app.`));
    DATA.music[mood].forEach(([song, artist], i) => {
      const c = el('article', 'song');
      c.append(el('span', 'song-n', String(i + 1)));
      const info = el('div', 'pick-info');
      info.append(h('b', song), el('p', 'hint', artist));
      const links = el('div', 'song-links');
      links.append(link('Spotify', `https://open.spotify.com/search/${enc(song + ' ' + artist)}`, 'link-btn sp'),
        link('YouTube', `https://music.youtube.com/search?q=${enc(song + ' ' + artist)}`, 'link-btn yt'));
      c.append(info, links);
      list.append(c);
    });
    return list;
  }

  function mealMaker(mood) {
    const box = el('div');
    const have = new Set(S.pantry);
    const pantry = chips(DATA.ingredients.map(([n, e]) => [n, `${e} ${n}`]), (id) => have.has(id), (id) => {
      if (have.has(id)) S.pantry = S.pantry.filter((x) => x !== id); else S.pantry.push(id);
      save(); renderForYou();
    });
    box.append(card(h('h2', 'what’s in your kitchen?'), el('p', 'hint', 'Tap what you have. Salt, oil and basic masalas are assumed.'), pantry,
      S.pantry.length ? btn('Clear all', 'ghost small', () => { S.pantry = []; save(); renderForYou(); }) : null));

    const comfy = ['sad', 'stressed', 'tired'].includes(mood);
    const scored = DATA.recipes.map((r) => {
      const missing = r.need.filter((x) => !have.has(x));
      const extras = r.opt.filter((x) => have.has(x)).length;
      const bonus = comfy && r.tags.some((t) => ['comfort', 'sweet', 'treat'].includes(t)) ? 0.5 : 0;
      return { r, missing, score: -missing.length * 10 + extras + bonus };
    }).sort((a, b) => b.score - a.score);
    const can = scored.filter((x) => !x.missing.length);
    const almost = scored.filter((x) => x.missing.length === 1);

    const recipeRow = ({ r, missing }) => {
      const b = btn('', 'recipe', () => openRecipe(r));
      b.append(el('span', 'pick-ico', r.e));
      const info = el('span', 'pick-info');
      info.append(h('b', r.n), el('span', 'hint', missing.length ? `missing: ${missing.join(', ')}` : `${r.min} min · ${r.tags.join(' · ')}`));
      b.append(info, el('span', 'chev', '›'));
      return b;
    };
    if (!S.pantry.length) box.append(el('p', 'empty center', 'Pick a few ingredients above and meal ideas show up here 🍳'));
    else {
      box.append(h('h2', can.length ? `you can make ${can.length} thing${can.length > 1 ? 's' : ''} ✨` : 'nothing complete yet', 'section-title'));
      const l1 = el('div', 'stack'); can.forEach((x) => l1.append(recipeRow(x))); box.append(l1);
      if (almost.length) {
        box.append(h('h2', 'just one thing missing', 'section-title'));
        const l2 = el('div', 'stack'); almost.slice(0, 6).forEach((x) => l2.append(recipeRow(x))); box.append(l2);
      }
    }
    return box;
  }

  function openRecipe(r) {
    const have = new Set(S.pantry);
    const ing = el('ul', 'ing');
    [...r.need.map((x) => [x, true]), ...r.opt.map((x) => [x, false])].forEach(([x, req]) => {
      const li = el('li', have.has(x) ? 'have' : '', `${have.has(x) ? '✓' : req ? '✗' : '+'} ${x}${req ? '' : ' (optional)'}`);
      ing.append(li);
    });
    const steps = el('ol', 'steps'); r.steps.forEach((s) => steps.append(el('li', '', s)));
    D.openX(`${r.e} ${r.n}`, el('p', 'hint', `${r.min} min · ${r.tags.join(' · ')}`), card(h('h3', 'ingredients'), ing), card(h('h3', 'steps'), steps));
  }

  // =====================================================================
  // STYLE
  // =====================================================================
  const CATS = [['top', '👚 Tops'], ['bottom', '👖 Bottoms'], ['dress', '👗 Dresses'], ['layer', '🧥 Layers'], ['shoes', '👟 Shoes'], ['bag', '👜 Bags'], ['acc', '📿 Accessories']];
  const CAT_E = { top: '👚', bottom: '👖', dress: '👗', layer: '🧥', shoes: '👟', bag: '👜', acc: '📿' };
  const COLORS = [['black', '#222'], ['white', '#fafafa'], ['grey', '#9a9a9a'], ['beige', '#e3d3b8'], ['brown', '#8a5a3c'], ['navy', '#24345e'], ['denim', '#5b7fae'],
    ['blue', '#4f8de0'], ['green', '#5bb37a'], ['red', '#e0484d'], ['pink', '#ff8fb1'], ['purple', '#9b7be0'], ['yellow', '#f5cf4b'], ['orange', '#f28c3b'], ['print', 'conic-gradient(#ff8fb1,#f5cf4b,#5bb37a,#4f8de0,#ff8fb1)']];
  const NEUTRAL = new Set(['black', 'white', 'grey', 'beige', 'brown', 'navy', 'denim']);
  const colorCss = (c) => (COLORS.find((x) => x[0] === c) || ['', '#ccc'])[1];
  let closetFilter = '';
  let lastLooks = null;

  function renderStyle() {
    const root = $('tab-style');
    const tabs = seg([['closet', '👚 My closet'], ['pick', '✨ Pick outfit'], ['feed', '🌍 Shared looks']], S.styleSeg, (id) => { S.styleSeg = id; save(); renderStyle(); });
    let body;
    if (S.styleSeg === 'closet') body = closetView();
    else if (S.styleSeg === 'pick') body = pickView();
    else body = feedView();
    root.replaceChildren(tabs, body);
  }

  // ----- closet -----
  function closetView() {
    const box = el('div');
    const add = btn('📸 Add clothes', 'big-btn', () => pickFile(async (f) => {
      try { const b = await D.shrinkImage(f, 900); itemForm(null, b); } catch (e) { toast('Couldn’t use that photo.'); }
    }));
    box.append(add);
    if (!S.closet.length) {
      box.append(card(h('h2', 'your closet is empty'),
        el('p', 'hint', 'Take a photo of each piece of clothing (flat on the bed or on a hanger works best), then tag it. Then “Pick outfit” mixes them for you.'),
        btn('👀 Try it with a sample closet', 'pill-btn', addSampleCloset)));
      return box;
    }
    const counts = Object.fromEntries(CATS.map(([c]) => [c, S.closet.filter((x) => x.cat === c).length]));
    box.append(chips([['', `All ${S.closet.length}`], ...CATS.filter(([c]) => counts[c]).map(([c, l]) => [c, `${l} ${counts[c]}`])], (id) => closetFilter === id, (id) => { closetFilter = id; renderStyle(); }));
    const grid = el('div', 'closet-grid');
    S.closet.filter((x) => !closetFilter || x.cat === closetFilter).forEach((it) => {
      const b = btn('', 'closet-item', () => itemForm(it));
      b.append(itemThumb(it), el('span', 'ci-label', it.name || it.cat));
      grid.append(b);
    });
    box.append(grid);
    if (S.closet.some((x) => x.sample)) box.append(btn('Remove sample items', 'ghost small', () => { S.closet = S.closet.filter((x) => !x.sample); save(); renderStyle(); }));
    return box;
  }

  function itemThumb(it) {
    const t = el('span', 'thumb');
    if (it.pic) t.append(imgOf(it.pic, it.name || it.cat));
    else { t.classList.add('emoji'); t.style.setProperty('--ic', colorCss(it.color)); t.textContent = CAT_E[it.cat]; }
    const dot = el('i', 'cdot'); dot.style.background = colorCss(it.color); t.append(dot);
    return t;
  }

  function itemForm(it, newBlob) {
    const draft = it ? { ...it, occ: [...it.occ] } : { id: 'c_' + D.uid(), cat: 'top', color: 'black', occ: [], name: '' };
    const preview = el('div', 'item-preview');
    if (newBlob) { const i = el('img'); i.alt = ''; i.src = URL.createObjectURL(newBlob); preview.append(i); }
    else preview.append(itemThumb(draft));
    const name = el('input'); name.type = 'text'; name.placeholder = 'Name (optional), e.g. “white linen shirt”'; name.value = draft.name; name.maxLength = 40; name.className = 'text-in';
    const draw = () => D.openX(it ? 'edit item' : 'new item', preview, name,
      h('h3', 'type', 'mini'), chips(CATS, (c) => draft.cat === c, (c) => { draft.cat = c; draw(); }),
      h('h3', 'main colour', 'mini'), colorPicker(draft.color, (c) => { draft.color = c; draw(); }),
      h('h3', 'good for (pick any)', 'mini'), chips(DATA.occasions.map(([o, e]) => [o, `${e} ${o}`]), (o) => draft.occ.includes(o), (o) => { draft.occ = draft.occ.includes(o) ? draft.occ.filter((x) => x !== o) : [...draft.occ, o]; draw(); }),
      el('div', 'row end', ''),
      btn(it ? 'Save changes' : 'Add to closet', 'big-btn', async () => {
        draft.name = name.value.trim();
        if (newBlob) { await pics.put(draft.id, newBlob); draft.pic = draft.id; }
        if (it) Object.assign(it, draft); else S.closet.unshift(draft);
        save(); D.closeX(); renderStyle(); toast(it ? 'Saved ✓' : `${CAT_E[draft.cat]} Added to your closet`);
      }),
      it ? btn('Delete from closet', 'danger-btn', () => { if (!confirm('Delete this item?')) return; S.closet = S.closet.filter((x) => x !== it); if (it.pic) pics.del(it.pic).catch(() => {}); save(); D.closeX(); renderStyle(); }) : null);
    draw();
  }

  function colorPicker(cur, onPick) {
    const box = el('div', 'colors');
    COLORS.forEach(([c, css]) => {
      const b = btn('', 'color-dot', () => onPick(c), c);
      b.style.background = css;
      b.setAttribute('aria-pressed', String(cur === c));
      b.title = c;
      box.append(b);
    });
    return box;
  }

  function addSampleCloset() {
    const s = (cat, color, name, occ) => ({ id: 'c_' + D.uid(), cat, color, name, occ, sample: true });
    S.closet.push(
      s('top', 'white', 'white shirt', ['college', 'café', 'date']), s('top', 'pink', 'pink puff-sleeve top', ['café', 'date']),
      s('top', 'black', 'black tee', ['college', 'travel', 'party']), s('top', 'yellow', 'mustard kurta', ['festive']),
      s('bottom', 'denim', 'straight jeans', ['college', 'café', 'travel', 'date']), s('bottom', 'beige', 'wide-leg trousers', ['college', 'café']),
      s('bottom', 'black', 'pleated skirt', ['party', 'date']), s('bottom', 'white', 'palazzo', ['festive']),
      s('dress', 'purple', 'lilac slip dress', ['party', 'date']), s('dress', 'print', 'floral sundress', ['café', 'travel']),
      s('layer', 'beige', 'beige blazer', ['college', 'date']), s('layer', 'grey', 'grey cardigan', ['café', 'college', 'travel']),
      s('shoes', 'white', 'white sneakers', ['college', 'café', 'travel']), s('shoes', 'black', 'black heels', ['party', 'date']),
      s('shoes', 'brown', 'kolhapuris', ['festive', 'café']), s('bag', 'brown', 'tote bag', ['college', 'travel']),
      s('bag', 'black', 'mini bag', ['party', 'date', 'café']), s('acc', 'yellow', 'gold jhumkas', ['festive', 'party']));
    save(); renderStyle(); toast('Sample closet added. Now try “Pick outfit” ✨');
  }

  // ----- outfit picker -----
  function colorScore(a, b) {
    if (!a || !b) return 0;
    const na = NEUTRAL.has(a), nb = NEUTRAL.has(b);
    if (a === 'print' && b === 'print') return -3;
    if (a === b) return na ? 0.3 : 0.6;               // tonal look
    if (na && nb) return 1;                           // all neutrals always work
    if (na || nb) return a === 'print' || b === 'print' ? 1.2 : 1.5; // neutral + one pop of colour
    return -1.5;                                      // two different bright colours: risky
  }
  function makeLooks(occ) {
    const fits = (x) => !x.occ.length || x.occ.includes(occ);
    const by = (cat) => S.closet.filter((x) => x.cat === cat && fits(x));
    const tops = by('top'), bottoms = by('bottom'), dresses = by('dress'), shoes = by('shoes'), layers = by('layer'), bags = by('bag'), accs = by('acc');
    const bases = [];
    tops.forEach((t) => bottoms.forEach((b) => bases.push({ items: [t, b], score: colorScore(t.color, b.color) })));
    dresses.forEach((d) => bases.push({ items: [d], score: 1.2 }));
    if (!bases.length) return null;
    bases.forEach((x) => { x.score += Math.random() * 1.2; });
    bases.sort((a, b) => b.score - a.score);
    const looks = [];
    const used = new Set();
    for (const base of bases) {
      if (looks.length >= 3) break;
      const key = base.items.map((i) => i.id).join();
      if (used.has(key) || base.items.some((i) => looks.some((l) => l.items[0] === i))) continue;
      used.add(key);
      const main = base.items.map((i) => i.color);
      const best = (list) => list.map((x) => ({ x, s: Math.max(...main.map((c) => colorScore(c, x.color))) + Math.random() })).sort((a, b) => b.s - a.s)[0];
      const items = [...base.items];
      const sh = best(shoes); if (sh) items.push(sh.x);
      if (layers.length && ['college', 'café', 'date', 'travel'].includes(occ) && Math.random() < 0.6) { const l = best(layers); if (l) items.push(l.x); }
      if (bags.length) { const g = best(bags); if (g) items.push(g.x); }
      if (accs.length && ['party', 'festive', 'date'].includes(occ)) { const a = best(accs); if (a) items.push(a.x); }
      const colours = [...new Set(items.map((i) => i.color))];
      const pops = colours.filter((c) => !NEUTRAL.has(c));
      const why = pops.length === 0 ? 'all neutrals: clean and easy' : pops.length === 1 ? `neutrals with a pop of ${pops[0]}` : 'colourful and bold';
      looks.push({ items, why });
    }
    return looks;
  }

  function pickView() {
    const box = el('div');
    box.append(card(h('h2', 'where are you going?'),
      chips(DATA.occasions.map(([o, e]) => [o, `${e} ${o}`]), (o) => S.occ === o, (o) => { S.occ = o; lastLooks = null; save(); renderStyle(); })));
    const hasBase = S.closet.some((x) => x.cat === 'dress') || (S.closet.some((x) => x.cat === 'top') && S.closet.some((x) => x.cat === 'bottom'));
    if (!hasBase) {
      box.append(card(el('p', '', 'Add at least one top and one bottom (or a dress) to your closet first.'),
        btn('Go to my closet', 'pill-btn', () => { S.styleSeg = 'closet'; save(); renderStyle(); }),
        btn('👀 Use a sample closet', 'ghost small', addSampleCloset)));
    } else {
      if (!lastLooks || lastLooks.occ !== S.occ) lastLooks = { occ: S.occ, looks: makeLooks(S.occ) };
      const looks = lastLooks.looks;
      if (!looks || !looks.length) box.append(el('p', 'empty', `Nothing in your closet is tagged for ${S.occ} yet. Tag some items, or leave tags empty to use them everywhere.`));
      else {
        looks.forEach((lk, i) => {
          const c = el('article', 'look');
          const grid = el('div', 'look-grid');
          lk.items.forEach((it) => { const cell = el('div', 'look-cell'); cell.append(itemThumb(it), el('small', '', it.name || it.cat)); grid.append(cell); });
          const savedKey = lk.items.map((x) => x.id).join();
          const saved = S.savedLooks.some((s) => s.key === savedKey);
          c.append(el('div', 'look-head', `Look ${i + 1}`), grid, el('p', 'hint', `💡 ${lk.why}`),
            btn(saved ? '♥ Saved' : '♡ Save look', 'pill-btn small', () => {
              if (saved) S.savedLooks = S.savedLooks.filter((s) => s.key !== savedKey);
              else S.savedLooks.unshift({ key: savedKey, ids: lk.items.map((x) => x.id), occ: S.occ, at: D.dayKey() });
              save(); renderStyle();
            }));
          box.append(c);
        });
        box.append(btn('🔀 Shuffle', 'big-btn alt', () => { lastLooks = null; renderStyle(); }));
      }
    }
    // Saved looks
    const saved = S.savedLooks.map((s) => ({ ...s, items: s.ids.map((id) => S.closet.find((x) => x.id === id)).filter(Boolean) })).filter((s) => s.items.length);
    if (saved.length) {
      const row = el('div', 'saved-row');
      saved.slice(0, 10).forEach((s) => { const c = el('div', 'saved-look'); s.items.slice(0, 4).forEach((it) => c.append(itemThumb(it))); c.append(el('small', '', s.occ)); row.append(c); });
      box.append(h('h2', '♥ saved looks', 'section-title'), row);
    }
    // Reference looks from the shared feed
    const refs = allFeed().filter((f) => f.occ === S.occ).slice(0, 4);
    if (refs.length) {
      box.append(h('h2', `reference looks for ${S.occ}`, 'section-title'), el('p', 'hint', 'From the shared looks feed (anonymous).'));
      const g = el('div', 'feed-grid'); refs.forEach((f) => g.append(feedCard(f))); box.append(g);
    }
    return box;
  }

  // ----- shared looks feed -----
  let feedOcc = '';
  const allFeed = () => [...S.posts.map((p) => ({ ...p, mine: true })), ...DATA.feed.map((f, i) => ({ ...f, id: 'sample' + i }))];

  function feedCard(f) {
    const c = el('article', 'feed-card');
    const art = el('div', 'feed-art');
    if (f.pic) art.append(imgOf(f.pic, 'Outfit photo'));
    else {
      art.style.background = `linear-gradient(160deg, ${f.bg[0]}, ${f.bg[1]})`;
      f.items.forEach((e, i) => { const s = el('span', '', e); s.style.setProperty('--i', i); art.append(s); });
    }
    const liked = !!S.liked[f.id];
    const like = btn(`${liked ? '♥' : '♡'} ${(f.likes || 0) + (liked ? 1 : 0)}`, 'like' + (liked ? ' on' : ''), () => { if (liked) delete S.liked[f.id]; else S.liked[f.id] = 1; save(); renderStyle(); }, liked ? 'Unlike' : 'Like');
    const meta = el('div', 'feed-meta');
    meta.append(el('p', 'cap', f.cap || ''), el('div', 'feed-foot'));
    meta.lastChild.append(el('span', 'hint', `${f.mine ? 'you (anon)' : 'anon'} · ${f.occ}`), like);
    c.append(art, meta);
    if (f.mine) c.append(btn('✕', 'rm', () => { if (!confirm('Delete your post?')) return; S.posts = S.posts.filter((p) => p.id !== f.id); pics.del(f.pic).catch(() => {}); save(); renderStyle(); }, 'Delete post'));
    return c;
  }

  function feedView() {
    const box = el('div');
    box.append(btn('📸 Share your outfit', 'big-btn', () => pickFile(async (f) => {
      try { const b = await D.shrinkImage(f, 1100); postForm(b); } catch (e) { toast('Couldn’t use that photo.'); }
    })));
    box.append(banner('Preview: shared looks from other people are samples for now. Your posts stay on your phone until phase 2. Everyone is anonymous.'));
    box.append(chips([['', 'all'], ...DATA.occasions.map(([o, e]) => [o, `${e} ${o}`])], (o) => feedOcc === o, (o) => { feedOcc = o; renderStyle(); }));
    const g = el('div', 'feed-grid');
    allFeed().filter((f) => !feedOcc || f.occ === feedOcc).forEach((f) => g.append(feedCard(f)));
    box.append(g);
    return box;
  }

  // Post form with "hide my face" (blur or crop the top of the photo before it's saved).
  function postForm(blob) {
    const st = { hide: 'blur', amt: 28, occ: S.occ, cap: '' };
    const img = new Image();
    const cv = el('canvas', 'post-canvas');
    const drawCanvas = () => {
      if (!img.naturalWidth) return;
      const w = img.naturalWidth, hgt = img.naturalHeight;
      const cut = Math.round(hgt * st.amt / 100);
      const ctx = cv.getContext('2d');
      if (st.hide === 'crop') { cv.width = w; cv.height = hgt - cut; ctx.drawImage(img, 0, cut, w, hgt - cut, 0, 0, w, hgt - cut); return; }
      cv.width = w; cv.height = hgt;
      ctx.drawImage(img, 0, 0);
      if (st.hide === 'blur' && cut > 0) {
        // Pixelate the top part heavily: shrink it a lot, then scale it back up.
        const sm = document.createElement('canvas');
        const k = 0.03;
        sm.width = Math.max(2, Math.round(w * k)); sm.height = Math.max(2, Math.round(cut * k));
        sm.getContext('2d').drawImage(img, 0, 0, w, cut, 0, 0, sm.width, sm.height);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(sm, 0, 0, sm.width, sm.height, 0, 0, w, cut);
        ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(0, 0, w, cut);
      }
    };
    img.onload = drawCanvas;
    img.src = URL.createObjectURL(blob);

    const slider = el('input'); slider.type = 'range'; slider.min = '0'; slider.max = '60'; slider.value = String(st.amt); slider.className = 'slider';
    slider.setAttribute('aria-label', 'How much of the top to hide');
    slider.addEventListener('input', () => { st.amt = +slider.value; drawCanvas(); });
    const cap = el('input'); cap.type = 'text'; cap.className = 'text-in'; cap.maxLength = 80; cap.placeholder = 'Caption, e.g. “thrifted blazer + mom jeans”';
    const draw = () => D.openX('share your outfit', cv,
      h('h3', 'hide my face', 'mini'),
      seg([['blur', '🌫️ Blur top'], ['crop', '✂️ Crop top'], ['none', 'Show all']], st.hide, (v) => { st.hide = v; slider.disabled = v === 'none'; drawCanvas(); draw(); }, 'seg-tabs small'),
      el('label', 'hint', 'How much of the top to hide'), slider,
      h('h3', 'occasion', 'mini'), chips(DATA.occasions.map(([o, e]) => [o, `${e} ${o}`]), (o) => st.occ === o, (o) => { st.occ = o; draw(); }),
      cap,
      el('p', 'hint', 'Posts are anonymous: no name, no username. Check the photo has nothing that shows who you are (face, school logo, house number).'),
      btn('Post anonymously', 'big-btn', () => {
        cv.toBlob(async (b) => {
          if (!b) { toast('Couldn’t save that.'); return; }
          const id = 'post_' + D.uid();
          await pics.put(id, b);
          S.posts.unshift({ id, pic: id, occ: st.occ, cap: cap.value.trim(), likes: 0, at: D.dayKey() });
          save(); D.closeX(); feedOcc = ''; S.styleSeg = 'feed'; renderStyle(); toast('Posted (only on your phone in this preview) ✨');
        }, 'image/jpeg', 0.85);
      }));
    draw();
  }

  // =====================================================================
  // EXPLORE
  // =====================================================================
  let exQuery = '', exSort = 'top';
  const allPlaces = () => [...S.userPlaces, ...DATA.places];
  function placeStats(p) {
    const mine = S.reviews[p.id] || [];
    const total = p.count * p.rating + mine.reduce((a, r) => a + r.s, 0);
    const n = p.count + mine.length;
    return { rating: n ? (total / n).toFixed(1) : '–', n };
  }
  function mustList(p) {
    const votes = S.mustVotes[p.id] || {};
    const list = [...p.musts, ...(S.extraMusts[p.id] || []).map((m) => [m, 0])].map(([name, n]) => [name, n + (votes[name] ? 1 : 0)]);
    return list.sort((a, b) => b[1] - a[1]);
  }

  function renderExplore() {
    const root = $('tab-explore');
    const tabs = seg([['cafe', '☕ Cafés & food'], ['store', '🛍️ Clothing stores']], S.exSeg, (id) => { S.exSeg = id; save(); renderExplore(); });
    const search = el('input'); search.type = 'search'; search.className = 'text-in'; search.placeholder = S.exSeg === 'cafe' ? 'Search cafés, dishes, tags…' : 'Search stores, what they sell…'; search.value = exQuery;
    search.addEventListener('input', () => { exQuery = search.value; drawList(); });
    const sort = seg([['top', '⭐ Top rated'], ['most', '💬 Most reviewed']], exSort, (v) => { exSort = v; renderExplore(); }, 'seg-tabs small');
    const list = el('div', 'stack');
    const drawList = () => {
      const q = exQuery.trim().toLowerCase();
      const items = allPlaces().filter((p) => p.kind === S.exSeg)
        .filter((p) => !q || [p.name, p.area, ...p.tags, ...p.musts.map((m) => m[0])].join(' ').toLowerCase().includes(q))
        .sort((a, b) => (exSort === 'top' ? placeStats(b).rating - placeStats(a).rating : placeStats(b).n - placeStats(a).n));
      list.replaceChildren(...items.map(placeCard));
      if (!items.length) list.append(el('p', 'empty center', 'Nothing found. Add it yourself below?'));
    };
    drawList();
    root.replaceChildren(tabs,
      banner('Preview: these places are made-up samples. In phase 2 this shows real places near you, their Google rating and up to 5 Google reviews, next to Dayzy’s anonymous reviews.'),
      search, sort, list, btn(`＋ Add a ${S.exSeg === 'cafe' ? 'café' : 'store'}`, 'big-btn alt', addPlaceForm));
  }

  function placeCard(p) {
    const st = placeStats(p);
    const b = btn('', 'place', () => openPlace(p));
    b.append(el('span', 'place-ico', p.e));
    const info = el('span', 'pick-info');
    info.append(h('b', p.name), el('span', 'hint', `${p.area} · ${p.price} · ${p.tags.slice(0, 3).join(' · ')}`));
    const r = el('span', 'rating-line');
    r.append(el('span', 'dz', `Dayzy ${st.rating}★`), el('span', 'hint', ` ${st.n} anon`), el('span', 'g-pill', 'Google ★ soon'));
    info.append(r);
    const top = mustList(p)[0];
    if (top) info.append(el('span', 'must-line', `🥇 ${top[0]}`));
    b.append(info, el('span', 'chev', '›'));
    return b;
  }

  function openPlace(p) {
    const st = placeStats(p);
    const ratings = el('div', 'ratings2');
    const dz = el('div', 'rbox'); dz.append(el('b', '', `${st.rating}★`), el('small', '', `Dayzy · ${st.n} anonymous`));
    const gg = el('div', 'rbox g'); gg.append(el('b', '', '—'), el('small', '', 'Google · coming in phase 2'));
    ratings.append(dz, gg);

    const votes = S.mustVotes[p.id] = S.mustVotes[p.id] || {};
    const musts = el('div', 'stack');
    mustList(p).forEach(([name, n], i) => {
      const row = el('div', 'must');
      const voted = !!votes[name];
      row.append(el('span', 'medal', ['🥇', '🥈', '🥉'][i] || '•'), el('span', 'pick-info', name),
        btn(`${voted ? '✓' : '+1'} ${n}`, 'vote' + (voted ? ' on' : ''), () => { if (voted) delete votes[name]; else votes[name] = 1; save(); openPlace(p); renderExplore(); }, `Vote for ${name}`));
      musts.append(row);
    });
    const addMust = el('form', 'inline-form');
    const mi = el('input'); mi.type = 'text'; mi.className = 'text-in'; mi.maxLength = 50; mi.placeholder = p.kind === 'cafe' ? 'Add a must-try dish or drink' : 'Add something worth buying here';
    addMust.append(mi, btn('Add', 'pill-btn small'));
    addMust.querySelector('button').type = 'submit';
    addMust.addEventListener('submit', (e) => { e.preventDefault(); const v = mi.value.trim(); if (!v) return; (S.extraMusts[p.id] = S.extraMusts[p.id] || []).push(v); votes[v] = 1; save(); openPlace(p); renderExplore(); });

    const revs = el('div', 'stack');
    [...(S.reviews[p.id] || []).map((r) => ({ ...r, by: S.anon + ' (you)' })), ...p.reviews].forEach((r) => {
      const c = el('div', 'review');
      c.append(el('div', 'rev-head', `${r.by} · ${'★'.repeat(r.s)}${'☆'.repeat(5 - r.s)} · ${r.ago}`), el('p', '', r.t));
      revs.append(c);
    });

    // Write a review
    const draft = { s: 0 };
    const starBox = el('div');
    const drawStars = () => starBox.replaceChildren(stars(draft.s, (v) => { draft.s = v; drawStars(); }, 'Your stars'));
    drawStars();
    const ta = el('textarea', 'text-in'); ta.rows = 3; ta.maxLength = 400; ta.placeholder = p.kind === 'cafe' ? 'What should people order? How’s the vibe?' : 'What’s good here? Prices? Sizes?';
    const write = card(h('h3', '✍️ write an anonymous review'), starBox, ta,
      el('p', 'hint', `You’ll show up as “${S.anon}”. No name, no photo.`),
      btn('Post review', 'pill-btn', () => {
        const t = ta.value.trim();
        if (!draft.s) { toast('Pick some stars first ⭐'); return; }
        if (t.length < 5) { toast('Write a few words too.'); return; }
        (S.reviews[p.id] = S.reviews[p.id] || []).unshift({ s: draft.s, t, ago: 'now' });
        save(); openPlace(p); renderExplore(); toast('Review posted anonymously ✓');
      }));

    D.openX(`${p.e} ${p.name}`, el('p', 'hint', `${p.area} · ${p.price} · ${p.tags.join(' · ')}`), ratings,
      p.user ? link('🗺️ Open in Google Maps', `https://www.google.com/maps/search/?api=1&query=${enc(p.name + ' ' + p.area)}`) : null,
      card(h('h3', p.kind === 'cafe' ? '🥇 must-try here' : '🥇 best things to buy'), musts, addMust),
      write, h('h3', `reviews (${(S.reviews[p.id] || []).length + p.reviews.length})`, 'section-title'), revs);
  }

  function addPlaceForm() {
    const d = { kind: S.exSeg, price: '₹₹' };
    const name = el('input'); name.className = 'text-in'; name.placeholder = 'Name'; name.maxLength = 50;
    const area = el('input'); area.className = 'text-in'; area.placeholder = 'Area / street'; area.maxLength = 50;
    const tags = el('input'); tags.className = 'text-in'; tags.placeholder = 'Tags, separated by commas (e.g. cosy, wifi)'; tags.maxLength = 80;
    const draw = () => D.openX('add a place',
      seg([['cafe', '☕ Café / food'], ['store', '🛍️ Clothing store']], d.kind, (v) => { d.kind = v; draw(); }, 'seg-tabs small'),
      name, area, seg([['₹', '₹'], ['₹₹', '₹₹'], ['₹₹₹', '₹₹₹']], d.price, (v) => { d.price = v; draw(); }, 'seg-tabs small'), tags,
      btn('Add place', 'big-btn', () => {
        if (!name.value.trim()) { toast('Give it a name.'); return; }
        const p = { id: 'u_' + D.uid(), user: true, kind: d.kind, name: name.value.trim(), e: d.kind === 'cafe' ? '☕' : '🛍️', area: area.value.trim() || 'near you', price: d.price,
          tags: tags.value.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 5), rating: 0, count: 0, musts: [], reviews: [] };
        S.userPlaces.unshift(p); S.exSeg = d.kind; save(); D.closeX(); renderExplore(); openPlace(p);
      }));
    draw();
  }

  // =====================================================================
  // FRIENDS
  // =====================================================================
  const allFriends = () => [...DATA.friends.map((f) => ({ ...f, mutual: f.mutual || !!(S.addedBack || {})[f.id] })), ...S.friends];
  const friendById = (id) => allFriends().find((f) => f.id === id);
  const allGroups = () => [...S.groups, ...DATA.groups];
  const groupMsgs = (g) => [...g.msgs || [], ...(S.msgs[g.id] || [])];

  function renderFriends() {
    const root = $('tab-friends');
    const code = el('div', 'code-box');
    code.append(el('small', '', 'your friend code'), el('b', '', S.code));
    const share = btn('Share', 'pill-btn small', async () => {
      const text = `Add me on Dayzy! My friend code is ${S.code}`;
      try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Copied ✓'); } } catch (e) { /* cancelled */ }
    });
    const form = el('form', 'inline-form');
    const inp = el('input'); inp.className = 'text-in'; inp.placeholder = 'Friend’s code, e.g. DZY-4K7P'; inp.maxLength = 12; inp.autocapitalize = 'characters';
    const sub = btn('Add', 'pill-btn small'); sub.type = 'submit';
    form.append(inp, sub);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = inp.value.trim().toUpperCase();
      if (!/^DZY-[A-Z0-9]{4}$/.test(v)) { toast('Codes look like DZY-4K7P'); return; }
      if (v === S.code) { toast('That’s your own code 😄'); return; }
      if (S.friends.some((f) => f.code === v)) { toast('Already added.'); return; }
      S.friends.push({ id: 'u_' + D.uid(), code: v, name: v, e: '🙂', mutual: false });
      save(); renderFriends(); toast('Request sent. You’re friends once they add you back.');
    });

    const top = card(h('h2', 'friends only 💬'),
      el('p', 'hint', 'You become friends when you add each other’s code. Only mutual friends can chat or be added to a group. No strangers, ever.'),
      el('div', 'row between'), form);
    top.children[2].append(code, share);

    const fl = el('div', 'stack');
    allFriends().forEach((f) => {
      const row = el('div', 'friend');
      row.append(el('span', 'avatar', f.e), el('span', 'pick-info', f.name),
        el('span', f.mutual ? 'badge ok' : 'badge wait', f.mutual ? '✓ friends' : '⏳ waiting'));
      if (!f.mutual) row.append(btn('demo: they added me', 'ghost small', () => {
        if (S.friends.includes(f) || S.friends.some((x) => x.id === f.id)) S.friends.find((x) => x.id === f.id).mutual = true;
        else (S.addedBack = S.addedBack || {})[f.id] = 1;
        save(); renderFriends(); toast(`You and ${f.name} are friends now 🫶`);
      }));
      fl.append(row);
    });

    const gl = el('div', 'stack');
    allGroups().forEach((g) => {
      const last = groupMsgs(g).slice(-1)[0];
      const b = btn('', 'group', () => openChat(g));
      b.append(el('span', 'avatar g', g.name.match(/\p{Extended_Pictographic}/u)?.[0] || '💬'));
      const info = el('span', 'pick-info');
      info.append(h('b', g.name), el('span', 'hint', last ? `${last.from === 'me' ? 'You' : (friendById(last.from) || {}).name}: ${last.text}` : 'No messages yet'));
      b.append(info, el('span', 'chev', '›'));
      gl.append(b);
    });

    root.replaceChildren(
      banner('Preview: friends and chats are samples for now. Real chats with your friends start in phase 2.'),
      top,
      h('h2', 'group chats', 'section-title'), gl, btn('＋ New group', 'big-btn alt', newGroup),
      h('h2', `friends (${allFriends().filter((f) => f.mutual).length})`, 'section-title'), fl,
      card(h('h2', 'memory map 🗺️ (later)'), el('p', 'hint', 'Pin a journal memory to a place and choose which friends can see it. Your journal stays private unless you share a pin.')));
  }

  function openChat(g) {
    const list = el('div', 'chat');
    const draw = () => {
      list.replaceChildren(...groupMsgs(g).map((m) => {
        const me = m.from === 'me';
        const f = friendById(m.from);
        const b = el('div', 'bubble-msg' + (me ? ' me' : ''));
        if (!me) b.append(el('small', '', `${f ? f.e + ' ' + f.name : 'friend'}`));
        b.append(el('p', '', m.text), el('time', '', m.t));
        return b;
      }));
      requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; const body = $('xSheetBody'); body.scrollTop = body.scrollHeight; });
    };
    const form = el('form', 'chat-form');
    const inp = el('input'); inp.className = 'text-in'; inp.placeholder = 'Message…'; inp.maxLength = 500;
    const sb = btn('Send', 'pill-btn'); sb.type = 'submit';
    form.append(inp, sb);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const t = inp.value.trim(); if (!t) return;
      (S.msgs[g.id] = S.msgs[g.id] || []).push({ from: 'me', text: t, t: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
      save(); inp.value = ''; draw(); renderFriends();
    });
    const members = g.members.map((id) => friendById(id)).filter(Boolean).map((f) => f.e + ' ' + f.name).join(', ');
    D.openX(g.name, el('p', 'hint', `You, ${members} · only friends can be here`), list, form,
      el('p', 'hint center', 'Preview: messages stay on your phone until phase 2.'));
    draw();
  }

  function newGroup() {
    const picked = new Set();
    const name = el('input'); name.className = 'text-in'; name.placeholder = 'Group name, e.g. Weekend plans 🎉'; name.maxLength = 40;
    const draw = () => {
      const list = el('div', 'stack');
      allFriends().forEach((f) => {
        const b = btn('', 'friend pickable', () => { if (!f.mutual) return; if (picked.has(f.id)) picked.delete(f.id); else picked.add(f.id); draw(); });
        b.disabled = !f.mutual;
        b.setAttribute('aria-pressed', String(picked.has(f.id)));
        b.append(el('span', 'avatar', f.e), el('span', 'pick-info', f.name), el('span', 'badge ' + (f.mutual ? 'ok' : 'wait'), f.mutual ? (picked.has(f.id) ? '✓ added' : 'add') : 'not mutual yet'));
        list.append(b);
      });
      D.openX('new group', name, el('p', 'hint', 'Only friends who added you back can be added.'), list,
        btn('Create group', 'big-btn', () => {
          if (!name.value.trim()) { toast('Give the group a name.'); return; }
          if (!picked.size) { toast('Add at least one friend.'); return; }
          const g = { id: 'g_' + D.uid(), name: name.value.trim(), members: [...picked], msgs: [] };
          S.groups.unshift(g); save(); renderFriends(); openChat(g);
        }));
    };
    draw();
  }

  // ---------- wire up ----------
  const renderers = { foryou: renderForYou, style: renderStyle, explore: renderExplore, friends: renderFriends };
  D.onTab((name) => { if (renderers[name]) renderers[name](); });
})();
