'use strict';

const PSI_PER_FOOT = 0.433;

function estimateStaticPressure(elevationA, elevationB, pressureA) {
  if (![elevationA, elevationB].every(Number.isFinite)) {
    throw new Error('Enter valid elevations for Point A and Point B.');
  }
  if (pressureA !== null && (!Number.isFinite(pressureA) || pressureA < 0)) {
    throw new Error('Enter a nonnegative static pressure at A, or leave it blank.');
  }

  const rise = elevationB - elevationA;
  const pressureChange = -rise * PSI_PER_FOOT;
  const pressureB = pressureA === null ? null : pressureA + pressureChange;
  if (!Number.isFinite(rise) || !Number.isFinite(pressureChange) ||
      (pressureB !== null && !Number.isFinite(pressureB))) {
    throw new Error('These inputs produce a result outside the calculator’s range.');
  }

  return { rise, pressureChange, pressureB };
}

const field = id => document.getElementById(id);
const form = field('elevation-form');
const elevationA = field('elevation-a');
const elevationB = field('elevation-b');
const pressureA = field('pressure-a');
const error = field('elevation-error');
const prompt = field('elevation-prompt');
const results = field('elevation-results');
const warning = field('elevation-warning');

function clearElevationResults() {
  error.textContent = '';
  warning.hidden = true;
  warning.textContent = '';
  prompt.hidden = false;
  results.hidden = true;
}

function formatMagnitude(value) {
  const magnitude = Math.abs(value);
  if ((magnitude > 0 && magnitude < 0.01) || magnitude >= 1e12) {
    return magnitude.toExponential(2);
  }
  return magnitude.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function calculateElevation(event) {
  event?.preventDefault();
  clearElevationResults();
  if (!form.reportValidity()) return;

  try {
    const { rise, pressureChange, pressureB } = estimateStaticPressure(
      elevationA.valueAsNumber,
      elevationB.valueAsNumber,
      pressureA.value === '' ? null : pressureA.valueAsNumber,
    );
    field('elevation-change').textContent = rise === 0
      ? 'Same elevation' : `${formatMagnitude(rise)} ft ${rise > 0 ? 'higher' : 'lower'}`;
    field('pressure-change').textContent = pressureChange === 0
      ? '0 psi' : `${pressureChange > 0 ? '+' : '−'}${formatMagnitude(pressureChange)} psi`;
    field('target-pressure-row').hidden = pressureB === null;
    field('pressure-change').parentElement.toggleAttribute('data-primary-result', pressureB === null);
    field('pressure-b').textContent = pressureB === null
      ? '' : `${pressureB < 0 ? '−' : ''}${formatMagnitude(pressureB)} psi`;
    if (pressureB !== null && pressureB < 0) {
      warning.textContent = 'The estimate is below atmospheric pressure. Verify the elevations, reading, and whether both points are connected by a continuous water column.';
      warning.hidden = false;
    }
    prompt.hidden = true;
    results.hidden = false;
    if (typeof gtag === 'function') {
      gtag('event', event ? 'calculator_calculated' : 'calculator_example_loaded', {
        calculator_id: 'elevation-to-water-pressure',
      });
    }
  } catch (problem) {
    error.textContent = problem.message;
  }
}

form.addEventListener('submit', calculateElevation);
form.addEventListener('input', clearElevationResults);
form.addEventListener('reset', clearElevationResults);
field('elevation-example').addEventListener('click', () => {
  elevationA.value = '450';
  elevationB.value = '550';
  pressureA.value = '70';
  calculateElevation();
});
