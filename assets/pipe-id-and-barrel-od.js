'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const form = byId('diameter-form');
  const mode = byId('diameter-mode');
  const units = byId('diameter-units');
  const od = byId('diameter-od');
  const wall = byId('diameter-wall');
  const outer = byId('diameter-outer');
  const inner = byId('diameter-inner');
  const boreField = byId('diameter-bore');
  const error = byId('diameter-error');
  const prompt = byId('diameter-prompt');
  const results = byId('diameter-results');
  const boreNote = byId('diameter-bore-note');
  const isPccp = () => mode.value === 'pccp';
  let previousUnits = units.value;

  function clearResults() {
    error.textContent = '';
    prompt.hidden = false;
    results.hidden = true;
    boreNote.hidden = true;
  }

  function showField(input, visible, required = true) {
    input.parentElement.hidden = !visible;
    input.disabled = !visible;
    input.required = visible && required;
  }

  function updateMode() {
    const pccp = isPccp();
    form.classList.toggle('diameter-pccp', pccp);
    showField(wall, !pccp);
    showField(outer, pccp);
    byId('diameter-pccp-sketch').hidden = !pccp;
    byId('diameter-first-step').hidden = !pccp;
    boreField.hidden = !pccp;
    inner.disabled = !pccp || !boreField.open;
    byId('diameter-submit').textContent = pccp ? 'Calculate barrel OD' : 'Calculate pipe ID';
    byId('diameter-od-note').textContent = pccp
      ? 'Measure across the outside surface, including the outer layers.'
      : 'Measure across the outside of the pipe body.';
    clearResults();
  }

  function readPositive(input, label) {
    const value = input.valueAsNumber;
    if (!Number.isFinite(value) || value <= 0) {
      input.focus();
      throw new Error(label + ' must be greater than zero.');
    }
    return value;
  }

  function subtractThickness(diameter, input, label, reference) {
    const thickness = readPositive(input, label);
    if (thickness >= diameter / 2) {
      input.focus();
      throw new Error(label + ' must be less than half the ' + reference + '.');
    }
    return diameter - 2 * thickness;
  }

  function showDiameter(id, value) {
    const output = byId(id);
    const digits = units.value === 'in' ? 3 : 2;
    const formatted = value === null ? '' : value < 10 ** -digits
      ? value.toExponential(3) : value.toLocaleString('en-US', { maximumFractionDigits: digits });
    output.textContent = value === null ? '' : formatted + ' ' + units.value;
    output.parentElement.hidden = value === null;
  }

  function calculate(event) {
    event?.preventDefault();
    clearResults();
    if (!form.reportValidity()) return;

    const pccp = isPccp();
    try {
      const outside = readPositive(od, 'Measured outside diameter');
      const barrel = pccp
        ? subtractThickness(outside, outer, 'Outer layer depth', 'measured outside diameter') : null;
      const bore = !pccp ? subtractThickness(outside, wall, 'Full wall thickness', 'measured outside diameter')
        : inner.disabled || inner.value === '' ? null
        : subtractThickness(barrel, inner, 'Thickness from barrel to bore', 'calculated barrel OD');

      showDiameter('diameter-barrel-result', barrel);
      showDiameter('diameter-bore-result', bore);
      byId('diameter-bore-result').parentElement.toggleAttribute('data-primary-result', !pccp);
      boreNote.hidden = bore !== null;
      prompt.hidden = true;
      results.hidden = false;
    if (typeof gtag === 'function') {
      gtag('event', event ? 'calculator_calculated' : 'calculator_example_loaded', {
        calculator_id: 'pipe-id-and-barrel-od',
      });
    }
    } catch (problem) {
      error.textContent = problem.message;
    }
  }

  boreField.addEventListener('toggle', () => {
    inner.disabled = !isPccp() || !boreField.open;
    if (inner.value !== '') clearResults();
  });
  form.addEventListener('submit', calculate);
  form.addEventListener('input', clearResults);
  mode.addEventListener('change', updateMode);
  units.addEventListener('change', () => {
    if (units.value === previousUnits) return;
    const factor = units.value === 'mm' ? 25.4 : 1 / 25.4;
    for (const input of [od, wall, outer, inner]) {
      if (Number.isFinite(input.valueAsNumber)) {
        input.value = String(Number((input.valueAsNumber * factor).toPrecision(12)));
      }
    }
    previousUnits = units.value;
    clearResults();
  });
  form.addEventListener('reset', () => {
    clearResults();
    setTimeout(() => {
      previousUnits = units.value;
      updateMode();
    }, 0);
  });
  byId('diameter-example').addEventListener('click', () => {
    const factor = units.value === 'mm' ? 25.4 : 1;
    od.value = String((isPccp() ? 50 : 12.75) * factor);
    if (isPccp()) {
      outer.value = String(1.5 * factor);
      inner.value = '';
      boreField.open = false;
      inner.disabled = true;
    } else {
      wall.value = String(0.375 * factor);
    }
    calculate();
  });
  updateMode();
})();
