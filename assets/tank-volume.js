'use strict';

(() => {
  const field = name => document.getElementById('tank-' + name);
  const form = field('form');
  const result = field('results');
  const shape = field('shape');
  const number = name => field(name).valueAsNumber;
  const format = new Intl.NumberFormat('en-US', {maximumFractionDigits: 2});

  function refresh() {
    const refill = field('mode').value === 'refill';
    field('test').hidden = !refill;
    field('help').hidden = refill;
    for (const key of ['set','base','refill']) field(key).disabled = !refill;
    field('inflow').disabled = refill;
    field('inflow').parentElement.hidden = refill;
    field('refill').parentElement.hidden = !refill;
    const round = shape.value === 'round';
    const metric = field('unit').value === 'm';
    for (const name of ['diameter', 'length', 'width']) {
      const visible = (name === 'diameter') === round;
      field(name).parentElement.hidden = !visible;
      field(name).disabled = !visible;
    }
    for (const unit of form.querySelectorAll('[data-tank-unit]')) {
      unit.textContent = metric ? '(m)' : '(ft)';
    }
    field('diagram-width').textContent = round ? 'Inside diameter' : 'Inside width';
    const height = number('height');
    const depth = number('start');
    const fraction = height > 0 && depth >= 0 && depth <= height ? depth / height : 0.55;
    field('diagram').style.setProperty('--fill', fraction * 100 + '%');
    field('diagram-level').textContent = height > 0 && depth >= 0 && depth <= height
      ? 'Starting water level' : 'Example water level';
    result.hidden = true;
    field('prompt').hidden = false;
    field('error').textContent = '';
  }

  function show(name, value, unit) {
    field(name + '-result').textContent = format.format(value) + ' ' + unit;
  }

  form.addEventListener('input', refresh);
  form.addEventListener('reset', () => queueMicrotask(refresh));
  form.addEventListener('submit', event => {
    event.preventDefault();
    refresh();
    if (!form.reportValidity()) return;
    const height = number('height');
    const start = number('start');
    const hasEnd = field('end').value !== '';
    const end = hasEnd ? number('end') : start;
    const round = shape.value === 'round';
    const dimensions = round ? [number('diameter')] : [number('length'), number('width')];
    if ([height, ...dimensions].some(value => value <= 0)) {
      field('error').textContent = 'Enter tank dimensions greater than zero.';
      return;
    }
    if (start > height || end > height) {
      field('error').textContent = 'Water depth cannot be greater than the inside tank height.';
      return;
    }

    const area = round ? Math.PI * (dimensions[0] / 2) ** 2 : dimensions[0] * dimensions[1];
    const metric = field('unit').value === 'm';
    const factor = metric ? 1 : 1728 / 231;
    const unit = metric ? 'm³' : 'US gal';
    const capacity = area * height * factor;
    const startingVolume = area * start * factor;
    const endingVolume = area * end * factor;
    const change = area * Math.abs(end - start) * factor;
    if (capacity <= 0 || ![capacity, startingVolume, endingVolume, change].every(Number.isFinite)) {
      field('error').textContent = 'These dimensions are outside the calculator’s range.';
      return;
    }

    const timed = field('minutes').value !== '';
    const refill = field('mode').value === 'refill';
    const hasInflow = refill || field('inflow').value !== '';
    if (refill && (!(number('refill') > 0) || (field('base').value && !(number('base') > 0)))) {
      field('error').textContent = 'Enter positive refill minutes and a positive previous discharge if comparing.';
      return;
    }
    const minutes = number('minutes');
    if ((timed || hasInflow) && (!timed || !hasEnd || start <= end || !(minutes > 0))) {
      field('error').textContent = 'For a pump drawdown test, enter a lower ending depth and elapsed minutes greater than zero.';
      return;
    }
    for (const key of ['rate','pump','rise','delta']) {
      field(key+'-result').parentElement.hidden = true;
      field(key+'-result').textContent = '';
    }
    if (timed) {
      const gpm = change * (metric ? 264.172052 : 1) / minutes;
      const inflow = refill ? change * (metric ? 264.172052 : 1) / number('refill') : number('inflow');
      const pump = hasInflow ? gpm + inflow : null;
      if (!Number.isFinite(gpm) || (hasInflow && (!Number.isFinite(pump) || inflow < 0))) {
        field('error').textContent = 'Check elapsed time and inflow.'; return;
      }
      show('rate', gpm, 'GPM');
      field('rate-result').parentElement.hidden = false;
      if (hasInflow) {
        if (refill) {
          show('rise', inflow, 'GPM');
          field('rise-result').parentElement.hidden = false;
          if (field('base').value) {
            const delta = (pump/number('base') - 1)*100;
            if (!Number.isFinite(delta)) {
              field('error').textContent = 'Check previous discharge.';
              return;
            }
            show('delta',delta,'%');
            field('delta-result').parentElement.hidden = false;
          }
        }
        show('pump', pump, 'GPM');
        field('pump-result').parentElement.hidden = false;
      }
    }
    show('start', startingVolume, unit);
    show('capacity', capacity, unit);
    field('end-result').parentElement.hidden = !hasEnd;
    field('change-result').parentElement.hidden = !hasEnd;
    field('end-result').textContent = '';
    field('change-result').textContent = '';
    if (hasEnd) {
      show('end', endingVolume, unit);
      field('diagram').style.setProperty('--fill', end/height*100+'%');
      field('diagram-level').textContent = 'Ending water level';
      show('change', change, unit);
      field('change-result').textContent += end < start ? ' drawn down' : end > start ? ' added' : ' change';
    }
    result.querySelector('[data-primary-result]')?.removeAttribute('data-primary-result');
    const primary = timed ? (hasInflow ? 'pump' : 'rate') : 'start';
    field(primary+'-result').parentElement.setAttribute('data-primary-result','');
    field('prompt').hidden = true;
    result.hidden = false;
    if (typeof gtag === 'function') gtag('event', 'calculator_calculated', {calculator_id: 'tank-volume'});
  });

  field('example').addEventListener('click', () => {
    form.reset();
    queueMicrotask(() => {
    for (const [name, value] of Object.entries({shape:'rect', unit:'ft', length:10, width:8, height:6, start:5, end:3, minutes:5, inflow:0})) {
      field(name).value = value;
    }
    refresh();
    form.requestSubmit();
    });
  });
  refresh();
})();

