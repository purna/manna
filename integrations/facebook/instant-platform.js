/* Meta Instant Games SDK 8.0 adapter, deliberately zero-permissions. */
(function () {
  'use strict';
  const sdk = window.FBInstant;
  const status = (message) => {
    const show = () => {
      const node = document.createElement('div');
      node.setAttribute('role', 'alert');
      node.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#23180f;color:#f4c95e;display:grid;place-items:center;text-align:center;padding:2rem;font:1.3rem Georgia,serif';
      node.textContent = message;
      document.body.appendChild(node);
    };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show, { once: true });
  };
  let started = false;
  const initialized = Promise.resolve().then(async () => {
    if (!sdk || !sdk.initializeAsync) throw new Error('Meta Instant Games SDK not available');
    await sdk.initializeAsync();
    sdk.setLoadingProgress(10);
  });
  // Display a recoverable explanation if the bundle is opened outside its host.
  initialized.catch(error => {
    console.error(error);
    status('MANNA — Open this version inside Facebook Gaming.');
  });
  window.MannaInstant = Object.freeze({
    initialized,
    async ready() {
      await initialized;
      if (started) return;
      started = true;
      sdk.setLoadingProgress(100);
      try {
        await sdk.startGameAsync();
      } catch (error) {
        console.error(error);
        status('MANNA — The Facebook game player could not start. Please reopen the game.');
        throw error;
      }
    }
  });
})();
