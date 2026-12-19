(() => {
  const form = document.querySelector('#history-tools');
  const query = form.querySelector('input');
  const topic = form.querySelector('select');
  const output = form.querySelector('output');
  const normalize = value => value.normalize('NFD').toLowerCase()
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const cards = Array.from(document.querySelectorAll('#history-results a'), card => ({
    card,
    text: normalize([...card.children].map(el => el.textContent).join(' ') + ' ' + card.dataset.key)
  }));

  const author = document.getElementById('history-author');
  const authorTerms = normalize('John Hamling founder author Under Pressure USA Underground Cary NC North Carolina criminal justice volunteer firefighter Rogers Tapping Service Garrison Enterprise teaching continuing education classes rural water association podcast garage reels videos field website knowledge center');

  function filter(save) {
    const words = normalize(query.value).split(' ');
    let count = 0;
    for (const {card, text} of cards) {
      card.hidden = !!(topic.value && topic.value !== card.dataset.group &&
        !(topic.value === 'tools-equipment-history' && card.dataset.tools === 'yes')) ||
        !words.every(word => text.includes(word));
      if (!card.hidden) count++;
    }
    const authorMatch = words.every(word => authorTerms.includes(word));
    if (author) author.hidden = !authorMatch;
    output.textContent = !count && author && authorMatch ? '1 author profile' : count ? count + ' of ' + cards.length + ' articles' :
      'No matches. Try a shorter name or choose Show all.';
    if (!save) return;
    const url = new URL(location.href);
    for (const [key, value] of [['topic', topic.value], ['q', query.value.trim()]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    url.hash = 'infrastructure-history';
    history.replaceState(history.state, '', url);
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    const anchor = document.getElementById(location.hash.slice(1));
    const legacy = anchor?.dataset.group;
    topic.value = legacy || params.get('topic') || '';
    if (!topic.value) topic.value = '';
    query.value = legacy ? '' : params.get('q') || '';
    filter(false);
  }
  form.addEventListener('input', () => filter(true));
  form.addEventListener('submit', e => { e.preventDefault(); filter(true); });
  form.addEventListener('reset', e => {
    e.preventDefault();
    query.value = topic.value = '';
    filter(true);
    query.focus();
  });
  window.addEventListener('pageshow', restore);
  window.addEventListener('hashchange', restore);
  restore();
  document.getElementById('history-jumps').hidden = true;
  form.hidden = false;
})();
