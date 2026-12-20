'use strict';

const resultFields = {
  cutter: {
    inputs: [
      ['Pipe OD', 'pipe-od', '@units'],
      ['Wall thickness', 'wall', '@units'],
      ['Cutter OD', 'cutter-od', '@units'],
      ['Pilot protrusion', 'pilot', '@units'],
    ],
    outputs: [
      ['Calculated bore', 'pipe-id-result'],
      ['Cutter travel from first contact', 'tooth-travel-result'],
      ['Pilot travel from first contact', 'pilot-travel-result', 'pilot'],
    ],
  },
  lineStop: {
    inputs: [
      ['Flow through the main', 'velocity-flow', 'GPM'],
      ['Pipe ID', 'velocity-id', 'in.'],
      ['Flow direction entered', 'velocity-direction', ''],
    ],
    outputs: [['Average velocity', 'velocity-speed']],
  },
  volume: {
    inputs: [
      ['Pipe ID', 'volume-id', 'in.'],
      ['Pipe length', 'volume-length', 'ft'],
      ['Steady flow', 'volume-flow', 'GPM'],
    ],
    outputs: [
      ['Water per foot', 'volume-per-foot'],
      ['Total water in the run', 'volume-total'],
      ['Time to move one pipe volume', 'volume-time', 'volume-flow'],
    ],
  },
  elevation: {
    inputs: [
      ['Point A elevation', 'elevation-a', 'ft'],
      ['Point B elevation', 'elevation-b', 'ft'],
      ['Static pressure at A', 'pressure-a', 'psi'],
    ],
    outputs: [
      ['Elevation relative to A', 'elevation-change'],
      ['Static pressure change from A', 'pressure-change'],
      ['Estimated static pressure at B', 'pressure-b', 'pressure-a'],
    ],
  },
  fieldConversions: {
    inputs: [["Value", "field-value"], ["Starting unit", "field-unit"]],
    outputs: [["Gallons per minute", "field-gpm-result"], ["Million gallons per day", "field-mgd-result"], ["Cubic feet per second", "field-cfs-result"], ["US gallons", "field-gal-result"], ["Cubic feet", "field-cf-result"]],
  },
  pumpHorsepower: {
    inputs: [["Flow rate", "field-flow", "GPM"], ["Total dynamic head", "field-head", "ft"], ["Pump efficiency", "field-efficiency", "%"]],
    outputs: [["Estimated pump shaft horsepower", "field-shaft-result"], ["Water horsepower", "field-hydraulic-result"]],
  },
  openChannel: {
    inputs: [
      ['Test method','oc-mode'], ['Cross section','oc-shape'],
      ['Bottom width','oc-width','@oc-unit'], ['Diameter','oc-diameter','@oc-unit'],
      ['Side slope H/V','oc-slope'], ['Depth','oc-depth','@oc-unit'],
      ['Travel','oc-distance','@oc-unit'], ['Run 1','oc-time1','s'],
      ['Run 2','oc-time2','s'], ['Run 3','oc-time3','s'], ['Velocity factor','oc-factor']
    ],
    outputs: [['Flow estimate', 'oc-flow-result'], ['US gallons per minute', 'oc-gpm-result'], ['Cubic feet per second', 'oc-cfs-result'], ['Liters per second', 'oc-liters-result'], ['Wetted cross section', 'oc-area-result'], ['Mean surface speed', 'oc-speed-result'], ['Velocity used', 'oc-velocity-result'], ['Calculation basis', 'oc-basis-result']],
  },
  tankVolume: {
    inputs: [
      ['Test method','tank-mode'], ['Pumps','tank-set'], ['Refill','tank-refill','min'], ['Previous discharge','tank-base','GPM'],
      ['Tank shape', 'tank-shape'],
      ['Measurement units', 'tank-unit'],
      ['Inside length', 'tank-length', '@tank-unit'],
      ['Inside width', 'tank-width', '@tank-unit'],
      ['Inside diameter', 'tank-diameter', '@tank-unit'],
      ['Inside tank height', 'tank-height', '@tank-unit'],
      ['Starting water depth', 'tank-start', '@tank-unit'],
      ['Ending water depth', 'tank-end', '@tank-unit'],
      ['Elapsed time', 'tank-minutes', 'min'],
      ['Average inflow', 'tank-inflow', 'GPM'],
    ],
    outputs: [
      ['Starting water volume', 'tank-start-result'],
      ['Full tank capacity', 'tank-capacity-result'],
      ['Ending water volume', 'tank-end-result'],
      ['Volume change', 'tank-change-result'],
      ['Refill inflow','tank-rise-result'], ['Change','tank-delta-result'],
      ['Net drawdown rate', 'tank-rate-result'],
      ['Estimated pump discharge', 'tank-pump-result'],
    ],
  },
  nonRevenueWater: {
    inputs: [
      ['Water supplied', 'nrw-supplied', '@nrw-units'],
      ['Water billed', 'nrw-billed', '@nrw-units'],
      ['Reporting period', 'nrw-days', 'days'],
      ['Change in stored water', 'nrw-storage', '@nrw-units'],
      ['Production cost in USD per 1,000 units', 'nrw-cost'],
    ],
    outputs: [
      ['Non-revenue water', 'nrw-volume-result'],
      ['NRW percentage', 'nrw-percent-result'],
      ['Average daily NRW', 'nrw-daily-result'],
      ['Projected annual NRW', 'nrw-annual-result'],
      ['Supply adjusted for storage', 'nrw-net-result'],
      ['Estimated production cost for the period', 'nrw-cost-result'],
    ],
  },
  waterLoss: {
    inputs: [
      ['Flow input', 'loss-mode'],
      ['Entered rate source', 'loss-source'],
      ['Entered average rate', 'loss-gpm', 'GPM'],
      ['Hole diameter', 'loss-diameter', 'in.'],
      ['Split length', 'loss-length', 'in.'],
      ['Average open width', 'loss-width', 'in.'],
      ['Pressure difference during leak', 'loss-pressure', 'psi'],
      ['Duration', 'loss-duration', '@loss-units'],
    ],
    outputs: [
      ['Calculated leak rate', 'loss-rate'],
      ['Total based on entered inputs', 'loss-total'],
    ],
    warning: 'loss-warning',
  },
  hydrotest: {
    inputs: [
      ['Make-up water added', 'hydro-water', 'gal'],
      ['Test duration', 'hydro-duration', 'min'],
      ['Test pressure', 'hydro-pressure', 'psi'],
      ['Project allowance', 'hydro-allowance', '@hydro-allowance-unit'],
    ],
    outputs: [
      ['Actual make-up rate', 'hydro-rate-result'],
      ['Allowed for this test duration', 'hydro-total-result'],
      ['Actual vs. allowance', 'hydro-comparison-result'],
    ],
  },
  headLoss: {
    inputs: [
      ['Starting pressure', 'head-start', 'psi'],
      ['Flow', 'head-flow', 'GPM'],
      ['Pipe inside diameter', 'head-id', 'in.'],
      ['Pipe length', 'head-length', 'ft'],
      ['End elevation minus start', 'head-rise', 'ft'],
      ['Hazen–Williams C factor', 'head-c'],
      ['Fittings as equivalent pipe length', 'head-fittings', 'ft'],
    ],
    outputs: [
      ['Estimated end pressure', 'head-end-result'],
      ['Friction loss', 'head-loss-result'],
      ['Pressure change from elevation', 'head-elevation-result'],
      ['Average velocity', 'head-velocity-result'],
    ],
    warning: 'head-warning',
    source: 'head-applied',
  },
  pipeDiameter: {
    inputs: [
      ['Measured outside diameter', 'diameter-od', '@diameter-units'],
      ['Full wall or coupon thickness', 'diameter-wall', '@diameter-units'],
      ['Outer layer depth to barrel', 'diameter-outer', '@diameter-units'],
      ['Barrel surface to finished bore', 'diameter-inner', '@diameter-units'],
    ],
    outputs: [
      ['Barrel OD at measured layer', 'diameter-barrel-result'],
      ['Finished bore ID', 'diameter-bore-result'],
    ],
  },
  sewer: {
    inputs: [
      ['Upstream manhole', 'sewer-upstream-id'],
      ['Downstream manhole', 'sewer-downstream-id'],
      ['Horizontal run', 'sewer-run', 'ft'],
      ['Distance from upstream invert', 'sewer-check-distance', 'ft'],
      ['Measured invert', 'sewer-field-invert', 'ft'],
    ],
    outputs: [
      ['Upstream invert', 'sewer-upstream-result'],
      ['Downstream invert', 'sewer-downstream-result'],
      ['Target invert at check point', 'sewer-target-result'],
      ['Field reading vs. target', 'sewer-deviation-result'],
      ['Grade', 'sewer-grade-result'],
      ['Direction', 'sewer-direction'],
      ['Vertical change', 'sewer-drop'],
      ['Fall per foot', 'sewer-fall'],
    ],
  },
};

