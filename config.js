// Settings for the hourly notification. Fill these in after setting up the push server
// (see push-server/README.md). Until then, hourly notifications fall back to "best effort".
window.PATHWAY_CONFIG = {
  // e.g. 'https://pathway-push.your-name.workers.dev'
  pushServer: '',
  // The public key printed by push-server/make-keys.mjs
  vapidPublicKey: ''
};
