'use strict';

(() => {
  const field = suffix => document.getElementById('nrw-' + suffix);
  const form = field('form');
  const results = field('results');
  const number = key => field(key).valueAsNumber;
  const plain = (value, digits) => value.toLocaleString('en-US', { maximumFractionDigits: digits });
  const money = new Intl.NumberFormat('en-US', { style:'currency', currency:'USD' });

  function clearResults() {
    results.hidden = true;
    field('bar-wrap').hidden = true;
    field('prompt').hidden = false;
    field('error').textContent = '';
    field('cost-result').textContent = '';
    field('net-result').textContent = '';
  }

  function calculate(event) {
    event.preventDefault();
    clearResults();
    if (!form.reportValidity()) return;
    const supplied = number('supplied');
    const billed = number('billed');
    const days = number('days');
    const storage = field('storage').value === '' ? 0 : number('storage');
    const net = supplied - storage;
    const hasCost = field('cost').value !== '';
    if (supplied <= 0 || days <= 0 || net <= 0 || billed > net) {
      field('error').textContent = supplied <= 0 || days <= 0
        ? 'Enter a supplied volume and reporting period greater than zero.'
        : net <= 0 ? 'Supply after adjusting for storage must be greater than zero.'
          : 'Billed volume exceeds supply after the storage adjustment. Check units, billing dates, and the storage change.';
      return;
    }
    const volume = net - billed;
    const percentage = volume / net * 100;
    const daily = volume / days;
    const annual = daily * 365;
    const cost = hasCost ? volume / 1000 * number('cost') : null;
    if (![volume, percentage, daily, annual, cost ?? 0].every(Number.isFinite)) {
      field('error').textContent = 'These inputs produce a result outside the calculator’s range.';
      return;
    }
    const units = field('units').value;
    field('volume-result').textContent = plain(volume, 2) + ' ' + units;
    field('percent-result').textContent = plain(percentage, 2) + '%';
    field('daily-result').textContent = plain(daily, 2) + ' ' + units + '/day';
    field('annual-result').textContent = plain(annual, 0) + ' ' + units + '/year';
    field('net-result').textContent = storage !== 0 ? plain(net, 2) + ' ' + units : '';
    field('net-result').parentElement.hidden = storage === 0;
    field('cost-result').textContent = hasCost ? money.format(cost) : '';
    field('cost-result').parentElement.hidden = !hasCost;
    field('bar').style.setProperty('--billed-share', (100 - percentage) + '%');
    field('billed-label').textContent = 'Billed water ' + plain(100 - percentage, 2) + '%';
    field('nrw-label').textContent = 'Non-revenue water ' + plain(percentage, 2) + '%';
    field('bar-wrap').hidden = false;
    field('prompt').hidden = true;
    results.hidden = false;
    if (typeof gtag === 'function') {
      const name = event.submitter === field('example') ? 'calculator_example_loaded' : 'calculator_calculated';
      gtag('event', name, { calculator_id: 'non-revenue-water' });
    }
  }

  form.addEventListener('input', clearResults);
  form.addEventListener('reset', clearResults);
  form.addEventListener('submit', calculate);
  field('example').addEventListener('click', event => {
    event.preventDefault();
    for (const [key, value] of Object.entries({ units:'gal', supplied:1000000, billed:800000, days:30, cost:2.50, storage:'' })) {
      field(key).value = value;
    }
    form.requestSubmit(field('example'));
  });
})();
