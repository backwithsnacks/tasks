// Vault: the optional lock on the app.
//
// How it works:
// - When the lock is turned on, a random secret key (the "data key") is made on this phone.
//   Journal text, moods, tasks, the period tracker, photos and videos are scrambled with it (AES-GCM).
// - The data key itself is only ever stored wrapped (scrambled) by a second key that comes from:
//     a) the phone's own unlock (Face ID / fingerprint / phone passcode) through a passkey with the
//        WebAuthn "PRF" feature, which gives back the same secret every time the phone unlocks it, or
//     b) an app PIN, for phones that can't do (a).
// - Nothing is sent anywhere. The passkey never leaves the phone's keychain.
// Saved data used to live under 'dayzy-…' names (the app's first name). This moves it, once, to 'pathway-…' names.
// Safe order: copy → check the copy → only then remove the old one. If the phone is too full to keep two copies,
// the value is moved instead, and if even that fails the old one is put back and the app keeps using the old name.
// window.PathwayKeys tells the rest of the app which name to use.
(() => {
  'use strict';
  const MOVES = { data: ['dayzy-v1', 'pathway-v1'], enc: ['dayzy-v1-enc', 'pathway-v1-enc'], prefs: ['dayzy-prefs', 'pathway-prefs'], lock: ['dayzy-lock', 'pathway-lock'] };
  const ls = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  function move(from, to) {
    const v = ls.getItem(from);
    if (v === null) return;
    if (ls.getItem(to) !== null) return; // already moved; a leftover old copy is left alone, never overwritten
    try { ls.setItem(to, v); }
    catch (e) { // phone storage full: move instead of copy
      try { ls.removeItem(from); ls.setItem(to, v); }
      catch (e2) { try { ls.removeItem(to); } catch (e3) { /* ignore */ } try { ls.setItem(from, v); } catch (e4) { /* ignore */ } return; }
    }
    if (ls.getItem(to) === v) ls.removeItem(from);
  }
  const keys = {};
  Object.entries(MOVES).forEach(([k, [from, to]]) => {
    if (ls) { try { move(from, to); } catch (e) { /* ignore */ } }
    // Use the new name unless the old one still holds data that couldn't be moved.
    keys[k] = ls && ls.getItem(to) === null && ls.getItem(from) !== null ? from : to;
  });
  window.PathwayKeys = keys;
})();

