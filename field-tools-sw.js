'use strict';

const CACHE_PREFIX = 'upusa-field-tools-';
const CACHE_NAME = CACHE_PREFIX + 'v39';
const pages = new Set([
  '/field-tools',
  '/pipe-drain-time-calculator',
  '/pipe-drain-time-guide',
  '/blowoff-pump-demand-calculator',
  '/blowoff-pump-demand-guide',

  '/non-revenue-water',
  '/product-documents-guide',
  '/pipe-spec-finder-guide',
  '/hydrotest-make-up-water-guide',
  '/head-loss-end-pressure-guide',
  '/pipe-id-barrel-od-guide',
  '/sewer-run-builder-guide',
  '/sewer-slope-invert-guide',
  '/water-in-a-pipe-guide',
  '/water-loss-guide',
  '/pump-horsepower-guide',
  '/field-conversions-guide',
  '/elevation-pressure-guide',
  '/line-stop-flow-velocity-guide',
  '/hot-tap-cutter-travel-guide',
  '/wet-well-drawdown-guide',
  '/open-channel-flow-guide',
  '/product-documents',
  '/hot-tap-cutter-travel-calculator',
  '/line-stop-flow-velocity-calculator',
  '/water-in-a-pipe-calculator',
  '/elevation-to-water-pressure-calculator',
  '/pipe-spec-finder',
  '/sewer-slope-and-invert-calculator',
  '/sewer-run-builder',
  '/pipe-id-and-barrel-od-calculator',
  '/head-loss-and-end-pressure-calculator',
  '/hydrotest-make-up-water-calculator',
  '/water-loss-calculator',
  '/non-revenue-water-calculator',
  '/tank-volume-calculator',
  '/open-channel-flow-calculator',
  '/field-conversions',
  '/pump-horsepower-calculator',
]);
const assets = new Set([
  '/assets/placement.js',
  '/assets/knowledge-search.css',
  '/assets/knowledge-search.js',
  '/assets/tool-search-index.json',
  '/style.css',
  '/assets/field-tools.css',
  '/assets/field-tool-share.css',
  '/assets/field-tool-share.js',
  '/assets/field-tools-app.js',
  '/vendor/exifr-lite.js',
  '/assets/job-photos.js',
  '/assets/cast-iron-od.js',
  '/assets/water-loss.js',
  '/assets/non-revenue-water.js',
  '/assets/tank-volume.js',
  '/assets/field-calculation.js',
  '/assets/field-tools-jobs.js?v=20261207-web',
  '/assets/field-tools-jobs.css?v=20261207-web',
  '/assets/calculator-result-share.css',
  '/assets/calculator-result-share.js?v=20261207-web',
  '/assets/hot-tap-cutter-travel.js?v=20261207-web',
  '/assets/cutter-travel-pipe-picker.js',
  '/assets/line-stop-flow-velocity.js?v=20261206-analytics',
  '/assets/water-in-a-pipe.js?v=20261206-analytics',
  '/assets/elevation-to-water-pressure.js?v=20261207-web',
  '/assets/pipe-spec-finder-standards.js',
  '/assets/pipe-spec-standards.json',
  '/assets/images/logo.png',
  '/assets/images/Field-photos/field-tools-crew-at-excavation.webp',
  '/assets/images/field-tools-icon-180.png',
  '/assets/images/field-tools-icon-192.png',
  '/assets/images/field-tools-icon-512.png',
  '/assets/field-tools-feedback.js?v=20261207-address',
  '/assets/sewer-run-builder.js',
  '/assets/pipe-id-picker.js',
  '/assets/images/pccp-measurement-sketch.png',
  '/assets/sewer-slope-and-invert.js',
  '/assets/pipe-id-and-barrel-od.js',
  '/assets/head-loss-and-end-pressure.js',
  '/assets/hydrotest-make-up-water.js',
  '/assets/tank-volume.js?v=3',
  '/assets/open-channel.js?v=1',
  '/assets/field-stopwatch.js',
  '/assets/guide-offer.js?v=2',
  '/assets/calculator-result-share.js?v=flow-test-1',
  '/assets/field-tools-jobs.js?v=flow-test-1',
  '/assets/calculator-result-share.js?v=tank-volume-2',
  '/assets/field-tools-jobs.js?v=tank-volume-2',
  '/assets/calculator-result-share.js?v=conversions-pump-1',
  '/assets/field-tools-jobs.js?v=conversions-pump-1',
  '/field-tools.webmanifest',
]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const requests = [...pages, ...assets].map(path => new Request(
      new URL(path, self.location.origin), { cache: 'reload' }
    ));
    await cache.addAll(requests);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const target = request.mode === 'navigate'
    ? url.pathname.replace(/\/$/, '').replace(/\.html$/, '')
    : url.pathname + url.search;
  const search = target === '/assets/knowledge-search-index.json';
  if (!search && !(request.mode === 'navigate' ? pages : assets).has(target)) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.status < 500) return response;
    } catch {
      // A fully installed offline snapshot is available below.
    }
    const cache = await caches.open(CACHE_NAME);
    return await cache.match(search ? '/assets/tool-search-index.json' : target)
      ?? new Response('Open Field Tools while online to download the offline tools.', { status: 503 });
  })());
});

