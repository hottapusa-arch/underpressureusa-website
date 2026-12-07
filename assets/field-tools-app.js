'use strict';

(() => {
  const status = document.querySelector('[data-tool-offline-status]');
  const install = document.querySelector('[data-tool-install]');
  const help = document.querySelector('[data-tool-install-help]');
  if (!status || !install || !help) return;

  if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
    help.hidden = true;
  }

  let promptEvent;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
    install.hidden = false;
  });
  install.addEventListener('click', async () => {
    if (!promptEvent) return;
    install.hidden = true;
    try {
      await promptEvent.prompt();
    } finally {
      promptEvent = null;
    }
  });

  if (!('serviceWorker' in navigator)) {
    status.textContent = 'Offline setup is unavailable in this browser.';
    return;
  }

  const worker = navigator.serviceWorker;
  const markReady = () => { status.textContent = 'Ready for offline use on this device.'; };
  worker.addEventListener('controllerchange', markReady);

  worker.register('/field-tools-sw.js').then(registration => {
    if (worker.controller && registration.active) {
      markReady();
      return;
    }
    const installing = registration.installing || registration.waiting;
    installing?.addEventListener('statechange', () => {
      if (installing.state === 'redundant' && !worker.controller) {
        status.textContent = 'Offline setup did not finish. Reopen Field Tools while online to retry.';
      }
    });
  }).catch(() => {
    status.textContent = 'Offline setup did not finish. Reopen Field Tools while online to retry.';
  });
})();
