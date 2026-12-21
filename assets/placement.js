// Opt-in only. No third-party scripts or remote creative. One campaign per slot.
// Each entry needs id, name, url (HTTPS), start and end (UTC ISO timestamps).
// Optional copy and logo (local /assets/ path). Product keys use products:category.
(() => {
  const enabled = false;
  const campaigns = {};
  if (!enabled) return;

  const marker = document.currentScript;
  let key = marker.dataset.placement;
  const products = key === 'products';
  if (products) key += ':' + (typeof category === 'string' && category || 'directory');
  const c = campaigns[key];
  if (!c || !c.id || !c.name || document.querySelector('[data-guide-volume]')) return;
  const start = Date.parse(c.start), end = Date.parse(c.end);
  const active = () => Date.now() >= start && Date.now() < end;
  if (!active()) return;
  let url;
  try { url = new URL(c.url); } catch { return; }
  if (url.protocol !== 'https:' || url.username || url.password) return;

  const slot = products ? document.getElementById('category-sponsor') : document.createElement('aside');
  if (!slot) return;
  slot.setAttribute('aria-label', 'Paid sponsorship');
  slot.style.cssText = 'box-sizing:border-box;width:92%;max-width:1020px;margin:18px auto;padding:14px 3%;background:#112337;color:#fff;border:1px solid #50667a;border-radius:10px;overflow-wrap:anywhere';
  const label = document.createElement('strong');
  label.textContent = 'Paid sponsorship';
  label.style.cssText = 'color:#abdfff;font:700 12px/1.5 system-ui;text-transform:uppercase;letter-spacing:1px';
  const link = document.createElement('a');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'sponsored noopener noreferrer';
  link.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:10px;color:white;font:600 16px/1.4 system-ui;text-decoration:underline';
  if (/^\/assets\/[\w/-]+\.(png|webp|jpe?g)$/i.test(c.logo)) {
    const logo = new Image(82,42);
    logo.alt = '';
    logo.style.objectFit = 'contain';
    logo.onerror = () => logo.remove();
    logo.src = c.logo;
    link.append(logo);
  }
  const name = document.createElement('span');
  name.textContent = c.name + (c.copy ? ' — ' + c.copy : '') + ' ↗';
  link.append(name);
  slot.append(label,link);
  if (!products) marker.before(slot);
  slot.hidden = false;

  function track(event) {
    if (active() && typeof window.gtag === 'function')
      window.gtag('event', event, {sponsor_campaign:c.id, placement:key});
  }
  link.addEventListener('click', e => {
    if (!active()) { e.preventDefault(); return; }
    track('sponsor_click');
  });
  let observer, timer, visible = false, counted = false;
  function check() {
    clearTimeout(timer);
    if (!active()) {
      observer?.disconnect();
      slot.remove();
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', check);
      return;
    }
    if (visible && !document.hidden && !counted) {
      counted = true;
      observer.disconnect();
      track('sponsor_impression');
    }
    timer = setTimeout(check, Math.min(86400000, end - Date.now()));
  }
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      visible = entries[entries.length-1].intersectionRatio >= 0.5;
      check();
    }, {threshold:0.5});
    observer.observe(slot);
  }
  window.addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', check);
  check();
})();
