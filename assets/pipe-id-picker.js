'use strict';

for (const picker of document.querySelectorAll('[data-pipe-id-picker]')) {
  const prefix = picker.dataset.pipeIdPicker;
  const field = suffix => document.getElementById(prefix + '-' + suffix);
  const insideDiameter = field('id');
  const summary = field('applied');
  const family = field('family');
  const size = field('size');
  const pipeClass = field('class');
  const classLabel = field('class-label');
  const button = document.getElementById('apply-' + prefix + '-id');
  const status = field('lookup-status');
  let catalog = [];
  let previousRow;
  const liningLabel = document.createElement('label');
  liningLabel.textContent = 'Pipe lining';
  const lining = document.createElement('select');
  liningLabel.append(lining);
  liningLabel.hidden = true;
  button.before(liningLabel);

  function choice(row) {
    if (liningLabel.hidden) return row?.id;
    if (lining.value === 'unlined') return row.id;
    return row.linings?.[lining.value];
  }

  function options(select, placeholder, values, format) {
    const choices = [...new Set(values)].sort((a, b) => a - b);
    select.replaceChildren(new Option(placeholder, ''), ...choices.map(value =>
      new Option(format(value), String(value))));
    select.disabled = choices.length === 0;
    select.value = '';
  }

  function selectedProduct() {
    return catalog.find(product => product.id === family.value);
  }

  function selectedRow(product) {
    return product?.sizes.find(row => row.size === Number(size.value) && row.class === Number(pipeClass.value));
  }

  function describeId(product, row) {
    const label = liningLabel.hidden ? product.idLabel : lining.selectedOptions[0].textContent;
    return `${label}: ${choice(row).toFixed(3)} in. · ${product.label}, ${row.size} in. nominal, ${product.kind} ${row.class}`;
  }

  function refreshPreview() {
    const product = selectedProduct();
    const row = selectedRow(product);
    liningLabel.hidden = !row || !product.id.startsWith('ductile-');
    if (row !== previousRow) {
      previousRow = row;
      lining.replaceChildren(new Option('Choose lining', ''),
        ...[['Standard cement mortar', 'standard'], ['Double cement mortar', 'double']]
          .filter(([, key]) => row?.linings?.[key] !== undefined).map(([label, key]) => new Option(label, key)),
        new Option('Unlined', 'unlined'));
    }
    button.disabled = choice(row) === undefined;
    status.textContent = !row ? 'Choose a pipe type, nominal size, and class.'
      : button.disabled ? (row.linings ? 'Choose the actual lining.' : 'Choose unlined or enter the measured ID for lined pipe.')
        : describeId(product, row);
  }

  function selectSize() {
    const product = selectedProduct();
    classLabel.textContent = product?.kind ?? 'DR, SDR, or class';
    const rows = product?.sizes.filter(row => row.size === Number(size.value)) ?? [];
    options(pipeClass, 'Choose marking', rows.map(row => row.class), value => `${product.kind} ${value}`);
    refreshPreview();
  }

  picker.addEventListener('toggle', async () => {
    if (!picker.open) return;
    try {
      const response = await fetch('/assets/pipe-spec-standards.json');
      if (!response.ok) throw new Error('Catalog request failed.');
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error('Catalog is missing.');
      catalog = data;
      for (const product of catalog) family.add(new Option(product.label, product.id));
      family.disabled = false;
      refreshPreview();
    } catch {
      status.textContent = 'The pipe catalog could not load. Enter the inside diameter below.';
    }
  }, { once: true });

  family.addEventListener('change', () => {
    const rows = selectedProduct()?.sizes ?? [];
    options(size, 'Choose size', rows.map(row => row.size), value => `${value} in.`);
    selectSize();
  });
  size.addEventListener('change', selectSize);
  pipeClass.addEventListener('change', refreshPreview);
  lining.addEventListener('change', refreshPreview);
  button.addEventListener('click', () => {
    const product = selectedProduct();
    const row = selectedRow(product);
    if (choice(row) === undefined) return;
    insideDiameter.value = String(choice(row));
    insideDiameter.dispatchEvent(new Event('input', { bubbles: true }));
    summary.textContent = `${describeId(product, row)}. Verify the actual bore, including any lining or buildup.`;
    summary.hidden = false;
    insideDiameter.focus();
  });
}
