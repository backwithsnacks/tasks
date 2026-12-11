# Pathway

**Tick off your tasks, write your story.** A private to-do list and journal for your phone, for everyone. Everything stays on the phone.

## Paid access (Google sign-in)
- Everyone signs in with Google. Only approved Gmail addresses can open the app; others see a locked screen with the access form.
- The approved list is online in Firebase Firestore (`allowedEmails/{email}`), protected by `firestore.rules`: people can only check their own email; only the admin can see or change the list.
- Developer section (admin email only, Settings → Developer → Approved emails): search, add one or paste many, remove. Changes work instantly, no redeploy.
- "View as normal user" (Settings → Account) hides the developer tools.
- After one approval the app works offline; access is checked again when online.
- Settings live in `config.js` (Firebase web config, admin emails, form link). No secret keys: the Firebase web config is public by design.
- Journals, tasks, photos and the period tracker never leave the phone.

## First open
You pick **Girl** or **Boy**, a colour theme, and a buddy (a mascot, or your own photo and name).
Girls get the **Cycle** (period tracker) tab. Boys don’t see it. Anyone can switch it on or off in Settings.

## XP and life stages (v7, updated v20)
- **XP**: tick a task +20 (unticking takes it back), finish everything +30, write today’s page +25, log today’s vibe +10, streak bonus +10 per day past day 2 (max +50 a day). Levels need 500 XP, then 30 more each level. Total XP to reach each stage: Toddler 1,030 · Kid 2,800 · Tween 5,580 · Teenager 8,840 · Young Adult 11,600 · Adult 15,700 · Wise Elder 19,090 · Legend 22,750. Older saves were moved across once (xpVersion 3) with the same level and the same share of progress, so nobody went down. All numbers are in `progress.js` (`CONFIG`).
- **9 life stages**, same for every mascot: Baby (Lv 1) → Toddler (3) → Kid (6) → Tween (10) → Teenager (14) → Young Adult (17) → Adult (21) → Wise Elder (24) → Legend (27, then ★2, ★3 … every 3 levels). New stages play an evolution animation. Settings → Your buddy → Life journey shows all 9.
- **Mascots** are drawn in code (`art.js`): 12 characters × 9 stages, with shared moods (happy, sleepy, sad, droopy, all-done glow). Progress belongs to you, so switching mascots keeps your level and stage.
- **Records** (Vibes → Records): this week vs last week, your best weeks, stats (lifetime XP, level and stage, streaks, best week, days active) and the Hall of Fame.
- **Live notification** in the notification bar (Android; iPhone only when added to the Home Screen).
- Every file is in one folder (no sub-folders), so uploads can’t break the paths.

## Tabs
- **🏠 Today**: a live tracker line (progress, next task, time left today), your buddy, a mood check and the to-do list (daily tasks reset at midnight, streaks).
  - **Buddy XP**: each ticked task gives XP. Your buddy levels up from Baby → Kid → Buddy → Hero → Legend. Hearts show its happiness, which drops when daily tasks are missed. It gets sleepy at night.
  - The mascot you pick is also the **logo** and the **home screen icon** (Android/Chrome can take up to a day to update the icon).
- **📖 Journal**: a calendar of pages. Each page has a mood, a **daily prompt** (tap 🔄 for another, or “Write about this”), ruled lines the writing sits on, stickers (packs for sports, games, music, food, travel and more), photos and a video diary.
  - **My diary**: decorate the **front and back covers** (leather, denim, kraft, marble…) with stickers, text, tape and photos.
- **📊 Vibes**: mood pixels, mood chart, streak, and the **monthly magazine**: a cover plus an inside page with a summary of the month (pages, words, tasks done, best streak, moods, best day, line of the month).
- **🩸 Cycle** (if turned on): period tracker with predictions, flow and symptoms.
- **✂️ Junk journal**: free pages. Add stickers, photos, text, washi tape and paper backgrounds anywhere, drag/resize/rotate, and save as an image.

## Settings
- **Themes**: light/dark/auto, 9 colour themes, journal paper (lined, dotted, grid, plain) and writing style (handwriting, neat, classic, typewriter).
- **Hourly notification**: pops up every hour (between the hours you pick) with your progress, level and hearts and a ✓ button for the next task. Needs the free push server in `push-server/` to be exactly hourly (see its README). The server only sends an empty wake-up; the notification is built on the phone.
- **Always-on progress notification**: a quiet one that updates as you tick tasks. Task names are optional.
- **No app lock any more**: phones that had the old lock on are asked to unlock one last time; their data is then moved back to normal storage (nothing is deleted until that's checked).
- Backup and restore (old password-protected backups can still be restored).

Long-press the app icon for “Add a daily task” / “Add a to-do” shortcuts.

## Live link and updates
- The app lives at **https://pathway-6303d.web.app** (Firebase Hosting). Open it on your phone, then Add to Home Screen.
- Every push to `main` puts it live automatically: `.github/workflows/firebase-hosting.yml` deploys with the repository secret `FIREBASE_SERVICE_ACCOUNT`. Bump `VERSION` in `sw.js` and the `?v=` numbers when files change, so phones pick up the update.
- The old address (backwithsnacks.github.io/tasks) is a separate tiny public repo that only redirects here.
- Camera recording and notifications need https (Firebase Hosting is). On iPhone, notifications only work after adding the app to the Home Screen.
