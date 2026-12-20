'use strict';
(() => {
  let active;
  for (const button of document.querySelectorAll('[data-clock]')) {
    const input = document.getElementById(button.dataset.clock);
    const label = button.textContent;
    let interval, start;
    function cancel() {
      clearInterval(interval);
      active = null;
      button.textContent = label;
      input.readOnly = false;
      input.form.querySelector('[type=submit]').disabled = false;
    }
    button.onclick = () => {
      if (active === cancel) {
        const elapsed = (performance.now() - start) / 1000;
        cancel();
        input.value = button.dataset.minutes ? (elapsed / 60).toFixed(6) : elapsed.toFixed(3);
        input.dispatchEvent(new Event('input', {bubbles:true}));
        return;
      }
      active?.();
      active = cancel;
      start = performance.now();
      input.value = '';
      input.readOnly = true;
      input.form.querySelector('[type=submit]').disabled = true;
      input.dispatchEvent(new Event('input', {bubbles:true}));
      const tick = () => button.textContent = 'Stop · ' + ((performance.now()-start)/1000).toFixed(1) + ' s';
      tick();
      interval = setInterval(tick,100);
    };
    input.form.addEventListener('reset', () => active?.());
    input.form.addEventListener('input', e => {
      if (active === cancel && e.target !== input) cancel();
    });
  }
})();
