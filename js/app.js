// Navigazione tra schermate e comandi hardware dell'r1
(function () {
  let current = 'meteo';

  function show(name) {
    current = name;
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    document.getElementById('screen-' + name).classList.add('active');
    if (name === 'map') { MapView.init(App.pos || App.DEFAULT_POS); MapView.show(); }
    if (name === 'loc') Loc.open();
  }

  document.getElementById('btn-map').addEventListener('click', () => show('map'));
  document.getElementById('btn-back').addEventListener('click', () => show('meteo'));
  document.getElementById('place').addEventListener('click', () => show('loc'));
  document.getElementById('btn-loc-back').addEventListener('click', () => show('meteo'));

  // ---------- Posizione ----------
  const SOURCE_LABEL = { gps: 'GPS', url: '', manual: '', r1: '≈ r1', ip: '≈ rete', last: 'ultima', default: 'predef.' };
  const SOURCE_TEXT = {
    gps: 'GPS', url: 'indirizzo', manual: 'scelta a mano', r1: 'assistente r1',
    ip: 'connessione internet (approssimativa)', last: 'ultima posizione nota', default: 'predefinita (Reykjavík)'
  };

  async function setPosition(pos) {
    App.pos = pos;
    const $place = document.getElementById('place');
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const label = (n) => esc(n) + (SOURCE_LABEL[pos.source] ? `<small>${SOURCE_LABEL[pos.source]}</small>` : '');
    $place.innerHTML = label(pos.name || `${pos.lat.toFixed(2)}, ${pos.lon.toFixed(2)}`);
    Meteo.load(pos);
    MapView.moveTo(pos);
    if (!pos.name) {
      const n = await placeName(pos.lat, pos.lon);
      if (n && App.pos === pos) { pos.name = n; $place.innerHTML = label(n); }
    }
  }

  const Loc = {
    results: [], sel: 0,
    open() {
      const p = App.pos;
      document.getElementById('loc-diag').innerHTML =
        `Fonte attuale: <b>${p ? SOURCE_TEXT[p.source] || p.source : '—'}</b><br>`
        + `GPS: ${App.diag.gps} · r1: ${App.diag.r1} · Rete: ${App.diag.ip}`;
      document.getElementById('btn-auto').style.display = Cache.get('manualPos') ? '' : 'none';
    },
    render() {
      const $r = document.getElementById('loc-results');
      $r.innerHTML = this.results.length
        ? this.results.map((x, i) => `<li data-i="${i}" class="${i === this.sel ? 'sel' : ''}">${x.name}<small>${x.detail}</small></li>`).join('')
        : '<li><small>Nessun risultato</small></li>';
      const s = $r.querySelector('.sel'); if (s) s.scrollIntoView({ block: 'nearest' });
    },
    choose(i) {
      const x = this.results[i]; if (!x) return;
      Cache.set('manualPos', x);
      setPosition(x);
      show('meteo');
    },
    next() { if (this.results.length) { this.sel = Math.min(this.results.length - 1, this.sel + 1); this.render(); } },
    prev() { if (this.results.length) { this.sel = Math.max(0, this.sel - 1); this.render(); } }
  };

  document.getElementById('loc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const $in = document.getElementById('loc-input');
    const text = $in.value.trim(); if (!text) return;
    $in.blur();
    document.getElementById('loc-results').innerHTML = '<li><small>Ricerca…</small></li>';
    try { Loc.results = await searchPlaces(text); } catch (err) { Loc.results = []; }
    Loc.sel = 0; Loc.render();
  });
  document.getElementById('loc-results').addEventListener('click', (e) => {
    const li = e.target.closest('li[data-i]'); if (li) Loc.choose(+li.dataset.i);
  });
  document.getElementById('btn-auto').addEventListener('click', async () => {
    Cache.set('manualPos', null);
    show('meteo');
    document.getElementById('place').textContent = 'Localizzazione…';
    setPosition(await getPosition());
  });

  // ---------- Comandi hardware ----------
  // Rotella: giù = avanti / ora successiva, su = indietro
  const target = () => ({ map: MapView, loc: Loc }[current] || Meteo);
  window.addEventListener('scrollDown', () => target().next());
  window.addEventListener('scrollUp', () => target().prev());
  // Tasto laterale: Meteo ↔ Mappa; nella ricerca sceglie la città evidenziata
  window.addEventListener('sideClick', () => {
    if (current === 'loc') return Loc.choose(Loc.sel);
    show(current === 'map' ? 'meteo' : 'map');
  });

  // Nel browser del computer: frecce = rotella, Invio fuori dai campi = tasto laterale
  if (!App.onR1) {
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'ArrowDown') { e.preventDefault(); window.dispatchEvent(new Event('scrollDown')); }
      if (e.key === 'ArrowUp') { e.preventDefault(); window.dispatchEvent(new Event('scrollUp')); }
      if (e.key === ' ') { e.preventDefault(); window.dispatchEvent(new Event('sideClick')); }
    });
  }

  // ---------- Avvio ----------
  getPosition().then((pos) => {
    setPosition(pos);
    // Se non abbiamo il GPS (e la città non è scelta a mano), continua a provarci in background
    if (!['gps', 'manual', 'url'].includes(pos.source)) {
      watchGps((gps) => { if (!Cache.get('manualPos')) { Cache.set('lastPos', gps); setPosition(gps); } });
    }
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
