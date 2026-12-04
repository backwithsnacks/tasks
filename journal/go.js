// Remove the old offline helper of this folder (so it never serves an old copy), then go to the live app.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => { if (new URL(r.scope).pathname.endsWith('/journal/')) r.unregister(); })).catch(() => {});
}
location.replace('../');
