// Navigazione tra schermate e comandi hardware dell'r1
//
// HOME (riquadri) → Meteo → Mappa meteo
//                → Aurora A ⇄ Aurora B ⇄ Mappa aurora   (swipe orizzontale; la rotella scorre solo le ore)
//                → Posizione
// ◀ torna alla home · tasto laterale: dalla home apre il riquadro scelto, altrove torna alla home
(function () {
  let current = 'home';
  const $ = (id) => document.getElementById(id);

  function show(name) {
    current = name;
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    $('screen-' + name).classList.add('active');
    const pos = App.pos || App.DEFAULT_POS;
    if (name === 'map') { MapView.init(pos); MapView.show(); }
    if (name === 'aurora-map') { AuroraMap.init(pos); AuroraMap.show(); }
    if (name === 'aurora') openAurora();
    if (name === 'aurora-b') Aurora.renderB();
    if (name === 'loc') Loc.open();
  }

  // ---------- Home ----------
  const Home = {
    sel: 0,
    tiles() { return [...document.querySelectorAll('#tiles .tile')]; },
    render() { this.tiles().forEach((t, i) => t.classList.toggle('sel', i === this.sel)); },
    move(d) {
      const t = this.tiles();
      let i = this.sel;
      do { i = (i + d + t.length) % t.length; } while (t[i].classList.contains('off') && i !== this.sel);
      this.sel = i; this.render();
    },
    open(i = this.sel) { const go = this.tiles()[i].dataset.go; if (go) show(go); }
  };
  Home.tiles().forEach((t, i) => t.addEventListener('click', () => { Home.sel = i; Home.render(); Home.open(i); }));

  document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => show('home')));
  $('btn-map').addEventListener('click', () => show('map'));
  $('btn-back').addEventListener('click', () => show('meteo'));

  // Riquadro Meteo aggiornato ogni volta che arrivano i dati
  const meteoRender = Meteo.render.bind(Meteo);
  Meteo.render = (d, offline) => {
    meteoRender(d, offline);
    const [ico, desc] = wmo(d.current.weather_code);
    $('t-meteo-ico').innerHTML = ico;
    $('t-meteo').textContent = Math.round(d.current.temperature_2m) + '°';
    $('t-meteo-sub').textContent = desc + ' · ' + Math.round(d.current.wind_gusts_10m) + ' m/s';
  };

  // ---------- Aurora ----------
  function auroraTile() {
    if (!Aurora.night) return;
    if (Aurora.night.noDark) { $('t-aurora').textContent = '–'; $('t-aurora-sub').textContent = 'Non fa buio'; return; }
    const b = Aurora.night.best, [, , cls] = Aurora.verdict(b.score);
    const word = { good: 'Sì', mid: 'Forse', low: 'Poco prob.', none: 'Stanotte no' }[cls];
    $('t-aurora').textContent = b.score;
    $('t-aurora-sub').textContent = word + (b.score >= 30 ? ' · dalle ' + fmtTime(Aurora.night.from) : '');
    $('t-aurora-sub').className = 'tile-sub' + (cls === 'good' ? ' good' : '');
  }
  async function loadAurora(withOvation) {
    if (!App.pos) return false;
    try { await Aurora.load(App.pos, withOvation); auroraTile(); return true; }
    catch (e) { $('t-aurora-sub').textContent = 'Dati non disponibili'; return false; }
  }
  async function openAurora() {
    const fresh = Aurora.night && Aurora.ovation && Date.now() - Aurora.loadedAt < 30 * 60 * 1000 && Aurora.pos === App.pos;
    if (Aurora.night) Aurora.renderA();
    if (!fresh) {
      if (!Aurora.night) $('au-verdict').textContent = 'Caricamento';
      if (await loadAurora(true)) { Aurora.renderA(); if (current === 'aurora-b') Aurora.renderB(); }
      else if (!Aurora.night) $('au-verdict').textContent = 'Dati non disponibili';
    }
  }

  // Pagine Aurora: swipe orizzontale o tocco sui puntini. L'ora scelta resta la stessa tra pagina B e mappa.
  const AU_PAGES = ['aurora', 'aurora-b', 'aurora-map'];
  function goAuroraPage(i) {
    const from = AU_PAGES.indexOf(current);
    if (from < 0 || i < 0 || i >= AU_PAGES.length || i === from) return;
    if (from === 1 && i === 2) syncMapToB();
    if (from === 2 && i === 1) syncBToMap();
    show(AU_PAGES[i]);
    const el = $('screen-' + AU_PAGES[i]);
    el.classList.remove('from-right', 'from-left'); void el.offsetWidth;
    el.classList.add(i > from ? 'from-right' : 'from-left');
  }
  function syncMapToB() {
    const h = Aurora.hours[Aurora.sel]; if (!h) return;
    const now = new Date(); now.setMinutes(0, 0, 0);
    const idx = Math.max(0, Math.round((h.t - now) / 3600e3));
    if (AuroraMap.ready) AuroraMap.setHour(idx); else AuroraMap.hour = idx;
  }
  function syncBToMap() {
    if (!AuroraMap.ready) return;
    const t = +AuroraMap.times[AuroraMap.hour];
    const i = Aurora.hours.findIndex((h) => +h.t === t);
    if (i >= 0) Aurora.sel = i;
  }
  document.querySelectorAll('.pager i[data-page]').forEach((d) =>
    d.addEventListener('click', (e) => { e.stopPropagation(); goAuroraPage(+d.dataset.page); }));
  // Riconoscimento dello swipe: sulle pagine A e B ovunque; sulla mappa solo sulle barre (sulla mappa si trascina).
  // Sull'r1 (Android) si usano i touch event: con i pointer event il browser annulla il gesto orizzontale.
  function swipeArea(el) {
    let x0 = null, y0 = 0;
    const end = (x, y) => {
      if (x0 === null) return;
      const dx = x - x0, dy = y - y0; x0 = null;
      if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy) * 1.3) goAuroraPage(AU_PAGES.indexOf(current) + (dx < 0 ? 1 : -1));
    };
    el.addEventListener('touchstart', (e) => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
    el.addEventListener('touchmove', (e) => { if (x0 !== null) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; end(t.clientX, t.clientY); });
    el.addEventListener('touchcancel', () => { x0 = null; });
    // mouse (prova dal computer)
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { x0 = e.clientX; y0 = e.clientY; } });
    el.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') end(e.clientX, e.clientY); });
  }
  // Testi in basso toccabili ("‹ Riepilogo", "Mappa ›"): alternativa sicura allo swipe
  document.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => goAuroraPage(+b.dataset.goto)));
  swipeArea($('screen-aurora'));
  swipeArea($('screen-aurora-b'));
  document.querySelectorAll('#screen-aurora-map .map-top, #screen-aurora-map .map-bottom').forEach(swipeArea);

  // ---------- Posizione ----------
  const SOURCE_LABEL = { gps: 'GPS', url: '', manual: '', r1: '≈ r1', ip: '≈ rete', last: 'ultima', default: 'predef.' };
  const SOURCE_TEXT = {
    gps: 'GPS', url: 'indirizzo', manual: 'scelta a mano', r1: 'assistente r1',
    ip: 'connessione internet (approssimativa)', last: 'ultima posizione nota', default: 'predefinita (Reykjavík)'
  };
  const SOURCE_SHORT = { gps: 'GPS', url: 'Da indirizzo', manual: 'Scelta a mano', r1: 'Da r1 · appross.', ip: 'Da rete · appross.', last: 'Ultima nota', default: 'Predefinita' };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function paintPlace(pos) {
    const name = pos.name || `${pos.lat.toFixed(2)}, ${pos.lon.toFixed(2)}`;
    const tag = SOURCE_LABEL[pos.source] ? `<small>${SOURCE_LABEL[pos.source]}</small>` : '';
    document.querySelectorAll('.js-place').forEach((e) => { e.innerHTML = esc(name) + tag; });
    document.querySelectorAll('.js-place-short').forEach((e) => { e.textContent = name; });
    $('t-loc-sub').textContent = SOURCE_SHORT[pos.source] || '';
  }

  async function setPosition(pos) {
    App.pos = pos;
    paintPlace(pos);
    Meteo.load(pos);
    MapView.moveTo(pos);
    AuroraMap.moveTo(pos);
    loadAurora(current.startsWith('aurora')).then(() => {
      if (current === 'aurora') Aurora.renderA();
      if (current === 'aurora-b') Aurora.renderB();
    });
    if (!pos.name) {
      const n = await placeName(pos.lat, pos.lon);
      if (n && App.pos === pos) { pos.name = n; paintPlace(pos); }
    }
  }

  const Loc = {
    results: [], sel: 0,
    open() {
      const p = App.pos;
      $('loc-diag').innerHTML =
        `Fonte attuale: <b>${p ? SOURCE_TEXT[p.source] || p.source : '—'}</b><br>`
        + `GPS: ${App.diag.gps} · r1: ${App.diag.r1} · Rete: ${App.diag.ip}`;
      $('btn-auto').style.display = Cache.get('manualPos') ? '' : 'none';
    },
    render() {
      const $r = $('loc-results');
      $r.innerHTML = this.results.length
        ? this.results.map((x, i) => `<li data-i="${i}" class="${i === this.sel ? 'sel' : ''}">${esc(x.name)}<small>${esc(x.detail)}</small></li>`).join('')
        : '<li><small>Nessun risultato</small></li>';
      const s = $r.querySelector('.sel'); if (s) s.scrollIntoView({ block: 'nearest' });
    },
    choose(i) {
      const x = this.results[i]; if (!x) return;
      Cache.set('manualPos', x);
      setPosition(x);
      show('home');
    },
    next() { if (this.results.length) { this.sel = Math.min(this.results.length - 1, this.sel + 1); this.render(); } },
    prev() { if (this.results.length) { this.sel = Math.max(0, this.sel - 1); this.render(); } }
  };

  $('loc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const $in = $('loc-input');
    const text = $in.value.trim(); if (!text) return;
    $in.blur();
    $('loc-results').innerHTML = '<li><small>Ricerca…</small></li>';
    try { Loc.results = await searchPlaces(text); } catch (err) { Loc.results = []; }
    Loc.sel = 0; Loc.render();
  });
  $('loc-results').addEventListener('click', (e) => {
    const li = e.target.closest('li[data-i]'); if (li) Loc.choose(+li.dataset.i);
  });
  $('btn-auto').addEventListener('click', async () => {
    Cache.set('manualPos', null);
    show('home');
    document.querySelectorAll('.js-place').forEach((e) => { e.textContent = 'Localizzazione…'; });
    setPosition(await getPosition());
  });

  // ---------- Comandi hardware ----------
  // Rotella giù = avanti, su = indietro. Nella sezione Aurora scorre solo le ore.
  function wheel(d) {
    switch (current) {
      case 'home': return Home.move(d);
      case 'meteo': return d > 0 ? Meteo.next() : Meteo.prev();
      case 'map': return MapView.step(d);
      case 'loc': return d > 0 ? Loc.next() : Loc.prev();
      case 'aurora': return;                    // il riepilogo non ha ore da scorrere
      case 'aurora-b': return Aurora.step(d);
      case 'aurora-map': return AuroraMap.step(d);
    }
  }
  window.addEventListener('scrollDown', () => wheel(1));
  window.addEventListener('scrollUp', () => wheel(-1));
  window.addEventListener('sideClick', () => {
    if (current === 'home') return Home.open();
    if (current === 'loc' && Loc.results.length) return Loc.choose(Loc.sel);
    show('home');
  });

  // Nel browser del computer: frecce = rotella, spazio = tasto laterale
  if (!App.onR1) {
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'ArrowDown') { e.preventDefault(); window.dispatchEvent(new Event('scrollDown')); }
      if (e.key === 'ArrowUp') { e.preventDefault(); window.dispatchEvent(new Event('scrollUp')); }
      if (e.key === ' ') { e.preventDefault(); window.dispatchEvent(new Event('sideClick')); }
      if (e.key === 'ArrowRight') goAuroraPage(AU_PAGES.indexOf(current) + 1);
      if (e.key === 'ArrowLeft') goAuroraPage(AU_PAGES.indexOf(current) - 1);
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

  // Aggiorna meteo e aurora ogni 15 minuti
  setInterval(() => {
    if (!App.pos) return;
    Meteo.load(App.pos);
    loadAurora(current.startsWith('aurora')).then(() => { if (current === 'aurora') Aurora.renderA(); });
  }, 15 * 60 * 1000);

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
