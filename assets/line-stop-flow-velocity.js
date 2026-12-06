'use strict';

function estimateLineVelocity(flowGpm, diameterIn) {
  if (!Number.isFinite(flowGpm) || flowGpm < 0) {
    throw new Error('Enter a flow rate of zero or greater.');
  }
  if (!Number.isFinite(diameterIn) || diameterIn <= 0) {
    throw new Error('Enter a positive pipe inside diameter.');
  }

  const areaSquareInches = Math.PI * (diameterIn / 2) ** 2;
  const feetPerSecond = (flowGpm / areaSquareInches) * (231 / (60 * 12));
  if (!Number.isFinite(areaSquareInches) || areaSquareInches <= 0 ||
      !Number.isFinite(feetPerSecond) || (flowGpm > 0 && feetPerSecond === 0)) {
    throw new Error('These inputs produce a result outside the calculator’s range.');
  }

  return feetPerSecond;
}

const velocityField = id => document.getElementById(id);
const velocityForm = velocityField('velocity-form');
const insideDiameter = velocityField('velocity-id');
const flowRate = velocityField('velocity-flow');
const direction = velocityField('velocity-direction');
const summary = velocityField('velocity-applied');
const error = velocityField('velocity-error');
const prompt = velocityField('velocity-prompt');
const results = velocityField('velocity-results');

function clearVelocityResults() {
  error.textContent = '';
  prompt.hidden = false;
  results.hidden = true;
}

function clearIdSource() {
  summary.hidden = true;
  summary.textContent = '';
}

function formatVelocity(speed) {
  if ((speed > 0 && speed < 0.01) || speed >= 1e12) return speed.toExponential(2);
  return speed.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function calculateVelocity(event) {
  event?.preventDefault();
  clearVelocityResults();
  if (!velocityForm.reportValidity()) return;

  try {
    const speed = estimateLineVelocity(flowRate.valueAsNumber, insideDiameter.valueAsNumber);
    velocityField('velocity-speed').textContent = formatVelocity(speed) + ' ft/s';
    velocityField('velocity-direction-result').textContent =
      direction.value.trim() || 'Unrecorded';
    prompt.hidden = true;
    results.hidden = false;
    if (typeof gtag === 'function') {
      gtag('event', event ? 'calculator_calculated' : 'calculator_example_loaded', {
        calculator_id: 'line-stop-flow-velocity',
      });
    }
  } catch (problem) {
    error.textContent = problem.message;
  }
}

velocityForm.addEventListener('submit', calculateVelocity);
velocityForm.addEventListener('input', clearVelocityResults);
insideDiameter.addEventListener('input', clearIdSource);
velocityForm.addEventListener('reset', () => {
  clearVelocityResults();
  clearIdSource();
});
velocityField('velocity-example').addEventListener('click', () => {
  insideDiameter.value = '8';
  flowRate.value = '500';
  direction.value = '';
  clearIdSource();
  calculateVelocity();
});

(() => {
  const picker = velocityField('velocity-pipe-picker');
  const family = velocityField('velocity-family');
  const size = velocityField('velocity-size');
  const pipeClass = velocityField('velocity-class');
  const classLabel = velocityField('velocity-class-label');
  const button = velocityField('apply-velocity-id');
  const status = velocityField('velocity-lookup-status');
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
    clearVelocityResults();
    insideDiameter.focus();
  });
})();
