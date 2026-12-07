'use strict';

(() => {
  const field = suffix => document.getElementById('hydro-' + suffix);
  const form = field('form');
  const results = field('results');
  const allowance = field('allowance');
  const allowanceUnit = field('allowance-unit');

  function clearResults() {
    field('error').textContent = '';
    field('prompt').hidden = false;
    results.hidden = true;
  }

  function format(value) {
    return (value > 0 && value < 0.001) || value >= 1e10 ? value.toExponential(2)
      : value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  }

  function optionalResult(id, text) {
    const output = field(id);
    output.textContent = text;
    output.parentElement.hidden = text === '';
  }

  function calculate(event) {
    event?.preventDefault();
    clearResults();
    if (!form.reportValidity()) return;
    const gallons = field('water').valueAsNumber;
    const hours = field('duration').valueAsNumber / 60;
    if (hours <= 0) {
      field('error').textContent = 'Enter a test duration greater than zero.';
      field('duration').focus();
      return;
    }
    const actualRate = gallons / hours;
    const allowed = allowance.value === '' ? null
      : allowance.valueAsNumber * (allowanceUnit.value === 'gal/hr' ? hours : 1);
    if (!Number.isFinite(actualRate) || (allowed !== null && !Number.isFinite(allowed))) {
      field('error').textContent = 'These inputs produce a result outside the calculator’s range.';
      return;
    }

    field('rate-result').textContent = format(actualRate) + ' gal/hr';
    optionalResult('total-result', allowed === null ? '' : format(allowed) + ' gal');
    let comparison = '';
    if (allowed !== null) {
      const delta = gallons - allowed;
      const rounding = Number.EPSILON * Math.max(gallons, allowed) * 2;
      comparison = Math.abs(delta) <= rounding ? 'At the entered allowance'
        : format(Math.abs(delta)) + ' gal ' + (delta > 0 ? 'above' : 'below') + ' allowance';
    }
    optionalResult('comparison-result', comparison);
    field('prompt').hidden = true;
    results.hidden = false;
    if (typeof gtag === 'function') {
      gtag('event', event ? 'calculator_calculated' : 'calculator_example_loaded', {
        calculator_id: 'hydrotest-make-up-water',
      });
    }
  }

  form.addEventListener('submit', calculate);
  form.addEventListener('input', clearResults);
  form.addEventListener('reset', clearResults);
  field('example').onclick = () => {
    const values = { water: 8, duration: 120, pressure: '', allowance: 5, 'allowance-unit': 'gal/hr' };
    for (const [name, value] of Object.entries(values)) field(name).value = value;
    calculate();
  };
})();
