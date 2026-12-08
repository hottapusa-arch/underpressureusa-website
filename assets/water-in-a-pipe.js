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

