// Funzioni condivise tra le schermate
const App = {
  onR1: typeof PluginMessageHandler !== 'undefined',
  pos: null,          // { lat, lon, name, source }
  DEFAULT_POS: { lat: 64.1466, lon: -21.9426, name: 'Reykjavík', source: 'default' },
  // Facoltativa: chiave gratuita da carto.com/basemaps/apikey per lo sfondo scuro CARTO.
  // Vuota = sfondo OpenStreetMap senza chiave.
  CARTO_KEY: ''
};

// Mostra gli errori JavaScript sullo schermo per 6 secondi (sull'r1 non c'è una console)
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

// Diagnostica della posizione, mostrata nella schermata "Posizione"
App.diag = { gps: 'non provato', r1: 'non provato', ip: 'non provato' };

// Posizione approssimativa dalla connessione internet (gratuito, senza chiave).
// Con una SIM può essere molto lontana dalla posizione reale.
async function ipPosition() {
  try {
    const r = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=it');
    const j = await r.json();
    if (typeof j.latitude !== 'number' || typeof j.longitude !== 'number') { App.diag.ip = 'nessun dato'; return null; }
    App.diag.ip = `ok (${j.locality || j.city || '?'})`;
    return { lat: j.latitude, lon: j.longitude, name: j.locality || j.city || '', source: 'ip' };
  } catch (e) { App.diag.ip = 'errore di rete'; return null; }
}

// GPS del browser. Sull'r1 funziona solo se Rabbit abilita la geolocalizzazione nelle creations.
function gpsPosition(timeout = 10000) {
  return new Promise((resolve) => {
    if (!navigator.geolocation) { App.diag.gps = 'non supportato dal browser'; return resolve(null); }
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    setTimeout(() => { App.diag.gps = 'nessuna risposta'; finish(null); }, timeout + 1000);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        App.diag.gps = `ok (±${Math.round(p.coords.accuracy)} m)`;
        finish({ lat: p.coords.latitude, lon: p.coords.longitude, name: '', source: 'gps' });
      },
      (e) => {
        App.diag.gps = { 1: 'permesso negato', 2: 'posizione non disponibile', 3: 'tempo scaduto' }[e.code] || 'errore';
        finish(null);
      },
      { enableHighAccuracy: true, timeout, maximumAge: 5 * 60 * 1000 }
    );
  });
}

// Continua a cercare il GPS in background per 3 minuti (all'aperto il primo fix può richiedere tempo).
// Se arriva, onFix viene chiamato una volta sola.
function watchGps(onFix) {
  if (!navigator.geolocation || /negato|supportato/.test(App.diag.gps)) return;
  const id = navigator.geolocation.watchPosition((p) => {
    navigator.geolocation.clearWatch(id);
    App.diag.gps = `ok (±${Math.round(p.coords.accuracy)} m)`;
    onFix({ lat: p.coords.latitude, lon: p.coords.longitude, name: '', source: 'gps' });
  }, (e) => {
    App.diag.gps = { 1: 'permesso negato', 2: 'posizione non disponibile', 3: 'tempo scaduto' }[e.code] || 'errore';
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 180000 });
  setTimeout(() => navigator.geolocation.clearWatch(id), 180000);
}

// Posizione chiesta all'assistente dell'r1, che conosce la posizione del dispositivo.
// Tentativo: la risposta arriva in window.onPluginMessage.
function r1Position(timeout = 15000) {
  return new Promise((resolve) => {
    if (!App.onR1) { App.diag.r1 = 'non su r1'; return resolve(null); }
    let done = false;
    const prev = window.onPluginMessage;
    const finish = (v) => { if (!done) { done = true; window.onPluginMessage = prev; resolve(v); } };
    setTimeout(() => { App.diag.r1 = 'nessuna risposta'; finish(null); }, timeout);
    window.onPluginMessage = (msg) => {
      try {
        const txt = (msg && (msg.data || msg.message)) || '';
        const m = String(txt).match(/\{[\s\S]*\}/);
        const j = m ? JSON.parse(m[0]) : null;
        const lat = j && +j.lat, lon = j && +j.lon;
        if (j && isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0)) {
          App.diag.r1 = `ok (${j.city || '?'})`;
          finish({ lat, lon, name: j.city || '', source: 'r1' });
        } else { App.diag.r1 = 'risposta non valida'; finish(null); }
      } catch (e) { App.diag.r1 = 'risposta non valida'; finish(null); }
    };
    PluginMessageHandler.postMessage(JSON.stringify({
      message: 'What is my current location, based on this device\'s location? Reply ONLY with JSON '
        + '{"lat": <latitude number>, "lon": <longitude number>, "city": "<city name>"}. '
        + 'If you do not know the device location, reply {"lat": null, "lon": null}.',
      useLLM: true
    }));
  });
}

