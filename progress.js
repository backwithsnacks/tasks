// Pathway progression: XP, levels, life stages and personal leagues.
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
    // XP needed to finish a level: base + (level - 1) * step.  Level 1 → 400, level 2 → 425 …
    level: { base: 400, step: 25 },
    // The formula used before this update (only needed to move old saves across).
    oldLevel: { base: 50, step: 25 },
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
    // Personal leagues, by lifetime XP.
    leagues: [
      { id: 'bronze', name: 'Bronze', e: '🥉', min: 0, c: '#c07a3a', c2: '#e8b07a' },
      { id: 'silver', name: 'Silver', e: '🥈', min: 1000, c: '#8e99a6', c2: '#d5dbe2' },
      { id: 'gold', name: 'Gold', e: '🥇', min: 3000, c: '#d9a514', c2: '#ffe27a' },
      { id: 'sapphire', name: 'Sapphire', e: '🔷', min: 6000, c: '#2a62d1', c2: '#7fb0ff' },
      { id: 'ruby', name: 'Ruby', e: '❤️', min: 10000, c: '#c8243e', c2: '#ff7b8f' },
      { id: 'emerald', name: 'Emerald', e: '💚', min: 15000, c: '#14935c', c2: '#6fe0a8' },
      { id: 'amethyst', name: 'Amethyst', e: '💜', min: 22000, c: '#7a3fc9', c2: '#c9a4ff' },
      { id: 'pearl', name: 'Pearl', e: '🤍', min: 30000, c: '#b9b2a4', c2: '#fbf8f1' },
      { id: 'obsidian', name: 'Obsidian', e: '🖤', min: 40000, c: '#26232e', c2: '#6c6580' },
      { id: 'diamond', name: 'Diamond', e: '💎', min: 55000, c: '#1fb3d6', c2: '#b8f2ff' }
    ]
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

  function leagueIndex(total) {
    let i = 0;
    CONFIG.leagues.forEach((l, k) => { if (total >= l.min) i = k; });
    return i;
  }
  function leagueInfo(total) {
    const i = leagueIndex(total), league = CONFIG.leagues[i], next = CONFIG.leagues[i + 1] || null;
    const toNext = next ? next.min - total : 0;
    const pct = next ? (total - league.min) / (next.min - league.min) : 1;
    return { i, league, next, toNext, pct: Math.max(0, Math.min(1, pct)) };
  }

  const streakBonus = (streak) => (streak >= CONFIG.xp.streakFrom ? Math.min(CONFIG.xp.streakMax, CONFIG.xp.streakPerDay * (streak - (CONFIG.xp.streakFrom - 1))) : 0);

  // Move an old save to the new, bigger XP numbers. Nobody's level goes down:
  // same level as before, and the same share of the way through it.
  function migratePet(pet) {
    if (!pet || pet.xpVersion === 2) return pet;
    const old = levelInfo(pet.xp || 0, CONFIG.oldLevel);
    const share = old.need ? old.into / old.need : 0;
    const xp = xpToStart(old.lvl) + Math.floor(share * xpForLevel(old.lvl));
    return { ...pet, xp, totalXp: Math.max(xp, pet.totalXp || 0), xpVersion: 2, league: leagueIndex(Math.max(xp, pet.totalXp || 0)) };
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

  root.PathwayProgress = { CONFIG, xpForLevel, levelInfo, xpToStart, stageIndex, stageInfo, leagueIndex, leagueInfo, streakBonus, migratePet, weekKey, weekTotals };
})(typeof window !== 'undefined' ? window : globalThis);