const byId = id => document.getElementById(id);
const inputText = id => {
  const input = byId(id);
  return input.matches(':disabled') ? '' : input.value.trim();
};

function resultMessage(config, title, url, note) {
  const lines = [title];
  for (const [label, id, unit] of config.inputs) {
    const value = inputText(id);
    if (value) {
      const suffix = unit?.startsWith('@') ? inputText(unit.slice(1)) : unit;
      lines.push(`${label}: ${value}${suffix ? ' ' + suffix : ''}`);
    }
  }
  for (const [label, id, requiredInput] of config.outputs) {
    if (requiredInput && !inputText(requiredInput)) continue;
    const result = byId(id).textContent.trim();
    if (result) lines.push(`${label}: ${result}`);
  }
  const source = config.source && byId(config.source);
  if (source && !source.hidden) lines.push('Pipe ID source: ' + source.textContent.trim());
  const warning = byId(config.warning || 'elevation-warning');
  if (warning && !warning.hidden) lines.push('', warning.textContent.trim());
  if (note) lines.push('', 'Job note: ' + note);
  lines.push('', url);
  return lines.join('\n');
}

function encodeMessage(value) {
  const clean = typeof value.toWellFormed === 'function' ? value.toWellFormed() : value;
  return encodeURIComponent(clean);
}

