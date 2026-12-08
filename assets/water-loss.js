'use strict';

(() => {
  const field = suffix => document.getElementById('loss-' + suffix);
  const form = field('form');
  const results = field('results');
  const factors = { minutes: 1, hours: 60, days: 1440 };
  const number = key => field(key).valueAsNumber;
  const format = n => (n > 0 && n < 0.01) || n >= 1e12
    ? n.toExponential(2) : n.toLocaleString('en-US', { maximumFractionDigits: 2 });

  function updateFields() {
    const mode = field('mode').value;
    for (const group of form.querySelectorAll('[data-loss-mode]')) {
      group.hidden = group.dataset.lossMode !== mode;
      group.disabled = group.hidden;
    }
    field('pressure-group').hidden = mode === 'known';
    field('pressure').disabled = mode === 'known';
    results.hidden = true;
    field('prompt').hidden = false;
    field('error').textContent = '';
  }

  form.addEventListener('input', updateFields);
  form.addEventListener('reset', () => queueMicrotask(updateFields));
  form.addEventListener('submit', event => {
    event.preventDefault();
    updateFields();
    if (!form.reportValidity()) return;
    const mode = field('mode').value;
    const modeled = mode !== 'known';
    const estimated = modeled || field('source').value === 'estimated';
    // USBR orifice relation converted to GPM, square inches, and psi. Cd 0.62.
    // For a circle this is approximately 29.81 × Cd × diameter² × sqrt(psi).
    const area = mode === 'round hole' ? Math.PI * (number('diameter') / 2) ** 2
      : number('width') * number('length');
    const gpm = modeled ? 37.96 * 0.62 * area * Math.sqrt(number('pressure')) : number('gpm');
    const duration = field('duration').value;
    const minutes = duration === '' ? null : Number(duration) * factors[field('units').value];
    const gallons = minutes === null ? null : gpm * minutes;
    if (!Number.isFinite(gpm) || (gallons !== null && !Number.isFinite(gallons))) {
      field('error').textContent = 'These inputs produce a result outside the calculator’s range.';
      return;
    }
    field('rate-label').textContent = estimated ? 'Estimated leak rate' : 'Entered average leak rate';
    field('rate').textContent = format(gpm) + ' GPM';
    field('rate').parentElement.toggleAttribute('data-primary-result', gallons === null);
    field('total-label').textContent = estimated ? 'Estimated gallons lost' : 'Total gallons lost';
    field('total').textContent = gallons === null ? '' : format(gallons) + ' gal';
    field('total').parentElement.hidden = gallons === null;
    field('warning').hidden = !modeled;
    field('prompt').hidden = true;
    results.hidden = false;
    if (typeof gtag === 'function') {
      gtag('event', 'calculator_calculated', { calculator_name: 'water_loss', calculator_id: 'water-loss', tool_category: 'field_tools' });
    }
  });
  field('example').onclick = () => {
    field('mode').value = 'known';
    field('source').value = 'known';
    field('gpm').value = '9';
    field('duration').value = '36.25';
    field('units').value = 'hours';
    updateFields();
    form.requestSubmit();
  };
  updateFields();
})();
