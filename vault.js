// vault.js: what is left of the old app lock.
//
// The lock (passkey / Face ID / fingerprint / PIN) has been REMOVED from the app. This file now only does two things:
//  1. Moves saved data from the old 'dayzy-…' storage names to 'pathway-…' names (old users still need this).
//  2. Lets people who had the lock ON unlock ONE last time, so app.js can unscramble their data and save it
//     normally. It can only unlock and unscramble. It can't turn a lock on, scramble anything, or lock the app.
//     Once nobody has the lock on any more, part 2 can be deleted.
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
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const PIN_ITER = 310000;
  let dataKey = null; // the unscrambling key, only in memory, only after the last unlock

  function readCfg() {
    try { const c = JSON.parse(localStorage.getItem(CFG_KEY)); return c && c.on ? c : null; } catch (e) { return null; }
  }

  // ---------- key recipe (must stay exactly as it was, or old data can't be opened) ----------
  async function kekFromPrf(prfBytes) {
    const base = await crypto.subtle.importKey('raw', prfBytes, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('dayzy-lock-v1') /* NEVER change: part of the lock's key recipe */, info: enc.encode('wrap data key') },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  }
  async function kekFromPassword(pw, salt, iter = PIN_ITER) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  }
  async function unwrap(kek, w) {
    const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(w.iv) }, kek, unb64(w.ct));
    return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  }

  // ---------- the last unlock ----------
  async function prfGet(credId, salt) {
    const cred = await navigator.credentials.get({ publicKey: {
      challenge: rand(32), timeout: 60000, userVerification: 'required',
      allowCredentials: [{ type: 'public-key', id: credId }],
      extensions: { prf: { eval: { first: salt } } }
    } });
    const r = cred && cred.getClientExtensionResults().prf;
    return r && r.results && r.results.first ? new Uint8Array(r.results.first) : null;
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

  // ---------- unscrambling ----------
  async function decryptText(box, key = dataKey) {
    return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct)));
  }
  async function decryptBlob(rec, key = dataKey) {
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: rec.iv }, key, rec.data);
    return new Blob([data], { type: rec.type });
  }
  // Old password-protected backup files can still be restored.
  async function passwordDecrypt(obj, pw) {
    return decryptText(obj, await kekFromPassword(pw, unb64(obj.salt), obj.iter || PIN_ITER));
  }

  window.PathwayLockRemoval = {
    get pending() { return !!readCfg(); },          // true = this phone still has the old lock on
    get method() { const c = readCfg(); return c ? c.method : ''; },
    get key() { return dataKey; },
    unlockPasskey, unlockPin, decryptText, decryptBlob, passwordDecrypt,
    // Only called by app.js AFTER everything was unscrambled, saved and checked.
    finish() { localStorage.removeItem(CFG_KEY); dataKey = null; }
  };
})();
