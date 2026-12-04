// Lore mascots, drawn in code (SVG), so every mascot can grow through 9 life stages.
//
// How it's built:
//  - Each mascot is ONE base character (its own colours, ears, tail, petals…) with anchor points
//    (where the head, eyes, mouth, neck and hat go).
//  - Shared rules then grow it up: size and eye size per stage, plus the stage's accessory
//    (dummy + blanket → backpack → cap → headphones → graduation cap → scarf → glasses + cane → crown).
//  - Eggs, seeds and frogspawn replace the body for babies (and hatch / sprout / become a tadpole as toddlers).
//  - Moods (happy, sleepy, sad, droopy, all-done glow) are faces and effects drawn on top. Same for every mascot.
//
// LoreArt.svg(mascotId, stageIndex 0-8, { mood, stars }) returns an SVG string. Everything is local.
(function (root) {
  'use strict';
  const INK = '#2b2730';
  const SW = 2.6; // outline width
  let uid = 0;

  // Stage sizes. Younger = smaller with bigger eyes.
  const STAGE = [
    { s: 0.6, eye: 1.4 }, { s: 0.7, eye: 1.28 }, { s: 0.78, eye: 1.15 }, { s: 0.85, eye: 1.07 }, { s: 0.9, eye: 1 },
    { s: 0.95, eye: 1 }, { s: 1, eye: 0.97 }, { s: 0.97, eye: 0.92 }, { s: 1, eye: 1 }
  ];

  // Shared outline style. Anything given in `extra` wins (no attribute is ever written twice,
  // so the drawings are also valid stand-alone SVG files, e.g. for the notification icon).
  const o = (fill, extra = '') => {
    const base = { fill, stroke: INK, 'stroke-width': SW, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
    const re = /([\w-]+)="([^"]*)"/g; let m;
    while ((m = re.exec(extra))) base[m[1]] = m[2];
    return Object.entries(base).map(([k, v]) => `${k}="${v}"`).join(' ');
  };
  const C = (cx, cy, r, fill, extra) => `<circle cx="${cx}" cy="${cy}" r="${r}" ${o(fill, extra)}/>`;
  const E = (cx, cy, rx, ry, fill, extra) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${o(fill, extra)}/>`;
  const Pt = (d, fill, extra) => `<path d="${d}" ${o(fill, extra)}/>`;
  const plain = (tag, attrs) => `<${tag} ${attrs}/>`;

  // Standard chibi body: round head on a small round body, two feet.
  function chibi(c, opts = {}) {
    const { hx = 60, hy = 50, hr = 26, bx = 60, by = 88, brx = 21, bry = 17 } = opts;
    return {
      body: `${E(bx - 9, 105, 7, 4.5, c.feet || c.body)}${E(bx + 9, 105, 7, 4.5, c.feet || c.body)}${E(bx, by, brx, bry, c.body)}${c.belly ? E(bx, by + 3, brx * 0.58, bry * 0.62, c.belly, 'stroke-width="0"') : ''}`,
      head: C(hx, hy, hr, c.head || c.body),
      a: { hx, hy, hr, eyeY: hy + 1, eyeDx: hr * 0.4, mouthY: hy + hr * 0.42, neckY: hy + hr * 0.96, topY: hy - hr, bodyR: bx + brx, bodyL: bx - brx, by, brx, bry }
    };
  }

  // ---------------- the 12 base characters ----------------
  const BASES = {
    momo: { name: 'Momo', bg: '#ffe2c4', build() {
      const c = { body: '#f6a54b', belly: '#ffe7c9', feet: '#ffe7c9' };
      const b = chibi(c);
      b.back = `<path d="M78 96 C 98 100, 104 78, 94 70" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M78 96 C 98 100, 104 78, 94 70" fill="none" stroke="${c.body}" stroke-width="5.5" stroke-linecap="round"/>`;
      b.head = Pt('M37 38 L40 16 L56 28 Z', c.body) + Pt('M83 38 L80 16 L64 28 Z', c.body) + plain('path', 'd="M41 33 L42 21 L51 28 Z" fill="#ffb3b3"') + plain('path', 'd="M79 33 L78 21 L69 28 Z" fill="#ffb3b3"') + b.head
        + `<path d="M55 26 l2 7 M60 25 v8 M65 26 l-2 7" stroke="#d9822b" stroke-width="2.4" stroke-linecap="round"/>`;
      b.faceExtra = (a) => `<path d="M${a.hx - 24} ${a.mouthY - 3} h-9 M${a.hx - 24} ${a.mouthY + 1} l-8 3 M${a.hx + 24} ${a.mouthY - 3} h9 M${a.hx + 24} ${a.mouthY + 1} l8 3" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
      b.nose = '#ff8a8a';
      return b;
    } },
    pip: { name: 'Pip', bg: '#d6e6ff', build() {
      const c = { body: '#334563', feet: '#f6a33a' };
      const b = chibi(c);
      b.back = Pt('M40 82 q-12 6 -10 18 q8 -2 13 -10 Z', '#2a3a55') + Pt('M80 82 q12 6 10 18 q-8 -2 -13 -10 Z', '#2a3a55');
      b.body = b.body.replace(`${E(60, 88, 21, 17, c.body)}`, `${E(60, 88, 21, 17, c.body)}${E(60, 91, 13, 12, '#ffffff', 'stroke-width="0"')}`);
      b.head += `<path d="M60 36 C 48 30, 38 40, 42 54 C 44 64, 54 68, 60 64 C 66 68, 76 64, 78 54 C 82 40, 72 30, 60 36 Z" fill="#ffffff"/>`;
      b.beak = '#f6a33a';
      return b;
    } },
    slo: { name: 'Slo', bg: '#efe2cf', build() {
      const c = { body: '#a8845c', head: '#c9a77c', feet: '#8a6a47' };
      const b = chibi(c);
      b.back = `<path d="M42 82 C 30 88, 30 100, 36 104" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M42 82 C 30 88, 30 100, 36 104" fill="none" stroke="${c.body}" stroke-width="5.5" stroke-linecap="round"/><path d="M78 82 C 90 88, 90 100, 84 104" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M78 82 C 90 88, 90 100, 84 104" fill="none" stroke="${c.body}" stroke-width="5.5" stroke-linecap="round"/>`;
      b.head += `<ellipse cx="60" cy="54" rx="20" ry="16" fill="#f1e1c6"/><ellipse cx="50" cy="52" rx="7" ry="5" fill="#6b4f3a" transform="rotate(-20 50 52)"/><ellipse cx="70" cy="52" rx="7" ry="5" fill="#6b4f3a" transform="rotate(20 70 52)"/>`;
      b.eyeWhite = true;
      b.nose = '#4a3628';
      return b;
    } },
    boo: { name: 'Boo', bg: '#e6e2ff', build() {
      const body = '#f7f5ff';
      const d = 'M34 52 a26 26 0 0 1 52 0 L86 98 q-4.3 9 -8.6 0 q-4.3 9 -8.6 0 q-4.3 9 -8.6 0 q-4.3 9 -8.6 0 q-4.3 9 -8.6 0 q-4.3 9 -8.6 0 Z';
      return {
        back: '', body: Pt(d, body) + `<path d="M74 40 a20 20 0 0 1 6 14 v36" fill="none" stroke="#dcd6f5" stroke-width="5" stroke-linecap="round"/>` + E(34, 74, 4, 7, body) + E(86, 74, 4, 7, body),
        head: '', a: { hx: 60, hy: 54, hr: 26, eyeY: 54, eyeDx: 10, mouthY: 64, neckY: 76, topY: 26, bodyR: 86, bodyL: 34, by: 84, brx: 26, bry: 18 }
      };
    } },
    drizzle: { name: 'Drizzle', bg: '#dcecfb', build() {
      const f = '#eef5fd';
      const cloud = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${C(-16, 4, 15, f)}${C(16, 4, 15, f)}${C(0, -6, 19, f)}${E(0, 8, 24, 11, f)}<path d="M-22 8 h44" stroke="${f}" stroke-width="12" stroke-linecap="round"/></g>`;
      return {
        back: `<path d="M38 102 q-3 5 0 7 q3 -2 0 -7 Z M82 98 q-3 5 0 7 q3 -2 0 -7 Z" fill="#7fb6f0" stroke="${INK}" stroke-width="1.6"/>`,
        body: cloud(60, 92, 0.72), head: cloud(60, 52, 1.12),
        a: { hx: 60, hy: 54, hr: 26, eyeY: 54, eyeDx: 11, mouthY: 63, neckY: 78, topY: 30, bodyR: 80, bodyL: 40, by: 92, brx: 20, bry: 12 }
      };
    } },
    luna: { name: 'Luna', bg: '#26304f', build() {
      const c = { body: '#f6d97a', head: '#fbe7a1', feet: '#f0cc5c' };
      const b = chibi(c);
      b.head += plain('circle', 'cx="47" cy="40" r="4" fill="#f0d37a"') + plain('circle', 'cx="74" cy="62" r="5" fill="#f0d37a"') + plain('circle', 'cx="72" cy="36" r="2.6" fill="#f0d37a"');
      b.back = `<path d="M22 40 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z M96 30 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5 Z" fill="#ffe680"/>`;
      return b;
    } },
    ember: { name: 'Ember', bg: '#d8f2cf', build() {
      const c = { body: '#5cb85c', belly: '#d9f0b4', feet: '#4aa14a' };
      const b = chibi(c);
      b.back = Pt('M44 80 L22 66 L28 82 L18 86 L40 92 Z', '#3f9a4f') + Pt('M76 80 L98 66 L92 82 L102 86 L80 92 Z', '#3f9a4f')
        + Pt('M78 98 C 96 104, 104 96, 104 86 L110 84 L104 80 L100 86 C 98 92, 90 96, 80 92 Z', c.body);
      b.head = Pt('M44 32 L40 16 L52 28 Z', '#fff2c7') + Pt('M76 32 L80 16 L68 28 Z', '#fff2c7') + b.head
        + plain('ellipse', 'cx="56" cy="61" rx="1.4" ry="1" fill="#2b2730"') + plain('ellipse', 'cx="64" cy="61" rx="1.4" ry="1" fill="#2b2730"');
      b.body += `<path d="M52 84 h16 M51 90 h18 M52 96 h16" stroke="#b6d98c" stroke-width="2" stroke-linecap="round"/>`;
      return b;
    } },
    gulp: { name: 'Gulp', bg: '#dbf3cf', build() {
      const c = { body: '#79c35a', belly: '#e1f5c4', feet: '#5fae45' };
      const b = chibi(c, { hy: 56 });
      b.head = C(46, 38, 11, c.body) + C(74, 38, 11, c.body) + E(60, 56, 30, 22, c.body);
      b.a = { ...b.a, eyeY: 38, eyeDx: 14, mouthY: 62, topY: 30, hr: 28 };
      b.wideMouth = true;
      return b;
    } },
    potato: { name: 'Sir Potato', bg: '#f3e1c7', build() {
      const f = '#c9955c';
      const d = 'M60 30 C 84 30, 92 52, 90 74 C 88 96, 76 108, 60 108 C 42 108, 30 96, 30 74 C 30 50, 38 30, 60 30 Z';
      return {
        back: E(31, 80, 5, 8, f) + E(89, 80, 5, 8, f),
        body: E(50, 106, 7, 4, '#a8743f') + E(70, 106, 7, 4, '#a8743f') + Pt(d, f) + plain('circle', 'cx="44" cy="88" r="2.6" fill="#a8743f"') + plain('circle', 'cx="76" cy="44" r="2.2" fill="#a8743f"') + plain('circle', 'cx="72" cy="96" r="2" fill="#a8743f"'),
        head: '', a: { hx: 60, hy: 58, hr: 28, eyeY: 58, eyeDx: 11, mouthY: 72, neckY: 84, topY: 31, bodyR: 90, bodyL: 30, by: 90, brx: 28, bry: 18 },
        sir: true
      };
    } },
    sprout: { name: 'Sprout', bg: '#dff3d2', build() {
      const c = { body: '#a6dd84', head: '#8fd16a', feet: '#7cbf5b' };
      const b = chibi(c);
      b.head += `<path d="M60 25 v-6" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>` + Pt('M60 19 C 52 6, 36 8, 34 14 C 40 22, 54 24, 60 19 Z', '#5fb04a') + Pt('M60 19 C 68 6, 84 8, 86 14 C 80 22, 66 24, 60 19 Z', '#5fb04a');
      b.a.topY = 22;
      return b;
    } },
    iris: { name: 'Iris', bg: '#ece3ff', build() {
      const petals = Array.from({ length: 8 }, (_, i) => { const a = (i * 45) * Math.PI / 180; return E(60 + Math.cos(a) * 22, 48 + Math.sin(a) * 22, 11, 8, i % 2 ? '#b89cf0' : '#9b7be0', `transform="rotate(${i * 45} ${60 + Math.cos(a) * 22} ${48 + Math.sin(a) * 22})"`); }).join('');
      return {
        back: Pt('M48 92 C 34 92, 30 82, 34 78 C 42 80, 46 86, 48 92 Z', '#5aae4a') + Pt('M72 92 C 86 92, 90 82, 86 78 C 78 80, 74 86, 72 92 Z', '#5aae4a'),
        body: E(52, 106, 6, 4, '#4f9a40') + E(68, 106, 6, 4, '#4f9a40') + E(60, 90, 15, 16, '#6fbf5a'),
        head: petals + C(60, 48, 18, '#ffd25a'),
        a: { hx: 60, hy: 48, hr: 20, eyeY: 48, eyeDx: 7.5, mouthY: 56, neckY: 72, topY: 26, bodyR: 75, bodyL: 45, by: 90, brx: 15, bry: 16 }
      };
    } },
    fern: { name: 'Fern', bg: '#f6e0d2', build() {
      const frond = (rot, len) => `<g transform="rotate(${rot} 60 66)"><path d="M60 66 C 56 ${66 - len * 0.5}, 58 ${66 - len * 0.8}, 60 ${66 - len} C 62 ${66 - len * 0.8}, 64 ${66 - len * 0.5}, 60 66 Z" ${o('#4fa65a')}/>`
        + Array.from({ length: 4 }, (_, i) => { const y = 66 - len * (0.3 + i * 0.16); return `<path d="M60 ${y} q-9 -3 -11 -8 M60 ${y} q9 -3 11 -8" stroke="#3d8a48" stroke-width="2.2" fill="none" stroke-linecap="round"/>`; }).join('') + '</g>';
      return {
        back: frond(-38, 34) + frond(38, 34) + frond(-14, 44) + frond(14, 44),
        body: Pt('M37 74 L83 74 L76 108 L44 108 Z', '#d9774a') + `<rect x="33" y="66" width="54" height="11" rx="5" ${o('#e88c5e')}/>`,
        head: '', a: { hx: 60, hy: 90, hr: 22, eyeY: 88, eyeDx: 9, mouthY: 97, neckY: 74, topY: 67, bodyR: 82, bodyL: 38, by: 92, brx: 20, bry: 16 },
        noScarf: true
      };
    } }
  };
  // Ids used by the app (kept from the old emoji mascots).
  const ID_MAP = { sprout: 'sprout', iris: 'iris', momo: 'momo', potato: 'potato', penguin: 'pip', sloth: 'slo', ghost: 'boo', cloud: 'drizzle', moon: 'luna', dragon: 'ember', frog: 'gulp', plant: 'fern' };

  // ---------------- baby / toddler special forms ----------------
  const EGG = 'M60 60 C 76 60, 84 82, 84 92 C 84 105, 74 110, 60 110 C 46 110, 36 105, 36 92 C 36 82, 44 60, 60 60 Z';
  function eggForm(spots, shell) {
    return {
      back: '', body: Pt(EGG, shell) + spots, head: '',
      a: { hx: 60, hy: 88, hr: 18, eyeY: 88, eyeDx: 8, mouthY: 98, neckY: 100, topY: 61, bodyR: 84, bodyL: 36, by: 92, brx: 24, bry: 18 }, egg: true
    };
  }
  const seedForm = (sproutLeaf) => ({
    back: '', body: E(60, 108, 36, 7, '#8a5a3b') + Pt('M60 66 C 74 72, 78 92, 70 102 C 64 108, 56 108, 50 102 C 42 92, 46 72, 60 66 Z', '#c08a56')
      + (sproutLeaf ? `<path d="M60 66 C 60 60, 62 56, 66 54" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>` + Pt('M66 54 C 72 50, 78 52, 78 56 C 74 58, 70 58, 66 54 Z', '#7cc35c') : ''),
    head: '', a: { hx: 60, hy: 88, hr: 16, eyeY: 87, eyeDx: 7, mouthY: 96, neckY: 100, topY: 66, bodyR: 76, bodyL: 44, by: 92, brx: 16, bry: 18 }, egg: true
  });
  function spawnForm() {
    const ball = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(200,235,255,.75)" stroke="${INK}" stroke-width="1.8"/><circle cx="${x}" cy="${y}" r="${r * 0.32}" fill="#2b2730"/>`;
    return {
      back: '', body: ball(40, 100, 8) + ball(80, 100, 8) + ball(48, 84, 7) + ball(74, 84, 7) + ball(60, 104, 6) + `<circle cx="60" cy="90" r="17" fill="rgba(200,235,255,.85)" stroke="${INK}" stroke-width="${SW}"/>` + C(60, 91, 10, '#79c35a'),
      head: '', a: { hx: 60, hy: 90, hr: 10, eyeY: 89, eyeDx: 4.5, mouthY: 95, neckY: 100, topY: 74, bodyR: 77, bodyL: 43, by: 92, brx: 16, bry: 16 }, egg: true, tiny: true
    };
  }
  function tadpole() {
    return {
      back: `<path d="M76 92 C 92 84, 98 100, 108 92" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M76 92 C 92 84, 98 100, 108 92" fill="none" stroke="#5fae45" stroke-width="4.5" stroke-linecap="round"/>`,
      body: E(58, 90, 22, 18, '#79c35a') + E(58, 95, 12, 8, '#e1f5c4', 'stroke-width="0"'), head: '',
      a: { hx: 56, hy: 88, hr: 18, eyeY: 86, eyeDx: 8, mouthY: 96, neckY: 104, topY: 72, bodyR: 80, bodyL: 36, by: 92, brx: 22, bry: 18 }
    };
  }
  const eggShellFront = `<path d="M38 96 L44 90 L50 96 L56 89 L62 96 L68 89 L74 96 L80 90 L84 96 C 84 106, 74 111, 60 111 C 46 111, 36 106, 38 96 Z" ${o('#fffaf0')}/>`;
  function bud() { // Iris toddler: a closed purple bud
    return {
      back: Pt('M54 96 C 42 96, 38 88, 41 84 C 48 86, 52 90, 54 96 Z', '#5aae4a'),
      body: E(60, 108, 30, 6, '#8a5a3b') + `<path d="M60 104 V80" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M60 104 V80" stroke="#6fbf5a" stroke-width="3.5" stroke-linecap="round"/>`,
      head: Pt('M60 50 C 76 58, 78 76, 66 82 C 62 84, 58 84, 54 82 C 42 76, 44 58, 60 50 Z', '#9b7be0') + `<path d="M60 52 C 56 62, 56 72, 60 83" fill="none" stroke="#b89cf0" stroke-width="2.4"/>`,
      a: { hx: 60, hy: 70, hr: 14, eyeY: 70, eyeDx: 6, mouthY: 77, neckY: 84, topY: 52, bodyR: 76, bodyL: 44, by: 94, brx: 14, bry: 12 }
    };
  }
  function fernPot(stage) { // Fern baby (seed in soil) and toddler (first frond)
    const f = BASES.fern.build();
    const soil = `<ellipse cx="60" cy="69" rx="22" ry="4" fill="#6b4630"/>`;
    const seed = stage === 0 ? Pt('M60 58 C 66 60, 68 66, 64 70 L56 70 C 52 66, 54 60, 60 58 Z', '#c08a56') : `<g transform="translate(60 72) scale(1 .7) translate(-60 -66)">${Pt('M60 66 C 54 50, 58 40, 62 34 C 66 42, 66 54, 60 66 Z', '#4fa65a')}</g>`;
    return { ...f, back: '', body: f.body + soil + seed, egg: stage === 0 };
  }

  // ---------------- shared face ----------------
  function face(a, b, mood, eyeK) {
    const { hx, eyeY, eyeDx, mouthY } = a;
    const k = eyeK * (b.tiny ? 0.6 : 1);
    const ex = [hx - eyeDx, hx + eyeDx];
    let out = '';
    // cheeks
    if (!b.tiny) out += `<ellipse cx="${hx - eyeDx - 5 * k}" cy="${eyeY + 7 * k}" rx="${4.5 * k}" ry="${2.8 * k}" fill="#ff8fa3" opacity=".45"/><ellipse cx="${hx + eyeDx + 5 * k}" cy="${eyeY + 7 * k}" rx="${4.5 * k}" ry="${2.8 * k}" fill="#ff8fa3" opacity=".45"/>`;
    // eyes
    ex.forEach((x) => {
      if (b.eyeWhite) out += `<circle cx="${x}" cy="${eyeY}" r="${5 * k}" fill="#fff"/>`;
      if (mood === 'sleepy') out += `<path d="M${x - 4 * k} ${eyeY} q${4 * k} ${3.5 * k} ${8 * k} 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
      else if (mood === 'happy' || mood === 'done') out += `<path d="M${x - 4.2 * k} ${eyeY + 1.5 * k} q${4.2 * k} -${6 * k} ${8.4 * k} 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
      else if (mood === 'droopy') out += `<path d="M${x - 4 * k} ${eyeY - 0.5 * k} h${8 * k} a${4 * k} ${3.6 * k} 0 0 1 -${8 * k} 0 Z" fill="${INK}"/>`;
      else {
        const r = mood === 'sad' ? 3.2 : 3.6;
        out += `<ellipse cx="${x}" cy="${eyeY}" rx="${r * k}" ry="${(r + 0.8) * k}" fill="${INK}"/><circle cx="${x + 1.2 * k}" cy="${eyeY - 1.6 * k}" r="${1.3 * k}" fill="#fff"/>`;
      }
    });
    if (mood === 'sad') out += `<path d="M${ex[0] - 5 * k} ${eyeY - 7 * k} l${7 * k} ${2.5 * k} M${ex[1] + 5 * k} ${eyeY - 7 * k} l-${7 * k} ${2.5 * k}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M${ex[1] + 2 * k} ${eyeY + 5 * k} q-2 4 0 6 q2 -2 0 -6 Z" fill="#7fc4ff"/>`;
    // nose / beak / mouth
    if (b.beak) {
      const open = mood === 'happy' || mood === 'done';
      out += `<path d="M${hx - 5} ${mouthY - 2} L${hx + 5} ${mouthY - 2} L${hx} ${mouthY + (open ? 6 : 4)} Z" ${o(b.beak, 'stroke-width="2"')}/>` + (open ? `<path d="M${hx - 4} ${mouthY + 1} h8" stroke="${INK}" stroke-width="1.6"/>` : '');
    } else {
      if (b.nose) out += `<ellipse cx="${hx}" cy="${mouthY - 3.5 * k}" rx="${2.2 * k}" ry="${1.5 * k}" fill="${b.nose}"/>`;
      const w = (b.wideMouth ? 9 : 4.5) * k;
      if (mood === 'sad') out += `<path d="M${hx - w} ${mouthY + 2} q${w} -${4 * k} ${2 * w} 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
      else if (mood === 'sleepy') out += `<ellipse cx="${hx}" cy="${mouthY}" rx="${1.8 * k}" ry="${1.5 * k}" fill="${INK}"/>`;
      else if (mood === 'happy' || mood === 'done') out += `<path d="M${hx - w} ${mouthY - 1} q${w} ${8 * k} ${2 * w} 0 Z" fill="#c8455a" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
      else if (mood === 'droopy') out += `<path d="M${hx - w * 0.7} ${mouthY + 1} h${1.4 * w}" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
      else out += `<path d="M${hx - w} ${mouthY - 1} q${w} ${5 * k} ${2 * w} 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
    }
    if (b.faceExtra) out += b.faceExtra(a);
    return out;
  }

  // ---------------- shared accessories ----------------
  const ACC = {
    pacifier: (a) => `<g transform="translate(${a.hx} ${a.mouthY + 1})"><ellipse cx="0" cy="0" rx="7" ry="4.5" ${o('#8fd0ff', 'stroke-width="2"')}/><circle cx="0" cy="5" r="3.6" fill="none" stroke="#ff7fa8" stroke-width="2.4"/><circle cx="0" cy="0" r="1.8" fill="#ff7fa8"/></g>`,
    blanket: (a) => `<path d="M${a.bodyL - 4} ${a.neckY + 6} C ${a.hx - 6} ${a.neckY + 14}, ${a.hx + 6} ${a.neckY + 14}, ${a.bodyR + 4} ${a.neckY + 6} L${a.bodyR + 2} ${a.by + a.bry - 2} Q ${a.hx} ${a.by + a.bry + 6} ${a.bodyL - 2} ${a.by + a.bry - 2} Z" ${o('#a9d4ff')}/>`
      + `<circle cx="${a.hx - 8}" cy="${a.neckY + 20}" r="1.8" fill="#fff"/><circle cx="${a.hx + 9}" cy="${a.neckY + 24}" r="1.8" fill="#fff"/><circle cx="${a.hx}" cy="${a.neckY + 30}" r="1.8" fill="#fff"/>`,
    backpackBack: (a) => `<rect x="${a.bodyR - 8}" y="${a.neckY + 1}" width="18" height="24" rx="6" ${o('#e2574c')}/><rect x="${a.bodyR - 4}" y="${a.neckY + 13}" width="11" height="8" rx="3" ${o('#f07a6f', 'stroke-width="1.8"')}/>`,
    backpackFront: (a) => `<path d="M${a.hx - a.brx * 0.55} ${a.neckY + 2} q-2 12 2 22 M${a.hx + a.brx * 0.55} ${a.neckY + 2} q2 12 -2 22" stroke="#b8392f" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
    cap: (a) => { const w = a.hr * 0.9; return `<path d="M${a.hx - w} ${a.topY + 9} a${w} ${w * 0.75} 0 0 1 ${2 * w} 0 Z" ${o('#3b82f6')}/><path d="M${a.hx + w - 4} ${a.topY + 9} q14 -1 18 4 q-10 2 -18 1 Z" ${o('#2563eb')}/><circle cx="${a.hx}" cy="${a.topY - w * 0.6 + 9}" r="2.4" ${o('#2563eb', 'stroke-width="1.6"')}/>`; },
    headphones: (a) => `<path d="M${a.hx - a.hr - 1} ${a.hy + 2} C ${a.hx - a.hr - 2} ${a.topY - 8}, ${a.hx + a.hr + 2} ${a.topY - 8}, ${a.hx + a.hr + 1} ${a.hy + 2}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M${a.hx - a.hr - 1} ${a.hy + 2} C ${a.hx - a.hr - 2} ${a.topY - 8}, ${a.hx + a.hr + 2} ${a.topY - 8}, ${a.hx + a.hr + 1} ${a.hy + 2}" fill="none" stroke="#5b5f6a" stroke-width="3.5" stroke-linecap="round"/>`
      + `<rect x="${a.hx - a.hr - 7}" y="${a.hy - 6}" width="11" height="17" rx="5" ${o('#ff6b6b')}/><rect x="${a.hx + a.hr - 4}" y="${a.hy - 6}" width="11" height="17" rx="5" ${o('#ff6b6b')}/>`,
    grad: (a) => { const w = a.hr * 1.05; const t = a.topY + 2; return `<path d="M${a.hx - w * 0.6} ${t + 2} v7 q${w * 0.6} 6 ${w * 1.2} 0 v-7 Z" ${o('#2f3440')}/><path d="M${a.hx - w} ${t} L${a.hx} ${t - 9} L${a.hx + w} ${t} L${a.hx} ${t + 9} Z" ${o('#3a404d')}/><path d="M${a.hx} ${t} L${a.hx + w * 0.8} ${t + 3} V${t + 16}" fill="none" stroke="#f4c430" stroke-width="2"/><circle cx="${a.hx + w * 0.8}" cy="${t + 18}" r="2.6" fill="#f4c430"/>`; },
    scarf: (a) => { const w = Math.max(a.brx, a.hr * 0.75); return `<rect x="${a.hx - w}" y="${a.neckY - 4}" width="${2 * w}" height="9" rx="4.5" ${o('#e34b4b')}/><path d="M${a.hx + w * 0.35} ${a.neckY + 2} l3 16 l8 -2 l-3 -15 Z" ${o('#e34b4b')}/><path d="M${a.hx - w + 6} ${a.neckY - 4} v9 M${a.hx - w + 14} ${a.neckY - 4} v9 M${a.hx + w - 12} ${a.neckY - 4} v9" stroke="#ffd1d1" stroke-width="2"/>`; },
    glasses: (a, k) => { const r = 6.4 * k; return `<g fill="rgba(255,255,255,.28)" stroke="${INK}" stroke-width="2"><circle cx="${a.hx - a.eyeDx}" cy="${a.eyeY}" r="${r}"/><circle cx="${a.hx + a.eyeDx}" cy="${a.eyeY}" r="${r}"/></g><path d="M${a.hx - a.eyeDx + r} ${a.eyeY} h${2 * a.eyeDx - 2 * r}" stroke="${INK}" stroke-width="2"/>`; },
    beard: (a) => `<path d="M${a.hx - 9} ${a.mouthY + 2} q9 14 18 0 q-2 6 -9 7 q-7 -1 -9 -7 Z" fill="#ffffff" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M${a.hx - a.eyeDx - 5} ${a.eyeY - 8} q5 -3 9 0 M${a.hx + a.eyeDx - 4} ${a.eyeY - 8} q5 -3 9 0" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    cane: (a) => `<path d="M${a.bodyR + 6} 108 V${a.neckY + 6} q0 -7 -6 -7 q-4 0 -4 4" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M${a.bodyR + 6} 108 V${a.neckY + 6} q0 -7 -6 -7 q-4 0 -4 4" fill="none" stroke="#a46a3c" stroke-width="3" stroke-linecap="round"/>`,
    crown: (a) => { const w = a.hr * 0.7, t = a.topY + 3; return `<path d="M${a.hx - w} ${t} L${a.hx - w} ${t - 13} L${a.hx - w / 2} ${t - 6} L${a.hx} ${t - 17} L${a.hx + w / 2} ${t - 6} L${a.hx + w} ${t - 13} L${a.hx + w} ${t} Z" ${o('#f6c445')}/><circle cx="${a.hx}" cy="${t - 5}" r="2.6" fill="#e2574c"/><circle cx="${a.hx - w + 4}" cy="${t - 4}" r="1.8" fill="#3b82f6"/><circle cx="${a.hx + w - 4}" cy="${t - 4}" r="1.8" fill="#3b82f6"/>`; },
    mustache: (a) => `<path d="M${a.hx} ${a.mouthY - 3} c-4 -4 -12 -3 -13 3 c4 -2 9 0 13 -1 c4 1 9 -1 13 1 c-1 -6 -9 -7 -13 -3 Z" fill="#5a3a22"/>`
  };
  const sparkle = (x, y, r, fill) => `<path d="M${x} ${y - r} Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z" fill="${fill}"/>`;

  // Builds the character for one stage (body, special forms, accessories, face).
  function character(id, stage, mood) {
    const key = ID_MAP[id] || id;
    const base = BASES[key] || BASES.sprout;
    let b;
    if (stage === 0 && key === 'pip') b = eggForm('<circle cx="52" cy="80" r="3" fill="#9cc3ff"/><circle cx="68" cy="96" r="4" fill="#9cc3ff"/><circle cx="66" cy="76" r="2" fill="#9cc3ff"/>', '#fbfbff');
    else if (stage === 0 && key === 'ember') b = eggForm('<circle cx="50" cy="84" r="4" fill="#8fd18f"/><circle cx="68" cy="94" r="5" fill="#8fd18f"/><circle cx="64" cy="74" r="3" fill="#8fd18f"/>', '#f3f8e8');
    else if (stage === 0 && (key === 'sprout' || key === 'iris')) b = seedForm(key === 'sprout');
    else if (stage === 0 && key === 'fern') b = fernPot(0);
    else if (stage === 0 && key === 'gulp') b = spawnForm();
    else if (stage === 1 && key === 'gulp') b = tadpole();
    else if (stage === 1 && key === 'iris') b = bud();
    else if (stage === 1 && key === 'fern') b = fernPot(1);
    else b = base.build();
    const a = b.a;
    const k = STAGE[stage].eye;
    const hatched = stage === 1 && (key === 'pip' || key === 'ember');
    const soil = stage === 1 && key === 'sprout' ? E(60, 108, 30, 6, '#8a5a3b') : '';
    let back = b.back || '', front = '', top = '';
    if (stage === 0) { if (!b.egg) front += ACC.blanket(a); }
    if (stage === 2) { back += ACC.backpackBack(a); front += ACC.backpackFront(a); }
    if (stage === 3) top += ACC.cap(a);
    if (stage === 4) top += ACC.headphones(a);
    if (stage === 5) top += ACC.grad(a);
    if ((stage === 6 || stage === 8) && !b.noScarf) front += ACC.scarf(a);
    if (b.sir && stage >= 5) front += ACC.mustache(a);
    if (stage === 7) { back += ACC.cane(a); front += ACC.beard(a); }
    if (stage === 8) top += ACC.crown(a);
    let f = face(a, b, mood, k);
    if (stage === 0) f += ACC.pacifier(a);
    if (stage === 7) f += ACC.glasses(a, k);
    return { svg: soil + back + b.body + b.head + front + f + top + (hatched ? eggShellFront : ''), a, egg: !!b.egg };
  }

  function svg(id, stage = 6, opts = {}) {
    stage = Math.max(0, Math.min(8, stage | 0));
    const mood = opts.mood || 'idle';
    const n = ++uid;
    const st = STAGE[stage];
    const { svg: body, egg } = character(id, stage, mood);
    const scale = egg ? 0.95 : st.s; // eggs, seeds and frogspawn are already small shapes
    // Legend: golden aura that grows with the stars (★2, ★3 …). All-done: soft green glow.
    let aura = '';
    if (stage === 8) {
      const g = Math.min(1, 0.5 + 0.12 * ((opts.stars || 1) - 1));
      aura = `<defs><radialGradient id="au${n}"><stop offset="0" stop-color="#ffe27a" stop-opacity="${g}"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient></defs><circle cx="60" cy="66" r="${54 + 3 * Math.min(5, (opts.stars || 1) - 1)}" fill="url(#au${n})"/>`
        + sparkle(18, 30, 5, '#ffd34d') + sparkle(102, 40, 4, '#ffd34d') + sparkle(98, 96, 3.5, '#ffe27a') + sparkle(22, 92, 3, '#ffe27a');
    } else if (mood === 'done') {
      aura = `<defs><radialGradient id="au${n}"><stop offset="0" stop-color="#8be3a9" stop-opacity=".55"/><stop offset="1" stop-color="#8be3a9" stop-opacity="0"/></radialGradient></defs><circle cx="60" cy="68" r="52" fill="url(#au${n})"/>`;
    }
    const zzz = mood === 'sleepy' ? `<text x="88" y="30" font-family="system-ui,sans-serif" font-weight="800" font-size="13" fill="#7a8bd6">z<tspan font-size="10" dy="-6">z</tspan><tspan font-size="8" dy="-5">z</tspan></text>` : '';
    const tilt = mood === 'droopy' ? 'rotate(-5 60 108)' : '';
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${aura}<g transform="${tilt} translate(60 110) scale(${scale}) translate(-60 -110)">${body}</g>${zzz}</svg>`;
  }

  // Default app icon (before a mascot is picked): a little notebook buddy.
  function loreIcon() {
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><rect width="120" height="120" fill="#2f5d8a"/>`
      + `<g transform="translate(60 64) scale(1.05) translate(-60 -64)">`
      + `<rect x="30" y="24" width="60" height="76" rx="10" ${o('#fbf3e2')}/><rect x="30" y="24" width="14" height="76" rx="7" ${o('#e8a94a')}/>`
      + `<path d="M76 24 v26 l6 -5 6 5 V24" ${o('#e2574c', 'stroke-width="2"')}/>`
      + `<ellipse cx="56" cy="66" rx="4.5" ry="3" fill="#ff8fa3" opacity=".5"/><ellipse cx="80" cy="66" rx="4.5" ry="3" fill="#ff8fa3" opacity=".5"/>`
      + `<ellipse cx="60" cy="58" rx="3.6" ry="4.4" fill="${INK}"/><ellipse cx="76" cy="58" rx="3.6" ry="4.4" fill="${INK}"/><circle cx="61.2" cy="56.4" r="1.3" fill="#fff"/><circle cx="77.2" cy="56.4" r="1.3" fill="#fff"/>`
      + `<path d="M63 68 q5 6 10 0 Z" fill="#c8455a" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`
      + `<path d="M54 82 h28 M54 90 h20" stroke="#d7c9ad" stroke-width="2.4" stroke-linecap="round"/></g>`
      + sparkle(98, 22, 6, '#ffd34d') + sparkle(20, 96, 4, '#ffd34d') + `</svg>`;
  }

  // App icon for a mascot: its Adult look on a soft coloured background.
  function iconSvg(id, { maskable = false } = {}) {
    const key = ID_MAP[id] || id;
    const bg = (BASES[key] || BASES.sprout).bg;
    const inner = svg(id, 6, { mood: 'happy' }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    const k = maskable ? 0.72 : 0.92;
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><rect width="120" height="120" fill="${bg}"/><g transform="translate(60 62) scale(${k}) translate(-60 -64)">${inner}</g></svg>`;
  }

  root.LoreArt = { svg, iconSvg, loreIcon, ids: Object.keys(ID_MAP), STAGE_COUNT: 9 };
})(typeof window !== 'undefined' ? window : globalThis);
