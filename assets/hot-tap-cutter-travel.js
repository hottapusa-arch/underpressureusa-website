'use strict';

function estimateCutterTravel({ pipeOd, wall, cutterOd, pilot }) {
  if (![pipeOd, wall, cutterOd].every(value => Number.isFinite(value) && value > 0)) {
    throw new Error('Enter positive values for pipe OD, wall thickness, and cutter OD.');
  }
  if (pilot !== null && (!Number.isFinite(pilot) || pilot < 0)) {
    throw new Error('Enter a pilot protrusion of zero or greater, or leave it blank.');
  }

  const bore = pipeOd - 2 * wall;
  if (bore <= 0) {
    throw new Error('Wall thickness must be less than half the pipe OD.');
  }
  if (cutterOd >= bore) {
    throw new Error('The cutter OD must be smaller than the calculated pipe bore for this model.');
  }

  const insideRadius = bore / 2;
  const cutterRadius = cutterOd / 2;
  const ratio = cutterRadius / insideRadius;
  const innerDepth = insideRadius * Math.sqrt((1 - ratio) * (1 + ratio));
  const toothTravel = wall + cutterRadius * (cutterRadius / (insideRadius + innerDepth));
  const pilotTravel = pilot === null ? null : toothTravel + pilot;

  if (pilotTravel !== null && pilotTravel >= pipeOd - wall) {
    throw new Error('The entered pilot would reach the modeled far wall at or before full breakthrough. Review the setup.');
  }

  return { bore, toothTravel, pilotTravel };
}

const form = document.getElementById('cutter-form');
const units = document.getElementById('units');
const pipeOd = document.getElementById('pipe-od');
const wall = document.getElementById('wall');
const cutterOd = document.getElementById('cutter-od');
const pilot = document.getElementById('pilot');
const dimensions = [pipeOd, wall, cutterOd, pilot];
const error = document.getElementById('cutter-error');
const prompt = document.getElementById('result-prompt');
const values = document.getElementById('result-values');

function clearResults() {
  error.textContent = '';
  prompt.hidden = false;
  values.hidden = true;
}

function calculate(event) {
  event?.preventDefault();
  clearResults();
  if (!form.reportValidity()) return;

  try {
    const result = estimateCutterTravel({
      pipeOd: pipeOd.valueAsNumber,
      wall: wall.valueAsNumber,
      cutterOd: cutterOd.valueAsNumber,
      pilot: pilot.value === '' ? null : pilot.valueAsNumber,
    });
    const format = value => value.toFixed(units.value === 'in' ? 3 : 2) + ' ' + units.value;
    document.getElementById('pipe-id-result').textContent = format(result.bore);
    document.getElementById('tooth-travel-result').textContent = format(result.toothTravel);
    const pilotOutput = document.getElementById('pilot-travel-result');
    pilotOutput.textContent = result.pilotTravel === null ? 'Enter pilot protrusion' : format(result.pilotTravel);
    pilotOutput.toggleAttribute('data-result-detail', result.pilotTravel === null);
    prompt.hidden = true;
    values.hidden = false;
    if (typeof gtag === 'function') {
      gtag('event', event ? 'calculator_calculated' : 'calculator_example_loaded', {
        calculator_id: 'hot-tap-cutter-travel',
      });
    }
  } catch (problem) {
    error.textContent = problem.message;
  }
}

let previousUnits = units.value;
units.addEventListener('change', () => {
  if (previousUnits === units.value) return;
  const factor = units.value === 'mm' ? 25.4 : 1 / 25.4;
  for (const field of dimensions) {
    if (Number.isFinite(field.valueAsNumber)) {
      field.value = String(Number((field.valueAsNumber * factor).toPrecision(12)));
    }
  }
  previousUnits = units.value;
  clearResults();
});

form.addEventListener('submit', calculate);
form.addEventListener('input', clearResults);
form.addEventListener('reset', () => {
  previousUnits = units.options[0].value;
  clearResults();
});
document.getElementById('load-example').addEventListener('click', () => {
  const example = units.value === 'in' ? [9.05, 0.503, 4, 0.75] : [229.87, 12.7762, 101.6, 19.05];
  dimensions.forEach((field, index) => { field.value = example[index]; });
  calculate();
});
