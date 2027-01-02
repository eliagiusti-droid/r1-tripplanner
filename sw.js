// Service worker: l'app si apre anche senza rete (con gli ultimi dati salvati).
// File dell'app: prima la rete (così gli aggiornamenti arrivano subito), se manca la rete la copia salvata.
// Dati esterni (meteo, NOAA, mappe): non passano di qui, li gestisce l'app. Eccezione: i dati strade (vedi sotto).
const VERSION = '30';
const CACHE = 'trip-' + VERSION;
const SHELL = ['./', 'index.html', 'css/app.css', 'lib/leaflet.css', 'lib/leaflet.js',
  'js/common.js', 'js/astro.js', 'js/meteo.js', 'js/aurora.js', 'js/map.js', 'js/roads.js', 'js/spots.js', 'js/trip-data.js', 'js/trip.js', 'js/fuel.js', 'js/dinner.js', 'js/tools.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('trip-') && k !== CACHE && k !== 'trip-data').map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Dati strade (ramo "data" su GitHub): rete, oppure l'ultima copia salvata se offline
  if (url.hostname === 'raw.githubusercontent.com' && /\/data\/roads-[a-z]+\.json$/.test(url.pathname)) {
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open('trip-data').then((c) => c.put(url.href, copy)); }
      return r;
    }).catch(() => caches.match(url.href, { cacheName: 'trip-data' })));
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('version.json')) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })
      .then((m) => m || caches.match('index.html')))
  );
});
