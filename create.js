// Diary covers, the junk journal and the monthly magazine.
// Covers and junk journal pages are "boards": a background plus items (stickers, words, text, tape, photos)
// placed anywhere. Positions are stored in % so a board looks the same at any size.
// Everything is drawn on this phone. Photos go into the same store as journal photos (scrambled when the lock is on).
(() => {
  'use strict';
  const D = window.PathwayApp;
  const { el, $, toast } = D;

  const btn = (label, cls, fn, aria) => { const b = el('button', cls || '', label); b.type = 'button'; if (aria) b.setAttribute('aria-label', aria); if (fn) b.addEventListener('click', fn); return b; };
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const HAND = '"Bradley Hand", "Segoe Print", "Comic Sans MS", "Chalkboard SE", cursive';
  const SERIF = '"Didot", "Bodoni 72", "Playfair Display", Georgia, "Times New Roman", serif';
  const SANS = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const MONO = '"American Typewriter", "Courier New", ui-monospace, monospace';
  const FONT_CSS = { hand: HAND, serif: SERIF, mono: MONO, bold: SANS, neat: SANS };
  const TEXT_COLORS = ['#1d1d1f', '#ffffff', '#f3e3c3', '#c0392b', '#1f6fb2', '#2f8f4e', '#d4880f', '#7a4fc4', '#e0607e'];
  const TAPES = [['#f7d774', 'yellow'], ['#9fd3c7', 'mint'], ['#f4a7a7', 'coral'], ['#a7c3f4', 'blue'], ['#c9b8f2', 'lilac'], ['#d9c3a5', 'kraft'], ['stripe', 'stripes'], ['check', 'gingham']];

  // ---------- backgrounds ----------
  const BGS = {
    'leather-navy': { name: 'Navy leather', c: '#1f2e4a', kind: 'leather' },
    'leather-brown': { name: 'Brown leather', c: '#6b4226', kind: 'leather' },
    'leather-black': { name: 'Black leather', c: '#1c1c1e', kind: 'leather' },
    'leather-green': { name: 'Green leather', c: '#24452f', kind: 'leather' },
    'leather-wine': { name: 'Wine leather', c: '#5c1f2b', kind: 'leather' },
    denim: { name: 'Denim', c: '#3b5b85', kind: 'denim' },
    kraft: { name: 'Kraft', c: '#c8a77a', kind: 'kraft' },
    marble: { name: 'Marble', c: '#eeebe5', kind: 'marble' },
    cream: { name: 'Cream', c: '#efe6d2', kind: 'kraft' },
    oldpaper: { name: 'Old paper', c: '#ead9b5', kind: 'kraft' },
    grid: { name: 'Grid', c: '#fbfaf6', kind: 'grid' },
    dotted: { name: 'Dotted', c: '#fbfaf6', kind: 'dots' },
    lined: { name: 'Lined', c: '#fdfcf7', kind: 'lines' },
    newsprint: { name: 'Newspaper', c: '#e9e6dd', kind: 'news' },
    mint: { name: 'Mint', c: '#d8efe3', kind: 'solid' },
    sky: { name: 'Sky', c: '#cfe3f5', kind: 'solid' },
    blush: { name: 'Blush', c: '#f6dcdc', kind: 'solid' },
    night: { name: 'Night', c: '#202330', kind: 'solid' }
  };
  const COVER_BGS = ['leather-navy', 'leather-brown', 'leather-black', 'leather-green', 'leather-wine', 'denim', 'kraft', 'marble', 'cream', 'sky', 'night'];
  const PAGE_BGS = ['kraft', 'oldpaper', 'grid', 'dotted', 'lined', 'newsprint', 'cream', 'mint', 'sky', 'blush', 'night', 'marble'];
  const bgOf = (id) => BGS[id] || BGS.kraft;
  const darkBg = (id) => ['leather', 'denim'].includes(bgOf(id).kind) || id === 'night';

  function bgCss(id) {
    const b = bgOf(id);
    switch (b.kind) {
      case 'leather': return `radial-gradient(circle at 25% 15%, rgba(255,255,255,.12), transparent 45%), radial-gradient(circle at 80% 90%, rgba(0,0,0,.25), transparent 50%), repeating-radial-gradient(circle at 40% 60%, rgba(0,0,0,.07) 0 1px, transparent 1px 3px), ${b.c}`;
      case 'denim': return `repeating-linear-gradient(45deg, rgba(255,255,255,.07) 0 2px, transparent 2px 5px), repeating-linear-gradient(-45deg, rgba(0,0,0,.08) 0 1px, transparent 1px 4px), ${b.c}`;
      case 'kraft': return `radial-gradient(circle at 70% 30%, rgba(255,255,255,.18), transparent 50%), repeating-radial-gradient(circle at 20% 80%, rgba(90,60,20,.06) 0 1px, transparent 1px 4px), ${b.c}`;
      case 'marble': return `linear-gradient(115deg, transparent 40%, rgba(150,150,160,.35) 41%, transparent 43%), linear-gradient(60deg, transparent 62%, rgba(150,150,160,.25) 63%, transparent 64.5%), linear-gradient(160deg, transparent 20%, rgba(170,170,180,.3) 21%, transparent 22.5%), ${b.c}`;
      case 'grid': return `linear-gradient(rgba(80,120,170,.18) 1px, transparent 1px) 0 0 / 5cqw 5cqw, linear-gradient(90deg, rgba(80,120,170,.18) 1px, transparent 1px) 0 0 / 5cqw 5cqw, ${b.c}`;
      case 'dots': return `radial-gradient(circle, rgba(60,60,80,.28) 0.35cqw, transparent 0.45cqw) 0 0 / 5cqw 5cqw, ${b.c}`;
      case 'lines': return `repeating-linear-gradient(180deg, transparent 0 calc(6cqw - 1px), rgba(80,120,170,.25) calc(6cqw - 1px) 6cqw), ${b.c}`;
      case 'news': return `repeating-linear-gradient(90deg, transparent 0 31%, rgba(0,0,0,.12) 31% 31.4%, transparent 31.4% 33.3%), repeating-linear-gradient(180deg, rgba(0,0,0,.05) 0 0.6cqw, transparent 0.6cqw 2.2cqw), ${b.c}`;
      default: return b.c;
    }
  }

  // Draws a background on a canvas (for "Save image"). A close match to the CSS version.
  function paintBg(ctx, id, W, H) {
    const b = bgOf(id);
    ctx.fillStyle = b.c; ctx.fillRect(0, 0, W, H);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const speckle = (n, color) => { ctx.fillStyle = color; for (let i = 0; i < n; i++) ctx.fillRect(rnd() * W, rnd() * H, 2, 2); };
    const u = W / 100;
    if (b.kind === 'leather') {
      speckle(9000, 'rgba(0,0,0,.10)'); speckle(3000, 'rgba(255,255,255,.05)');
      const g = ctx.createRadialGradient(W * 0.25, H * 0.15, 0, W * 0.25, H * 0.15, W * 0.7); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (b.kind === 'denim') {
      ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 2;
      for (let x = -H; x < W; x += 5) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke(); }
    } else if (b.kind === 'kraft') speckle(6000, 'rgba(90,60,20,.10)');
    else if (b.kind === 'marble') {
      ctx.strokeStyle = 'rgba(150,150,160,.35)';
      for (let i = 0; i < 6; i++) { ctx.lineWidth = 1 + rnd() * 3; ctx.beginPath(); ctx.moveTo(rnd() * W, 0); ctx.bezierCurveTo(rnd() * W, H * 0.3, rnd() * W, H * 0.7, rnd() * W, H); ctx.stroke(); }
    } else if (b.kind === 'grid' || b.kind === 'dots') {
      const step = 5 * u;
      ctx.strokeStyle = 'rgba(80,120,170,.18)'; ctx.fillStyle = 'rgba(60,60,80,.28)';
      for (let x = 0; x < W; x += step) for (let y = 0; y < H; y += step) {
        if (b.kind === 'dots') { ctx.beginPath(); ctx.arc(x, y, 0.4 * u, 0, 7); ctx.fill(); }
      }
      if (b.kind === 'grid') { for (let x = 0; x < W; x += step) { ctx.fillStyle = 'rgba(80,120,170,.18)'; ctx.fillRect(x, 0, 1, H); } for (let y = 0; y < H; y += step) ctx.fillRect(0, y, W, 1); }
    } else if (b.kind === 'lines') { ctx.fillStyle = 'rgba(80,120,170,.25)'; for (let y = 6 * u; y < H; y += 6 * u) ctx.fillRect(0, y, W, 1.5); }
    else if (b.kind === 'news') {
      ctx.fillStyle = 'rgba(0,0,0,.05)';
      for (let y = 0; y < H; y += 2.2 * u) ctx.fillRect(0, y, W, 0.6 * u);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; [0.31, 0.643].forEach((f) => ctx.fillRect(W * f, 0, 0.4 * u, H));
    }
    if (b.kind === 'leather') { // stitching
      ctx.setLineDash([3 * u, 1.6 * u]); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 0.5 * u;
      ctx.strokeRect(3 * u, 3 * u, W - 6 * u, H - 6 * u); ctx.setLineDash([]);
    }
  }

  // ---------- board items ----------
  const sizeOf = (it) => ({ e: 12, w: 4.6, txt: 6, tape: 0, img: 0 }[it.k] || 6) * it.s;
  function itemNode(it) {
    let n;
    if (it.k === 'e') n = el('div', 'bi emo', it.v);
    else if (it.k === 'w') { n = el('div', 'bi word', it.v); n.style.setProperty('--wc', it.c || '#1f6fb2'); }
    else if (it.k === 'txt') {
      n = el('div', 'bi txt', it.v);
      n.style.color = it.c || '#1d1d1f'; n.style.fontFamily = FONT_CSS[it.f] || HAND;
      n.style.fontWeight = it.f === 'bold' ? '900' : it.f === 'serif' ? '700' : '600';
      n.style.width = (it.w || 60) + '%';
    } else if (it.k === 'tape') {
      n = el('div', 'bi tape'); n.style.width = (it.w || 30) + '%';
      if (it.v === 'stripe') n.style.background = 'repeating-linear-gradient(45deg, rgba(255,255,255,.85) 0 6px, rgba(240,120,120,.8) 6px 12px)';
      else if (it.v === 'check') n.style.background = 'repeating-linear-gradient(0deg, rgba(90,140,220,.45) 0 6px, transparent 6px 12px), repeating-linear-gradient(90deg, rgba(90,140,220,.45) 0 6px, rgba(255,255,255,.75) 6px 12px)';
      else n.style.background = it.v;
    } else {
      n = el('div', 'bi photo'); n.style.width = (it.w || 45) + '%';
      const img = el('img'); img.alt = ''; img.draggable = false;
      D.media.url(it.v).then((u) => { if (u) img.src = u; });
      n.append(img);
    }
    n.dataset.id = it.id;
    placeNode(n, it);
    return n;
  }
  function placeNode(n, it) {
    n.style.left = it.x + '%'; n.style.top = it.y + '%';
    if (it.k === 'e' || it.k === 'w' || it.k === 'txt') n.style.fontSize = sizeOf(it) + 'cqw';
    n.style.transform = `translate(-50%, -50%) rotate(${it.r || 0}deg)`;
    if (it.k === 'tape' || it.k === 'img' || it.k === 'txt') n.style.width = (it.w || (it.k === 'txt' ? 60 : 30)) + '%';
  }
  function boardNode(board, cls) {
    const b = el('div', 'board ' + (cls || ''));
    b.style.background = bgCss(board.bg);
    if (bgOf(board.bg).kind === 'leather') b.classList.add('stitched');
    b.append(...board.items.map(itemNode));
    return b;
  }

  // ---------- board editor ----------
  // opts: { title, board, bgs, onDelete, extraTop, name }
  function openEditor(opts) {
    const board = opts.board;
    let sel = null, panel = 'stickers', editingText = null;
    const view = boardNode(board, 'edit');
    const ctrl = el('div', 'bi-ctrl'); ctrl.hidden = true;
    view.append(ctrl);
    const changed = () => D.save();
    const findIt = (id) => board.items.find((x) => x.id === id);

    function redrawItem(it) { const n = view.querySelector(`.bi[data-id="${it.id}"]`); if (n) n.replaceWith(itemNode(it)); }
    function select(id) {
      sel = id;
      view.querySelectorAll('.bi').forEach((n) => n.classList.toggle('sel', n.dataset.id === id));
      const it = id && findIt(id);
      ctrl.hidden = !it;
      if (!it) return;
      ctrl.replaceChildren();
      const c = (label, aria, fn) => ctrl.append(btn(label, '', (e) => { e.stopPropagation(); fn(); }, aria));
      const resize = (k) => { if (it.k === 'tape' || it.k === 'img' || it.k === 'txt') it.w = Math.min(95, Math.max(8, (it.w || 30) * k)); if (it.k !== 'tape' && it.k !== 'img') it.s = Math.min(5, Math.max(0.3, it.s * k)); redrawItem(it); select(it.id); changed(); };
      c('−', 'Smaller', () => resize(0.85));
      c('+', 'Bigger', () => resize(1.18));
      c('↻', 'Rotate', () => { it.r = ((it.r || 0) + 15) % 360; redrawItem(it); select(it.id); changed(); });
      c('⬆', 'Bring to front', () => { board.items = board.items.filter((x) => x !== it).concat(it); view.insertBefore(view.querySelector(`.bi[data-id="${it.id}"]`), ctrl); changed(); });
      if (it.k === 'txt') c('✏️', 'Edit text', () => { editingText = it; panel = 'text'; drawPanel(); });
      c('🗑', 'Remove', () => { board.items = board.items.filter((x) => x !== it); view.querySelector(`.bi[data-id="${it.id}"]`).remove(); select(null); changed(); });
      ctrl.style.left = Math.min(80, Math.max(20, it.x)) + '%';
      ctrl.style.top = Math.max(6, it.y - 12) + '%';
    }
    function add(item) {
      const it = { id: D.uid(), x: 35 + Math.random() * 30, y: 35 + Math.random() * 30, r: Math.round((Math.random() - 0.5) * 16), s: 1, ...item };
      board.items.push(it);
      view.insertBefore(itemNode(it), ctrl);
      select(it.id); changed();
      return it;
    }

    // Dragging (pointer events, positions stored in %)
    let drag = null;
    view.addEventListener('pointerdown', (e) => {
      const n = e.target.closest('.bi');
      if (!n) { if (!e.target.closest('.bi-ctrl')) select(null); return; }
      e.preventDefault();
      const it = findIt(n.dataset.id); if (!it) return;
      n.setPointerCapture(e.pointerId);
      drag = { n, it, sx: e.clientX, sy: e.clientY, ox: it.x, oy: it.y, moved: false };
    });
    view.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const r = view.getBoundingClientRect();
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      if (!drag.moved) { drag.moved = true; ctrl.hidden = true; }
      drag.it.x = Math.min(100, Math.max(0, drag.ox + (dx / r.width) * 100));
      drag.it.y = Math.min(100, Math.max(0, drag.oy + (dy / r.height) * 100));
      placeNode(drag.n, drag.it);
    });
    const end = () => { if (!drag) return; if (drag.moved) changed(); select(drag.it.id); drag = null; };
    view.addEventListener('pointerup', end);
    view.addEventListener('pointercancel', end);

    // Tool panels
    const panelBox = el('div', 'ed-panel');
    const tools = el('div', 'ed-tools');
    const TOOLS = [['stickers', '⭐', 'Stickers'], ['photo', '📷', 'Photo'], ['text', '🔤', 'Text'], ['tape', '🎞️', 'Tape'], ['bg', '🎨', 'Paper']];
    function drawTools() {
      tools.replaceChildren(...TOOLS.map(([id, e, label]) => {
        const b = btn('', '', () => {
          panel = id; editingText = null; drawPanel();
        });
        b.append(el('span', '', e), document.createTextNode(label));
        b.setAttribute('aria-pressed', String(panel === id));
        return b;
      }));
    }
    // Two ways to add a photo: the camera, or the gallery (Android only shows the camera when asked for it).
    function pickPhoto(camera) {
      const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*';
      if (camera) inp.setAttribute('capture', 'environment');
      inp.addEventListener('change', async () => {
        const f = inp.files[0]; if (!f) return;
        try {
          const blob = await D.shrinkImage(f, 1200);
          const id = 'j_' + D.uid();
          await D.media.put(id, blob);
          add({ k: 'img', v: id, w: 45 });
        } catch (e) { toast(D.photoErrorText(e)); }
      });
      inp.click();
    }
    async function drawPanel() {
      drawTools();
      const parts = [];
      if (panel === 'photo') {
        const row = el('div', 'row two-btns');
        row.append(btn('📷 Take photo', 'pill-btn', () => pickPhoto(true)), btn('🖼️ Gallery', 'pill-btn alt', () => pickPhoto(false)));
        parts.push(el('p', 'hint', 'Add a photo, then drag, resize and rotate it. Stick tape over the corners!'), row);
      } else if (panel === 'stickers') {
        D.STICKER_PACKS.forEach(([name, list]) => {
          parts.push(el('p', 'tray-sub', name));
          const g = el('div', 'ed-grid');
          list.forEach((e) => g.append(btn(e, '', () => add({ k: 'e', v: e }), 'Sticker ' + e)));
          parts.push(g);
        });
        parts.push(el('p', 'tray-sub', 'words'));
        const g = el('div', 'ed-grid words');
        D.WORD_STICKERS.forEach((w) => { const b = btn(w.t, 'w', () => add({ k: 'w', v: w.t, c: w.c }), 'Sticker ' + w.t); b.style.setProperty('--wc', w.c); g.append(b); });
        parts.push(g);
        const mine = D.customStickers;
        if (mine.length) {
          parts.push(el('p', 'tray-sub', 'your stickers'));
          const g2 = el('div', 'ed-grid');
          for (const id of mine) { const im = el('img'); im.alt = ''; im.src = await D.media.url(id); const b = btn('', '', () => add({ k: 'img', v: id, w: 22 }), 'Your sticker'); b.append(im); g2.append(b); }
          parts.push(g2);
        }
      } else if (panel === 'text') {
        const it = editingText;
        const ta = el('textarea', 'text-in'); ta.rows = 2; ta.maxLength = 300; ta.placeholder = 'Type something…'; ta.value = it ? it.v : '';
        let font = it ? it.f || 'hand' : 'hand', color = it ? it.c || '#1d1d1f' : (darkBg(board.bg) ? '#ffffff' : '#1d1d1f');
        const fonts = el('div', 'chips');
        const drawFonts = () => fonts.replaceChildren(...[['hand', 'Handwriting'], ['serif', 'Serif'], ['mono', 'Typewriter'], ['bold', 'Bold'], ['neat', 'Neat']].map(([f, l]) => {
          const b = btn(l, 'chip', () => { font = f; drawFonts(); live(); }); b.style.fontFamily = FONT_CSS[f]; b.setAttribute('aria-pressed', String(font === f)); return b;
        }));
        const colors = el('div', 'colors');
        const drawColors = () => colors.replaceChildren(...TEXT_COLORS.map((c) => { const b = btn('', 'color-dot', () => { color = c; drawColors(); live(); }, 'Colour ' + c); b.style.background = c; b.setAttribute('aria-pressed', String(color === c)); return b; }));
        const live = () => { if (it) { it.f = font; it.c = color; if (ta.value.trim()) it.v = ta.value; redrawItem(it); select(it.id); changed(); } };
        ta.addEventListener('input', live);
        drawFonts(); drawColors();
        parts.push(ta, fonts, colors);
        if (!it) parts.push(btn('Add text', 'pill-btn', () => { if (!ta.value.trim()) { toast('Type something first.'); return; } editingText = add({ k: 'txt', v: ta.value, f: font, c: color, w: 60, s: 1 }); ta.value = ''; drawPanel(); }));
        else parts.push(btn('Done', 'pill-btn', () => { editingText = null; panel = 'stickers'; drawPanel(); }));
      } else if (panel === 'tape') {
        const g = el('div', 'ed-grid tapes');
        TAPES.forEach(([v, name]) => {
          const prev = itemNode({ id: 'p', k: 'tape', v, x: 50, y: 50, r: -4, s: 1, w: 80 });
          prev.style.position = 'static'; prev.style.transform = 'rotate(-4deg)';
          const b = btn('', '', () => add({ k: 'tape', v, w: 32, r: Math.round((Math.random() - 0.5) * 30) }), name + ' tape');
          b.append(prev); g.append(b);
        });
        parts.push(el('p', 'hint', 'Washi tape. Stick it over photos or corners.'), g);
      } else if (panel === 'bg') {
        const g = el('div', 'ed-grid bgs');
        (opts.bgs || PAGE_BGS).forEach((id) => {
          const b = btn('', 'bg-sw', () => { board.bg = id; view.style.background = bgCss(id); view.classList.toggle('stitched', bgOf(id).kind === 'leather'); changed(); drawPanel(); }, bgOf(id).name);
          b.style.background = bgCss(id); b.setAttribute('aria-pressed', String(board.bg === id)); b.title = bgOf(id).name;
          g.append(b);
        });
        parts.push(g);
      }
      panelBox.replaceChildren(...parts);
    }

    const actions = el('div', 'row ed-actions');
    actions.append(btn('⬇️ Save image', 'pill-btn', () => exportBoard(board, opts.name || 'pathway')));
    if (opts.onDelete) actions.append(btn('Delete page', 'ghost', () => { if (confirm('Delete this page?')) { opts.onDelete(); D.closeX(); } }));
    const wrap = el('div', 'board-wrap'); wrap.append(view);
    D.openX(opts.title, opts.extraTop || null, wrap, tools, panelBox, actions);
    drawPanel();
  }

  // ---------- Save a board as an image ----------
  async function exportBoard(board, name) {
    const W = 1080, H = 1440, u = W / 100;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    paintBg(ctx, board.bg, W, H);
    for (const it of board.items) {
      ctx.save();
      ctx.translate(it.x / 100 * W, it.y / 100 * H);
      ctx.rotate((it.r || 0) * Math.PI / 180);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (it.k === 'e') { ctx.font = `${sizeOf(it) * u}px ${SANS}`; ctx.fillText(it.v, 0, 0); }
      else if (it.k === 'w') {
        ctx.font = `800 ${sizeOf(it) * u}px ${SANS}`;
        const tw = ctx.measureText(it.v).width, ph = sizeOf(it) * u * 1.8, pw = tw + sizeOf(it) * u * 1.4;
        ctx.fillStyle = '#fff'; roundRect(ctx, -pw / 2 - 6, -ph / 2 - 6, pw + 12, ph + 12, ph); ctx.fill();
        ctx.fillStyle = it.c || '#1f6fb2'; roundRect(ctx, -pw / 2, -ph / 2, pw, ph, ph); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText(it.v, 0, 2);
      } else if (it.k === 'txt') {
        const fs = sizeOf(it) * u;
        ctx.font = `${it.f === 'bold' ? 900 : it.f === 'serif' ? 700 : 600} ${fs}px ${FONT_CSS[it.f] || HAND}`;
        ctx.fillStyle = it.c || '#1d1d1f';
        const lines = it.v.split('\n').flatMap((ln) => wrapText(ctx, ln, (it.w || 60) / 100 * W));
        const lh = fs * 1.2;
        lines.forEach((ln, i) => ctx.fillText(ln, 0, (i - (lines.length - 1) / 2) * lh));
      } else if (it.k === 'tape') {
        const w = (it.w || 30) / 100 * W, h = 5 * u;
        if (it.v === 'stripe' || it.v === 'check') {
          ctx.fillStyle = it.v === 'stripe' ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.75)'; ctx.fillRect(-w / 2, -h / 2, w, h);
          ctx.fillStyle = it.v === 'stripe' ? 'rgba(240,120,120,.8)' : 'rgba(90,140,220,.45)';
          for (let x = -w / 2; x < w / 2; x += 12) ctx.fillRect(x, -h / 2, 6, h);
        } else { ctx.globalAlpha = 0.85; ctx.fillStyle = it.v; ctx.fillRect(-w / 2, -h / 2, w, h); }
      } else if (it.k === 'img') {
        const blob = await D.media.blob(it.v);
        if (blob) {
          const img = await loadImg(blob);
          const w = (it.w || 45) / 100 * W, h = w * img.height / img.width, pad = 0.025 * w;
          ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
          ctx.fillStyle = '#fff'; ctx.fillRect(-w / 2 - pad, -h / 2 - pad, w + 2 * pad, h + 2 * pad);
          ctx.shadowColor = 'transparent'; ctx.drawImage(img, -w / 2, -h / 2, w, h);
        }
      }
      ctx.restore();
    }
    await saveCanvas(cv, name);
  }

  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, Math.min(r, h / 2)); else ctx.rect(x, y, w, h); }
  function wrapText(ctx, text, maxW) {
    const words = text.split(/\s+/); const lines = []; let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    lines.push(line);
    return lines;
  }
  const loadImg = (blob) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(blob); });
  async function saveCanvas(cv, name, alsoFiles = []) {
    const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.92));
    if (!blob) { toast('Couldn’t make the image.'); return; }
    const file = new File([blob], `${name}-${D.dayKey()}.jpg`, { type: 'image/jpeg' });
    const files = [file, ...alsoFiles];
    try { if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files }); return; } }
    catch (e) { if (e && e.name === 'AbortError') return; }
    for (const f of files) {
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    }
    toast('Saved to your downloads ✓');
  }

  // =========================== DIARY COVERS ===========================
  let coverSide = 'front';
  function renderCoverMini() {
    const box = $('coverMini');
    if (!box || !D.unlocked) return;
    box.replaceChildren(boardNode(D.state.covers.front, 'mini'));
  }
  function openCovers() {
    const top = el('div', 'seg-tabs small');
    [['front', '📕 Front cover'], ['back', '📗 Back cover']].forEach(([v, l]) => {
      const b = btn(l, '', () => { coverSide = v; openCovers(); }); b.setAttribute('aria-pressed', String(coverSide === v)); top.append(b);
    });
    openEditor({ title: 'decorate your diary', board: D.state.covers[coverSide], bgs: COVER_BGS, extraTop: top, name: `diary-${coverSide}-cover` });
  }
  $('coverCard').addEventListener('click', openCovers);
  $('xSheet').addEventListener('closed', () => { renderCoverMini(); if (!$('sub-junk').hidden) renderJunk(); });

  // =========================== JUNK JOURNAL ===========================
  function renderJunk() {
    const root = $('sub-junk');
    if (!D.unlocked) { root.replaceChildren(); return; }
    const pages = D.state.junk;
    const head = el('section', 'card junk-head');
    head.append(el('h2', '', 'junk journal ✂️'), el('p', 'hint', 'Free pages to stick anything anywhere: stickers, photos, tape and your own words. Drag things around, resize and rotate them.'));
    const newBtn = btn('＋ New page', 'big-btn', () => {
      const pg = { id: D.uid(), at: D.dayKey(), board: { bg: D.pick(['kraft', 'oldpaper', 'grid', 'dotted', 'cream']), items: [
        { id: D.uid(), k: 'tape', v: D.pick(TAPES)[0], x: 50, y: 6, r: -3, s: 1, w: 34 },
        { id: D.uid(), k: 'txt', v: new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long' }).toLowerCase(), x: 50, y: 14, r: -2, s: 1.1, c: '#1d1d1f', f: 'mono', w: 70 }] } };
      pages.unshift(pg); D.save(); renderJunk(); openPage(pg);
    });
    const grid = el('div', 'junk-grid');
    pages.forEach((pg) => {
      const b = btn('', 'junk-page', () => openPage(pg), 'Open page from ' + pg.at);
      b.append(boardNode(pg.board, 'mini'), el('small', '', D.parseKey(pg.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })));
      grid.append(b);
    });
    root.replaceChildren(head, newBtn, pages.length ? grid : el('p', 'empty center', 'No pages yet. Make your first one ✨'));
  }
  function openPage(pg) {
    openEditor({ title: 'junk journal page', board: pg.board, bgs: PAGE_BGS, name: 'junk-journal',
      onDelete: () => {
        pg.board.items.filter((i) => i.k === 'img' && i.v.startsWith('j_')).forEach((i) => D.media.del(i.v).catch(() => {}));
        D.state.junk = D.state.junk.filter((x) => x !== pg); D.save(); renderJunk();
      } });
  }

  // =========================== MONTHLY MAGAZINE ===========================
  const mag = { month: 0, headline: '', photoIdx: 0, customPhoto: null };
  const monthDate = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - mag.month); return d; };
  const prefixOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

  async function coverPhoto(st) {
    if (mag.customPhoto) return mag.customPhoto;
    if (!st.photos.length) return null;
    const p = st.photos[mag.photoIdx % st.photos.length];
    const b = await D.media.blob(p.id);
    return b ? loadImg(b) : null;
  }
  function cover(ctx, img, x, y, w, h) {
    const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  }

  async function drawCover(cv, st, d) {
    const W = 1080, H = 1440; cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const acc = css('--accent') || '#2f5d8a';
    const photo = await coverPhoto(st);
    if (photo) cover(ctx, photo, 0, 0, W, H);
    else {
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, css('--bg2') || '#e9e3d6'); g.addColorStop(1, css('--accent-soft') || '#dde7f1');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.font = `400 460px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(st.top ? st.top.e : '📔', W / 2, H / 2 + 80);
    }
    let g = ctx.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 420);
    g = ctx.createLinearGradient(0, H - 560, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); ctx.fillStyle = g; ctx.fillRect(0, H - 560, W, 560);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
    ctx.fillStyle = '#fff'; ctx.font = `900 300px ${SERIF}`; ctx.fillText('PATHWAY', W / 2, 280, W - 60);
    ctx.font = `700 34px ${SANS}`;
    ctx.fillText(`${d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }).toUpperCase()}  ·  ISSUE ${String(d.getMonth() + 1).padStart(2, '0')}`, W / 2, 330);
    ctx.textAlign = 'left';
    const lines = [];
    if (st.top) lines.push(`Mood of the month: ${st.top.e} ${st.top.label}`);
    lines.push(`${st.pages} page${st.pages === 1 ? '' : 's'} written`);
    if (st.tasksDone) lines.push(`${st.tasksDone} task${st.tasksDone === 1 ? '' : 's'} smashed`);
    if (st.streak > 1) lines.push(`${st.streak}-day writing streak`);
    let y = 500;
    for (const l of lines.slice(0, 4)) {
      ctx.fillStyle = acc; ctx.fillRect(56, y - 36, 12, 46);
      ctx.fillStyle = '#fff'; ctx.font = `800 44px ${SANS}`; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 12;
      ctx.fillText(l, 88, y); ctx.shadowBlur = 0; y += 78;
    }
    const name = D.displayName;
    const headline = mag.headline.trim() || (name ? `${name}’s Month` : 'My Month in Pages');
    ctx.font = `italic 900 108px ${SERIF}`; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 16;
    const hl = wrapText(ctx, headline, W - 112).slice(0, 2);
    let hy = H - 150 - (hl.length - 1) * 108 - (st.line ? 80 : 0);
    hl.forEach((l) => { ctx.fillText(l, 56, hy); hy += 108; });
    if (st.line) {
      ctx.font = `600 38px ${HAND}`; ctx.fillStyle = '#f3e3c3';
      wrapText(ctx, `“${st.line}”`, W - 320).slice(0, 2).forEach((l, i, a) => ctx.fillText(l, 56, H - 110 + i * 46 - (a.length - 1) * 46 + 20));
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff'; ctx.fillRect(W - 190, H - 120, 140, 76);
    ctx.fillStyle = '#111'; for (let i = 0, x = W - 180; x < W - 60; i++) { const w = (i * 7) % 3 + 2; ctx.fillRect(x, H - 110, w, 52); x += w + 3; }
  }

  // The inside page: a summary of the month.
  function drawSummary(cv, st, d) {
    const W = 1080, H = 1440; cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const acc = css('--accent') || '#2f5d8a', acc2 = css('--accent-2') || '#d99a2b';
    ctx.fillStyle = '#fbf8f1'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = acc; ctx.fillRect(0, 0, W, 14);
    ctx.fillStyle = '#1d1d1f'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = `700 30px ${SANS}`; ctx.fillStyle = '#777'; ctx.fillText(`PATHWAY · ${d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }).toUpperCase()}`, 70, 90);
    ctx.fillStyle = '#1d1d1f'; ctx.font = `italic 900 96px ${SERIF}`; ctx.fillText('The month', 70, 200); ctx.fillText('in review', 70, 300);
    ctx.fillStyle = acc; ctx.fillRect(70, 330, 180, 8);

    const boxes = [[st.pages, 'pages written'], [st.words, 'words'], [st.tasksDone, 'tasks done'], [st.streak, 'best streak (days)'], [st.photos.length, 'photos'], [`Lv ${st.level}`, 'buddy level']];
    boxes.forEach(([v, l], i) => {
      const x = 70 + (i % 3) * 320, y = 390 + Math.floor(i / 3) * 190;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#e6e0d3'; ctx.lineWidth = 3; roundRect(ctx, x, y, 290, 160, 26); ctx.fill(); ctx.stroke();
      ctx.fillStyle = i % 2 ? acc2 : acc; ctx.font = `900 72px ${SANS}`; ctx.fillText(String(v), x + 28, y + 90);
      ctx.fillStyle = '#666'; ctx.font = `600 28px ${SANS}`; ctx.fillText(l, x + 28, y + 136);
    });

    let y = 820;
    ctx.fillStyle = '#1d1d1f'; ctx.font = `800 40px ${SANS}`; ctx.fillText('How it felt', 70, y);
    y += 30;
    const max = Math.max(1, ...st.moods.map((m) => m.n));
    if (!st.moods.length) { ctx.font = `500 30px ${SANS}`; ctx.fillStyle = '#888'; ctx.fillText('No moods logged this month.', 70, y + 50); y += 80; }
    st.moods.slice(0, 4).forEach((m) => {
      y += 62;
      ctx.font = `44px ${SANS}`; ctx.fillText(m.e, 70, y);
      ctx.fillStyle = '#444'; ctx.font = `700 30px ${SANS}`; ctx.fillText(m.label, 135, y - 8);
      ctx.fillStyle = '#ece6da'; roundRect(ctx, 300, y - 32, 600, 26, 13); ctx.fill();
      ctx.fillStyle = m.c; roundRect(ctx, 300, y - 32, Math.max(26, 600 * m.n / max), 26, 13); ctx.fill();
      ctx.fillStyle = '#666'; ctx.font = `700 28px ${SANS}`; ctx.fillText(`${m.n}d`, 920, y - 10);
      ctx.fillStyle = '#1d1d1f';
    });
    y += 90;
    const facts = [];
    if (st.bestDay) facts.push(`🌟 Best day: ${D.parseKey(st.bestDay).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}`);
    if (st.favSticker) facts.push(`🏷️ Favourite sticker: ${st.favSticker}`);
    if (st.videos) facts.push(`🎥 ${st.videos} video diar${st.videos === 1 ? 'y' : 'ies'} recorded`);
    ctx.font = `600 34px ${SANS}`; ctx.fillStyle = '#333';
    facts.forEach((f) => { ctx.fillText(f, 70, y); y += 58; });
    if (st.line) {
      y += 20;
      ctx.fillStyle = acc; ctx.font = `900 120px ${SERIF}`; ctx.fillText('“', 60, y + 60);
      ctx.fillStyle = '#333'; ctx.font = `600 40px ${HAND}`;
      wrapText(ctx, st.line, W - 220).slice(0, 3).forEach((l, i) => ctx.fillText(l, 140, y + 30 + i * 52));
    }
    ctx.fillStyle = '#aaa'; ctx.font = `600 26px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText('— 2 —', W / 2, H - 50);
  }

  function summaryText(st, d) {
    const m = d.toLocaleDateString(undefined, { month: 'long' });
    if (!st.pages && !st.tasksDone && !st.moods.length) return `Nothing logged in ${m} yet. Write a few pages and come back for your magazine!`;
    const bits = [`In ${m} you wrote ${st.pages} page${st.pages === 1 ? '' : 's'} (${st.words} words)`];
    if (st.tasksDone) bits.push(`ticked off ${st.tasksDone} task${st.tasksDone === 1 ? '' : 's'}`);
    if (st.streak > 1) bits.push(`and kept a ${st.streak}-day writing streak`);
    let t = bits.join(', ') + '.';
    if (st.top) t += ` You felt mostly ${st.top.label} ${st.top.e}${st.moods[1] ? `, with some ${st.moods[1].label} ${st.moods[1].e} days` : ''}.`;
    if (st.bestDay) t += ` Your best day was ${D.parseKey(st.bestDay).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric' })}.`;
    if (st.photos.length) t += ` You saved ${st.photos.length} photo${st.photos.length === 1 ? '' : 's'}.`;
    return t;
  }

  async function openMagazine() {
    if (!D.unlocked) return;
    const d = monthDate(), st = D.monthStats(prefixOf(d));
    const cv1 = el('canvas', 'create-canvas'), cv2 = el('canvas', 'create-canvas');
    const months = [0, 1, 2, 3, 4, 5].map((i) => { const x = new Date(); x.setDate(1); x.setMonth(x.getMonth() - i); return [i, x.toLocaleDateString(undefined, { month: 'short' })]; });
    const seg = el('div', 'seg-tabs small');
    months.forEach(([i, l]) => { const b = btn(l, '', () => { mag.month = i; mag.photoIdx = 0; mag.customPhoto = null; openMagazine(); }); b.setAttribute('aria-pressed', String(mag.month === i)); seg.append(b); });
    const hl = el('input'); hl.className = 'text-in'; hl.maxLength = 40; hl.placeholder = 'Cover headline (optional)'; hl.value = mag.headline;
    hl.addEventListener('input', () => { mag.headline = hl.value; drawCover(cv1, st, d); });
    const photoRow = el('div', 'row');
    const up = el('label', 'pill-btn small', '📷 Cover photo');
    const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
    inp.addEventListener('change', async () => { const f = inp.files[0]; if (!f) return; try { mag.customPhoto = await loadImg(await D.shrinkImage(f, 1600)); drawCover(cv1, st, d); } catch (e) { toast(D.photoErrorText(e)); } });
    up.append(inp);
    photoRow.append(up);
    if (st.photos.length > 1) photoRow.append(btn('🔀 Another journal photo', 'pill-btn small alt', () => { mag.customPhoto = null; mag.photoIdx++; drawCover(cv1, st, d); }));
    const sum = el('section', 'card mag-summary');
    sum.append(el('h3', '', '📝 summary'), el('p', '', summaryText(st, d)));
    const save = btn('⬇️ Save both pages', 'pill-btn', async () => {
      const b2 = await new Promise((r) => cv2.toBlob(r, 'image/jpeg', 0.92));
      saveCanvas(cv1, `pathway-magazine-${prefixOf(d)}-cover`, b2 ? [new File([b2], `pathway-magazine-${prefixOf(d)}-summary.jpg`, { type: 'image/jpeg' })] : []);
    });
    D.openX('monthly magazine', seg, sum, el('h3', 'mini', 'cover'), cv1, photoRow, hl, el('h3', 'mini', 'inside: the month in review'), cv2, el('div', 'row ed-actions'));
    $('xSheetBody').lastChild.append(save);
    await drawCover(cv1, st, d);
    drawSummary(cv2, st, d);
  }
  $('magBtn').addEventListener('click', openMagazine);

  function clear() { $('sub-junk').replaceChildren(); const m = $('coverMini'); if (m) m.replaceChildren(); mag.customPhoto = null; }

  window.PathwayCreate = { renderCoverMini, renderJunk, clear };
})();
