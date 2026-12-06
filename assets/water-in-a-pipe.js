'use strict';

function estimatePipeVolume(insideDiameter, length, flow) {
  if (![insideDiameter, length].every(value => Number.isFinite(value) && value > 0)) {
    throw new Error('Enter a positive inside diameter and length.');
  }
  if (flow !== null && (!Number.isFinite(flow) || flow <= 0)) {
    throw new Error('Enter a positive flow rate, or leave that field blank.');
  }
  const gallonsPerFoot = Math.PI * (insideDiameter / 2) ** 2 * 12 / 231;
  const gallons = gallonsPerFoot * length;
  const minutes = flow === null ? null : gallons / flow;
  if (![gallonsPerFoot, gallons, ...(minutes === null ? [] : [minutes])]
    .every(value => Number.isFinite(value) && value > 0)) {
    throw new Error('These dimensions produce a result outside the calculator’s numerical range.');
  }
  return { gallonsPerFoot, gallons, minutes };
}

const volumeField = id => document.getElementById(id);
const volumeForm = volumeField('volume-form');
const insideDiameter = volumeField('volume-id');
const lengthInFeet = volumeField('volume-length');
const flowRate = volumeField('volume-flow');
const summary = volumeField('volume-applied');
const volumeError = volumeField('volume-error');
const volumePrompt = volumeField('volume-prompt');
const volumeResults = volumeField('volume-results');

function clearVolumeResults() {
  volumeError.textContent = '';
  volumePrompt.hidden = false;
  volumeResults.hidden = true;
}

function clearIdSource() {
  summary.hidden = true;
  summary.textContent = '';
}

function formatVolume(value, digits) {
  if (value < 10 ** (-digits) || value >= 1e12) return value.toExponential(2);
  return value.toLocaleString('en-US', { maximumFractionDigits: digits });
}

function calculateVolume(event) {
  event?.preventDefault();
  clearVolumeResults();
  if (!volumeForm.reportValidity()) return;

  try {
    const result = estimatePipeVolume(
      insideDiameter.valueAsNumber,
      lengthInFeet.valueAsNumber,
      flowRate.value === '' ? null : flowRate.valueAsNumber,
    );
    volumeField('volume-per-foot').textContent = formatVolume(result.gallonsPerFoot, 3) + ' gal/ft';
    volumeField('volume-total').textContent = formatVolume(result.gallons, 1) + ' gal';
    volumeField('volume-time-row').hidden = result.minutes === null;
    volumeField('volume-time').textContent =
      result.minutes === null ? '' : formatVolume(result.minutes, 2) + ' min';
    volumePrompt.hidden = true;
    volumeResults.hidden = false;
    if (typeof gtag === 'function') {
      gtag('event', event ? 'calculator_calculated' : 'calculator_example_loaded', {
        calculator_id: 'water-in-a-pipe',
      });
    }
  } catch (problem) {
    volumeError.textContent = problem.message;
  }
}

volumeForm.addEventListener('submit', calculateVolume);
volumeForm.addEventListener('input', clearVolumeResults);
insideDiameter.addEventListener('input', clearIdSource);
volumeForm.addEventListener('reset', () => {
  clearVolumeResults();
  clearIdSource();
});
volumeField('volume-example').addEventListener('click', () => {
  insideDiameter.value = '8';
  lengthInFeet.value = '500';
  flowRate.value = '100';
  clearIdSource();
  calculateVolume();
});

(() => {
  const picker = volumeField('volume-pipe-picker');
  const family = volumeField('volume-family');
  const size = volumeField('volume-size');
  const pipeClass = volumeField('volume-class');
  const classLabel = volumeField('volume-class-label');
  const button = volumeField('apply-volume-id');
  const status = volumeField('volume-lookup-status');
  let catalog = [];

  function options(select, placeholder, values, format) {
    const choices = [...new Set(values)].sort((a, b) => a - b);
    select.replaceChildren(new Option(placeholder, ''), ...choices.map(value =>
      new Option(format(value), String(value))));
    select.disabled = choices.length === 0;
    select.value = '';
  }

  function selectedProduct() {
    return catalog.find(product => product.id === family.value);
  }

  function selectedRow(product) {
    return product?.sizes.find(row => row.size === Number(size.value) && row.class === Number(pipeClass.value));
  }

  function describeId(product, row) {
    return `${product.idLabel}: ${row.id.toFixed(3)} in. · ${product.label}, ${row.size} in. nominal, ${product.kind} ${row.class}`;
  }

  function refreshPreview() {
    const product = selectedProduct();
    const row = selectedRow(product);
    button.disabled = !row;
    status.textContent = row ? describeId(product, row) : 'Choose a pipe type, nominal size, and class.';
  }

  function selectSize() {
    const product = selectedProduct();
    classLabel.textContent = product?.kind ?? 'DR, SDR, or class';
    const rows = product?.sizes.filter(row => row.size === Number(size.value)) ?? [];
    options(pipeClass, 'Choose marking', rows.map(row => row.class), value => `${product.kind} ${value}`);
    refreshPreview();
  }

  picker.addEventListener('toggle', async () => {
    if (!picker.open) return;
    try {
      const response = await fetch('/assets/pipe-spec-standards.json');
      if (!response.ok) throw new Error('Catalog request failed.');
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error('Catalog is missing.');
      catalog = data;
      for (const product of catalog) family.add(new Option(product.label, product.id));
      family.disabled = false;
      refreshPreview();
    } catch {
      status.textContent = 'The pipe catalog could not load. Enter the inside diameter below.';
    }
  }, { once: true });

  family.addEventListener('change', () => {
    const rows = selectedProduct()?.sizes ?? [];
    options(size, 'Choose size', rows.map(row => row.size), value => `${value} in.`);
    selectSize();
  });
  size.addEventListener('change', selectSize);
  pipeClass.addEventListener('change', refreshPreview);
  button.addEventListener('click', () => {
    const product = selectedProduct();
    const row = selectedRow(product);
    if (!row) return;
    insideDiameter.value = String(row.id);
    summary.textContent = `${describeId(product, row)}. Verify the actual bore, including any lining or buildup.`;
    summary.hidden = false;
    clearVolumeResults();
    insideDiameter.focus();
  });
})();
