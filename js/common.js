// Funzioni condivise tra le schermate
const App = {
  onR1: typeof PluginMessageHandler !== 'undefined',
  pos: null,          // { lat, lon, name, source }
  DEFAULT_POS: { lat: 64.1466, lon: -21.9426, name: 'Reykjavík', source: 'default' },
  // Facoltativa: chiave gratuita da carto.com/basemaps/apikey per lo sfondo scuro CARTO.
  // Vuota = sfondo OpenStreetMap senza chiave.
  CARTO_KEY: ''
};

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

// Posizione approssimativa dalla connessione internet (gratuito, senza chiave): funziona ovunque nel mondo
async function ipPosition() {
  try {
    const r = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=it');
    const j = await r.json();
    if (typeof j.latitude !== 'number' || typeof j.longitude !== 'number') return null;
    return { lat: j.latitude, lon: j.longitude, name: j.locality || j.city || '', source: 'ip' };
  } catch (e) { return null; }
}

// Posizione: ?lat=&lon= nell'URL → GPS → posizione da rete → ultima nota → Reykjavík
function getPosition() {
  const q = new URLSearchParams(location.search);
  if (q.get('lat') && q.get('lon')) {
    return Promise.resolve({ lat: +q.get('lat'), lon: +q.get('lon'), name: q.get('name') || '', source: 'url' });
  }
  return new Promise((resolve) => {
    const fallback = async () => resolve((await ipPosition()) || Cache.get('lastPos') || App.DEFAULT_POS);
    if (!navigator.geolocation) return fallback();
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos = { lat: p.coords.latitude, lon: p.coords.longitude, name: '', source: 'gps' };
        Cache.set('lastPos', pos);
        resolve(pos);
      },
      fallback,
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60 * 1000 }
    );
  });
}

// Nome della località (servizio gratuito lato client, nessuna chiave)
async function placeName(lat, lon) {
  try {
    const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=it`);
    const j = await r.json();
    return j.locality || j.city || j.principalSubdivision || '';
  } catch (e) { return ''; }
}
