// Pathway hourly push server (Cloudflare Worker, free plan).
//
// What it does: once an hour it sends an EMPTY push ("wake up") to every phone that turned on hourly
// notifications, but only during the hours that person picked, in their own time zone.
// The phone then builds the notification itself from data that never leaves the phone.
//
// What it stores (in Workers KV): the phone's push address, its time zone and the chosen hours. Nothing else.
// No names, no tasks, no journal.
//
// Secrets / settings (see README.md):
//   VAPID_PUBLIC_KEY   (var)     base64url public key from make-keys.mjs
//   VAPID_PRIVATE_JWK  (secret)  JSON private key from make-keys.mjs
//   VAPID_SUBJECT      (var)     a URL for your app, e.g. https://your-name.github.io/pathway/journal/
//   SUBS               (KV)      the KV namespace binding

// Only real browser push services are accepted, so nobody can use this server to send requests elsewhere.
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /\.notify\.windows\.com$/, /^android\.googleapis\.com$/];

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = new TextEncoder();

async function keyId(endpoint) {
  return b64url(await crypto.subtle.digest('SHA-256', enc.encode(endpoint)));
}

function validEndpoint(ep) {
  try {
    const u = new URL(ep);
    return u.protocol === 'https:' && PUSH_HOSTS.some((r) => r.test(u.hostname)) && ep.length < 1000;
  } catch (e) { return false; }
}
function validTz(tz) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; }
}

// VAPID: a short signed note (JWT, ES256) that proves the push comes from this server.
let signingKey = null;
async function vapidHeader(endpoint, env) {
  if (!signingKey) signingKey = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE_JWK), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const aud = new URL(endpoint).origin;
  const head = b64url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64url(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signingKey, enc.encode(`${head}.${body}`));
  return `vapid t=${head}.${body}.${b64url(sig)}, k=${env.VAPID_PUBLIC_KEY}`;
}

function localHour(tz, now) {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(now));
}
// "from 9 until 21" includes 9:00 … 21:00. Wrapping ranges like 22 → 2 work too.
function inHours(h, from, to) {
  return from <= to ? h >= from && h <= to : h >= from || h <= to;
}

async function sendAll(env, now = new Date()) {
  let cursor, sent = 0, removed = 0;
  do {
    const page = await env.SUBS.list({ cursor, limit: 1000 });
    cursor = page.list_complete ? null : page.cursor;
    for (const k of page.keys) {
      const m = k.metadata;
      if (!m || !m.ep) continue;
      if (!inHours(localHour(m.tz, now), m.from, m.to)) continue;
      try {
        const r = await fetch(m.ep, { method: 'POST', headers: { Authorization: await vapidHeader(m.ep, env), TTL: '1800', Urgency: 'normal', 'Content-Length': '0' } });
        if (r.status === 404 || r.status === 410) { await env.SUBS.delete(k.name); removed++; } // phone unsubscribed
        else if (r.ok) sent++;
      } catch (e) { /* try again next hour */ }
    }
  } while (cursor);
  return { sent, removed };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method === 'GET' && url.pathname === '/') return json({ ok: true, app: 'pathway-push', vapidPublicKey: env.VAPID_PUBLIC_KEY });
    if (req.method !== 'POST') return json({ error: 'not found' }, 404);
    let body;
    try { body = await req.json(); } catch (e) { return json({ error: 'bad json' }, 400); }

    if (url.pathname === '/subscribe') {
      const ep = body && body.subscription && body.subscription.endpoint;
      const from = Number(body.from), to = Number(body.to);
      if (!validEndpoint(ep)) return json({ error: 'bad endpoint' }, 400);
      if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from > 23 || to < 0 || to > 23) return json({ error: 'bad hours' }, 400);
      const tz = validTz(body.tz) ? body.tz : 'UTC';
      await env.SUBS.put(await keyId(ep), '1', { metadata: { ep, tz, from, to } });
      return json({ ok: true });
    }
    if (url.pathname === '/unsubscribe') {
      if (!validEndpoint(body && body.endpoint)) return json({ error: 'bad endpoint' }, 400);
      await env.SUBS.delete(await keyId(body.endpoint));
      return json({ ok: true });
    }
    return json({ error: 'not found' }, 404);
  },

  // Runs at the start of every hour (see wrangler.toml).
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sendAll(env));
  }
};

export { sendAll, inHours, localHour, vapidHeader, validEndpoint };
