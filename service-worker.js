/* ConceptLab service worker — offline-first, versioned cache.
   Bump CACHE_VERSION on every release: the old cache is deleted on activate
   and users are offered an update (see js/core/pwa.js). Paths are relative so it works
   from any GitHub Pages sub-folder. The precache list is checked by tests/check-precache.mjs. */
const CACHE_VERSION = 'conceptlab-v0.10.0';

const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'tokens.css', 'layout.css', 'components.css', 'simulations.css', 'responsive.css',
  'app.js',
  'achievements.js', 'brand.js', 'cards.js', 'icons.js', 'pwa.js', 'router.js',
  'search.js', 'settings.js', 'storage.js', 'ui.js',
  'chart-engine.js', 'experiment-engine.js', 'simulation-engine.js',
  'about.js', 'page-achievements.js', 'bookmarks.js', 'experiment.js', 'explore.js',
  'page-formulas.js', 'home.js', 'lab.js', 'learning.js', 'notes.js',
  'tools.js', 'quizzes.js', 'page-settings.js', 'studio.js',
  'physics-math.js', 'motion.js', 'newton2.js', 'energy.js',
  'waves.js', 'refraction.js', 'ohm.js', 'series-parallel.js',
  'maths-math.js', 'quadratic.js', 'quadrilateral.js', 'trigonometry.js',
  'statistics.js', 'probability.js',
  'chem-math.js', 'atomic-structure.js', 'balancing.js', 'titration.js',
  'gas-laws.js', 'reaction-rate.js',
  'momentum.js', 'gravitation.js', 'circular.js', 'work-power.js', 'mirrors.js', 'lenses.js', 'circuit-builder.js', 'electrostatics.js',
  'space-math.js', 'eng-math.js',
  'tools-math.js', 'quiz.js', 'questions.js',
  'orbits.js', 'rocket.js', 'moon.js', 'solar.js', 'incline.js', 'pythagoras.js', 'machines.js', 'gears.js', 'beam.js', 'logic-gates.js',
  'bio-math.js', 'genetics.js', 'photosynthesis.js', 'population.js', 'osmosis.js', 'enzymes.js',
  'catalog.js', 'challenges.js', 'discoveries.js', 'formulas.js',
  'icon.svg', 'icon-192.png', 'icon-512.png',
  'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      Promise.all(PRECACHE.map((url) => cache.add(new Request(url, { cache: 'reload' }))))
    )
  );
  // New workers wait until the page asks (SKIP_WAITING) so the user controls when to update.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('conceptlab-') && k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Page navigations: cache first (app shell), fall back to the network, then to the cached shell.
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('index.html').then((hit) => hit || fetch(req).catch(() => caches.match('./')))
    );
    return;
  }
  // Everything else: cache first, then network (and cache what we fetched).
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_VERSION).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
