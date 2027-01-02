'use strict';

function activeProducts(catalog, family) {
  return family === '' ? catalog.filter(product => product.id !== 'c900-legacy')
    : catalog.filter(product => product.id === family);
}

function findPipeMatches(catalog, family, size, pipeClass) {
  return activeProducts(catalog, family).flatMap(product =>
    product.sizes.filter(row => row.size === size && row.class === pipeClass)
      .map(row => ({ product, row })));
}

function makeElement(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function pipeCard({ product, row }) {
  const card = makeElement('article', '', 'tools-card pipe-card');
  const classMark = `${product.kind} ${row.class}`;
  card.append(
    makeElement('h2', product.label),
    makeElement('p', `${product.standard} · ${row.size} in. nominal · ${classMark}`),
    makeElement('p', row.psi === null ? classMark : `${row.psi} psi`, 'pipe-rating'),
    makeElement('p', product.ratingLabel),
  );

  if (product.id === 'ductile-tc' && row.size === 14 && row.class === 56) {
    card.append(makeElement('p', 'Check the manufacturer. McWane lists a 0.51 in. wall for this size and class. U.S. Pipe lists 0.52 in. The bore below uses McWane dimensions.'));
  }
  if (product.id === 'ductile-pc' && row.size === 64) {
    card.append(makeElement('p', 'This unlined bore uses the AMERICAN Fastite 65.67 in. outside diameter. The U.S. Pipe chart lists a different bore. Verify the approved pipe drawing before using this result.'));
  }
  const dimensions = makeElement('dl');
  for (const [label, value] of [
    ['OD series', product.series],
    ['Reference OD', `${row.od.toFixed(3)} in.`],
    [product.wallLabel, `${row.wall.toFixed(3)} in.`],
    ...(row.linings ? [
      ['Standard cement mortar bore', `${row.linings.standard.toFixed(2)} in.`],
      ['Double cement mortar bore', `${row.linings.double.toFixed(2)} in.`],
    ] : product.id.startsWith('ductile-') ? [['Cement-lined bore', 'Verify with manufacturer']] : []),
    [product.idLabel, `${row.id.toFixed(3)} in.`],
  ]) {
    const detail = makeElement('div');
    detail.append(makeElement('dt', label), makeElement('dd', value));
    dimensions.append(detail);
  }
  card.append(dimensions, makeElement('p', product.note), makeElement('h3', 'Joint'),
    makeElement('p', product.joint), makeElement('h3', 'Bedding and installation'),
    makeElement('p', product.installation), makeElement('h3', 'Source documents'));

  const links = makeElement('ul');
  for (const [label, address] of product.sources) {
    const item = makeElement('li');
    const a = makeElement('a', label);
    a.href = address;
    item.append(a);
    links.append(item);
  }
  if (product.id === 'ductile-pc' || product.id === 'ductile-tc') {
    const item = makeElement('li');
    const pressure = product.id === 'ductile-pc';
    const link = makeElement('a', pressure ? 'AMERICAN Fastite pressure classes' : 'McWane special thickness classes');
    link.href = pressure ? 'https://american-usa.com/products/ductile-iron-pipe-and-fittings/unrestrained-joint-pipe/fastite-joint-pipe/pressure-classes' : 'https://www.mcwaneductile.com/upl/downloads/catalog/products/dimension-weights-for-special-classes-of-ductile-iron-pipe-3e3c8d89.pdf';
    item.append(link);
    links.append(item);
  }
  card.append(links);
  return card;
}

function setOptions(select, label, values, format) {
  const selected = select.value;
  select.replaceChildren(new Option(label, ''), ...values.map(value => new Option(format(value), value)));
  select.value = values.some(value => String(value) === selected) ? selected : '';
}

function distinctNumbers(values) {
  return [...new Set(values)].sort((a, b) => a - b);
}

async function startPipeLookup() {
  const form = document.getElementById('pipe-form');
  const family = document.getElementById('pipe-family');
  const size = document.getElementById('pipe-size');
  const pipeClass = document.getElementById('pipe-ratio');
  const classLabel = document.getElementById('pipe-class-label');
  const example = document.getElementById('pipe-example');
  const status = document.getElementById('pipe-status');
  const results = document.getElementById('pipe-results');
  let catalog;

  try {
    const response = await fetch('/assets/pipe-spec-standards.json');
    if (!response.ok) throw new Error('Catalog request failed.');
    catalog = await response.json();
  } catch {
    status.textContent = 'The pipe catalog could not load. Refresh the page to try again.';
    return;
  }

  const odForm = document.getElementById('cast-od-form');
  if (odForm) bindCastIronOd(odForm, catalog);

  for (const product of catalog) family.add(new Option(product.label, product.id));

  function syncOptions() {
    const products = activeProducts(catalog, family.value);
    const rows = products.flatMap(product => product.sizes);
    const kind = family.value === '' ? 'DR, SDR, or class' : products[0].kind;
    classLabel.textContent = kind;
    setOptions(size, 'Choose size', distinctNumbers(rows.map(row => row.size)), value => value + ' in.');
    setOptions(pipeClass, 'Choose marking', distinctNumbers(rows.map(row => row.class)),
      value => family.value === '' ? String(value) : `${kind} ${value}`);
  }

  function display() {
    if (size.value === '' || pipeClass.value === '') {
      results.replaceChildren();
      status.textContent = 'Choose a nominal size and a DR, SDR, or class from the printline.';
      return;
    }
    const matches = findPipeMatches(catalog, family.value, Number(size.value), Number(pipeClass.value));
    results.replaceChildren(...matches.map(pipeCard));
    status.textContent = matches.length === 0
      ? 'No verified row for that combination. Check the applicable standard and the manufacturer’s data for the actual pipe.'
      : `${matches.length} reference ${matches.length === 1 ? 'match' : 'matches'}. Check the standard and OD series on the pipe printline.`;
  }

  family.addEventListener('change', () => {
    pipeClass.value = '';
    syncOptions();
    display();
  });
  size.addEventListener('change', display);
  pipeClass.addEventListener('change', display);
  form.addEventListener('submit', event => {
    event.preventDefault();
    display();
  });
  example.addEventListener('click', () => {
    family.value = '';
    syncOptions();
    size.value = '14';
    pipeClass.value = '21';
    display();
  });
  syncOptions();
  document.getElementById('pipe-selectors').disabled = false;
  display();
}

startPipeLookup();
