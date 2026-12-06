'use strict';

(() => {
  const storageKey = 'upusa-field-jobs-v1';
  const statuses = ['Planned', 'In Progress', 'Complete'];
  const id = () => crypto.randomUUID();
  const now = () => new Date().toISOString();
  const read = () => JSON.parse(localStorage.getItem(storageKey) || '[]');
  const write = jobs => localStorage.setItem(storageKey, JSON.stringify(jobs));
  const stamp = value => new Date(value).toLocaleString();
  const text = (value, length) => typeof value === 'string' && value.length <= length;
  const date = value => text(value, 40) && Number.isFinite(Date.parse(value));
  const uuid = value => typeof value === 'string' && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
  const coords = (lat, lon) => Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lon) && Math.abs(lon) <= 180;
  const fields = {name: 120, town: 100, street: 160, number: 80, type: 80, notes: 2000};

  function validJob(job) {
    return job && uuid(job.id) && date(job.updated) && statuses.includes(job.status)
      && Object.entries(fields).every(([key, max]) => text(job[key], max)) && job.name.trim()
      && Array.isArray(job.pins) && job.pins.every(pin => pin && uuid(pin.id) && date(pin.at)
        && text(pin.label, 100) && coords(pin.lat, pin.lon))
      && Array.isArray(job.calculations) && job.calculations.every(entry => entry && uuid(entry.id)
        && date(entry.at) && text(entry.source, 80) && text(entry.detail, 300) && text(entry.result, 5000));
  }

  function appendJobRecord(jobId, collection, record) {
    const jobs = read();
    const job = jobs.find(item => item.id === jobId);
    if (!job) throw Error('Job unavailable');
    job[collection].push(record);
    job.updated = now();
    write(jobs);
  }

  function make(tag, value, parent) {
    const node = document.createElement(tag);
    if (value) node.textContent = value;
    parent?.append(node);
    return node;
  }

  async function share(title, message, output, status) {
    output.value = message;
    output.hidden = false;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: message });
        return;
      }
      await navigator.clipboard.writeText(message);
      status.textContent = 'Copied.';
    } catch (error) {
      if (error.name !== 'AbortError') {
        output.focus();
        output.select();
        status.textContent = 'Copy the selected text to share it.';
      }
    }
  }

  const locate = () => new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(Error('Location unavailable'));
    navigator.geolocation.getCurrentPosition(position => {
      const { latitude: lat, longitude: lon } = position.coords;
      if (coords(lat, lon)) resolve({ lat, lon });
      else reject(Error('Invalid location'));
    }, reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });

  function distance(a, b) {
    const rad = Math.PI / 180;
    const h = Math.sin((b.lat-a.lat)*rad/2)**2 + Math.cos(a.lat*rad)
      * Math.cos(b.lat*rad) * Math.sin((b.lon-a.lon)*rad/2)**2;
    return 3959 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  const hub = document.querySelector('[data-jobs-hub]');
  if (hub) {
    const get = name => hub.querySelector('[data-jobs-' + name + ']');
    const editor = get('editor');
    const status = get('status');
    const search = get('search');
    const list = get('list');
    let editing = '';
    let location = null;

    function render() {
      const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const jobs = read().flatMap(job => {
        const haystack = [...Object.keys(fields).map(key => job[key]), job.status,
          ...job.pins.map(pin => pin.label), ...job.calculations.map(entry => entry.result)]
          .join(' ').toLowerCase();
        if (!words.every(word => haystack.includes(word))) return [];
        if (location && !job.pins.length) return [];
        const miles = location ? Math.min(...job.pins.map(pin => distance(location, pin))) : null;
        return [{ job, miles }];
      });
      jobs.sort((a, b) => (location ? a.miles - b.miles : 0) || b.job.updated.localeCompare(a.job.updated));
      const cards = document.createDocumentFragment();
      if (!jobs.length) make('p', location ? 'No matching jobs with a GPS pin.' : 'No matching jobs.', cards);
      for (const { job, miles } of jobs) {
        const card = make('details', '', cards);
        card.className = 'jobs-card';
        make('summary', [job.name, job.town, job.street, job.status,
          miles === null ? '' : miles.toFixed(1) + ' mi'].filter(Boolean).join(' · '), card);
        card.addEventListener('toggle', () => {
          if (!card.open || card.children.length > 1) return;
          renderDetails(card, job);
        });
      }
      list.replaceChildren(cards);
    }

    function openEditor(job) {
      editor.reset();
      editing = job?.id || '';
      if (job) {
        for (const key of [...Object.keys(fields), 'status']) editor.elements[key].value = job[key];
      }
      editor.hidden = false;
      editor.elements.name.focus();
    }

    function renderDetails(card, job) {
      if (job.number || job.type) make('p', [job.number, job.type].filter(Boolean).join(' · '), card);
      if (job.notes) make('p', job.notes, card);
      const actions = make('div', '', card);
      actions.className = 'jobs-actions';
      const edit = make('button', 'Edit job', actions);
      edit.onclick = () => openEditor(job);
      const label = make('input', '', actions);
      label.placeholder = 'Pin label (optional)';
      label.maxLength = 100;
      label.setAttribute('aria-label', 'GPS pin label');
      const add = make('button', 'Stamp current location', actions);
      add.onclick = async () => {
        add.disabled = true;
        try {
          const position = await locate();
          appendJobRecord(job.id, 'pins', { ...position, label: label.value.trim() || 'Job location', id: id(), at: now() });
          render();
          status.textContent = 'GPS pin saved.';
        } catch {
          status.textContent = 'Could not save the pin. Check location permission and device storage.';
        } finally { add.disabled = false; }
      };
      if (job.pins.length) {
        const pins = make('ul', '', card);
        for (const pin of job.pins) make('li', pinLine(pin), pins);
      }
      const locationLabel = make('label', '', card);
      const include = make('input', '', locationLabel);
      include.type = 'checkbox';
      locationLabel.append(' Include GPS pins in job summary');
      locationLabel.hidden = !job.pins.length;
      const shareJob = make('button', 'Share job summary', card);
      const preview = make('textarea', '', card);
      preview.readOnly = true;
      preview.hidden = true;
      preview.setAttribute('aria-label', 'Job summary');
      shareJob.onclick = () => share(job.name, [
        job.name, job.status, job.number, job.type, job.street, job.town, job.notes,
        ...(include.checked ? job.pins.map(pinLine) : []), ...job.calculations.map(recordText),
      ].filter(Boolean).join('\n\n'), preview, status);
      const calculations = make('div', '', card);
      make('h3', 'Saved calculations', calculations);
      if (!job.calculations.length) make('p', 'Open a calculator and choose Save to My Jobs after calculating.', calculations);
      for (const entry of [...job.calculations].reverse()) {
        const entryCard = make('details', '', calculations);
        make('summary', entry.result.split('\n', 1)[0] + ' · ' + stamp(entry.at), entryCard);
        make('pre', recordText(entry), entryCard);
        const output = make('textarea', '', entryCard);
        output.hidden = true;
        output.readOnly = true;
        output.setAttribute('aria-label', 'Calculation share text');
        make('button', 'Share calculation', entryCard).onclick = () => share(job.name, recordText(entry), output, status);
      }
    }

    function pinLine(pin) {
      return pin.label + ' · ' + pin.lat.toFixed(6) + ', ' + pin.lon.toFixed(6) + ' · ' + stamp(pin.at);
    }

    function recordText(entry) {
      return stamp(entry.at) + '\nInput source: ' + entry.source
        + (entry.detail ? '\nSource detail: ' + entry.detail : '') + '\n\n' + entry.result;
    }

    function safelyRender() {
      try { render(); } catch { status.textContent = 'Could not read jobs on this device.'; }
    }

    get('new').onclick = () => openEditor();
    get('cancel').onclick = () => { editor.hidden = true; };
    editor.onsubmit = event => {
      event.preventDefault();
      const values = Object.fromEntries(Object.keys(fields).map(key => [key, editor.elements[key].value.trim()]));
      if (!values.name) {
        editor.elements.name.focus();
        status.textContent = 'Enter a job name.';
        return;
      }
      try {
        const jobs = read();
        const existing = editing && jobs.find(job => job.id === editing);
        if (editing && !existing) throw Error('Job unavailable');
        const job = existing || { id: id(), pins: [], calculations: [] };
        Object.assign(job, values, { status: editor.elements.status.value, updated: now() });
        if (!existing) jobs.push(job);
        write(jobs);
        editor.hidden = true;
        search.value = '';
        location = null;
        get('nearby').setAttribute('aria-pressed', 'false');
        render();
        status.textContent = 'Job saved.';
      } catch { status.textContent = 'Could not save this job. Check available device storage.'; }
    };

    get('nearby').onclick = async () => {
      const button = get('nearby');
      button.disabled = true;
      try {
        location = location ? null : await locate();
        button.setAttribute('aria-pressed', String(Boolean(location)));
        render();
        status.textContent = location ? 'Showing pinned jobs nearest to you.' : 'Showing all matching jobs.';
      } catch { status.textContent = 'Could not get your location. Check location permission.'; }
      finally { button.disabled = false; }
    };
    search.oninput = safelyRender;
    get('export').onclick = () => {
      try {
        const backup = { format: 'upusa-field-jobs', version: 1, jobs: read() };
        const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'UPUSA-jobs-' + now().slice(0, 10) + '.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        status.textContent = 'Backup downloaded. Keep it somewhere you can access from your next phone.';
      } catch { status.textContent = 'Could not export jobs.'; }
    };
    get('import').onchange = async event => {
      const file = event.target.files[0];
      if (!file) return;
      try {
        if (file.size > 5_000_000) throw Error('File too large');
        const backup = JSON.parse(await file.text());
        if (backup.format !== 'upusa-field-jobs' || backup.version !== 1
          || !Array.isArray(backup.jobs) || !backup.jobs.every(validJob)) throw Error('Invalid backup');
        const jobs = new Map(read().map(job => [job.id, job]));
        for (const restored of backup.jobs) {
          const existing = jobs.get(restored.id);
          if (!existing) {
            jobs.set(restored.id, restored);
            continue;
          }
          const merge = key => [...new Map([...restored[key], ...existing[key]].map(item => [item.id, item])).values()]
            .sort((a, b) => a.at.localeCompare(b.at));
          jobs.set(existing.id, { ...(existing.updated >= restored.updated ? existing : restored),
            pins: merge('pins'), calculations: merge('calculations') });
        }
        write([...jobs.values()]);
        render();
        status.textContent = 'Backup merged with jobs on this device.';
      } catch { status.textContent = 'Could not restore. Choose a valid UPUSA jobs backup and check available storage.'; }
      finally { event.target.value = ''; }
    };
    window.addEventListener('storage', event => { if (event.key === storageKey) safelyRender(); });
    window.addEventListener('pageshow', safelyRender);
    safelyRender();
  }

  const calculator = document.querySelector('[data-jobs-save]');
  if (calculator) {
    const picker = calculator.querySelector('select[name=job]');
    const status = calculator.querySelector('[role=status]');
    const button = calculator.querySelector('button');
    const sharePanel = document.querySelector('[data-result-share]');
    const preview = sharePanel.querySelector('[data-result-preview]');
    const result = document.getElementById(sharePanel.dataset.resultId);
    let calculatedAt = result.hidden ? null : now();
    new MutationObserver(() => {
      calculatedAt = result.hidden ? null : now();
      status.textContent = '';
    }).observe(result.parentElement, {
      attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true,
    });

    function loadJobs() {
      try {
        const selection = picker.value;
        picker.replaceChildren(new Option('Select a job', ''),
          ...read().sort((a, b) => b.updated.localeCompare(a.updated))
            .map(job => new Option([job.name, job.town, job.street].filter(Boolean).join(' · '), job.id)));
        picker.value = selection;
        button.disabled = picker.options.length < 2;
      } catch { status.textContent = 'Could not read jobs on this device.'; }
    }
    window.addEventListener('pageshow', loadJobs);
    window.addEventListener('storage', event => { if (event.key === storageKey) loadJobs(); });
    loadJobs();
    calculator.onsubmit = event => {
      event.preventDefault();
      if (result.hidden || !calculatedAt || !picker.value || !preview.value) return;
      try {
        appendJobRecord(picker.value, 'calculations', { id: id(), at: calculatedAt,
          source: calculator.elements.source.value, detail: calculator.elements.detail.value.trim(),
          result: preview.value });
        status.textContent = 'Calculation saved to My Jobs.';
      } catch { status.textContent = 'Could not save this calculation. Check the job and device storage.'; }
    };
    calculator.hidden = false;
  }
})();