for (const panel of document.querySelectorAll('[data-result-share]')) {
  const config = resultFields[panel.dataset.resultShare];
  const results = byId(panel.dataset.resultId);
  const resultHeading = document.getElementById(results.closest('.cutter-panel').getAttribute('aria-labelledby'));
  const title = panel.dataset.title;
  const url = panel.dataset.url;
  const calculatorId = new URL(url).pathname.slice(1).replace(/-calculator$/, '');
  const note = byId('calculator-job-note');
  const form = byId(panel.dataset.formId);
  const preview = panel.querySelector('[data-result-preview]');
  const textLink = panel.querySelector('[data-result-text]');
  const emailLink = panel.querySelector('[data-result-email]');
  const copy = panel.querySelector('[data-result-copy]');
  const nativeShare = panel.querySelector('[data-result-native]');
  const status = panel.querySelector('[data-result-status]');
  let lastInput;
  let editing = false;
  const dock = document.createElement('div');
  dock.className = 'calculator-result-dock';
  const edit = document.createElement('button');
  const shareResult = document.createElement('button');
  edit.type = shareResult.type = 'button';
  edit.className = 'result-dock-primary';
  shareResult.textContent = 'Share result';
  dock.append(edit, shareResult);
  panel.closest('.cutter-panel').append(dock);

  function renderDock() {
    dock.hidden = results.hidden && !editing;
    document.body.classList.toggle('result-dock-active', !dock.hidden);
    edit.textContent = editing ? 'Recalculate' : 'Edit inputs';
    shareResult.hidden = editing;
  }

  function scrollBehavior() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  }

  form.addEventListener('input', event => {
    if (event.target.matches('input:not([type=hidden]),select')) lastInput = event.target;
  });
  edit.addEventListener('click', () => {
    if (editing) {
      form.requestSubmit();
      return;
    }
    editing = true;
    renderDock();
    const isVisible = input => input && !input.disabled && input.getClientRects().length;
    const target = isVisible(lastInput) ? lastInput
      : Array.from(form.querySelectorAll('input[type=number]')).find(isVisible);
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    }
  });
  shareResult.addEventListener('click', () => {
    panel.open = true;
    const summary = panel.querySelector('summary');
    summary.focus({ preventScroll: true });
    summary.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
  });

  function refreshShare() {
    panel.hidden = results.hidden;
    status.textContent = '';
    if (results.hidden) {
      preview.value = '';
      return;
    }
    preview.value = resultMessage(config, title, url, note.value.trim());
  }

  const device = window.UPUSANative;
  function openShareTarget(url) {
    if (!device) {
      window.location.assign(url);
      return;
    }
    device.open(url).catch(() => { status.textContent = 'Use Share or Copy results on this device.'; });
  }

  function trackShare(method) {
    if (typeof gtag === 'function') {
      gtag('event', 'calculator_share_action', {
        calculator_id: calculatorId,
        share_method: method,
      });
    }
  }

  textLink.addEventListener('click', () => {
    if (results.hidden) return;
    trackShare('text');
    openShareTarget('sms:?body=' + encodeMessage(preview.value));
  });
  emailLink.addEventListener('click', () => {
    if (results.hidden) return;
    trackShare('email');
    openShareTarget('mailto:?subject=' + encodeMessage(title + ' — Calculation')
      + '&body=' + encodeMessage(preview.value.replace(/\r?\n/g, '\r\n')));
  });
  nativeShare.hidden = !device && typeof navigator.share !== 'function';
  nativeShare.addEventListener('click', async () => {
    if (results.hidden) return;
    try {
      await (device || navigator).share({ title, text: preview.value });
      trackShare('native');
    } catch (error) {
      if (error.name !== 'AbortError') {
        status.textContent = 'Device sharing is unavailable. Use Text results, Email results, or Copy results.';
      }
    }
  });
  copy.addEventListener('click', async () => {
    if (results.hidden) return;
    try {
      if (device) await device.copy(preview.value);
      else await navigator.clipboard.writeText(preview.value);
      trackShare('copy');
      status.textContent = 'Results copied.';
    } catch {
      preview.focus();
      preview.select();
      status.textContent = 'Copy the selected results.';
    }
  });
  note.addEventListener('input', refreshShare);
  form.addEventListener('reset', () => {
    note.value = '';
    panel.open = false;
    lastInput = undefined;
    editing = false;
    renderDock();
  });
  new MutationObserver(refreshShare).observe(results.parentElement, {
    attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true,
  });
  if (resultHeading) {
    resultHeading.tabIndex = -1;
    new MutationObserver(() => {
      if (!results.hidden) editing = false;
      renderDock();
      if (results.hidden) return;
      resultHeading.focus({ preventScroll: true });
      window.requestAnimationFrame(() => {
        if (results.hidden) return;
        resultHeading.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      });
    }).observe(results, { attributes: true, attributeFilter: ['hidden'] });
  }
  renderDock();
  refreshShare();
}

