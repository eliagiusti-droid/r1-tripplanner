// Funzioni condivise tra le schermate
const App = {
  pos: null,          // { lat, lon, name, source }
  DEFAULT_POS: { lat: 64.1466, lon: -21.9426, name: 'Reykjavík', source: 'default' },
  // Facoltativa: chiave gratuita da carto.com/basemaps/apikey per lo sfondo scuro CARTO.
  // Vuota = sfondo OpenStreetMap senza chiave.
  CARTO_KEY: ''
};

// Mostra gli errori JavaScript sullo schermo per 6 secondi (utile per capire i problemi dal telefono)
function showError(msg) {
  const t = document.getElementById('toast'); if (!t) return;
  t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(showError._t); showError._t = setTimeout(() => t.classList.add('hidden'), 6000);
}
window.addEventListener('error', (e) => showError((e.message || 'errore') + (e.lineno ? ` (${(e.filename || '').split('/').pop()}:${e.lineno})` : '')));
window.addEventListener('unhandledrejection', (e) => showError(String((e.reason && e.reason.message) || e.reason)));

// Icone a linea, monocromatiche (colore = colore del testo)
const CLOUD = 'M7 15h10a3.5 3.5 0 0 0 .3-6.98A5 5 0 0 0 7.7 7.3 3.9 3.9 0 0 0 7 15z';
const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  part: '<circle cx="8.5" cy="8.5" r="3"/><path d="M8.5 3v1.2M3 8.5h1.2M4.6 4.6l.9.9M12.4 4.6l-.9.9"/><path d="M10 19h8a3 3 0 0 0 .3-5.98A4.3 4.3 0 0 0 10.6 12.3 3.4 3.4 0 0 0 10 19z"/>',
  cloud: '<path d="M7 18h10a3.5 3.5 0 0 0 .3-6.98A5 5 0 0 0 7.7 10.3 3.9 3.9 0 0 0 7 18z"/>',
  fog: '<path d="M4 8h16M6 12h12M4 16h16"/>',
  drizzle: `<path d="${CLOUD}"/><path d="M9 18.5v1M13 18.5v1M17 18.5v1"/>`,
  rain: `<path d="${CLOUD}"/><path d="M9 18l-1 3M13 18l-1 3M17 18l-1 3"/>`,
  snow: `<path d="${CLOUD}"/><circle cx="9" cy="19" r=".6"/><circle cx="13" cy="21" r=".6"/><circle cx="16.5" cy="19" r=".6"/>`,
  storm: `<path d="${CLOUD}"/><path d="M13 16l-2 3h3l-2 3"/>`,
  na: '<circle cx="12" cy="12" r="1"/>'
};
function icon(name) {
  return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.na}</svg>`;
}

// Codici meteo WMO usati da Open-Meteo → icona e descrizione
const WMO = {
  0: ['sun', 'Sereno'], 1: ['part', 'Prevalentemente sereno'], 2: ['part', 'Parzialmente nuvoloso'],
  3: ['cloud', 'Coperto'], 45: ['fog', 'Nebbia'], 48: ['fog', 'Nebbia con brina'],
  51: ['drizzle', 'Pioviggine debole'], 53: ['drizzle', 'Pioviggine'], 55: ['drizzle', 'Pioviggine intensa'],
  56: ['drizzle', 'Pioviggine gelata'], 57: ['drizzle', 'Pioviggine gelata intensa'],
  61: ['rain', 'Pioggia debole'], 63: ['rain', 'Pioggia'], 65: ['rain', 'Pioggia forte'],
  66: ['rain', 'Pioggia gelata'], 67: ['rain', 'Pioggia gelata forte'],
  71: ['snow', 'Neve debole'], 73: ['snow', 'Neve'], 75: ['snow', 'Neve forte'], 77: ['snow', 'Granelli di neve'],
  80: ['rain', 'Rovesci deboli'], 81: ['rain', 'Rovesci'], 82: ['storm', 'Rovesci violenti'],
  85: ['snow', 'Rovesci di neve'], 86: ['snow', 'Rovesci di neve forti'],
  95: ['storm', 'Temporale'], 96: ['storm', 'Temporale con grandine'], 99: ['storm', 'Temporale forte con grandine']
};
function wmo(code) { const w = WMO[code] || ['na', 'N/D']; return [icon(w[0]), w[1]]; }

// Soglie vento per la guida (m/s) – da tarare
function windClass(gust) {
  if (gust >= 20) return 'danger';
  if (gust >= 13) return 'warn';
  return '';
}

function hhmm(iso) { return iso.slice(11, 16); }
function fmtTime(d) { return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

// Cache locale (localStorage può non esistere o lanciare eccezioni)
const Cache = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

// ---------- Posizione ----------
// Diagnostica, mostrata nella schermata "Posizione"
App.diag = { gps: 'non provato', ip: 'non provato' };
const GPS_ERR = { 1: 'permesso negato', 2: 'posizione non disponibile', 3: 'tempo scaduto' };

// GPS del telefono: resta attivo mentre l'app è aperta e chiama onFix a ogni nuova posizione
const Geo = {
  watchId: null, last: null, listeners: [],
  onFix(fn) { this.listeners.push(fn); },
  start() {
    if (!navigator.geolocation) { App.diag.gps = 'non supportato'; return; }
    if (this.watchId !== null) return;
    this.watchId = navigator.geolocation.watchPosition((p) => {
      this.last = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, at: Date.now(), name: '', source: 'gps' };
      App.diag.gps = `ok (±${Math.round(p.coords.accuracy)} m)`;
      Cache.set('lastPos', this.last);
      this.listeners.forEach((fn) => fn(this.last));
    }, (e) => {
      App.diag.gps = GPS_ERR[e.code] || 'errore';
      if (e.code === 1) this.stop();
    }, { enableHighAccuracy: true, maximumAge: 60e3, timeout: 30e3 });
  },
  stop() { if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId); this.watchId = null; },
  // Prima posizione (aspetta al massimo `timeout` ms)
  first(timeout = 10000) {
    if (this.last) return Promise.resolve(this.last);
    return new Promise((resolve) => {
      const t = setTimeout(() => { if (App.diag.gps === 'non provato') App.diag.gps = 'nessuna risposta'; resolve(null); }, timeout);
      this.onFix((p) => { clearTimeout(t); resolve(p); });
      this.start();
      // se il permesso è negato, non aspettiamo il timeout
      const chk = setInterval(() => { if (/negato|supportato/.test(App.diag.gps)) { clearTimeout(t); clearInterval(chk); resolve(null); } }, 300);
      setTimeout(() => clearInterval(chk), timeout);
    });
  }
};

// Posizione approssimativa dalla connessione internet (gratuito, senza chiave): solo se il GPS non c'è
async function ipPosition() {
  try {
    const r = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=it');
    const j = await r.json();
    if (typeof j.latitude !== 'number' || typeof j.longitude !== 'number') { App.diag.ip = 'nessun dato'; return null; }
    App.diag.ip = `ok (${j.locality || j.city || '?'})`;
    return { lat: j.latitude, lon: j.longitude, name: j.locality || j.city || '', source: 'ip' };
  } catch (e) { App.diag.ip = 'errore di rete'; return null; }
}

// Ordine: ?lat=&lon= → città scelta a mano → GPS → rete → ultima nota → Reykjavík
async function getPosition() {
  const q = new URLSearchParams(location.search);
  if (q.get('lat') && q.get('lon')) {
    return { lat: +q.get('lat'), lon: +q.get('lon'), name: q.get('name') || '', source: 'url' };
  }
  const manual = Cache.get('manualPos');
  if (manual) return manual;
  const gps = await Geo.first();
  if (gps) return gps;
  const ip = await ipPosition();
  if (ip) return ip;
  const last = Cache.get('lastPos');
  return last ? Object.assign({}, last, { source: 'last' }) : App.DEFAULT_POS;
}

// Nome della località (servizio gratuito lato client, nessuna chiave)
async function placeName(lat, lon) {
  try {
    const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=it`);
    const j = await r.json();
    return j.locality || j.city || j.principalSubdivision || '';
  } catch (e) { return ''; }
}

// Ricerca città (geocoding Open-Meteo, gratuito, senza chiave)
async function searchPlaces(text, country) {
  const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=8&language=it&name=' + encodeURIComponent(text)
    + (country ? '&countryCode=' + country : ''));
  const j = await r.json();
  return (j.results || []).map((x) => ({
    lat: x.latitude, lon: x.longitude, name: x.name,
    detail: [x.admin1, x.country].filter(Boolean).join(', '), source: 'manual'
  }));
}

function agoText(t) {
  const m = Math.round((Date.now() - t) / 60e3);
  return m < 1 ? 'adesso' : m < 60 ? m + ' min fa' : Math.floor(m / 60) + ' h fa';
}
