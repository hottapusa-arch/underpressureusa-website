'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const form = byId('sewer-form');
  const mode = byId('sewer-mode');
  const upstream = byId('sewer-upstream');
  const downstream = byId('sewer-downstream');
  const run = byId('sewer-run');
  const grade = byId('sewer-grade');
  const checkDistance = byId('sewer-check-distance');
  const fieldInvert = byId('sewer-field-invert');
  const error = byId('sewer-error');
  const prompt = byId('sewer-prompt');
  const results = byId('sewer-results');

  function clearResults() {
    error.textContent = '';
    prompt.hidden = false;
    results.hidden = true;
  }

  const isGradeCheck = () => mode.selectedIndex === 3;

  function showInput(input, visible, required = true) {
    input.parentElement.hidden = !visible;
    input.disabled = !visible;
    input.required = visible && required;
  }

  function updateMode() {
    const checking = isGradeCheck();
    showInput(upstream, mode.selectedIndex !== 2);
    showInput(downstream, mode.selectedIndex === 0 || mode.selectedIndex === 2);
    showInput(grade, mode.selectedIndex !== 0);
    showInput(run, !checking);
    showInput(checkDistance, checking);
    showInput(fieldInvert, checking, false);
    byId('sewer-grade-label').textContent = checking ? 'Plan grade (%)' : 'Grade (%)';
    byId('sewer-measurement-help').hidden = checking;
    byId('sewer-check-help').hidden = !checking;
    clearResults();
  }

  function format(value, minDigits = 0) {
    const magnitude = Math.abs(value);
    if ((magnitude > 0 && magnitude < 0.0001) || magnitude >= 1e12) {
      return value.toExponential(3);
    }
    return value.toLocaleString('en-US', {
      minimumFractionDigits: minDigits,
      maximumFractionDigits: 4,
    });
  }

  function showOptionalResult(id, text) {
    const output = byId(id);
    output.textContent = text;
    output.parentElement.hidden = !text;
  }

  function calculate(event) {
    event?.preventDefault();
    clearResults();
    if (!form.reportValidity()) return;

    const checking = isGradeCheck();
    const distanceInput = checking ? checkDistance : run;
    const distance = distanceInput.valueAsNumber;
    if (!Number.isFinite(distance) || distance < 0 || (!checking && distance === 0)) {
      error.textContent = checking ? 'Enter a distance of zero or greater.'
        : 'Enter a horizontal run greater than zero.';
      distanceInput.focus();
      return;
    }

    let start = upstream.valueAsNumber;
    let end = downstream.valueAsNumber;
    let percent = grade.valueAsNumber;
    let drop;
    if (mode.selectedIndex === 0) {
      drop = start - end;
      percent = (drop / distance) * 100;
    } else {
      drop = (percent / 100) * distance;
      if (mode.selectedIndex === 2) start = end + drop;
      else end = start - drop;
    }

    const measured = checking && fieldInvert.value !== '' ? fieldInvert.valueAsNumber : null;
    const deviation = measured === null ? 0 : measured - end;
    const fallPerFoot = percent * 0.12;
    if (![start, end, percent, drop, fallPerFoot, deviation].every(Number.isFinite)) {
      error.textContent = 'These inputs produce a result outside the calculator’s range.';
      return;
    }

    byId('sewer-grade-result').textContent = format(percent, 2) + '%';
    byId('sewer-upstream-result').textContent = format(start, 2) + ' ft';
    const endElevation = format(end, 2) + ' ft';
    showOptionalResult('sewer-downstream-result', checking ? '' : endElevation);
    showOptionalResult('sewer-target-result', checking ? endElevation : '');
    // Suppress round-off noise when the plan and field elevations agree.
    const sameElevation = Math.abs(deviation) <= Number.EPSILON * Math.max(1, Math.abs(end)) * 2;
    showOptionalResult('sewer-deviation-result', measured === null ? ''
      : sameElevation ? '0.00 ft from target'
      : format(Math.abs(deviation), 2) + (deviation > 0 ? ' ft high' : ' ft low'));
    byId('sewer-direction').textContent = percent > 0 ? 'Falls toward downstream'
      : percent < 0 ? 'Rises toward downstream' : 'Level';
    byId('sewer-drop').textContent = drop === 0 ? '0.00 ft'
      : format(Math.abs(drop), 2) + (drop > 0 ? ' ft drop' : ' ft rise');
    byId('sewer-fall').textContent = format(fallPerFoot, 2) + ' in./ft';
    const answerId = ['sewer-grade-result', 'sewer-downstream-result',
      'sewer-upstream-result', 'sewer-target-result'][mode.selectedIndex];
    const answer = byId(answerId).parentElement;
    results.querySelector('[data-primary-result]')?.removeAttribute('data-primary-result');
    answer.setAttribute('data-primary-result', '');
    if (results.firstElementChild !== answer) results.prepend(answer);
    prompt.hidden = true;
    results.hidden = false;
    if (typeof gtag === 'function') {
      gtag('event', event ? 'calculator_calculated' : 'calculator_example_loaded', {
        calculator_id: 'sewer-slope-and-invert',
      });
    }
  }

  form.addEventListener('submit', calculate);
  form.addEventListener('input', clearResults);
  form.addEventListener('reset', () => {
    byId('calculator-job-note').value = '';
    clearResults();
    setTimeout(updateMode, 0);
  });
  mode.addEventListener('change', updateMode);
  byId('sewer-example').addEventListener('click', () => {
    upstream.value = '100';
    downstream.value = '98.5';
    run.value = '150';
    grade.value = isGradeCheck() ? '0.5' : '1';
    if (isGradeCheck()) {
      checkDistance.value = '60';
      fieldInvert.value = '99.76';
    }
    calculate();
  });
  updateMode();
})();
