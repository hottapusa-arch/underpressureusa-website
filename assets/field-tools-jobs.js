'use strict';

(() => {
  const device = window.UPUSANative;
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
  const workItemLimit = 100;
  const defaultWorkItems = {
    cutter: 'Hot Tap',
    lineStop: 'Line Stop',
    sewer: 'Sewer',
    volume: 'Water Volume',
    elevation: 'Water Pressure',
    headLoss: 'Water Pressure',
    hydrotest: 'Hydrotest',
    fieldConversions: 'Field Conversions',
    pumpHorsepower: 'Pump Horsepower',
    openChannel: 'Open Channel Flow',
    tankVolume: 'Tank Volume',
    nonRevenueWater: 'Non-Revenue Water',
    waterLoss: 'Water Loss',
    pipeDiameter: 'Pipe Measurements',
  };
  const fields = {name: 120, town: 100, street: 160, number: 80, type: 80, notes: 2000};

  function validJob(job) {
    return job && uuid(job.id) && date(job.updated) && statuses.includes(job.status)
      && Object.entries(fields).every(([key, max]) => text(job[key], max)) && job.name.trim()
      && Array.isArray(job.pins) && job.pins.every(pin => pin && uuid(pin.id) && date(pin.at)
        && text(pin.label, 100) && coords(pin.lat, pin.lon))
      && Array.isArray(job.calculations) && job.calculations.every(entry => entry && uuid(entry.id)
        && date(entry.at) && (entry.revised === undefined || date(entry.revised)) && text(entry.source, 80) && text(entry.detail, 300) && text(entry.result, 5000)
        && (entry.workItem === undefined || text(entry.workItem, workItemLimit))
        && (entry.sewerRun === undefined || window.UPUSASewerRun.valid(entry.sewerRun)));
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
      if (device || navigator.share) {
        await (device || navigator).share({ title, text: message });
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
    if (device) {
      device.position().then(({ coords: { latitude: lat, longitude: lon } }) => {
        if (coords(lat, lon)) resolve({ lat, lon });
        else reject(Error('Invalid location'));
      }, reject);
      return;
    }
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
          ...job.pins.map(pin => pin.label),
          ...job.calculations.flatMap(entry => [entry.workItem, entry.result])]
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
      const jobSummary = (includePins = include.checked) => [
        job.name, job.status, job.number, job.type, job.street, job.town, job.notes,
        ...(includePins ? job.pins.map(pinLine) : []), ...job.calculations.map(recordText),
      ].filter(Boolean).join('\n\n');
      shareJob.onclick = () => share(job.name, jobSummary(), preview, status);
      window.UPUSAJobPhotos?.render(card, job, { make, locate, device, jobSummary });
      const calculations = make('div', '', card);
      make('h3', 'Saved calculations', calculations);
      if (!job.calculations.length) make('p', 'Open a calculator and choose Save to My Jobs after calculating.', calculations);
      const groups = new Map();
      for (const entry of [...job.calculations].reverse()) {
        const group = entry.workItem || '';
        if (!groups.has(group)) groups.set(group, []);
        groups.get(group).push(entry);
      }
      for (const [group, entries] of groups) {
        const section = make('details', '', calculations);
        section.className = 'jobs-work-item';
        make('summary', (group || 'Other calculations') + ' · ' + entries.length, section);
        for (const entry of entries) {
          const entryCard = make('details', '', section);
          make('summary', entry.result.split('\n', 1)[0] + ' · ' + stamp(entry.at), entryCard);
          make('pre', recordText(entry), entryCard);
          if (entry.sewerRun) {
            const openRun = make('a', 'Open sewer run', entryCard);
            openRun.className = 'field-tools-jobs-link';
            const params = new URLSearchParams({ job: job.id, run: entry.id });
            openRun.href = '/sewer-run-builder?' + params;
          }
          const output = make('textarea', '', entryCard);
          output.hidden = true;
          output.readOnly = true;
          output.setAttribute('aria-label', 'Calculation share text');
          make('button', 'Share calculation', entryCard).onclick = () => share(job.name, recordText(entry), output, status);
        }
      }
    }

    function pinLine(pin) {
      return pin.label + ' · ' + pin.lat.toFixed(6) + ', ' + pin.lon.toFixed(6) + ' · ' + stamp(pin.at);
    }

    function recordText(entry) {
      return stamp(entry.at) + (entry.workItem ? '\nWork item: ' + entry.workItem : '')
        + (entry.source ? '\nInput source: ' + entry.source : '')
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
    get('export').onclick = async () => {
      try {
        const jobs = read();
        const photos = await window.UPUSAJobPhotos?.exportPhotos(jobs) ?? [];
        const backup = { format: 'upusa-field-jobs', version: photos.length ? 2 : 1, jobs };
        if (photos.length) backup.photos = photos;
        const content = JSON.stringify(backup, null, 2);
        const fileName = 'UPUSA-jobs-' + now().slice(0, 10) + '.json';
        if (device) {
          await device.backup(fileName, content);
          status.textContent = 'Keep your backup somewhere you can access from your next phone.';
          return;
        }
        const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        status.textContent = 'Backup downloaded. Keep it somewhere you can access from your next phone.';
      } catch { status.textContent = 'Could not export jobs.'; }
    };
    get('import').onchange = async event => {
      const file = event.target.files[0];
      if (!file) return;
      try {

        const backup = JSON.parse(await file.text());
        if (backup.format !== 'upusa-field-jobs' || ![1, 2].includes(backup.version)
          || !Array.isArray(backup.jobs) || !backup.jobs.every(validJob)) throw Error('Invalid backup');
        const jobs = new Map(read().map(job => [job.id, job]));
        for (const restored of backup.jobs) {
          const existing = jobs.get(restored.id);
          if (!existing) {
            jobs.set(restored.id, restored);
            continue;
          }
          const merge = key => {
            const records = new Map();
            for (const item of [...restored[key], ...existing[key]]) {
              const previous = records.get(item.id);
              if (!previous || (item.revised || item.at) >= (previous.revised || previous.at)) records.set(item.id, item);
            }
            return [...records.values()].sort((a, b) => a.at.localeCompare(b.at));
          };
          jobs.set(existing.id, { ...(existing.updated >= restored.updated ? existing : restored),
            pins: merge('pins'), calculations: merge('calculations') });
        }
        if (backup.version === 2) {
          if (!window.UPUSAJobPhotos) throw Error('Photo storage unavailable');
          await window.UPUSAJobPhotos.restorePhotos(backup.photos, new Set(backup.jobs.map(job => job.id)));
          const newest = new Map(read().map(job => [job.id, job.updated]));
          if ([...newest].some(([jobId, updated]) => !jobs.has(jobId) || jobs.get(jobId).updated < updated)) {
            throw Error('Jobs changed while restoring');
          }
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
    const savePanel = calculator.closest('[data-jobs-panel]');
    const sourceId = savePanel.dataset.jobsSource;
    const picker = calculator.elements.job;
    const newJob = calculator.querySelector('[data-jobs-quick]');
    const name = calculator.elements.newJobName;
    const status = calculator.querySelector('[role=status]');
    const sharePanel = document.querySelector('[data-result-share]');
    const preview = sharePanel.querySelector('[data-result-preview]');
    const result = document.getElementById(sharePanel.dataset.resultId);
    const defaultWorkItem = defaultWorkItems[sharePanel.dataset.resultShare] || 'General';
    const workLabel = make('label', 'Work item');
    const workPicker = make('select', '', workLabel);
    const customLabel = make('label', 'Work item name');
    const customWork = make('input', '', customLabel);
    customWork.maxLength = workItemLimit;
    customWork.placeholder = 'Example: Sewer, MH-12 to MH-11';
    calculator.querySelector('button[type=submit]').before(workLabel, customLabel);

    function syncCustomWork() {
      const custom = workPicker.value === 'new';
      customLabel.hidden = !custom;
      customWork.disabled = !custom;
      customWork.required = custom;
    }

    function loadWorkItems(job, preferred = defaultWorkItem) {
      const names = (job?.calculations || []).map(entry => entry.workItem).filter(Boolean);
      const options = new Map();
      for (const workItem of [...names, defaultWorkItem]) {
        const key = workItem.toLowerCase();
        if (!options.has(key)) options.set(key, workItem);
      }
      workPicker.replaceChildren(
        ...[...options.values()].map(workItem => new Option(workItem, 'item:' + workItem)),
        new Option('Create a work item', 'new')
      );
      workPicker.value = 'item:' + (options.get(preferred.toLowerCase()) || options.get(defaultWorkItem.toLowerCase()));
      syncCustomWork();
    }

    let calculatedAt = result.hidden ? null : now();
    new MutationObserver(() => {
      calculatedAt = result.hidden ? null : now();
      savePanel.hidden = result.hidden;
      if (result.hidden) savePanel.open = false;
      status.textContent = '';
    }).observe(result.parentElement, {
      attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true,
    });

    function syncNewJobFields() {
      const creating = picker.value === 'new';
      newJob.hidden = !creating;
      newJob.disabled = !creating;
      name.required = creating;
    }

    function loadJobs(selection = picker.value, preferredWorkItem) {
      const jobs = read().sort((a, b) => b.updated.localeCompare(a.updated));
      picker.replaceChildren(new Option('Select a job', ''), new Option('Create a new job', 'new'),
        ...jobs.map(job => new Option([job.name, job.town, job.street].filter(Boolean).join(' · '), job.id)));
      if (selection === 'new' || jobs.some(job => job.id === selection)) {
        picker.value = selection;
      } else {
        picker.value = jobs.length === 1 ? jobs[0].id : jobs.length ? '' : 'new';
      }
      syncNewJobFields();
      loadWorkItems(jobs.find(job => job.id === picker.value), preferredWorkItem);
    }
    function refreshJobs() {
      try { loadJobs(); } catch { status.textContent = 'Could not read jobs on this device.'; }
    }
    window.addEventListener('pageshow', refreshJobs);
    window.addEventListener('storage', event => { if (event.key === storageKey) refreshJobs(); });
    picker.addEventListener('change', refreshJobs);
    workPicker.addEventListener('change', () => {
      syncCustomWork();
      if (!customWork.disabled) customWork.focus();
    });
    refreshJobs();
    calculator.onsubmit = event => {
      event.preventDefault();
      if (result.hidden || !calculatedAt || !preview.value) {
        status.textContent = 'Run a calculation before saving.';
        return;
      }
      if (!picker.value) {
        status.textContent = 'Choose a job or create a new one.';
        picker.focus();
        return;
      }
      const creating = picker.value === 'new';
      if (creating && !name.value.trim()) {
        status.textContent = 'Enter a name for the new job.';
        name.focus();
        return;
      }
      const enteredWorkItem = workPicker.value === 'new'
        ? customWork.value.trim().replace(/\s+/g, ' ') : workPicker.value.slice('item:'.length);
      if (!enteredWorkItem) {
        status.textContent = 'Enter a name for the work item.';
        customWork.focus();
        return;
      }
      try {
        const jobs = read();
        const job = creating ? {
          id: id(), name: name.value.trim(), town: calculator.elements.newJobTown.value.trim(),
          street: calculator.elements.newJobStreet.value.trim(), number: '', type: '', notes: '',
          status: 'In Progress', pins: [], calculations: [],
        } : jobs.find(item => item.id === picker.value);
        if (!job) {
          status.textContent = 'That job is no longer available. Choose another job.';
          refreshJobs();
          return;
        }
        const lookup = sourceId ? document.getElementById(sourceId) : null;
        const applied = lookup && !lookup.hidden ? lookup.textContent.trim() : '';
        const detail = applied.startsWith('Pipe dimensions edited.') ? '' : applied.slice(0, 300);
        const matchingWorkItem = job.calculations.find(entry =>
          entry.workItem?.toLowerCase() === enteredWorkItem.toLowerCase());
        const workItem = matchingWorkItem?.workItem ?? enteredWorkItem;
        job.calculations.push({ id: id(), at: calculatedAt, workItem,
          source: detail ? 'Pipe dimensions loaded from Pipe Spec Finder' : '', detail,
          result: preview.value });
        job.updated = now();
        if (creating) jobs.push(job);
        write(jobs);
        if (creating) {
          name.value = '';
          calculator.elements.newJobTown.value = '';
          calculator.elements.newJobStreet.value = '';
        }
        customWork.value = '';
        loadJobs(job.id, workItem);
        status.textContent = 'Calculation saved to ' + job.name + '. Work item: ' + workItem + '.';
      } catch { status.textContent = 'Could not save this calculation. Check available device storage and try again.'; }
    };
    calculator.hidden = false;
    savePanel.hidden = result.hidden;
  }
})();
