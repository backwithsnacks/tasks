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

## XP, life stages and leagues (v7)
- **XP**: tick a task +20 (unticking takes it back), finish everything +30, write today’s page +25, log today’s vibe +10, streak bonus +10 per day past day 2 (max +50 a day). Levels need 400 XP, then 25 more each level. All numbers are in `progress.js` (`CONFIG`).
- **9 life stages**, same for every mascot: Baby (Lv 1) → Toddler (3) → Kid (6) → Tween (10) → Teenager (14) → Young Adult (17) → Adult (21) → Wise Elder (24) → Legend (27, then ★2, ★3 … every 3 levels). New stages play an evolution animation. Settings → Your buddy → Life journey shows all 9.
- **Mascots** are drawn in code (`art.js`): 12 characters × 9 stages, with shared moods (happy, sleepy, sad, droopy, all-done glow). Progress belongs to you, so switching mascots keeps your level and stage.
- **Personal leagues** by lifetime XP: Bronze → Silver → Gold → Sapphire → Ruby → Emerald → Amethyst → Pearl → Obsidian → Diamond. League card on Today; ladder, best weeks and stats in Vibes → Leagues & records.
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

## Try it
With GitHub Pages turned on, open `…/journal/` on your phone, then Add to Home Screen.
Camera recording and notifications need https (GitHub Pages is). On iPhone, notifications only work after adding the app to the Home Screen.