// ---------- Telefono come GPS (vedi js/relay.js e gps.html) ----------
App.diag.phone = 'non collegato';
const Phone = {
  PAIR_KEY: 'phonePair',
  MAX_AGE: 2 * 3600e3,   // oltre 2 ore la posizione del telefono non viene più usata come principale
  pairing() { return Cache.get(this.PAIR_KEY); },
  // Crea (una volta sola) il topic e la chiave da mettere nel QR code
  ensurePairing() {
    let p = this.pairing();
    if (!p || !p.topic || !p.key) { p = { topic: Relay.randomTopic(), key: Relay.randomKey(), linked: false }; Cache.set(this.PAIR_KEY, p); }
    return p;
  },
  unpair() { Cache.set(this.PAIR_KEY, null); Cache.set('phonePos', null); App.diag.phone = 'non collegato'; },
  async fetch() {
    const p = this.pairing(); if (!p) return null;
    try {
      const m = await Relay.latest(p.topic, p.key);
      if (!m || !isFinite(m.lat) || !isFinite(m.lon)) { App.diag.phone = p.linked ? 'nessun dato recente' : 'in attesa del telefono'; return null; }
      if (!p.linked) { p.linked = true; Cache.set(this.PAIR_KEY, p); }
      const pos = { lat: m.lat, lon: m.lon, acc: m.acc, at: m.t || Date.now(), id: m.id, name: '', source: 'phone' };
      Cache.set('phonePos', pos);
      App.diag.phone = `ok (±${Math.round(m.acc || 0)} m, ${agoText(pos.at)})`;
      return pos;
    } catch (e) {
      App.diag.phone = 'errore di rete';
      return Cache.get('phonePos');
    }
  },
  fresh(pos) { return pos && Date.now() - pos.at < this.MAX_AGE; }
};
function agoText(t) {
  const m = Math.round((Date.now() - t) / 60e3);
  return m < 1 ? 'adesso' : m < 60 ? m + ' min fa' : Math.floor(m / 60) + ' h fa';
}

// Posizione: ?lat=&lon= → telefono collegato → città scelta a mano → GPS → r1 → rete → ultima nota → Reykjavík
async function getPosition() {
  const q = new URLSearchParams(location.search);
  if (q.get('lat') && q.get('lon')) {
    return { lat: +q.get('lat'), lon: +q.get('lon'), name: q.get('name') || '', source: 'url' };
  }
  if (Phone.pairing()) {
    const ph = await Phone.fetch();
    if (Phone.fresh(ph)) return ph;
  }
  const manual = Cache.get('manualPos');
  if (manual) return manual;
  const pos = (await gpsPosition()) || (await r1Position()) || (await ipPosition());
  if (pos) { Cache.set('lastPos', pos); return pos; }
  const last = Cache.get('lastPos');
  return last ? Object.assign({}, last, { source: 'last' }) : App.DEFAULT_POS;
}

// Ricerca città (geocoding Open-Meteo, gratuito, senza chiave)
async function searchPlaces(text) {
  const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=it&name=' + encodeURIComponent(text));
  const j = await r.json();
  return (j.results || []).map((x) => ({
    lat: x.latitude, lon: x.longitude, name: x.name,
    detail: [x.admin1, x.country].filter(Boolean).join(', '), source: 'manual'
  }));
}

// Nome della località (servizio gratuito lato client, nessuna chiave)
async function placeName(lat, lon) {
  try {
    const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=it`);
    const j = await r.json();
    return j.locality || j.city || j.principalSubdivision || '';
  } catch (e) { return ''; }
}
