'use strict';

(() => {
  const stages = ['', 'Before', 'During', 'After'];
  let database;
  const key = /^[a-f\d-]{36}$/i;

  function open() {
    if (!database) database = new Promise((resolve, reject) => {
      const request = indexedDB.open('upusa-job-photos', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('photos', { keyPath: 'id' }).createIndex('job', 'jobId');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => { database = undefined; reject(request.error); };
    });
    return database;
  }

  async function transaction(mode, action) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('photos', mode);
      const request = action(tx.objectStore('photos'));
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error || Error('Photo storage unavailable'));
    });
  }
  const list = jobId => transaction('readonly', store => store.index('job').getAll(jobId));
  const save = photos => transaction('readwrite', store => {
    for (const photo of photos) store.put(photo);
  });

  function dataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  function canvasFor(blob) {
    const url = URL.createObjectURL(blob);
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          const context = canvas.getContext('2d', { alpha: false });
          context.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas);
        } catch (error) { reject(error); }
        finally { URL.revokeObjectURL(url); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(Error('Unsupported photo')); };
      img.src = url;
    });
  }

  const jpeg = canvas => new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Photo encoding failed')), 'image/jpeg', .8);
  });
  const validCoords = (lat, lon) => Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lon) && Math.abs(lon) <= 180;

  async function prepare(file, jobId, captured, stage, position) {
    let metadata;
    try { metadata = await window.exifr.parse(file, { tiff: true, exif: true, gps: true }); }
    catch { /* Some photo formats do not expose metadata. */ }
    const original = metadata?.DateTimeOriginal;
    const hasTime = original instanceof Date && Number.isFinite(original.getTime());
    const location = position || (validCoords(metadata?.latitude, metadata?.longitude)
      ? { lat: metadata.latitude, lon: metadata.longitude } : null);
    return {
      id: crypto.randomUUID(), jobId, stage,
      at: new Date().toISOString(),
      captured: hasTime ? original.toISOString() : captured ? new Date().toISOString() : null,
      location, blob: await jpeg(await canvasFor(file)),
    };
  }

  function stampLines(photo, job, includeGps) {
    const time = photo.captured ? new Date(photo.captured).toLocaleString() : 'Capture time unavailable';
    return [
      [job.number ? 'Job ' + job.number : job.name.slice(0, 36), photo.stage].filter(Boolean).join(' · '),
      time,
      includeGps && photo.location ? photo.location.lat.toFixed(6) + ', ' + photo.location.lon.toFixed(6) : '',
    ].filter(Boolean);
  }

  async function shareCopy(photo, job, stamped, includeGps) {
    const name = 'UPUSA-photo-' + photo.id + '.jpg';
    const canvas = await canvasFor(photo.blob);
    if (!stamped) return new File([await jpeg(canvas)], name, { type: 'image/jpeg' });
    const context = canvas.getContext('2d');
    const lines = stampLines(photo, job, includeGps);
    const size = Math.max(9, Math.min(36, Math.floor(canvas.width / 29)));
    const padding = Math.max(4, Math.round(size / 2));
    const height = Math.min(canvas.height, (size + padding) * lines.length + padding);
    context.fillStyle = 'rgba(0, 0, 0, .82)';
    context.fillRect(0, canvas.height - height, canvas.width, height);
    context.font = 'bold ' + size + 'px system-ui';
    context.textBaseline = 'top';
    context.fillStyle = '#fff';
    lines.forEach((line, i) => context.fillText(line, padding, canvas.height - height + padding + i * (size + padding),
      Math.max(1, canvas.width - padding * 2)));
    return new File([await jpeg(canvas)], name, { type: 'image/jpeg' });
  }

  function render(parent, job, { make, locate, device, jobSummary }) {
    const section = make('details', '', parent);
    section.className = 'jobs-photos';
    make('summary', '+ Add Photo / Job Photos', section);
    const stage = make('select', '', make('label', 'Label (optional)', section));
    stage.replaceChildren(...stages.map(value => new Option(value || 'No label', value)));
    const flag = make('label', '', section);
    const locateCamera = make('input', '', flag);
    locateCamera.type = 'checkbox';
    flag.append(' Save current GPS with camera photos when available');
    const inputs = make('div', '', section);
    inputs.className = 'jobs-actions';
    const status = make('p', '', section);
    status.setAttribute('role', 'status');
    const gallery = make('div', '', section);
    gallery.className = 'jobs-photo-grid';
    const shareOptions = make('div', '', section);
    const stampLabel = make('label', '', shareOptions);
    const stamped = make('input', '', stampLabel);
    stamped.type = 'checkbox';
    stamped.checked = true;
    stampLabel.append(' Add a visible stamp when sharing');
    const gpsLabel = make('label', '', shareOptions);
    const gps = make('input', '', gpsLabel);
    gps.type = 'checkbox';
    gpsLabel.append(' Include GPS in the visible stamp');
    const summaryLabel = make('label', '', shareOptions);
    const withSummary = make('input', '', summaryLabel);
    withSummary.type = 'checkbox';
    summaryLabel.append(' Include the job summary');
    const share = make('button', 'Share selected photos', shareOptions);
    share.type = 'button';
    const downloads = make('div', '', shareOptions);
    const selected = new Set();

    async function refresh() {
      gallery.replaceChildren();
      const photos = await list(job.id);
      shareOptions.hidden = photos.length === 0;
      if (!photos.length) make('p', 'No job photos yet.', gallery);
      for (const photo of photos.sort((a, b) => b.at.localeCompare(a.at))) {
        const card = make('div', '', gallery);
        const image = make('img', '', card);
        const url = URL.createObjectURL(photo.blob);
        image.onload = image.onerror = () => URL.revokeObjectURL(url);
        image.src = url;
        image.alt = photo.stage ? photo.stage + ' job photo' : 'Job photo';
        const selectionLabel = make('label', '', card);
        const check = make('input', '', selectionLabel);
        check.type = 'checkbox';
        check.checked = selected.has(photo.id);
        check.onchange = () => check.checked ? selected.add(photo.id) : selected.delete(photo.id);
        selectionLabel.append(' Select photo');
        make('p', (photo.stage ? photo.stage + ' · ' : '') +
          (photo.captured ? new Date(photo.captured).toLocaleString() : 'Capture time unavailable'), card);
        if (photo.location) make('p', 'GPS saved', card);
      }
    }

    for (const [labelText, captured] of [['Take photo', true], ['Choose photos', false]]) {
      const label = make('label', labelText, inputs);
      const input = make('input', '', label);
      input.type = 'file';
      input.accept = 'image/*';
      input.multiple = !captured;
      if (captured) input.setAttribute('capture', 'environment');
      input.onchange = async () => {
        const files = Array.from(input.files);
        const phase = stage.value;
        input.disabled = true;
        let saved = 0;
        let position;
        if (captured && locateCamera.checked && files.length) {
          try { position = await locate(); } catch { /* A photo can still be saved without GPS. */ }
        }
        for (const file of files) {
          try {
            await save([await prepare(file, job.id, captured, phase, position)]);
            saved++;
          } catch { /* Continue so a single unreadable image does not block the selection. */ }
        }
        input.value = '';
        input.disabled = false;
        status.textContent = `${saved} of ${files.length} photos saved.` +
          (saved < files.length ? ' Check the file format and available device storage.' : '') +
          (captured && locateCamera.checked && !position ? ' Current GPS was unavailable.' : '');
        await refresh().catch(() => { status.textContent += ' Could not refresh the gallery.'; });
      };
    }

    share.onclick = async () => {
      if (!selected.size) { status.textContent = 'Select at least one photo.'; return; }
      for (const link of downloads.querySelectorAll('a')) URL.revokeObjectURL(link.href);
      downloads.replaceChildren();
      share.disabled = true;
      const summary = withSummary.checked ? jobSummary(gps.checked) : '';
      const files = [];
      try {
        const photos = (await list(job.id)).filter(photo => selected.has(photo.id));
        for (const photo of photos) files.push(await shareCopy(photo, job, stamped.checked, gps.checked));
        if (device?.sharePhotos) {
          await device.sharePhotos(await Promise.all(files.map(async file => ({
            name: file.name, data: (await dataUrl(file)).split(',')[1],
          }))), summary);
        } else if (navigator.canShare?.({ files })) {
          await navigator.share({ files, title: job.name, ...(summary ? { text: summary } : {}) });
        } else {
          throw Error('File share unavailable');
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          status.textContent = files.length ? 'Download the prepared copies to share them.' : 'Could not prepare these photos.';
          if (summary && files.length) make('pre', summary, downloads);
          files.forEach((file, i) => {
            const link = make('a', 'Download photo ' + (i + 1), downloads);
            link.href = URL.createObjectURL(file);
            link.download = file.name;
          });
        }
      } finally { share.disabled = false; }
    };

    section.addEventListener('toggle', () => {
      if (section.open) refresh().catch(() => { status.textContent = 'Could not open photo storage on this device.'; });
    }, { once: true });
  }

  async function exportPhotos(jobs) {
    // Some browsers expose IndexedDB only when storage is allowed. Preserve text-only backups there.
    if (!window.indexedDB) return [];
    const photos = (await Promise.all(jobs.map(job => list(job.id)))).flat();
    return Promise.all(photos.map(async ({ blob, ...photo }) => ({ ...photo, image: await dataUrl(blob) })));
  }

  async function restorePhotos(photos, jobIds) {
    if (!Array.isArray(photos)) throw Error('Invalid photos');
    const seen = new Set();
    const restored = [];
    for (const photo of photos) {
      if (!photo || !key.test(photo.id) || seen.has(photo.id) || !jobIds.has(photo.jobId)
        || !stages.includes(photo.stage) || typeof photo.at !== 'string' || !Number.isFinite(Date.parse(photo.at))
        || (photo.captured !== null && (typeof photo.captured !== 'string' || !Number.isFinite(Date.parse(photo.captured))))
        || (photo.location !== null && !validCoords(photo.location?.lat, photo.location?.lon))
        || typeof photo.image !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo.image)) {
        throw Error('Invalid photo');
      }
      seen.add(photo.id);
      const bytes = Uint8Array.from(atob(photo.image.slice('data:image/jpeg;base64,'.length)), char => char.charCodeAt(0));
      if (bytes[0] !== 255 || bytes[1] !== 216) throw Error('Invalid photo');
      const { id, jobId, stage, at, captured, location } = photo;
      restored.push({ id, jobId, stage, at, captured, location, blob: new Blob([bytes], { type: 'image/jpeg' }) });
    }
    if (restored.length) await save(restored);
  }

  window.UPUSAJobPhotos = { render, exportPhotos, restorePhotos };
})();
