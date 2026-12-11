// motion.js: how the mascots move. Style F, "Cozy mix" (chosen in animation-lab.html):
// calm, floaty idle and sleep (from style B) with smaller, springy style-A hops when you do things.
//
// One system for every place a mascot appears (Today card, evolution, league promotion, Hall of Fame,
// Life journey, reset goodbye + hatch). The CSS keyframes are in style.css ("Mascot motion").
//
// - Only transform and opacity are animated (smooth on mid-range phones, no layout work).
// - The body hops while its ground shadow stays on the ground and shrinks/grows (art.js labels the layers
//   m-body / m-shadow; accessories are part of the body, so they move with it).
// - Animations pause when the mascot is off screen or the app is in the background.
// - "Reduce motion" on the phone: gentle fades instead of hops and floats (handled in CSS), no blinking.
//
// PathwayMotion.create(hostElement) → { setArt(svg, key), setLoop(name), play(action), evolve(newSvg, newKey, opts), fx }
//   loops:   'idle' | 'sad' | 'sleep' | 'party'
//   actions: 'tap' (.85s) | 'yay' (1.2s) | 'evoOut' (1.8s) | 'evoIn' (.9s)
(() => {
  'use strict';
  const DUR = { tap: 850, yay: 1200, evoOut: 1800, evoIn: 900, flash: 600 };
  const LOOPS = ['idle', 'sad', 'sleep', 'party'];
  const ACTIONS = ['tap', 'yay', 'evoOut', 'evoIn'];
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('mm-rm');
  const items = new Set();
  const mk = (cls, txt) => { const e = document.createElement('span'); e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // Pause everything that can't be seen.
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { const m = en.target._mm; if (m) { m.visible = en.isIntersecting; m.update(); } });
  }, { rootMargin: '40px' }) : null;
  document.addEventListener('visibilitychange', () => items.forEach((m) => m.update()));

  function create(host) {
    if (host._mm && host._mm.alive()) return host._mm;
    host.replaceChildren();
    host.classList.add('mm');
    const art = mk('mm-art'), glow = mk('mm-glow'), fx = mk('mm-fx');
    host.append(glow, art, fx);
    let loop = 'idle', key = '', timers = [], blinkT = 0, gen = 0;
    const later = (ms, fn) => { const g = gen; const t = setTimeout(() => { if (g === gen) fn(); }, ms); timers.push(t); return t; };

    const m = {
      host, visible: true,
      alive: () => host.contains(art) && host.classList.contains('mm'),
      // Put a drawing in (only when it really changed, so running animations aren't restarted).
      setArt(svg, k) {
        if (k && k === key) return;
        key = k || '';
        art.innerHTML = svg; // trusted: drawn by art.js, no user text inside
      },
      setLoop(name) {
        if (!LOOPS.includes(name)) name = 'idle';
        if (name === loop && host.classList.contains(`mm-${name}`)) return;
        LOOPS.forEach((l) => host.classList.remove(`mm-${l}`));
        host.classList.add(`mm-${name}`);
        loop = name;
        zzz(name === 'sleep');
        m.update();
      },
      // A one-off move. Resolves when it's finished; the loop carries on afterwards.
      play(action) {
        if (!ACTIONS.includes(action)) return Promise.resolve();
        ACTIONS.forEach((a) => host.classList.remove(`mm-${a}`));
        void host.offsetWidth; // restart the animation if the same action plays twice in a row
        host.classList.add(`mm-${action}`);
        if (action === 'tap' && !reduced()) floaty('💗');
        if (action === 'yay' && !reduced()) burst(4);
        return new Promise((res) => later(DUR[action], () => { host.classList.remove(`mm-${action}`); res(); }));
      },
      // Evolution: old look glows → soft flash → the new look pops in (style F: out 1.8s, in .9s).
      async evolve(newSvg, newKey, opts = {}) {
        if (!reduced()) sparkles(5);
        await m.play('evoOut');
        flash();
        m.setArt(newSvg, newKey);
        host.classList.add('mm-evoIn'); // keep the old look hidden until the new one takes over
        if (opts.onSwap) opts.onSwap();
        await m.play('evoIn');
      },
      update() {
        const paused = document.hidden || !m.visible;
        host.classList.toggle('mm-paused', paused);
        clearTimeout(blinkT);
        if (!paused && !reduced()) blinkT = setTimeout(blink, 1500 + Math.random() * 1500);
      },
      destroy() { gen++; timers.forEach(clearTimeout); clearTimeout(blinkT); items.delete(m); if (io) io.unobserve(host); host._mm = null; },
      fx
    };

    // Calm blinks (style F: about every 3s, slow .26s, sometimes a double blink).
    function blink() {
      if (document.hidden || !m.visible || reduced()) return;
      host.classList.add('blinking');
      setTimeout(() => host.classList.remove('blinking'), 260);
      blinkT = setTimeout(blink, Math.random() < 0.3 ? 420 : 2600 + Math.random() * 1400);
    }
    function add(cls, txt, vars, life) {
      const e = mk(cls, txt);
      if (vars) for (const k in vars) e.style.setProperty(k, vars[k]);
      fx.append(e);
      if (life) setTimeout(() => e.remove(), life);
      return e;
    }
    function zzz(on) {
      fx.querySelectorAll('.mm-z').forEach((z) => z.remove());
      if (on) ['z', 'z', 'Z'].forEach((z, i) => add('mm-z', z, { '--d': `${i * 1.3}s`, '--fs': `${0.7 + i * 0.2}em` }));
    }
    function floaty(ch) { add('mm-floaty', ch, { '--x': '46%', '--dx': '-8px' }, 1900); }
    function burst(n) { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.55; add('mm-burst', '✦', { '--dx': `${Math.cos(a) * 38}%`, '--dy': `${Math.sin(a) * 38}%` }, 800); } }
    function sparkles(n) { for (let i = 0; i < n; i++) later(i * 350, () => add('mm-sparkle', '✦', { '--x': `${18 + Math.random() * 64}%`, '--y': `${20 + Math.random() * 50}%` }, 2500)); }
    function flash() { add('mm-flash', '', null, DUR.flash + 50); }

    host._mm = m;
    items.add(m);
    if (io) io.observe(host);
    m.setLoop('idle');
    return m;
  }

  window.PathwayMotion = { create, DUR, reduced };
})();
