'use strict';

(() => {
  const field = suffix => document.getElementById('head-' + suffix);
  const form = field('form');
  const bore = field('id');
  const applied = field('applied');
  const results = field('results');
  const warning = field('warning');
  const psiPerFoot = 0.433;
  const belowAtmosphere = 'Estimated pressure is below atmospheric. Verify the starting pressure, flow, and elevations. These inputs may not describe a full, steady run.';

  function clearResults() {
    field('error').textContent = '';
    field('prompt').hidden = false;
    warning.hidden = true;
    field('run-caption').hidden = true;
    results.hidden = true;
  }

  function clearSource() {
    applied.hidden = true;
    applied.textContent = '';
  }

  function format(value) {
    const magnitude = Math.abs(value);
    return (magnitude > 0 && magnitude < 0.01) || magnitude >= 1e10
      ? value.toExponential(2) : value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function calculate(event) {
    event?.preventDefault();
    clearResults();
    if (!form.reportValidity()) return;
    const upstream = field('start').valueAsNumber;
    const gallonsPerMinute = field('flow').valueAsNumber;
    const insideFeet = bore.valueAsNumber / 12;
    const length = field('length').valueAsNumber;
    const rise = field('rise').valueAsNumber;
    const roughness = field('c').valueAsNumber;
    const fittings = field('fittings').value === '' ? 0 : field('fittings').valueAsNumber;
    if (insideFeet <= 0 || length <= 0 || roughness <= 0) {
      field('error').textContent = 'Enter a positive inside diameter, pipe length, and C factor.';
      return;
    }

    const cubicFeetPerSecond = gallonsPerMinute * (231 / 1728 / 60);
    const velocity = cubicFeetPerSecond / (Math.PI * (insideFeet / 2) ** 2);
    const head = 4.727 * (length + fittings) * (cubicFeetPerSecond / roughness) ** 1.852 / insideFeet ** 4.871;
    const elevationPsi = -rise * psiPerFoot;
    const frictionPsi = head * psiPerFoot;
    const endPsi = upstream - frictionPsi + elevationPsi;
    if (![velocity, head, frictionPsi, endPsi].every(Number.isFinite)) {
      field('error').textContent = 'These inputs produce a result outside the calculator’s range.';
      return;
    }

    field('end-result').textContent = format(endPsi) + ' psi';
    field('start-result').textContent = format(upstream) + ' psi';
    field('elevation-label').textContent = rise === 0 ? 'Level run'
      : Math.abs(rise).toLocaleString('en-US') + (rise > 0 ? ' ft uphill' : ' ft downhill');
    field('loss-result').textContent = format(frictionPsi) + ' psi (' + format(head) + ' ft of head)';
    field('elevation-result').textContent = (elevationPsi > 0 ? '+' : '') + format(elevationPsi || 0) + ' psi';
    field('velocity-result').textContent = format(velocity) + ' ft/s';
    field('run-caption').textContent = [
      gallonsPerMinute.toLocaleString('en-US') + ' GPM',
      bore.value + ' in. ID',
      length.toLocaleString('en-US') + ' ft pipe',
      'C ' + roughness,
      fittings ? fittings.toLocaleString('en-US') + ' ft equivalent fittings' : '',
    ].filter(Boolean).join(' · ');
    field('run-caption').hidden = false;
    warning.textContent = endPsi < 0 ? belowAtmosphere : '';
    warning.hidden = endPsi >= 0;
    field('prompt').hidden = true;
    results.hidden = false;
    if (typeof gtag === 'function') {
      gtag('event', event ? 'calculator_calculated' : 'calculator_example_loaded', {
        calculator_id: 'head-loss-and-end-pressure',
      });
    }
  }

  bore.addEventListener('input', clearSource);
  form.addEventListener('submit', calculate);
  form.addEventListener('input', clearResults);
  form.addEventListener('reset', () => {
    clearResults();
    clearSource();
  });
  field('example').onclick = () => {
    const values = { start: 80, flow: 500, id: 8, length: 1000, rise: 30, c: 130, fittings: '' };
    for (const [name, value] of Object.entries(values)) field(name).value = value;
    clearSource();
    calculate();
  };
})();
