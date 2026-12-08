'use strict';

function bindCastIronOd(form, catalog) {
  const source = 'https://dipra.org/wp-content/uploads/2025/07/Cast_Iron_Pipe_Handbook_1978_-_Fifth_Edition.pdf#page=127';
  // AWWA pit-cast bell-and-spigot dimensions, Table 1. Values are barrel OD and wall, in inches.
  const pitCast = [
    [3, [3.80, .39], [3.96, .42], [3.96, .45], [3.96, .48]],
    [4, [4.80, .42], [5.00, .45], [5.00, .48], [5.00, .52]],
    [6, [6.90, .44], [7.10, .48], [7.10, .51], [7.10, .55]],
    [8, [9.05, .46], [9.05, .51], [9.30, .56], [9.30, .60]],
    [10, [11.10, .50], [11.10, .57], [11.40, .62], [11.40, .68]],
    [12, [13.20, .54], [13.20, .62], [13.50, .68], [13.50, .75]],
    [14, [15.30, .57], [15.30, .66], [15.65, .74], [15.65, .82]],
    [16, [17.40, .60], [17.40, .70], [17.80, .80], [17.80, .89]],
    [18, [19.50, .64], [19.50, .75], [19.92, .87], [19.92, .96]],
    [20, [21.60, .67], [21.60, .80], [22.06, .92], [22.06, 1.03]],
    [24, [25.80, .76], [25.80, .89], [26.32, 1.04], [26.32, 1.16]],
  ];
  const modern = new Map();
  for (const group of catalog.filter(p => !['c900-legacy','ductile-tc'].includes(p.id))) {
    for (const row of group.sizes) {
      const label = group.id === 'ductile-pc' ? 'Ductile iron' : group.label;
      modern.set([label, row.size, row.od].join('|'), { label, size: row.size, od: row.od });
    }
  }
  const historical = pitCast.flatMap(([size, ...rows]) => rows.map(([od, wall], i) => ({
    size, od, wall, label: 'Pit-cast iron · Class ' + 'ABCD'[i],
  })));
  const rows = form.querySelector('[data-cast-matches]');
  const status = form.querySelector('[role=status]');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const { od, wall, scope } = form.elements;
    const odMatch = item => Math.abs(item.od - od.valueAsNumber) <= 0.050001;
    const wallMatch = item => !wall.value || Math.abs(item.wall - wall.valueAsNumber) <= 0.050001;
    const matches = historical.filter(item => odMatch(item) && wallMatch(item));
    if (scope.value === 'all') matches.push(...[...modern.values()].filter(odMatch));
    matches.sort((a,b) => Math.abs(a.od - od.valueAsNumber) - Math.abs(b.od - od.valueAsNumber));
    rows.replaceChildren(...matches.map(item => {
      const li = document.createElement('li');
      li.textContent = item.label + ' · ' + item.size + ' in. nominal · ' + item.od.toFixed(2) + ' in. OD'
        + (item.wall === undefined ? ' · OD match only' : ' · ' + item.wall.toFixed(2) + ' in. published wall');
      if (item.wall !== undefined) {
        const link = document.createElement('a');
        link.href = source;
        link.textContent = ' Source';
        li.append(link);
      }
      return li;
    }));
    status.textContent = matches.length ? matches.length + ' possible matches within 0.05 in.'
      : 'No match in these reference tables. Check the barrel reading and the pipe records.';
  });
}
