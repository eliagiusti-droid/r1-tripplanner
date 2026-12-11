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
  t.textContent = '⚠️ ' + msg; t.classList.remove('hidden');
  clearTimeout(showError._t); showError._t = setTimeout(() => t.classList.add('hidden'), 6000);
}
window.addEventListener('error', (e) => showError((e.message || 'errore') + (e.lineno ? ` (${(e.filename || '').split('/').pop()}:${e.lineno})` : '')));
window.addEventListener('unhandledrejection', (e) => showError(String((e.reason && e.reason.message) || e.reason)));

// Codici meteo WMO usati da Open-Meteo → icona e descrizione
const WMO = {
  0: ['☀️', 'Sereno'], 1: ['🌤️', 'Prevalentemente sereno'], 2: ['⛅', 'Parzialmente nuvoloso'],
  3: ['☁️', 'Coperto'], 45: ['🌫️', 'Nebbia'], 48: ['🌫️', 'Nebbia con brina'],
  51: ['🌦️', 'Pioviggine debole'], 53: ['🌦️', 'Pioviggine'], 55: ['🌧️', 'Pioviggine intensa'],
  56: ['🌧️', 'Pioviggine gelata'], 57: ['🌧️', 'Pioviggine gelata intensa'],
  61: ['🌦️', 'Pioggia debole'], 63: ['🌧️', 'Pioggia'], 65: ['🌧️', 'Pioggia forte'],
  66: ['🌧️', 'Pioggia gelata'], 67: ['🌧️', 'Pioggia gelata forte'],
  71: ['🌨️', 'Neve debole'], 73: ['🌨️', 'Neve'], 75: ['❄️', 'Neve forte'], 77: ['🌨️', 'Granelli di neve'],
  80: ['🌦️', 'Rovesci deboli'], 81: ['🌧️', 'Rovesci'], 82: ['⛈️', 'Rovesci violenti'],
  85: ['🌨️', 'Rovesci di neve'], 86: ['❄️', 'Rovesci di neve forti'],
  95: ['⛈️', 'Temporale'], 96: ['⛈️', 'Temporale con grandine'], 99: ['⛈️', 'Temporale forte con grandine']
};
function wmo(code) { return WMO[code] || ['❔', 'N/D']; }

// Soglie vento per la guida (m/s) – da tarare
function windClass(gust) {
  if (gust >= 20) return 'danger';
  if (gust >= 13) return 'warn';
  return '';
}

function hhmm(iso) { return iso.slice(11, 16); }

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

// Posizione: ?lat=&lon= nell'URL → città scelta a mano → GPS → r1 → rete → ultima nota → Reykjavík
async function getPosition() {
  const q = new URLSearchParams(location.search);
  if (q.get('lat') && q.get('lon')) {
    return { lat: +q.get('lat'), lon: +q.get('lon'), name: q.get('name') || '', source: 'url' };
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
