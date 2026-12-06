'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const picker = byId('cutter-pipe-picker');
  const family = byId('cutter-pipe-family');
  const size = byId('cutter-pipe-size');
  const pipeClass = byId('cutter-pipe-class');
  const classLabel = byId('cutter-pipe-class-label');
  const apply = byId('apply-catalog-pipe');
  const status = byId('cutter-picker-status');
  const applied = byId('cutter-applied-pipe');
  const unit = byId('units');
  const od = byId('pipe-od');
  const wall = byId('wall');
  const form = byId('cutter-form');
  let catalog = [];
  let currentSelection = null;

  function setOptions(select, placeholder, values, format) {
    select.replaceChildren(new Option(placeholder, ''), ...values.map(value =>
      new Option(format(value), String(value))));
    select.disabled = values.length === 0;
    select.value = '';
  }

  function sorted(values) {
    return [...new Set(values)].sort((a, b) => a - b);
  }

  function selection() {
    const product = catalog.find(entry => entry.id === family.value);
    if (!product || size.value === '' || pipeClass.value === '') return null;
    const row = product.sizes.find(entry =>
      entry.size === Number(size.value) && entry.class === Number(pipeClass.value));
    return row ? { product, row } : null;
  }

  function convert(value) {
    return unit.value === 'mm' ? value * 25.4 : value;
  }

  function showDimension(value) {
    return `${convert(value).toFixed(unit.value === 'mm' ? 2 : 3)} ${unit.value}`;
  }

  function describe({ product, row }) {
    return `${product.label}, ${row.size} in. nominal, ${product.kind} ${row.class}`;
  }

  function updateAppliedNote() {
    if (!currentSelection) {
      applied.hidden = true;
      applied.textContent = '';
      return;
    }
    const { product, row } = currentSelection;
    applied.hidden = false;
    applied.textContent = `Reference loaded for ${describe(currentSelection)}. ${product.idLabel}: ${showDimension(row.id)}. Verify OD, wall, and bore in the field. The travel estimate uses the bore calculated from the entered OD and wall.`;
  }

  function updatePreview() {
    const match = selection();
    apply.disabled = match === null;
    if (!match) {
      status.textContent = 'Choose a pipe type, nominal size, and class from the pipe marking.';
      return;
    }
    const { product, row } = match;
    status.textContent = `OD: ${showDimension(row.od)} · ${product.wallLabel}: ${showDimension(row.wall)} · ${product.idLabel}: ${showDimension(row.id)}.`;
  }

  function selectSize() {
    const product = catalog.find(entry => entry.id === family.value);
    classLabel.textContent = product?.kind ?? 'DR, SDR, or class';
    const rows = product?.sizes.filter(row => row.size === Number(size.value)) ?? [];
    setOptions(pipeClass, 'Choose marking', sorted(rows.map(row => row.class)), value =>
      `${product.kind} ${value}`);
    updatePreview();
  }

  function selectFamily() {
    const product = catalog.find(entry => entry.id === family.value);
    setOptions(size, 'Choose size', sorted(product?.sizes.map(row => row.size) ?? []),
      value => `${value} in.`);
    selectSize();
  }

  async function loadCatalog() {
    try {
      const response = await fetch('/assets/pipe-spec-standards.json');
      if (!response.ok) throw new Error('Catalog request failed.');
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error('Catalog is missing.');
      catalog = data;
      for (const product of catalog) family.add(new Option(product.label, product.id));
      family.disabled = false;
      updatePreview();
    } catch {
      status.textContent = 'The pipe catalog could not load. Enter your measured dimensions below.';
    }
  }

  picker.addEventListener('toggle', () => {
    if (!picker.open) return;
    loadCatalog();
  }, { once: true });
  family.addEventListener('change', selectFamily);
  size.addEventListener('change', selectSize);
  pipeClass.addEventListener('change', updatePreview);
  unit.addEventListener('change', () => {
    if (catalog.length > 0) updatePreview();
    updateAppliedNote();
  });
  apply.addEventListener('click', () => {
    const match = selection();
    if (!match) return;
    od.value = String(Number(convert(match.row.od).toPrecision(12)));
    wall.value = String(Number(convert(match.row.wall).toPrecision(12)));
    form.dispatchEvent(new Event('input', { bubbles: true }));
    currentSelection = match;
    updateAppliedNote();
    od.focus();
  });

  for (const input of [od, wall]) {
    input.addEventListener('input', () => {
      if (!currentSelection) return;
      currentSelection = null;
      applied.textContent = 'Pipe dimensions edited. The calculator now uses the entered OD and wall thickness.';
    });
  }

  function clearSelection() {
    currentSelection = null;
    updateAppliedNote();
  }
  form.addEventListener('reset', clearSelection);
  byId('load-example').addEventListener('click', clearSelection);
})();
