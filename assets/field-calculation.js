'use strict';

(() => {
  const form = document.querySelector('#field-form');
  const field = name => document.getElementById('field-' + name);
  const number = name => field(name).valueAsNumber;
  const id = form.dataset.calculator;
  const isPump = id === 'pump-horsepower';
  const cubicFootGallons = 1728 / 231;
  const minutesPerDay = 24 * 60;
  const gallonsPerMillion = 1_000_000;
  const gpmPerMgd = gallonsPerMillion / minutesPerDay;
  const gpmPerCfs = 60 * cubicFootGallons;
  const factors = {
    gpm: {gpm: 1, mgd: 1 / gpmPerMgd, cfs: 1 / gpmPerCfs},
    mgd: {gpm: gpmPerMgd, mgd: 1, cfs: gpmPerMgd / gpmPerCfs},
    cfs: {gpm: gpmPerCfs, mgd: gpmPerCfs / gpmPerMgd, cfs: 1},
    gal: {gal: 1, cf: 1 / cubicFootGallons},
    cf: {gal: cubicFootGallons, cf: 1}
  };
  const units = {gpm: 'GPM', mgd: 'MGD', cfs: 'ft³/s', gal: 'US gal', cf: 'ft³', shaft: 'hp', hydraulic: 'hp'};
  const resultKeys = isPump ? ['shaft', 'hydraulic'] : ['gpm', 'mgd', 'cfs', 'gal', 'cf'];
  const formatted = new Intl.NumberFormat('en-US', isPump
    ? {maximumFractionDigits: 2} : {maximumSignificantDigits: 8});

  function clear() {
    field('results').hidden = true;
    field('prompt').hidden = false;
    field('error').textContent = '';
    for (const key of resultKeys) field(key + '-result').textContent = '';
  }

  function pumpResults() {
    const efficiency = number('efficiency');
    if (number('flow') === 0 || number('head') === 0 || efficiency <= 0 || efficiency > 100) {
      field('error').textContent = 'Enter flow and head above zero, and pump efficiency above 0% and up to 100%.';
      return null;
    }
    const hydraulic = number('flow') / 3960 * number('head');
    return {shaft: hydraulic / (efficiency / 100), hydraulic};
  }

  function conversionResults() {
    const value = number('value');
    return Object.fromEntries(Object.entries(factors[field('unit').value]).map(([key, factor]) => [key, value * factor]));
  }

  form.addEventListener('input', clear);
  form.addEventListener('reset', clear);
  form.addEventListener('submit', event => {
    event.preventDefault();
    clear();
    if (!form.reportValidity()) return;
    const values = isPump ? pumpResults() : conversionResults();
    if (!values) return;
    if (!Object.values(values).every(Number.isFinite)) {
      field('error').textContent = 'These inputs produce a result outside the calculator’s range.';
      return;
    }
    for (const key of resultKeys) {
      const output = field(key + '-result');
      const value = values[key];
      output.parentElement.hidden = value === undefined;
      if (value !== undefined) output.textContent = formatted.format(value) + ' ' + units[key];
    }
    field('prompt').hidden = true;
    field('results').hidden = false;
    if (typeof gtag === 'function') gtag('event', 'calculator_calculated', {calculator_id: id});
  });

  field('example').addEventListener('click', () => {
    const example = isPump ? {flow: 500, head: 100, efficiency: 75} : {unit: 'mgd', value: 1};
    for (const [key, value] of Object.entries(example)) field(key).value = value;
    form.requestSubmit();
  });
})();
