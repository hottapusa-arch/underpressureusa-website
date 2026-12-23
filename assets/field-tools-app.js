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

// Filter the existing links locally, including when the device is offline.
(() => {
  const input = document.getElementById('tool-query');
  if (!input) return;
  const count = document.getElementById('tool-count');
  const terms = {
    '/blowoff-pump-demand-calculator': 'blow off pump sizing pumping leak by shutdown gpm line stop',
    '/pipe-drain-time-calculator': 'drainage drain down empty pipe draining clock saw cut',
    '/tank-volume-calculator': 'pump rate gpm inflow refill wetwell',
    '/pipe-spec-finder': 'pipe size inside outside diameter id od',
    '/line-stop-flow-velocity-calculator': 'gpm feet per second fps',
    '/water-in-a-pipe-calculator': 'pipe volume gallons capacity',
    '/sewer-slope-and-invert-calculator': 'grade fall drop',
    '/hydrotest-make-up-water-calculator': 'pressure test makeup',
    '/hot-tap-cutter-travel-calculator': 'hottap tapping'
  };
  const normalize = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const tools = Array.from(document.querySelectorAll('.tools-grid .tools-card'), card => {
    const path = card.querySelector('h2 a').pathname;
    return {card, words: normalize(card.textContent + ' ' + (terms[path] || ''))};
  });
  function filter() {
    const query = normalize(input.value).split(' ');
    let matches = 0;
    for (const {card, words} of tools) {
      card.hidden = !query.every(term => words.includes(term));
      if (!card.hidden) matches++;
    }
    count.textContent = matches ? matches + (matches === 1 ? ' tool with a step-by-step guide' : ' tools with step-by-step guides')
      : 'No matches. Try a shorter term or clear the search.';
  }
  input.addEventListener('input', filter);
  window.addEventListener('pageshow', filter);
  filter();
})();
