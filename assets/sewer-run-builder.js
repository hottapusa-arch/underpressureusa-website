'use strict';

(() => {
  const key = 'upusa-field-jobs-v1';
  const nonempty = (text, max) => typeof text === 'string' && text.trim().length > 0 && text.length <= max;
  const finite = value => Number.isFinite(value) && Math.abs(value) <= 1e9;
  const segmentLabel = segment => segment.from + ' → ' + segment.to;
  const format = value => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  const invertAt = (segment, offset) => segment.start + (segment.end - segment.start) * (offset / segment.length);
  function validPlan(segments) {
    return Array.isArray(segments) && segments.length > 0 && segments.every((s, i) =>
      s && nonempty(s.from, 60) && nonempty(s.to, 60) && s.from.toLowerCase() !== s.to.toLowerCase()
      && finite(s.start) && finite(s.end) && finite(s.length) && s.length > 0
      && (i === 0 || s.from.toLowerCase() === segments[i - 1].to.toLowerCase()));
  }
  function valid(run) {
    return run && nonempty(run.title, 100) && validPlan(run.segments) && Array.isArray(run.readings)
      && run.readings.every(r => r && Number.isInteger(r.segment) && run.segments[r.segment]
        && finite(r.offset) && r.offset >= 0 && r.offset <= run.segments[r.segment].length && finite(r.elevation)
        && typeof r.at === 'string' && Number.isFinite(Date.parse(r.at)));
  }
  window.UPUSASewerRun = { valid };

  if (!document.querySelector('[data-run-builder]')) return;
  const byId = id => document.getElementById(id);
  const plan = byId('run-plan');
  const fields = byId('run-segments');
  const planError = byId('run-plan-error');
  const profile = byId('run-profile-section');
  const chart = byId('run-chart');
  const reading = byId('run-reading');
  const save = byId('run-save');
  const picker = save.elements.job;
  const workPicker = save.elements.work;
  const saveStatus = byId('run-save-status');
  const readJobs = () => JSON.parse(localStorage.getItem(key) || '[]');
  const params = new URLSearchParams(location.search);
  let savedJob = params.get('job');
  let savedId = params.get('run');
  let savedRevision;
  let active;
  let points = [];
  let chartWidth = 0;
  const plotLeft = 53;
  const plotRight = 16;
  let total = 0;
  let starts = [];

  function element(tag, text, parent) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }

  const columns = [
    ['from', 'Upstream manhole'], ['to', 'Downstream manhole'],
    ['start', 'Upstream outlet invert (ft)'], ['end', 'Downstream inlet invert (ft)'],
    ['length', 'Horizontal distance (ft)'],
  ];
  function addSegment(values = {}) {
    const row = element('fieldset', '', fields);
    row.className = 'run-segment';
    element('legend', 'Segment ' + fields.children.length, row);
    const inputs = element('div', '', row);
    inputs.className = 'run-fields';
    for (const [name, label] of columns) {
      const input = element('input', '', element('label', label, inputs));
      input.name = name;
      input.required = true;
      input.value = values[name] ?? '';
      input.maxLength = 60;
      if (name === 'from' || name === 'to') continue;
      input.type = 'number';
      input.step = 'any';
      input.inputMode = name === 'length' ? 'decimal' : 'text';
    }
    const remove = element('button', 'Remove segment', row);
    remove.type = 'button';
    remove.onclick = () => {
      const index = Array.from(fields.children).indexOf(row);
      if (active?.readings.length && index < active.segments.length) {
        planError.textContent = 'Keep the saved segments when a run has field readings.';
        return;
      }
      row.remove();
      if (!fields.children.length) addSegment();
      Array.from(fields.children).forEach((field, i) => { field.firstElementChild.textContent = 'Segment ' + (i + 1); });
      markPlanChanged();
    };
    return row;
  }

  function markPlanChanged() {
    profile.hidden = true;
    save.hidden = true;
    planError.textContent = 'Select Update profile to use these measurements.';
  }

  function renderRun() {
    profile.hidden = false;
    save.hidden = false;
    const segmentSelect = reading.elements.segment;
    const selected = segmentSelect.selectedIndex;
    segmentSelect.replaceChildren(...active.segments.map((s, i) => new Option(segmentLabel(s), String(i))));
    segmentSelect.selectedIndex = Math.max(0, Math.min(selected, active.segments.length - 1));
    updateTarget();
    renderReadings();
  }

  function currentPoint() {
    const index = Number(reading.elements.segment.value);
    const segment = active.segments[index];
    const offset = reading.elements.offset.valueAsNumber;
    return segment && finite(offset) && offset >= 0 && offset <= segment.length
      ? { index, segment, offset, target: invertAt(segment, offset) } : null;
  }

  function difference(measured, target) {
    const delta = measured - target;
    if (Math.abs(delta) < 0.0005) return 'Within 0.001 ft of target';
    return format(Math.abs(delta)) + (delta > 0 ? ' ft high' : ' ft low');
  }

  function updateTarget() {
    const point = currentPoint();
    const segment = active.segments[reading.elements.segment.selectedIndex];
    reading.elements.offset.max = segment.length;
    byId('run-target').textContent = point
      ? 'Target invert ' + format(point.target) + ' ft. Plan grade ' + format((point.segment.start - point.segment.end) / point.segment.length * 100) + '%.'
      : 'Enter a distance from 0 to ' + format(segment.length) + ' ft for this segment.';
    draw();
  }

  function renderReadings() {
    const list = byId('run-readings');
    list.replaceChildren();
    if (!active.readings.length) element('li', 'No field readings yet.', list);
    for (const r of active.readings) {
      const segment = active.segments[r.segment];
      const line = element('li', '', list);
      const text = segmentLabel(segment) + ' · ' + format(r.offset) + ' ft from start · ';
      element('span', text + format(r.elevation) + ' ft measured · '
        + difference(r.elevation, invertAt(segment, r.offset)) + ' · ' + new Date(r.at).toLocaleString(), line);
    }
  }

  function draw() {
    if (profile.hidden) return;
    chartWidth = chart.clientWidth;
    if (!chartWidth) return;
    const height = chart.clientHeight;
    const scale = window.devicePixelRatio || 1;
    chart.width = Math.round(chartWidth * scale);
    chart.height = Math.round(height * scale);
    const ctx = chart.getContext('2d');
    ctx.scale(scale, scale);
    let low = Infinity;
    let high = -Infinity;
    total = 0;
    starts = active.segments.map(segment => {
      low = Math.min(low, segment.start, segment.end);
      high = Math.max(high, segment.start, segment.end);
      const start = total;
      total += segment.length;
      return start;
    });
    for (const r of active.readings) {
      low = Math.min(low, r.elevation);
      high = Math.max(high, r.elevation);
    }
    const pad = Math.max(0.1, (high - low) * 0.1);
    const top = 14;
    const bottom = height - 30;
    const x = distance => plotLeft + distance / total * (chartWidth - plotLeft - plotRight);
    const y = elevation => bottom - (elevation - low + pad) / (high - low + 2 * pad) * (bottom - top);
    function line(x1, y1, x2, y2, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    ctx.font = '11px system-ui';
    ctx.fillStyle = '#bccad8';
    for (let i = 0; i <= 4; i++) {
      const level = low - pad + (high - low + 2 * pad) * i / 4;
      const vertical = y(level);
      line(plotLeft, vertical, x(total), vertical, '#25394b', 1);
      ctx.fillText(level.toFixed(2), 3, vertical + 3, plotLeft - 8);
    }
    ctx.fillText('0 ft', plotLeft, height - 10);
    ctx.textAlign = 'right';
    ctx.fillText(format(total) + ' ft', x(total), height - 10);

    active.segments.forEach((s, i) => {
      line(x(starts[i]), y(s.start), x(starts[i] + s.length), y(s.end), '#72c6ff', 3);
      if (i > 0) line(x(starts[i]), y(active.segments[i - 1].end), x(starts[i]), y(s.start), '#7a92a9', 1);
    });
    const point = currentPoint();
    if (point) {
      const at = x(starts[point.index] + point.offset);
      line(at, top, at, bottom, '#c1d3e5', 1);
    }
    points = active.readings.map(r => {
      const location = { x: x(starts[r.segment] + r.offset), y: y(r.elevation), reading: r };
      ctx.fillStyle = '#ffd167';
      ctx.beginPath();
      ctx.arc(location.x, location.y, 5, 0, Math.PI * 2);
      ctx.fill();
      return location;
    });
  }

  const groupKey = work => 'item:' + work;
  function toggleName(name, show) {
    const input = save.elements[name];
    input.parentElement.hidden = !show;
    input.disabled = !show;
    input.required = show;
  }

  function selectWork(jobs, preferred = 'Sewer') {
    const job = jobs.find(item => item.id === picker.value);
    const works = new Map();
    for (const work of [...(job?.calculations || []).map(entry => entry.workItem), 'Sewer']) {
      if (work && !works.has(work.toLowerCase())) works.set(work.toLowerCase(), work);
    }
    workPicker.replaceChildren(...Array.from(works.values(), work => new Option(work, groupKey(work))),
      new Option('Create a work item', 'new'));
    workPicker.value = groupKey(works.get(preferred.toLowerCase()) || works.get('sewer'));
    toggleName('jobName', picker.value === 'new');
    toggleName('workName', false);
  }

  function selectJob(jobs, preferred, work) {
    picker.replaceChildren(...jobs.map(job => new Option([job.name, job.town, job.street].filter(Boolean).join(' · '), job.id)),
      new Option('Create a new job', 'new'));
    if (jobs.length > 1 && !preferred) picker.prepend(new Option('Choose a job', ''));
    if (preferred && jobs.some(job => job.id === preferred)) picker.value = preferred;
    else picker.selectedIndex = 0;
    selectWork(jobs, work);
  }

  plan.addEventListener('input', markPlanChanged);
  byId('run-add-segment').onclick = () => {
    const from = fields.lastElementChild.querySelector('[name=to]').value;
    addSegment({ from }).querySelector('[name=to]').focus();
    markPlanChanged();
  };
  plan.onsubmit = event => {
    event.preventDefault();
    const title = plan.elements.title.value.trim();
    const segments = Array.from(fields.children, row => Object.fromEntries(columns.map(([name]) => {
      const input = row.querySelector('[name=' + name + ']');
      return [name, input.type === 'number' ? input.valueAsNumber : input.value.trim()];
    })));
    const readings = active?.readings || [];
    const next = { title, segments, readings };
    if (!validPlan(segments)) {
      planError.textContent = 'Use different manholes for each segment, positive lengths, and matching manholes where segments meet.';
      return;
    }
    if (!valid(next) || readings.some(({ segment: i }) =>
      active.segments[i].from !== segments[i].from || active.segments[i].to !== segments[i].to)) {
      planError.textContent = 'Keep the manhole IDs and distances that your field readings reference, and enter a run name.';
      return;
    }
    active = next;
    planError.textContent = '';
    renderRun();
    byId('run-profile-title').focus();
  };

  reading.elements.segment.onchange = () => {
    reading.elements.offset.value = '0';
    reading.elements.elevation.value = '';
    updateTarget();
  };
  reading.elements.offset.oninput = () => {
    byId('run-reading-status').textContent = '';
    updateTarget();
  };
  chart.onclick = event => {
    const rect = chart.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x < plotLeft || x > chartWidth - plotRight) return;
    const point = points.slice().reverse().find(p => Math.hypot(p.x - x, p.y - y) <= 14);
    const distance = (x - plotLeft) / (chartWidth - plotLeft - plotRight) * total;
    const index = point ? point.reading.segment : starts.findLastIndex(start => start <= distance);
    reading.elements.segment.selectedIndex = index;
    const offset = point ? point.reading.offset : Math.min(active.segments[index].length, Number((distance - starts[index]).toFixed(2)));
    reading.elements.offset.value = String(offset);
    reading.elements.elevation.value = '';
    byId('run-reading-status').textContent = point
      ? 'Recorded invert ' + format(point.reading.elevation) + ' ft. '
        + difference(point.reading.elevation, invertAt(active.segments[index], offset)) + '.' : '';
    updateTarget();
  };
  window.addEventListener('resize', draw);
  reading.onsubmit = event => {
    event.preventDefault();
    const point = currentPoint();
    const elevation = reading.elements.elevation.valueAsNumber;
    if (!point || !finite(elevation)) return;
    active.readings.push({ segment: point.index, offset: point.offset, elevation, at: new Date().toISOString() });
    reading.elements.elevation.value = '';
    byId('run-reading-status').textContent = 'Reading added. Save sewer run to keep it.';
    draw();
    renderReadings();
  };
  picker.onchange = () => selectWork(readJobs());
  workPicker.onchange = () => toggleName('workName', workPicker.value === 'new');
  save.onsubmit = event => {
    event.preventDefault();
    if (!valid(active)) return;
    try {
      const jobs = readJobs();
      const date = new Date().toISOString();
      const newJob = picker.value === 'new';
      const job = newJob ? {
        id: crypto.randomUUID(), name: save.elements.jobName.value.trim(), town: '', street: '',
        number: '', type: '', notes: '', status: 'In Progress', pins: [], calculations: [],
      } : jobs.find(item => item.id === picker.value);
      if (!job || !job.name) throw Error('Choose an existing job or enter a name for a new one.');
      const work = workPicker.value === 'new' ? save.elements.workName.value.trim().replace(/\s+/g, ' ') : workPicker.value.slice(5);
      if (!work) throw Error('Choose or enter a work item name.');
      const workItem = job.calculations.find(item => item.workItem?.toLowerCase() === work.toLowerCase())?.workItem || work;
      const current = savedId ? job.calculations.find(item => item.id === savedId) : null;
      if (savedId && (!current || (current.revised || current.at) !== savedRevision)) {
        throw Error('This saved run has changed. Reopen it from My Jobs before saving again.');
      }
      const record = {
        id: current?.id || crypto.randomUUID(), at: current?.at || date, revised: date, workItem,
        detail: '', source: '', sewerRun: active,
        result: active.title + '\nSewer run profile · ' + active.segments.length + ' segments · ' + active.readings.length + ' field readings'
          + '\n' + segmentLabel({ from: active.segments[0].from, to: active.segments.at(-1).to }),
      };
      if (current) job.calculations[job.calculations.indexOf(current)] = record;
      else job.calculations.push(record);
      if (newJob) jobs.push(job);
      job.updated = date;
      localStorage.setItem(key, JSON.stringify(jobs));
      savedJob = job.id;
      savedId = record.id;
      savedRevision = record.revised;
      history.replaceState(null, '', '?' + new URLSearchParams({ job: savedJob, run: savedId }));
      selectJob(jobs, savedJob, workItem);
      picker.disabled = true;
      saveStatus.textContent = 'Sewer run saved to ' + job.name + ' · ' + workItem + '.';
    } catch (error) {
      saveStatus.textContent = error.message || 'Unable to save this run.';
    }
  };

  try {
    const jobs = readJobs();
    const record = savedId && jobs.find(j => j.id === savedJob)?.calculations.find(c => c.id === savedId);
    if (valid(record?.sewerRun)) {
      active = record.sewerRun;
      savedRevision = record.revised || record.at;
      plan.elements.title.value = active.title;
      active.segments.forEach(addSegment);
      selectJob(jobs, savedJob, record.workItem);
      picker.disabled = true;
      renderRun();
    } else {
      if (savedId) byId('run-load-status').textContent = 'This sewer run is unavailable on this device. You can start a new run below.';
      savedId = null;
      addSegment();
      selectJob(jobs);
    }
  } catch {
    byId('run-load-status').textContent = 'Could not load jobs on this device.';
    if (!fields.children.length) addSegment();
  }
})();
