// Pathway progression: XP, levels and life stages.
// All the numbers live in CONFIG so they're easy to tweak. Nothing here touches the internet.
(function (root) {
  'use strict';

  const CONFIG = {
    // XP earned for each action.
    xp: {
      task: 20,          // tick a task (unticking the same day takes it back)
      allDone: 30,       // finish ALL of today's tasks (once a day)
      journal: 25,       // write in today's journal page (once a day)
      journalMinChars: 10,
      mood: 10,          // log today's vibe (once a day)
      streakFrom: 3,     // streak bonus starts once the streak is this many days long…
      streakPerDay: 10,  // …and gives +10 for every day past 2 (day 3: +10, day 4: +20 …)
      streakMax: 50      // …up to +50 a day
    },
    // XP needed to finish a level: base + (level - 1) * step.  Level 1 → 500, level 2 → 530 …
    level: { base: 500, step: 30 },
    // Older formulas (only needed to move old saves across).
    v2Level: { base: 400, step: 25 },   // xpVersion 2
    oldLevel: { base: 50, step: 25 },   // xpVersion 1
    // Life stages. Same for every mascot. "min" is the level the stage starts at.
    stages: [
      { id: 'baby', name: 'Baby', min: 1 },
      { id: 'toddler', name: 'Toddler', min: 3 },
      { id: 'kid', name: 'Kid', min: 6 },
      { id: 'tween', name: 'Tween', min: 10 },
      { id: 'teen', name: 'Teenager', min: 14 },
      { id: 'young', name: 'Young Adult', min: 17 },
      { id: 'adult', name: 'Adult', min: 21 },
      { id: 'elder', name: 'Wise Elder', min: 24 },
      { id: 'legend', name: 'Legend', min: 27 }
    ],
    legendStarEvery: 3, // after level 27: Legend ★2 at level 30, ★3 at 33 …
  };

  const xpForLevel = (lvl, f = CONFIG.level) => f.base + (lvl - 1) * f.step;
  function levelInfo(xp, f = CONFIG.level) {
    let lvl = 1, rest = Math.max(0, Math.floor(xp || 0));
    while (rest >= xpForLevel(lvl, f)) { rest -= xpForLevel(lvl, f); lvl++; }
    return { lvl, into: rest, need: xpForLevel(lvl, f) };
  }
  // Total XP needed to reach the START of a level.
  function xpToStart(lvl, f = CONFIG.level) {
    let t = 0;
    for (let i = 1; i < lvl; i++) t += xpForLevel(i, f);
    return t;
  }

  function stageIndex(lvl) {
    let i = 0;
    CONFIG.stages.forEach((s, k) => { if (lvl >= s.min) i = k; });
    return i;
  }
  function stageInfo(lvl) {
    const i = stageIndex(lvl), s = CONFIG.stages[i];
    const stars = s.id === 'legend' ? 1 + Math.floor((lvl - s.min) / CONFIG.legendStarEvery) : 0;
    return { i, id: s.id, name: s.name, stars, label: stars > 1 ? `${s.name} ★${stars}` : s.name };
  }

  const streakBonus = (streak) => (streak >= CONFIG.xp.streakFrom ? Math.min(CONFIG.xp.streakMax, CONFIG.xp.streakPerDay * (streak - (CONFIG.xp.streakFrom - 1))) : 0);

  // Move journey XP from one formula to another. Nobody's level goes down:
  // same level as before, and the same share of the way through it.
  function convertXp(xp, from, to) {
    const old = levelInfo(xp || 0, from);
    const share = old.need ? old.into / old.need : 0;
    return xpToStart(old.lvl, to) + Math.floor(share * xpForLevel(old.lvl, to));
  }
  // Bring an old save up to xpVersion 3. Runs once: v1 → v2 → v3, or v2 → v3.
  function migratePet(pet) {
    if (!pet || pet.xpVersion === 3) return pet;
    let p = { ...pet };
    if (p.xpVersion !== 2) {
      const xp = convertXp(p.xp, CONFIG.oldLevel, CONFIG.v2Level);
      p = { ...p, xp, totalXp: Math.max(xp, p.totalXp || 0), xpVersion: 2 };
    }
    // v2 → v3: only journey XP changes. Lifetime XP (totalXp) stays exactly the same.
    p.xp = convertXp(p.xp, CONFIG.v2Level, CONFIG.level);
    p.xpVersion = 3;
    delete p.league; // leagues were removed
    return p;
  }

  // Weeks start on Monday. Keys look like "2026-11-30".
  const pad = (n) => String(n).padStart(2, '0');
  function weekKey(dayKey) {
    const [y, m, d] = dayKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
  }
  function weekTotals(xpLog) {
    const w = {};
    Object.entries(xpLog || {}).forEach(([k, v]) => { const wk = weekKey(k); w[wk] = (w[wk] || 0) + v; });
    return w;
  }

  root.PathwayProgress = { CONFIG, xpForLevel, levelInfo, xpToStart, stageIndex, stageInfo, streakBonus, migratePet, weekKey, weekTotals };
})(typeof window !== 'undefined' ? window : globalThis);
