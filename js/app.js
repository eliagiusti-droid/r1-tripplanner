// Navigazione tra schermate e comandi hardware dell'r1
(function () {
  let current = 'meteo';

  function show(name) {
    current = name;
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    document.getElementById('screen-' + name).classList.add('active');
    if (name === 'map') { MapView.init(App.pos || App.DEFAULT_POS); MapView.show(); }
  }

  document.getElementById('btn-map').addEventListener('click', () => show('map'));
  document.getElementById('btn-back').addEventListener('click', () => show('meteo'));

  // Rotella: giù = avanti nel tempo, su = indietro
  window.addEventListener('scrollDown', () => (current === 'map' ? MapView : Meteo).next());
  window.addEventListener('scrollUp', () => (current === 'map' ? MapView : Meteo).prev());
  // Tasto laterale: passa da Meteo a Mappa e viceversa
  window.addEventListener('sideClick', () => show(current === 'map' ? 'meteo' : 'map'));

  // Nel browser del computer: frecce = rotella, spazio = tasto laterale
  if (!App.onR1) {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); window.dispatchEvent(new Event('scrollDown')); }
      if (e.key === 'ArrowUp') { e.preventDefault(); window.dispatchEvent(new Event('scrollUp')); }
      if (e.key === ' ') { e.preventDefault(); window.dispatchEvent(new Event('sideClick')); }
    });
  }

  // Avvio
  getPosition().then(async (pos) => {
    App.pos = pos;
    const $place = document.getElementById('place');
    const label = (n) => ({ gps: '📍 ', url: '📍 ', ip: '📶 ≈ ' }[pos.source] || '📍 ≈ ') + n;
    $place.textContent = label(pos.name || `${pos.lat.toFixed(2)}, ${pos.lon.toFixed(2)}`);
    Meteo.load(pos);
    const n = pos.name || await placeName(pos.lat, pos.lon);
    if (n) $place.textContent = label(n);
    if (pos.source === 'default') $place.title = 'GPS non disponibile: uso Reykjavík';
  });

  // Aggiorna il meteo ogni 15 minuti
  setInterval(() => { if (App.pos) Meteo.load(App.pos); }, 15 * 60 * 1000);

  // Aggiornamento automatico dell'app: se su GitHub c'è una versione nuova, ricarica
  // con ?v=<nuova> così l'r1 non usa i file vecchi in cache.
  async function checkUpdate() {
    try {
      const mine = document.querySelector('meta[name="app-version"]').content;
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      const latest = String((await r.json()).version);
      const q = new URLSearchParams(location.search);
      if (latest !== mine && q.get('v') !== latest) { // q.get('v') evita ricariche infinite
        q.set('v', latest);
        location.replace('index.html?' + q.toString());
      }
    } catch (e) { /* offline: si tiene la versione attuale */ }
  }
  checkUpdate();
  setInterval(checkUpdate, 30 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
})();
