(() => {
  const offer = document.querySelector('[data-guide-volume]');
  if (!offer || typeof window.gtag !== 'function') return;
  const track = name => window.gtag('event', name, {
    guide_volume: offer.dataset.guideVolume,
    guide_product: 'bundle_1_8',
    source_page: location.pathname
  });
  offer.querySelector('a').addEventListener('click', () => track('guide_offer_click'));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.intersectionRatio >= 0.5)) {
        observer.disconnect();
        track('guide_offer_view');
      }
    }, {threshold: 0.5});
    observer.observe(offer);
  }
})();
