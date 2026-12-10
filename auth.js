// auth.js: Google sign-in and paid access.
//
// - Everyone signs in with Google (Firebase Authentication), so the email is verified by Google.
// - The list of approved emails lives online in Firebase Firestore: allowedEmails/{email}.
//   Security rules (firestore.rules) let a signed-in person read ONLY their own email's entry, and only the
//   admin email(s) can list, add, edit or remove entries. So nobody can see who else has access.
// - After someone has been approved once, the app also works offline. Access is checked again when online,
//   so a removed email is locked out the next time the app is opened online.
// - Journals, tasks, photos etc. never leave the phone. Only the sign-in and the access check are online.
// - All settings (Firebase config, admin emails, form link) are in config.js. No secret keys are needed:
//   the Firebase web config is meant to be public; the security rules are what protect the list.
//
// window.PathwayAuth is used by app.js (developer tools, account card) and by the developer section.
(() => {
  'use strict';
  const CFG = window.PATHWAY_CONFIG || {};
  const FB = CFG.firebase || {};
  const lower = (s) => String(s || '').trim().toLowerCase();
  const ADMINS = (CFG.adminEmails || []).map(lower).filter(Boolean);
  const FORM_URL = CFG.accessFormUrl || '';
  const CACHE_KEY = 'pathway-access';     // "this Google account was approved" (for offline use)
  const VIEW_KEY = 'pathway-view-as-user'; // developer switch: hide developer tools
  const configured = !!(FB.apiKey && FB.authDomain && FB.projectId);
  // On Firebase Hosting the sign-in pages can run on the app's own address. Then a full-page redirect works
  // in installed apps too (iPhone included). Turned on with useOwnAuthDomain once Google allows that address.
  const ownDomain = !!CFG.useOwnAuthDomain && /\.(web\.app|firebaseapp\.com)$/.test(location.hostname);
  if (configured && ownDomain) FB.authDomain = location.hostname;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const $ = (id) => document.getElementById(id);
  const listeners = [];
  let auth = null, user = null, approved = false, lastCheck = 0;

  const isRealAdmin = () => !!(user && user.emailVerified && ADMINS.includes(lower(user.email)));
  const viewAsUser = () => { try { return localStorage.getItem(VIEW_KEY) === '1'; } catch (e) { return false; } };
  const readCache = () => { try { return JSON.parse(localStorage.getItem(CACHE_KEY)) || null; } catch (e) { return null; } };
  const writeCache = (v) => { try { if (v) localStorage.setItem(CACHE_KEY, JSON.stringify(v)); else localStorage.removeItem(CACHE_KEY); } catch (e) { /* ignore */ } };
  const changed = () => listeners.forEach((fn) => { try { fn(); } catch (e) { /* keep going */ } });

  // ---------- the sign-in / locked screen ----------
  function show(view, msg) {
    const gate = $('gate');
    if (!gate) return;
    if (view === 'open') { gate.hidden = true; document.body.classList.remove('gated'); return; }
    gate.hidden = false;
    document.body.classList.add('gated');
    ['gateLoading', 'gateSignin', 'gateDenied', 'gateOffline'].forEach((id) => { $(id).hidden = id !== view; });
    if (msg !== undefined) $('gateMsg').textContent = msg;
    if (view === 'gateDenied') $('gateEmail').textContent = user ? user.email : '';
  }

  // ---------- Firestore (REST): only what the app needs ----------
  const docsUrl = () => `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FB.projectId)}/databases/(default)/documents`;
  async function api(path, opts = {}) {
    const token = await user.getIdToken();
    const r = await fetch(docsUrl() + path, { ...opts, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    return r;
  }
  // The document's name is the plain email (e.g. allowedEmails/name@gmail.com). In a resource name nothing is
  // decoded, so it must NOT be URL-encoded here (an earlier version saved 'name%40gmail.com' by mistake).
  const docName = (email) => `projects/${FB.projectId}/databases/(default)/documents/allowedEmails/${email}`;
  const fields = (email, note) => ({ email: { stringValue: email }, addedOn: { timestampValue: new Date().toISOString() }, note: { stringValue: note || '' } });

  // Is this person on the approved list? 'yes' | 'no' | 'offline'
  async function checkAccess() {
    if (isRealAdmin()) return 'yes'; // the admin is never locked out
    try {
      const r = await api(`/allowedEmails/${encodeURIComponent(lower(user.email))}`);
      if (r.ok) return 'yes';
      if (r.status === 404 || r.status === 403) return 'no';
      return 'offline';
    } catch (e) { return 'offline'; }
  }

  async function decide(force) {
    if (!user) return;
    if (!user.emailVerified) { approved = false; writeCache(null); show('gateDenied'); changed(); return; }
    const cache = readCache();
    const cachedOk = !!(cache && cache.ok && cache.uid === user.uid);
    if (!force && !navigator.onLine) {
      if (cachedOk) { approved = true; show('open'); changed(); } else show('gateOffline');
      return;
    }
    if (!cachedOk) show('gateLoading', 'Checking your access…');
    const res = await checkAccess();
    lastCheck = Date.now();
    if (res === 'yes') {
      approved = true; writeCache({ ok: true, uid: user.uid, email: lower(user.email), at: Date.now() });
      show('open');
      if (isRealAdmin()) ensureOwnEntry();
    } else if (res === 'no') {
      approved = false; writeCache(null); show('gateDenied');
    } else if (cachedOk) { approved = true; show('open'); } // can't reach the server: trust the last check
    else show('gateOffline');
    changed();
  }

  // The admin's own email is added to the list automatically, so the list is never empty of them.
  async function ensureOwnEntry() {
    try {
      const email = lower(user.email);
      const r = await api(`/allowedEmails/${encodeURIComponent(email)}`);
      if (r.status === 404) await api(`/allowedEmails/${encodeURIComponent(email)}?currentDocument.exists=false`, { method: 'PATCH', body: JSON.stringify({ fields: fields(email, 'admin') }) });
    } catch (e) { /* try again next time */ }
  }

  // ---------- sign in / out ----------
  async function signIn() {
    if (!navigator.onLine) { show('gateOffline'); return; }
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    show('gateLoading', 'Opening Google sign-in…');
    try {
      // Always use a pop-up. A full-page redirect comes back signed OUT on phones when the app isn't hosted
      // on Firebase, because phone browsers block the storage Firebase needs on the way back.
      if (ownDomain && standalone()) await auth.signInWithRedirect(provider); // installed app on the app's own address
      else await auth.signInWithPopup(provider);
    } catch (e) {
      const code = e && e.code;
      show('gateSignin');
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      $('gateSigninMsg').textContent = code === 'auth/popup-blocked'
        ? 'Your browser blocked the Google sign-in window. Allow pop-ups for this site, then tap Sign in again.'
        : signInError(code);
    }
  }
  function signInError(code) {
    if (code === 'auth/unauthorized-domain') return 'Sign-in isn’t set up for this web address yet (the site owner needs to add it in Firebase → Authentication → Settings → Authorised domains).';
    if (code === 'auth/network-request-failed') return 'No internet connection. Connect and try again.';
    return 'Sign-in didn’t work. Please try again.';
  }
  async function signOut() {
    writeCache(null); approved = false;
    try { await auth.signOut(); } catch (e) { /* ignore */ }
    show('gateSignin'); changed();
  }

  // ---------- developer: manage the approved list ----------
  async function listEmails() {
    if (!isRealAdmin()) throw new Error('not admin');
    const out = []; const broken = []; let token = '';
    do {
      const r = await api(`/allowedEmails?pageSize=300${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`);
      if (!r.ok) throw new Error(`list failed (${r.status})`);
      const j = await r.json();
      (j.documents || []).forEach((d) => {
        const f = d.fields || {};
        const id = d.name.split('/allowedEmails/')[1];
        const email = lower(f.email ? f.email.stringValue : decodeURIComponent(id));
        if (id !== email) broken.push({ name: d.name, email, fields: f }); // saved under a wrong name
        out.push({ email, addedOn: f.addedOn ? f.addedOn.timestampValue : d.createTime, note: f.note ? f.note.stringValue : '' });
      });
      token = j.nextPageToken || '';
    } while (token);
    if (broken.length) await repair(broken);
    const seen = new Set();
    return out.filter((e) => !seen.has(e.email) && seen.add(e.email)).sort((a, b) => (a.addedOn < b.addedOn ? 1 : -1));
  }
  // Moves entries saved under a wrong name (e.g. 'name%40gmail.com') to the right name, keeping date and note.
  async function repair(broken) {
    for (let i = 0; i < broken.length; i += 200) {
      const writes = broken.slice(i, i + 200).flatMap((b) => [
        { update: { name: docName(b.email), fields: { ...b.fields, email: { stringValue: b.email } } } },
        { delete: b.name }
      ]);
      await api(':commit', { method: 'POST', body: JSON.stringify({ writes }) }).catch(() => {});
    }
  }
  // Takes any text (one email per line, or a pasted sheet), finds the emails, adds the new ones.
  const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
  function parseEmails(text) { return [...new Set((String(text).match(EMAIL_RE) || []).map(lower))]; }
  async function addEmails(text, note) {
    if (!isRealAdmin()) throw new Error('not admin');
    const wanted = parseEmails(text);
    const existing = new Set((await listEmails()).map((e) => e.email));
    const fresh = wanted.filter((e) => !existing.has(e));
    for (let i = 0; i < fresh.length; i += 400) { // one request per 400 emails
      const writes = fresh.slice(i, i + 400).map((email) => ({ update: { name: docName(email), fields: fields(email, note) }, currentDocument: { exists: false } }));
      const r = await api(':commit', { method: 'POST', body: JSON.stringify({ writes }) });
      if (!r.ok) throw new Error(`add failed (${r.status})`);
    }
    return { added: fresh.length, existed: wanted.length - fresh.length, found: wanted.length };
  }
  async function removeEmail(email) {
    if (!isRealAdmin()) throw new Error('not admin');
    const r = await api(`/allowedEmails/${encodeURIComponent(lower(email))}`, { method: 'DELETE' });
    if (!r.ok) throw new Error(`remove failed (${r.status})`);
  }

  // ---------- start ----------
  window.PathwayAuth = {
    get configured() { return configured; },
    get email() { return user ? lower(user.email) : ''; },
    get approved() { return approved; },
    // Developer tools show only for the admin email, and not while "View as normal user" is on.
    isAdmin: () => configured && approved && isRealAdmin() && !viewAsUser(),
    isRealAdmin: () => configured && approved && isRealAdmin(),
    get viewAsUser() { return viewAsUser(); },
    set viewAsUser(v) { try { if (v) localStorage.setItem(VIEW_KEY, '1'); else localStorage.removeItem(VIEW_KEY); } catch (e) { /* ignore */ } changed(); },
    onChange(fn) { listeners.push(fn); },
    signOut, listEmails, addEmails, removeEmail, parseEmails, formUrl: FORM_URL
  };

  function wire() {
    $('gateSigninBtn').addEventListener('click', signIn);
    $('gateOtherBtn').addEventListener('click', async () => { await signOut(); signIn(); });
    $('gateRetryBtn').addEventListener('click', () => decide(true));
    $('gateOfflineBtn').addEventListener('click', () => (user ? decide(true) : signIn()));
    document.querySelectorAll('.gate-form').forEach((a) => { a.href = FORM_URL; });
  }

  if (!configured) {
    // Firebase isn't set up yet (config.js is empty): the app opens as before, without sign-in.
    show('open');
    return;
  }
  const start = () => {
    wire();
    if (!window.firebase) {
      // The sign-in code couldn't load (offline on a first visit, or blocked). Never open the app because of that,
      // unless this phone was already approved before.
      const c = readCache();
      if (c && c.ok) { approved = true; show('open'); } else show('gateOffline');
      window.addEventListener('online', () => location.reload());
      return;
    }
    show('gateLoading', 'Starting…');
    firebase.initializeApp(FB);
    auth = firebase.auth();
    auth.getRedirectResult().catch((e) => { const m = $('gateSigninMsg'); if (m) m.textContent = signInError(e && e.code); });
    auth.onAuthStateChanged((u) => {
      user = u;
      if (!u) {
        approved = false;
        show(navigator.onLine ? 'gateSignin' : 'gateOffline');
        changed();
        return;
      }
      decide(false);
    });
    // Check again when the phone comes back online or the app is reopened (at most every 5 minutes).
    const recheck = () => { if (user && navigator.onLine && Date.now() - lastCheck > 5 * 60000) decide(true); };
    window.addEventListener('online', () => { if (user) decide(true); else show('gateSignin'); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) recheck(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
