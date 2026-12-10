// App settings. Everything here is safe to be public (no secret keys).
window.PATHWAY_CONFIG = {
  // ---------- Paid access (Google sign-in) ----------
  // Paste your Firebase web app config here (Firebase console → Project settings → Your apps → SDK setup → Config).
  // While these are empty, the app opens without sign-in (handy while setting up).
  firebase: {
    apiKey: 'AIzaSyBIiZxr9vpvMKGoQ3yLzG5E6K8OUDL0J0M',
    authDomain: 'pathway-6303d.firebaseapp.com',
    projectId: 'pathway-6303d',
    appId: '1:274515339747:web:18e47eb3a2cb75d68d58d6'
  },
  // These emails get the developer section and are never locked out.
  // Keep this list the SAME as the one in firestore.rules.
  // Turn on (true) after adding https://pathway-6303d.web.app/__/auth/handler to Google's allowed redirect addresses.
  // It makes sign-in work inside the installed app (iPhone included) on the Firebase link.
  useOwnAuthDomain: false,
  adminEmails: ['priyalmuchhal.game@gmail.com'],
  // Shown to people who don't have access yet.
  accessFormUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSeGOTJswdL6GWS78fUkTnNcpHGEQPAwLsapsJUNuCpWr-Bd6A/viewform?usp=header',

  // ---------- Hourly notifications (optional, see push-server/README.md) ----------
  // e.g. 'https://pathway-push.your-name.workers.dev'
  pushServer: '',
  // The public key printed by push-server/make-keys.mjs
  vapidPublicKey: ''
};
