(() => {
  const offer = document.querySelector('[data-guide-volume]');
  if (!offer || typeof window.gtag !== 'function') return;
  const track = (name, product) => window.gtag('event', name, {
    guide_volume: offer.dataset.guideVolume,
    guide_product: product,
    source_page: location.pathname
  });
  offer.querySelectorAll('a').forEach(link => {
    const product = link.pathname === '/b/s3E1W' ? 'bundle_1_8' : 'volume_' + offer.dataset.guideVolume;
    link.addEventListener('click', () => track('guide_offer_click', product));
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.intersectionRatio >= 0.5)) {
        observer.disconnect();
        track('guide_offer_view', 'single_and_bundle');
      }
    }, {threshold: 0.5});
    observer.observe(offer);
  }
})();
