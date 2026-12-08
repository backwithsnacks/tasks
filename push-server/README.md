# Hourly notifications: the push server (10 minutes, free)

Phones only let a web app pop up a notification **while it's closed** if a server "wakes" it up.
This tiny server does exactly that: once an hour (only during the hours each person picked, in their time zone)
it sends an **empty** wake-up signal. The phone then builds the notification itself (“3 tasks to go · Lv 4 Buddy”).

**What the server knows:** each phone's push address, its time zone and the chosen hours.
**What it never sees:** names, tasks, journal, anything else.

It runs on Cloudflare Workers' free plan (100,000 requests a day, plenty).

## Steps (on a computer)

You need [Node.js](https://nodejs.org) installed.

1. Open a terminal in this `push-server` folder.

2. Log in to Cloudflare (it opens your browser; make a free account if you don't have one):
   ```bash
   npx wrangler login
   ```

3. Make the storage for subscriptions:
   ```bash
   npx wrangler kv namespace create SUBS
   ```
   It prints an `id`. Paste it into `wrangler.toml` where it says `PASTE_YOUR_KV_ID_HERE`.

4. Make your keys:
   ```bash
   node make-keys.mjs
   ```
   - Paste the **public** key into `wrangler.toml` (`VAPID_PUBLIC_KEY`) **and** into `../config.js` (`vapidPublicKey`).
   - Keep the **private** key for the next step. Never put it in GitHub.

5. Save the private key as a secret (paste it when asked):
   ```bash
   npx wrangler secret put VAPID_PRIVATE_JWK
   ```

6. In `wrangler.toml`, set `VAPID_SUBJECT` to your app's link, e.g. `https://your-name.github.io/your-repo/journal/`.

7. Put it online:
   ```bash
   npx wrangler deploy
   ```
   It prints a link like `https://pathway-push.your-name.workers.dev`. Paste that into `../config.js` (`pushServer`).

8. Upload the updated `journal` folder (with the new `config.js`) to GitHub as usual.

9. On your phone: open Pathway → ⚙️ Settings → Notifications → **⏰ Turn on hourly**, and pick the hours.

## iPhone
Web notifications on iPhone need iOS 16.4 or newer **and** Pathway added to the Home Screen from Safari.
Open Pathway from the Home Screen icon, then turn on hourly.

## Turning it off
Settings → **Turn off hourly**, or tap **Turn off** on the notification itself.
