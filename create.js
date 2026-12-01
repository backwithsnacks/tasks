// Create: collage maker (Instagram sizes), a monthly magazine cover made from your journal, and ready-made posters.
// Everything is drawn on this phone. Nothing is uploaded.
(() => {
  'use strict';
  const D = window.Dayzy;
  const { el, $, toast } = D;

  const FORMATS = { story: [1080, 1920, 'Story 9:16'], post: [1080, 1350, 'Post 4:5'], square: [1080, 1080, 'Square'] };
  const BGS = ['#fdf1ea', '#ffe1e9', '#ebe7ff', '#dff3e9', '#fff3c4', '#1b1724', '#ffffff', '#cfe3ff'];
  const HAND = '"Bradley Hand", "Segoe Print", "Comic Sans MS", "Chalkboard SE", cursive';
  const SERIF = '"Didot", "Bodoni 72", "Playfair Display", Georgia, "Times New Roman", serif';
  const SANS = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

  const btn = (label, cls, fn) => { const b = el('button', cls || '', label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
  const loadImg = (blob) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(blob); });
  const isDark = (hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) < 120; };

  function cover(ctx, img, x, y, w, h) {
    const k = Math.max(w / img.width, h / img.height);
    const sw = w / k, sh = h / k;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function wrapText(ctx, text, maxW) {
    const words = text.split(/\s+/); const lines = []; let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line);
    return lines;
  }
  function seg(options, cur, onPick) {
    const box = el('div', 'seg-tabs small');
    options.forEach(([id, label]) => { const b = btn(label, '', () => onPick(id)); b.setAttribute('aria-pressed', String(cur === id)); box.append(b); });
    return box;
  }
  function swatches(cur, onPick, list = BGS) {
    const box = el('div', 'colors');
    list.forEach((c) => { const b = btn('', 'color-dot', () => onPick(c)); b.style.background = c; b.setAttribute('aria-pressed', String(cur === c)); b.setAttribute('aria-label', 'Colour ' + c); box.append(b); });
    return box;
  }
  async function saveCanvas(cv, name) {
    const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.92));
    if (!blob) { toast('Couldn’t make the image.'); return; }
    const file = new File([blob], `${name}-${D.dayKey()}.jpg`, { type: 'image/jpeg' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = file.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast('Saved to your downloads ✓');
  }
  async function stickOnPage(cv) {
    const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.88));
    try { await D.addPhotoToDay(blob); toast('📌 Stuck on today’s journal page'); D.confetti(['✨', '📸']); }
    catch (e) { toast('Couldn’t add it to your journal.'); }
  }
  function actions(cv, name) {
    const row = el('div', 'row create-actions');
    row.append(btn('⬇️ Save / share', 'pill-btn', () => saveCanvas(cv, name)), btn('📌 Stick on today’s page', 'pill-btn alt', () => stickOnPage(cv)));
    return row;
  }

  // Choose photos: from the phone, or from journal pages.
  function photoPicker(st, redraw) {
    const box = el('div', 'photo-pick');
    const thumbs = el('div', 'thumbs');
    st.photos.forEach((p, i) => {
      const t = el('div', 'thumb-sm');
      const im = el('img'); im.alt = ''; im.src = p.img.src; t.append(im);
      t.append(btn('✕', 'rm', () => { st.photos.splice(i, 1); redraw(true); }));
      thumbs.append(t);
    });
    const fromPhone = el('label', 'pill-btn small', '📷 From phone');
    const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.hidden = true;
    inp.addEventListener('change', async () => {
      for (const f of [...inp.files].slice(0, 6 - st.photos.length)) { try { st.photos.push({ img: await loadImg(await D.shrinkImage(f, 1400)) }); } catch (e) { /* skip */ } }
      redraw(true);
    });
    fromPhone.append(inp);
    const fromJournal = btn('📖 From journal', 'pill-btn small alt', () => journalChooser(st, redraw));
    box.append(thumbs, el('div', 'row', ''));
    box.lastChild.append(fromPhone, fromJournal);
    box.append(el('p', 'hint', `${st.photos.length}/6 photos`));
    return box;
  }

  async function journalChooser(st, redraw) {
    const list = D.journalPhotos().slice(0, 60);
    if (!list.length) { toast('No photos in your journal yet.'); return; }
    const grid = el('div', 'journal-pick');
    for (const p of list) {
      const b = btn('', 'jp');
      const im = el('img'); im.alt = ''; im.src = await D.mediaUrl(p.id);
      b.append(im, el('small', '', D.parseKey(p.day).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })));
      b.addEventListener('click', async () => {
        if (st.photos.length >= 6) { toast('6 photos max'); return; }
        const blob = await D.mediaBlob(p.id);
        if (blob) st.photos.push({ img: await loadImg(blob) });
        b.classList.add('picked');
        b.disabled = true;
      });
      grid.append(b);
    }
    const holder = el('div');
    holder.append(el('p', 'hint', 'Tap photos to add them, then Done.'), grid, btn('Done', 'big-btn', () => redraw(true)));
    D.openX('pick from journal', holder);
  }

  // ===================== COLLAGE =====================
  const collage = { photos: [], fmt: 'story', layout: 'grid', bg: '#fdf1ea', title: '', date: true };

  function drawCollage(cv) {
    const st = collage;
    const [W, H] = FORMATS[st.fmt];
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = st.bg; ctx.fillRect(0, 0, W, H);
    const ink = isDark(st.bg) ? '#fdf1ea' : '#33283b';
    const m = 56;
    const top = st.title ? 170 : m, bottom = st.date ? 120 : m;
    const n = st.photos.length;
    if (st.title) { ctx.fillStyle = ink; ctx.font = `700 92px ${HAND}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(st.title, W / 2, 100, W - 2 * m); }
    if (st.date) { ctx.fillStyle = ink; ctx.globalAlpha = 0.7; ctx.font = `600 40px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText(new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }).toLowerCase() + '  ✿  dayzy', W / 2, H - 60); ctx.globalAlpha = 1; }
    if (!n) {
      ctx.fillStyle = ink; ctx.globalAlpha = 0.45; ctx.font = `600 48px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillText('add photos below ↓', W / 2, H / 2); ctx.globalAlpha = 1; return;
    }
    const ax = m, ay = top, aw = W - 2 * m, ah = H - top - bottom;
    const tall = H / W > 1.4;
    const cols = n === 1 ? 1 : tall ? (n <= 3 ? 1 : 2) : (n <= 4 ? 2 : 3);
    const rows = Math.ceil(n / cols);
    const gap = st.layout === 'film' ? 24 : 22;

    if (st.layout === 'film') {
      ctx.fillStyle = '#141018'; ctx.fillRect(ax - 20, ay - 20, aw + 40, ah + 40);
      ctx.fillStyle = st.bg;
      for (let y = ay; y < ay + ah; y += 60) { roundRect(ctx, ax - 12, y, 18, 30, 5); ctx.fill(); roundRect(ctx, ax + aw - 6, y, 18, 30, 5); ctx.fill(); }
    }
    let i = 0;
    for (let r = 0; r < rows; r++) {
      const inRow = Math.min(cols, n - r * cols);
      const ch = (ah - gap * (rows - 1)) / rows;
      const inset = st.layout === 'film' ? 30 : 0;
      const cw = (aw - 2 * inset - gap * (inRow - 1)) / inRow;
      for (let c = 0; c < inRow; c++, i++) {
        const x = ax + inset + c * (cw + gap), y = ay + r * (ch + gap);
        const img = st.photos[i].img;
        if (st.layout === 'polaroid') {
          const rot = ((i * 37) % 11 - 5) * 0.012;
          ctx.save(); ctx.translate(x + cw / 2, y + ch / 2); ctx.rotate(rot);
          ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
          ctx.fillStyle = '#fff'; ctx.fillRect(-cw / 2 + 6, -ch / 2 + 6, cw - 12, ch - 12);
          ctx.shadowColor = 'transparent';
          const pad = 22, padB = Math.min(90, ch * 0.16);
          cover(ctx, img, -cw / 2 + 6 + pad, -ch / 2 + 6 + pad, cw - 12 - 2 * pad, ch - 12 - pad - padB);
          ctx.fillStyle = 'rgba(255,122,156,.55)'; ctx.fillRect(-50, -ch / 2 - 8, 100, 34);
          ctx.restore();
        } else {
          ctx.save(); roundRect(ctx, x, y, cw, ch, st.layout === 'film' ? 6 : 28); ctx.clip(); cover(ctx, img, x, y, cw, ch); ctx.restore();
        }
      }
    }
  }

  function openCollage() {
    const cv = el('canvas', 'create-canvas');
    const title = el('input'); title.className = 'text-in'; title.placeholder = 'Title (optional), e.g. “weekend dump ✨”'; title.maxLength = 30; title.value = collage.title;
    title.addEventListener('input', () => { collage.title = title.value; drawCollage(cv); });
    const dateRow = el('label', 'check-row');
    const dc = el('input'); dc.type = 'checkbox'; dc.checked = collage.date;
    dc.addEventListener('change', () => { collage.date = dc.checked; drawCollage(cv); });
    dateRow.append(dc, document.createTextNode(' Date at the bottom'));
    const redraw = () => openCollage();
    D.openX('collage maker', cv,
      photoPicker(collage, redraw),
      el('h3', 'mini', 'size'), seg(Object.entries(FORMATS).map(([k, v]) => [k, v[2]]), collage.fmt, (v) => { collage.fmt = v; redraw(); }),
      el('h3', 'mini', 'layout'), seg([['grid', '▦ Grid'], ['polaroid', '🖼️ Polaroids'], ['film', '🎞️ Film strip']], collage.layout, (v) => { collage.layout = v; redraw(); }),
      el('h3', 'mini', 'background'), swatches(collage.bg, (v) => { collage.bg = v; redraw(); }),
      title, dateRow, actions(cv, 'dayzy-collage'));
    drawCollage(cv);
  }

  // ===================== MAGAZINE =====================
  const mag = { month: 0, photo: null, headline: 'Main Character Month', color: '#ff4f86', autoTried: '' };
  const MAG_COLORS = ['#ff4f86', '#8d7bff', '#e63946', '#2ec4b6', '#ffb703', '#111111'];

  async function magPhoto() {
    const d = new Date(); d.setMonth(d.getMonth() - mag.month, 1);
    const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!mag.photo && mag.autoTried !== prefix) {
      mag.autoTried = prefix;
      const p = D.journalPhotos(prefix)[0];
      if (p) { const b = await D.mediaBlob(p.id); if (b) mag.photo = await loadImg(b); }
    }
    return { d, prefix };
  }

  async function drawMag(cv) {
    const { d, prefix } = await magPhoto();
    const W = 1080, H = 1350; cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const sum = D.monthSummary(prefix);
    if (mag.photo) cover(ctx, mag.photo, 0, 0, W, H);
    else { const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#ffd6e0'); g.addColorStop(1, '#cfe3ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.font = `400 420px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(sum.top ? sum.top.e : '✿', W / 2, H / 2 + 60); }
    // soft shade for readable text
    let g = ctx.createLinearGradient(0, 0, 0, 380); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 380);
    g = ctx.createLinearGradient(0, H - 520, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.fillStyle = g; ctx.fillRect(0, H - 520, W, 520);

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = mag.color; ctx.textAlign = 'center';
    ctx.font = `900 250px ${SERIF}`; ctx.fillText('DAYZY', W / 2, 250, W - 60);
    ctx.fillStyle = '#fff'; ctx.font = `700 34px ${SANS}`;
    ctx.fillText(`${d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }).toUpperCase()}  ·  ISSUE ${String(d.getMonth() + 1).padStart(2, '0')}`, W / 2, 310);

    ctx.textAlign = 'left';
    const lines = [];
    if (sum.top) lines.push(`Top mood: ${sum.top.e} ${sum.top.label}`);
    lines.push(`${sum.pages} page${sum.pages === 1 ? '' : 's'} written`);
    if (sum.photos) lines.push(`${sum.photos} memories captured`);
    let y = 480;
    for (const l of lines) {
      ctx.fillStyle = mag.color; ctx.fillRect(56, y - 34, 10, 44);
      ctx.fillStyle = '#fff'; ctx.font = `800 42px ${SANS}`; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 10;
      ctx.fillText(l, 84, y); ctx.shadowBlur = 0; y += 74;
    }
    // headline
    ctx.font = `italic 900 104px ${SERIF}`; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 16;
    const hl = wrapText(ctx, mag.headline || ' ', W - 112).slice(0, 2);
    let hy = H - 120 - (hl.length - 1) * 104 - (sum.line ? 90 : 0);
    hl.forEach((l) => { ctx.fillText(l, 56, hy); hy += 104; });
    if (sum.line) {
      ctx.font = `600 38px ${HAND}`; ctx.fillStyle = '#ffe1e9';
      const q = wrapText(ctx, `“${sum.line}”`, W - 300).slice(0, 2);
      q.forEach((l, i) => ctx.fillText(l, 56, H - 100 + i * 46 - (q.length - 1) * 46 + 20));
    }
    ctx.shadowBlur = 0;
    // barcode
    ctx.fillStyle = '#fff'; ctx.fillRect(W - 190, H - 110, 140, 70);
    ctx.fillStyle = '#111'; for (let i = 0, x = W - 180; x < W - 60; i++) { const w = (i * 7) % 3 + 2; ctx.fillRect(x, H - 100, w, 50); x += w + 3; }
  }

  function openMag() {
    const cv = el('canvas', 'create-canvas');
    const hl = el('input'); hl.className = 'text-in'; hl.maxLength = 40; hl.value = mag.headline; hl.placeholder = 'Headline';
    hl.addEventListener('input', () => { mag.headline = hl.value; drawMag(cv); });
    const months = [0, 1, 2, 3].map((i) => { const d = new Date(); d.setMonth(d.getMonth() - i, 1); return [i, d.toLocaleDateString(undefined, { month: 'short' })]; });
    const photoBtn = el('label', 'pill-btn small', '📷 Cover photo');
    const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
    inp.addEventListener('change', async () => { const f = inp.files[0]; if (!f) return; mag.photo = await loadImg(await D.shrinkImage(f, 1600)); drawMag(cv); });
    photoBtn.append(inp);
    const photoRow = el('div', 'row');
    D.openX('monthly magazine', cv,
      el('p', 'hint', 'Made from your journal: your top mood, pages written, a line you wrote, and a photo from that month.'),
      el('h3', 'mini', 'month'), seg(months, mag.month, (v) => { mag.month = v; mag.photo = null; openMag(); }),
      photoRow, hl,
      el('h3', 'mini', 'colour'), swatches(mag.color, (v) => { mag.color = v; openMag(); }, MAG_COLORS),
      actions(cv, 'dayzy-magazine'));
    photoRow.append(photoBtn, btn('🔀 Another journal photo', 'pill-btn small alt', async () => {
      const { prefix } = await magPhoto();
      const list = D.journalPhotos(prefix);
      if (!list.length) { toast('No journal photos that month.'); return; }
      const b = await D.mediaBlob(D.pick(list).id); if (b) { mag.photo = await loadImg(b); drawMag(cv); }
    }));
    drawMag(cv);
  }

  // ===================== POSTERS =====================
  const QUOTES = [
    'romanticise your ordinary days.', 'you are allowed to take up space.', 'progress, not perfection.', 'main character energy only.',
    'small steps still count as moving.', 'be the love letter you keep waiting for.', 'rest is productive too.', 'bloom where you are planted.',
    'not today, stress.', 'soft heart, strong mind.'
  ];
  const THEMES = [
    { id: 'blush', bg: ['#ffd6e0', '#ffe9b8'], ink: '#5a3340', deco: ['🌸', '✨', '🎀'] },
    { id: 'lilac', bg: ['#ebe7ff', '#cfe3ff'], ink: '#3b2a5d', deco: ['🦋', '⭐', '☁️'] },
    { id: 'matcha', bg: ['#dff3e9', '#f6ffe0'], ink: '#24513b', deco: ['🍵', '🌿', '🍃'] },
    { id: 'night', bg: ['#1b1724', '#3a2c5a'], ink: '#fdf1ea', deco: ['🌙', '✨', '⭐'] },
    { id: 'sunny', bg: ['#fff3c4', '#ffd6c2'], ink: '#5a3a14', deco: ['🌻', '☀️', '🍋'] }
  ];
  const poster = { q: 0, theme: 0, custom: '', fmt: 'story' };

  function drawPoster(cv) {
    const [W, H] = FORMATS[poster.fmt]; cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const t = THEMES[poster.theme];
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, t.bg[0]); g.addColorStop(1, t.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // decorations
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const spots = [[0.14, 0.1, 110], [0.86, 0.14, 90], [0.12, 0.86, 96], [0.84, 0.88, 120], [0.5, 0.2, 70], [0.5, 0.8, 70]];
    spots.forEach(([x, y, s], i) => { ctx.font = `${s}px ${SANS}`; ctx.globalAlpha = 0.85; ctx.fillText(t.deco[i % 3], x * W, y * H); });
    ctx.globalAlpha = 1;
    const text = poster.custom.trim() || QUOTES[poster.q];
    ctx.fillStyle = t.ink;
    let size = 120;
    let lines;
    do { ctx.font = `700 ${size}px ${HAND}`; lines = wrapText(ctx, text, W - 200); size -= 6; } while (lines.length * size * 1.25 > H * 0.5 && size > 50);
    const lh = size * 1.3;
    let y = H / 2 - ((lines.length - 1) * lh) / 2;
    lines.forEach((l) => { ctx.fillText(l, W / 2, y); y += lh; });
    ctx.font = `700 36px ${SANS}`; ctx.globalAlpha = 0.6; ctx.fillText('✿ dayzy', W / 2, H - 70); ctx.globalAlpha = 1;
  }

  function openPoster() {
    const cv = el('canvas', 'create-canvas');
    const custom = el('input'); custom.className = 'text-in'; custom.maxLength = 90; custom.placeholder = 'Or write your own words…'; custom.value = poster.custom;
    custom.addEventListener('input', () => { poster.custom = custom.value; drawPoster(cv); });
    const quotes = el('div', 'chips');
    QUOTES.forEach((q, i) => { const b = btn(q, 'chip', () => { poster.q = i; poster.custom = ''; openPoster(); }); b.setAttribute('aria-pressed', String(!poster.custom && poster.q === i)); quotes.append(b); });
    D.openX('ready-made posters', cv,
      el('h3', 'mini', 'theme'), seg(THEMES.map((t, i) => [i, t.deco[0] + ' ' + t.id]), poster.theme, (v) => { poster.theme = v; openPoster(); }),
      el('h3', 'mini', 'size'), seg(Object.entries(FORMATS).map(([k, v]) => [k, v[2]]), poster.fmt, (v) => { poster.fmt = v; openPoster(); }),
      el('h3', 'mini', 'words'), quotes, custom,
      actions(cv, 'dayzy-poster'));
    drawPoster(cv);
  }

  // ===================== the Create tab =====================
  function render() {
    const root = $('sub-create');
    const tile = (e, title, sub, fn, cls) => {
      const b = btn('', 'create-tile ' + (cls || ''), fn);
      b.append(el('span', 'ct-ico', e), el('b', '', title), el('small', '', sub));
      return b;
    };
    const grid = el('div', 'create-grid');
    grid.append(
      tile('🖼️', 'Collage maker', 'Story, post or square. Grid, polaroids or film strip.', () => openCollage(), 't1'),
      tile('📰', 'Monthly magazine', 'A cover made from your journal month.', openMag, 't2'),
      tile('🪧', 'Ready-made posters', 'Cute quote posters to save or post.', openPoster, 't3'));
    root.replaceChildren(el('p', 'hint', 'Make something to post on Instagram, or stick it on today’s journal page. Images are made on your phone.'), grid);
  }
  function clear() { collage.photos = []; mag.photo = null; mag.autoTried = ''; $('sub-create').replaceChildren(); }

  window.DayzyCreate = { render, clear };
})();
