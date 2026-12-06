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
      ['Travel from first tooth contact', 'tooth-travel-result'],
      ['Travel from first pilot contact', 'pilot-travel-result', 'pilot'],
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
};

const byId = id => document.getElementById(id);
const inputText = id => byId(id).value.trim();

function resultMessage(config, title, url, note) {
  const lines = [title];
  for (const [label, id, unit] of config.inputs) {
    const value = inputText(id);
    if (value) {
      const suffix = unit === '@units' ? inputText('units') : unit;
      lines.push(`${label}: ${value}${suffix ? ' ' + suffix : ''}`);
    }
  }
  for (const [label, id, requiredInput] of config.outputs) {
    if (requiredInput && !inputText(requiredInput)) continue;
    const result = byId(id).textContent.trim();
    if (result) lines.push(`${label}: ${result}`);
  }
  const warning = byId('elevation-warning');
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

  function refreshShare() {
    panel.hidden = results.hidden;
    status.textContent = '';
    if (results.hidden) {
      preview.value = '';
      return;
    }
    preview.value = resultMessage(config, title, url, note.value.trim());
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
    window.location.assign('sms:?body=' + encodeMessage(preview.value));
  });
  emailLink.addEventListener('click', () => {
    if (results.hidden) return;
    trackShare('email');
    window.location.assign('mailto:?subject=' + encodeMessage(title + ' — Calculation')
      + '&body=' + encodeMessage(preview.value.replace(/\r?\n/g, '\r\n')));
  });
  nativeShare.hidden = typeof navigator.share !== 'function';
  nativeShare.addEventListener('click', async () => {
    if (results.hidden) return;
    try {
      await navigator.share({ title, text: preview.value });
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
      await navigator.clipboard.writeText(preview.value);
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
  });
  new MutationObserver(refreshShare).observe(results.parentElement, {
    attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true,
  });
  refreshShare();
}