(() => {
  'use strict';

  const CFG_KEY = window.PathwayKeys.lock;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
  const b64 = (buf) => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  let dataKey = null;           // CryptoKey while unlocked, null while locked
  const lockListeners = [];
  const PIN_ITER = 310000;

  function readCfg() {
    try { const c = JSON.parse(localStorage.getItem(CFG_KEY)); return c && c.on ? c : null; } catch (e) { return null; }
  }
  function writeCfg(c) { if (c) localStorage.setItem(CFG_KEY, JSON.stringify(c)); else localStorage.removeItem(CFG_KEY); }

  // ---------- key helpers ----------
  async function kekFromPrf(prfBytes) {
    const base = await crypto.subtle.importKey('raw', prfBytes, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('dayzy-lock-v1') /* NEVER change: part of the lock's key recipe; changing it would lock everyone out */, info: enc.encode('wrap data key') },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function kekFromPassword(pw, salt, iter = PIN_ITER) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function wrap(kek, rawKey) {
    const iv = rand(12);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kek, rawKey);
    return { iv: b64(iv), ct: b64(ct) };
  }
  async function unwrap(kek, w) {
    const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(w.iv) }, kek, unb64(w.ct));
    return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  const importData = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

  // ---------- passkey (phone unlock) ----------
  async function passkeyAvailable() {
    try {
      return !!(window.PublicKeyCredential && window.isSecureContext &&
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
    } catch (e) { return false; }
  }

  async function prfGet(credId, salt) {
    const cred = await navigator.credentials.get({ publicKey: {
      challenge: rand(32), timeout: 60000, userVerification: 'required',
      allowCredentials: [{ type: 'public-key', id: credId }],
      extensions: { prf: { eval: { first: salt } } }
    } });
    const r = cred && cred.getClientExtensionResults().prf;
    return r && r.results && r.results.first ? new Uint8Array(r.results.first) : null;
  }

  // Makes a passkey and checks the phone can give back a PRF secret. Returns a config ready to commit.
  async function setupPasskey() {
    const salt = rand(32);
    let cred;
    try {
      cred = await navigator.credentials.create({ publicKey: {
        rp: { name: 'Pathway' },
        user: { id: rand(16), name: 'Pathway lock', displayName: 'Pathway lock' },
        challenge: rand(32), timeout: 60000,
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'preferred', userVerification: 'required' },
        extensions: { prf: {} }
      } });
    } catch (e) { return { ok: false, reason: 'cancelled' }; }
    if (!cred) return { ok: false, reason: 'cancelled' };
    const credId = new Uint8Array(cred.rawId);
    let prf = null;
    try { prf = await prfGet(credId, salt); } catch (e) { return { ok: false, reason: 'cancelled' }; }
    if (!prf) return { ok: false, reason: 'no-prf' };
    const raw = rand(32);
    const cfg = { on: true, method: 'passkey', credId: b64(credId), salt: b64(salt), wrapped: await wrap(await kekFromPrf(prf), raw), timeout: 5 };
    return { ok: true, cfg, key: await importData(raw) };
  }

  async function setupPin(pin) {
    const salt = rand(16);
    const raw = rand(32);
    const cfg = { on: true, method: 'pin', salt: b64(salt), iter: PIN_ITER, wrapped: await wrap(await kekFromPassword(pin, salt), raw), timeout: 5 };
    return { ok: true, cfg, key: await importData(raw) };
  }

  async function unlockPasskey() {
    const c = readCfg();
    if (!c || c.method !== 'passkey') return false;
    let prf;
    try { prf = await prfGet(unb64(c.credId), unb64(c.salt)); } catch (e) { return false; }
    if (!prf) return false;
    try { dataKey = await unwrap(await kekFromPrf(prf), c.wrapped); return true; } catch (e) { return false; }
  }

  async function unlockPin(pin) {
    const c = readCfg();
    if (!c || c.method !== 'pin') return false;
    try { dataKey = await unwrap(await kekFromPassword(pin, unb64(c.salt), c.iter || PIN_ITER), c.wrapped); return true; }
    catch (e) { return false; }
  }

  // ---------- scrambling ----------
  async function encryptText(str, key = dataKey) {
    const iv = rand(12);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(str));
    return { iv: b64(iv), ct: b64(ct) };
  }
  async function decryptText(box, key = dataKey) {
    return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct)));
  }
  async function encryptBlob(blob, key = dataKey) {
    const iv = rand(12);
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await blob.arrayBuffer());
    return { enc: 1, iv, data, type: blob.type };
  }
  async function decryptBlob(rec, key = dataKey) {
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: rec.iv }, key, rec.data);
    return new Blob([data], { type: rec.type });
  }

  // Password-protected backup files (separate from the lock, so a backup still opens on a new phone).
  async function passwordEncrypt(str, pw) {
    const salt = rand(16);
    const box = await encryptText(str, await kekFromPassword(pw, salt));
    return { pathwayEncrypted: 1, salt: b64(salt), iter: PIN_ITER, ...box };
  }
  async function passwordDecrypt(obj, pw) {
    return decryptText(obj, await kekFromPassword(pw, unb64(obj.salt), obj.iter || PIN_ITER));
  }

  // ---------- lock / unlock lifecycle ----------
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    const c = readCfg();
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (c && dataKey && hiddenAt && Date.now() - hiddenAt > (c.timeout || 5) * 60000) lock();
  });

  function lock() {
    if (!readCfg()) return;
    lockListeners.forEach((fn) => { try { fn(); } catch (e) { /* keep going */ } });
    dataKey = null;
  }

  window.Vault = {
    get on() { return !!readCfg(); },
    get unlocked() { return !readCfg() || !!dataKey; },
    get method() { const c = readCfg(); return c ? c.method : ''; },
    get timeout() { const c = readCfg(); return c ? c.timeout || 5 : 5; },
    set timeout(m) { const c = readCfg(); if (c) { c.timeout = m; writeCfg(c); } },
    get key() { return dataKey; },
    passkeyAvailable, setupPasskey, setupPin, unlockPasskey, unlockPin,
    commit(cfg, key) { writeCfg(cfg); dataKey = key; },
    turnOff() { writeCfg(null); dataKey = null; },
    lock, onLock(fn) { lockListeners.push(fn); },
    encryptText, decryptText, encryptBlob, decryptBlob, passwordEncrypt, passwordDecrypt
  };
})();
