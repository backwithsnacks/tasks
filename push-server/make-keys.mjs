// Makes the key pair the push server uses to sign its pushes (VAPID).
// Run once:  node make-keys.mjs
// Keep the PRIVATE key secret. Never put it in the app or in GitHub.
const { subtle } = globalThis.crypto;
const pair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const raw = new Uint8Array(await subtle.exportKey('raw', pair.publicKey));
const b64url = (a) => Buffer.from(a).toString('base64url');
const priv = await subtle.exportKey('jwk', pair.privateKey);
console.log('\nPUBLIC key (put this in journal/config.js as vapidPublicKey, and in wrangler.toml as VAPID_PUBLIC_KEY):\n');
console.log(b64url(raw));
console.log('\nPRIVATE key (paste this when `npx wrangler secret put VAPID_PRIVATE_JWK` asks for it). Keep it secret:\n');
console.log(JSON.stringify({ kty: priv.kty, crv: priv.crv, x: priv.x, y: priv.y, d: priv.d }));
console.log('');
