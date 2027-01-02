// Navigazione tra schermate (web app per telefono)
//
// HOME (meteo di oggi + itinerari) → Itinerario → giornata → tappa
//      tasto Strumenti → Meteo → Mappa meteo
//                      → Aurora: Riepilogo ⇄ Ora per ora ⇄ Mappa   (swipe orizzontale o puntini)
//                      → Strade · Valuta · Traduttore · Posizione
// ‹ e il tasto "indietro" del telefono tornano alla schermata precedente.
(function () {
  let current = 'home';
  const $ = (id) => document.getElementById(id);
  const PARENT = { map: 'meteo' };

  function show(name, opts = {}) {
    const prev = current;
    current = name;
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    $('screen-' + name).classList.add('active');
    // Cronologia del browser: il tasto indietro di Android / lo swipe da bordo su iPhone funzionano
    // (le tre pagine Aurora si sostituiscono a vicenda: "indietro" da una qualsiasi torna alla home)
    if (!opts.fromHistory && name !== 'home') {
      const sameGroup = name.startsWith('aurora') && prev.startsWith('aurora');
      if (sameGroup) history.replaceState({ s: name }, ''); else history.pushState({ s: name }, '');
    }
    const pos = App.pos || App.DEFAULT_POS;
    if (name === 'map') { MapView.init(pos); MapView.show(); }
    if (name === 'aurora-map') { AuroraMap.init(pos); AuroraMap.show(); }
    if (name === 'aurora') openAurora();
    if (name === 'aurora-b') Aurora.renderB();
    if (name === 'aurora-spots') Spots.open();
    if (name === 'loc') Loc.open();
    if (name === 'trip') { Trip.renderList(); Trip.load().then(() => { Trip.renderList(); tripTile(); if (current === 'trip-day') Trip.renderDay(); }); }
    if (name === 'trip-day') Trip.renderDay();
    if (name === 'fx') FX.open();
    if (name === 'tr') Translate.renderDirs();
    if (name === 'dinner') Dinner.open();
    if (name === 'fuel') Fuel.open();
    if (name === 'trip-poi') Trip.renderPoi();
    if (name === 'roads') { Roads.init(App.pos); Roads.show(); Roads.refresh(App.pos).then(roadsTile); }
    if (name !== 'map') MapView.stopPlay();
    if (name !== 'aurora-map') AuroraMap.stopPlay();
  }
  history.replaceState(null, '');
  window.addEventListener('popstate', (e) => show((e.state && e.state.s) || 'home', { fromHistory: true }));

  // ---------- Home ----------
  document.querySelectorAll('[data-go]').forEach((t) => t.addEventListener('click', () => { if (t.dataset.go) show(t.dataset.go); }));
  // ‹ = come il tasto indietro del telefono
  function goBack() { if (history.state && history.state.s) history.back(); else show(PARENT[current] || 'home', { fromHistory: true }); }
  document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', goBack));
  $('btn-map').addEventListener('click', () => show('map'));
  $('btn-back').addEventListener('click', goBack);

  // Riquadro Meteo aggiornato ogni volta che arrivano i dati
  const meteoRender = Meteo.render.bind(Meteo);
  Meteo.render = (d, offline) => {
    meteoRender(d, offline);
    const [ico, desc] = wmo(d.current.weather_code);
    $('t-meteo-ico').innerHTML = ico;
    $('t-meteo').textContent = Math.round(d.current.temperature_2m) + '°';
    $('t-meteo-sub').textContent = desc + ' · ' + Math.round(d.current.wind_gusts_10m) + ' m/s';
    homeWeather(d, offline);
  };

  // Home: meteo e temperature di oggi + seconda fila con l'aurora ora per ora
  let lastMeteo = null;
  function homeWeather(d, offline) {
    lastMeteo = [d, offline];
    const c = d.current, dd = d.daily || {}, h = d.hourly;
    const [ico, desc] = wmo(c.weather_code);
    $('h-ico').innerHTML = ico;
    $('h-temp').textContent = Math.round(c.temperature_2m) + '°';
    $('h-desc').textContent = desc;
    const hasD = dd.time && dd.temperature_2m_max;
    $('h-mm').innerHTML = hasD ? `Max <b>${Math.round(dd.temperature_2m_max[0])}°</b> · Min <b>${Math.round(dd.temperature_2m_min[0])}°</b>` : '&nbsp;';
    const f = [`Percepita ${Math.round(c.apparent_temperature)}°`,
      `Raffiche <span class="w ${windClass(c.wind_gusts_10m)}">${Math.round(c.wind_gusts_10m)} m/s</span>`];
    if (hasD && dd.precipitation_sum) f.push((dd.precipitation_sum[0] ?? 0) < 0.1 ? 'Niente pioggia' : `${dd.precipitation_sum[0].toFixed(1)} mm oggi`);
    if (dd.sunrise && dd.sunrise[0]) f.push(`☀︎ ${hhmm(dd.sunrise[0])}–${hhmm(dd.sunset[0])}`);
    if (offline) f.push('offline');
    $('h-facts').innerHTML = f.map((x) => `<span>${x}</span>`).join('');
    // ore del meteo (ora locale del luogo) → istante UTC, per trovare la stessa ora nei dati aurora
    const off = (d.utc_offset_seconds || 0) * 1000;
    const au = (Aurora.all || []).reduce((m, x) => { m[+x.t] = x; return m; }, {});
    let hrs = '', anyAu = false;
    for (let i = 0; i < Math.min(h.time.length, 12); i++) {
      const t = Date.parse(h.time[i] + ':00Z') - off, a = au[t];
      let cell;
      if (!a) cell = '<span class="au-cell none"><i>·</i><em>–</em></span>';
      else if (a.sun > -6) cell = '<span class="au-cell day" title="C\'è luce"><i>☀︎</i><em>luce</em></span>';
      else {
        anyAu = true;
        const cls = a.score >= 60 ? 'good' : a.score >= 30 ? 'mid' : a.score >= 10 ? 'low' : 'no';
        cell = `<span class="au-cell ${cls}" title="Aurora ${a.score}%">${AURORA_ICO}<em>${a.score}</em></span>`;
      }
      hrs += `<span class="th"><small>${i ? hhmm(h.time[i]) : 'Ora'}</small>${wmo(h.weather_code[i])[0]}<b>${h.temperature_2m[i] == null ? '–' : Math.round(h.temperature_2m[i]) + '°'}</b>${cell}</span>`;
    }
    $('h-hours').innerHTML = `<span class="th th-lbl"><small>&nbsp;</small><span>Meteo</span><b>&nbsp;</b><span class="au-lbl">Aurora</span></span>` + hrs;
    const n = Aurora.night;
    $('h-au').innerHTML = !Aurora.all ? 'Aurora: carico i dati…'
      : n && n.noDark ? 'Aurora: in queste ore non fa buio'
      : n && n.best ? `Aurora stanotte <b class="${n.best.score >= 60 ? 'good' : n.best.score >= 30 ? 'mid' : ''}">${n.best.score}/100</b>${n.best.score >= 10 ? ' · meglio ' + fmtTime(n.from) + '–' + fmtTime(n.to) : ' · poco probabile'} <span class="h-au-go" data-go-au>Dettagli ›</span>`
      : '';
    $('h-au').classList.toggle('dim', !anyAu);
  }

  // ---------- Aurora ----------
  const AURORA_ICO = '<svg viewBox="0 0 24 24" class="ico au-ico"><path d="M4 18c1-5 1-9 3-13M9 19c.5-5 1-9 3-14M14 19c0-5 1-9 3-14M19 18c-.5-4 0-8 1-11"/></svg>';
  $('h-au').addEventListener('click', (e) => { e.stopPropagation(); show('aurora'); });
  function auroraTile() {
    if (!Aurora.night) return;
    if (Aurora.night.noDark) { $('t-aurora').textContent = '–'; $('t-aurora-sub').textContent = 'Non fa buio'; return; }
    const b = Aurora.night.best, [, , cls] = Aurora.verdict(b.score);
    const word = { good: 'Sì', mid: 'Forse', low: 'Poco probabile', none: 'Stanotte no' }[cls];
    $('t-aurora').textContent = b.score;
    $('t-aurora-sub').textContent = word + (b.score >= 30 ? ' · dalle ' + fmtTime(Aurora.night.from) : '');
    $('t-aurora-sub').className = 'tile-sub' + (cls === 'good' ? ' good' : '');
  }
  async function loadAurora(withOvation) {
    if (!App.pos) return false;
    try { await Aurora.load(App.pos, withOvation); auroraTile(); if (lastMeteo) homeWeather(...lastMeteo); return true; }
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

  // Pagine Aurora: swipe orizzontale, tocco sui puntini o sui link in basso.
  // L'ora scelta resta la stessa tra "Ora per ora" e mappa.
  const AU_PAGES = ['aurora', 'aurora-b', 'aurora-map', 'aurora-spots'];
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
  document.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => goAuroraPage(+b.dataset.goto)));
  // Swipe: sulle pagine di testo ovunque, sulla mappa solo sulla barra in alto (sulla mappa si trascina)
  function swipeArea(el) {
    let x0 = null, y0 = 0;
    el.addEventListener('touchstart', (e) => {
      // le strisce che scorrono in orizzontale non cambiano pagina
      if (e.target.closest('.days-row')) { x0 = null; return; }
      const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY;
    }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) goAuroraPage(AU_PAGES.indexOf(current) + (dx < 0 ? 1 : -1));
    });
    el.addEventListener('touchcancel', () => { x0 = null; });
  }
  swipeArea($('screen-aurora'));
  swipeArea($('screen-aurora-b'));
  document.querySelectorAll('#screen-aurora-map .map-top, #screen-aurora-spots .swipe-bar, #spots-table').forEach(swipeArea);
  // Spot: tocco su una riga → mappa sul punto; "Strada ›" → percorso nella sezione Strade
  $('spots-table').addEventListener('click', (e) => {
    if (e.target.closest('.sp-photo')) return; // il link alle foto si apre da solo, senza spostare la mappa
    const rb = e.target.closest('[data-route]');
    if (rb) {
      const sp = Spots.LIST.find((x) => x.n === +rb.dataset.route);
      show('roads');
      Roads.setTo({ lat: sp.lat, lon: sp.lon, name: sp.name });
      return;
    }
    const tr = e.target.closest('tr[data-n]'); if (tr) Spots.focus(+tr.dataset.n);
  });

  // ---------- Itinerario ----------
  function tripTile() {
    const today = new Date().toISOString().slice(0, 10), days = TRIP.days;
    const cur = days.find((d) => d.date === today), next = days.find((d) => d.date > today) ;
    const d = cur || next;
    if (!d) { $('t-trip').textContent = 'Viaggio concluso'; $('t-trip-sub').textContent = 'Buon rientro!'; return; }
    const dv = Trip.dayVerdict(d), v = Trip.VERDICT[dv.level];
    if (cur) $('t-trip').textContent = `Oggi · Giorno ${d.id}: ${d.title}`;
    else {
      const n = Math.round((new Date(d.date + 'T00:00:00Z') - new Date(today + 'T00:00:00Z')) / 864e5);
      $('t-trip').textContent = d.id === 1 ? `Si parte tra ${n} giorn${n === 1 ? 'o' : 'i'}` : `Domani · Giorno ${d.id}: ${d.title}`;
    }
    $('t-trip-sub').innerHTML = `${cur || d.id !== 1 ? '' : 'Giorno 1: ' + escH(d.title) + ' · '}<span style="color:${v.color}">${v.label}</span>`;
    homeDays(cur);
  }
  // Home: le giornate del viaggio, da aprire direttamente
  function homeDays(cur) {
    $('home-days').innerHTML = TRIP.days.map((d) => {
      const dv = Trip.dayVerdict(d);
      return `<button class="hday${cur && cur.id === d.id ? ' now' : ''}" data-day="${d.id}">
        <span class="hday-n">${d.emoji}<b>${d.id}</b></span>
        <span class="hday-main"><span class="hday-date">${Trip.dayLabel(d)}</span><span class="hday-title">${escH(d.title)}</span></span>
        ${Trip.badge(dv.level, true)}</button>`;
    }).join('');
  }
  $('home-days').addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]'); if (!b) return;
    Trip.day = TRIP.days.find((d) => d.id === +b.dataset.day); show('trip-day');
  });
  $('t-trip-box').addEventListener('click', () => show('trip'));
  FX.init(); Translate.init(); Dinner.init(); Fuel.init();
  FX.load().then(() => FX.render());
  $('trip-rules').innerHTML = TRIP.info.concat(TRIP.rules).map((x) => `<p>${escH(x)}</p>`).join('');
  $('trip-days').addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]'); if (!b) return;
    Trip.day = TRIP.days.find((d) => d.id === +b.dataset.day); show('trip-day');
  });
  $('trip-day-body').addEventListener('click', (e) => {
    const b = e.target.closest('[data-poi]'); if (!b) return;
    Trip.poi = Trip.stop(b.dataset.poi); show('trip-poi');
  });
  $('trip-poi-body').addEventListener('click', (e) => {
    const cb = e.target.closest('[data-closed]');
    if (cb) {
      // mostra i tratti chiusi insieme al percorso previsto per arrivare alla tappa
      const s = Trip.poi, leg = Trip.roadLevel(s).leg;
      const route = leg && leg.coords ? { coords: leg.coords, km: leg.km, to: s.name, runs: leg.runs,
        gmaps: `https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${leg.from.lat},${leg.from.lon}&destination=${encodeURIComponent(s.maps || s.name + ', Iceland')}`,
        from: leg.from.id === 'base' ? 'Casa (Kópavogur)' : leg.from.id === 'airport' ? 'Aeroporto' : (leg.from.name || leg.from.gname || '') } : null;
      show('roads'); Roads.highlight(cb.dataset.closed.split(','), { route }); return;
    }
    if (!e.target.closest('#poi-route')) return;
    const s = Trip.poi, leg = Trip.roadLevel(s).leg;
    const prev = leg ? leg.from : (Trip.routes(s.day).map((r) => r.pts[r.pts.findIndex((w) => w.id === s.id) - 1]).find(Boolean) || TRIP.base);
    show('roads');
    Roads.from = { lat: prev.lat, lon: prev.lon, name: prev.id === 'base' ? 'Casa (Kópavogur)' : prev.name };
    $('roads-from').value = Roads.from.name;
    Roads.setTo({ lat: s.lat, lon: s.lon, name: s.name });
  });
  async function loadTrip() { await Trip.load(); tripTile(); }

  // ---------- Strade ----------
  function roadsTile() {
    if (!Roads.status) return;
    const p = App.pos, inIce = p && Roads.inIceland(p) && Roads.geo;
    const c = inIce ? Roads.near(p) : Roads.totals();
    $('t-roads').textContent = c.closed;
    $('t-roads').style.color = c.closed ? 'var(--terra)' : '';
    $('t-roads-sub').textContent = inIce
      ? (c.closed ? `chiuse · ${c.warn} con neve` : c.warn ? `nessuna chiusa · ${c.warn} con neve` : 'tutte percorribili')
      : `chiuse in Islanda · ${c.warn} con neve`;
  }
  async function loadRoads() { if (await Roads.load()) roadsTile(); else $('t-roads-sub').textContent = 'Dati non disponibili'; }

  // Ricerca di partenza e destinazione (solo Islanda)
  let roadsField = 'to', roadsTimer = null, roadsList = [];
  const $rr = $('roads-results');
  function roadsShowList(items) {
    roadsList = items;
    $rr.innerHTML = items.length ? items.map((x, i) => `<li data-i="${i}" class="${x.me ? 'me' : ''}">${escH(x.name)}${x.detail ? `<small>${escH(x.detail)}</small>` : ''}</li>`).join('')
      : '<li><small>Nessun luogo trovato in Islanda</small></li>';
    $rr.classList.remove('hidden');
  }
  async function roadsSearch() {
    const el = $('roads-' + roadsField), text = el.value.trim();
    const me = roadsField === 'from' && App.pos && Roads.inIceland(App.pos) ? [{ me: true, name: 'La mia posizione', lat: App.pos.lat, lon: App.pos.lon }] : [];
    if (text.length < 2) { if (me.length) roadsShowList(me); else $rr.classList.add('hidden'); return; }
    let res = [];
    try { res = await searchPlaces(text, 'IS'); } catch (e) { /* offline */ }
    roadsShowList(me.concat(res));
  }
  ['from', 'to'].forEach((f) => {
    const el = $('roads-' + f);
    el.addEventListener('focus', () => { roadsField = f; roadsSearch(); });
    el.addEventListener('input', () => {
      roadsField = f;
      if (!el.value.trim()) { if (f === 'from') Roads.from = null; else Roads.to = null; }
      clearTimeout(roadsTimer); roadsTimer = setTimeout(roadsSearch, 350);
    });
  });
  $('roads-form').addEventListener('submit', (e) => { e.preventDefault(); roadsSearch(); });
  $rr.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-i]'); if (!li) return;
    const x = roadsList[+li.dataset.i], p = { lat: x.lat, lon: x.lon, name: x.name };
    $rr.classList.add('hidden');
    $('roads-' + roadsField).value = x.name; $('roads-' + roadsField).blur();
    if (roadsField === 'from') { Roads.from = p; if (Roads.to) Roads.go(); else $('roads-to').focus(); }
    else Roads.setTo(p);
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('#roads-results, .roads-form')) $rr.classList.add('hidden'); });
  $('roads-handle').addEventListener('click', () => Roads.setSheet(!Roads.sheetOpen));

  // ---------- Posizione ----------
  const SOURCE_LABEL = { gps: 'GPS', url: '', manual: 'scelta a mano', ip: '≈ da rete', last: 'ultima nota', default: 'predefinita' };
  const SOURCE_TEXT = {
    gps: 'GPS del telefono', url: 'indirizzo', manual: 'città scelta a mano',
    ip: 'connessione internet (approssimativa)', last: 'ultima posizione nota', default: 'predefinita (Reykjavík)'
  };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function paintPlace(pos) {
    const name = pos.name || `${pos.lat.toFixed(2)}, ${pos.lon.toFixed(2)}`;
    const tag = SOURCE_LABEL[pos.source] ? `<small>${SOURCE_LABEL[pos.source]}</small>` : '';
    document.querySelectorAll('.js-place').forEach((e) => { e.innerHTML = esc(name) + tag; });
    document.querySelectorAll('.js-place-short').forEach((e) => { e.textContent = name; });
    const src = pos.source === 'gps' ? `GPS · ±${Math.round(pos.acc || 0)} m` : (SOURCE_TEXT[pos.source] || '');
    $('home-src').textContent = src.charAt(0).toUpperCase() + src.slice(1);
    $('t-loc-sub').textContent = pos.source === 'gps' ? 'GPS attivo' : (SOURCE_LABEL[pos.source] || '').replace(/^./, (c) => c.toUpperCase());
  }

  let lastFull = 0;
  async function setPosition(pos) {
    App.pos = pos;
    lastFull = Date.now();
    paintPlace(pos);
    Meteo.load(pos);
    MapView.moveTo(pos);
    AuroraMap.moveTo(pos);
    loadRoads();
    tripTile(); loadTrip();
    loadAurora(current.startsWith('aurora')).then(() => {
      if (current === 'aurora') Aurora.renderA();
      if (current === 'aurora-b') Aurora.renderB();
    });
    if (!pos.name) {
      const n = await placeName(pos.lat, pos.lon);
      if (n && App.pos === pos) { pos.name = n; paintPlace(pos); }
    }
  }

  // Il GPS aggiorna la posizione mentre ti muovi. Spostamenti piccoli aggiornano solo il punto sulla mappa;
  // oltre 3 km (o ogni 20 minuti) si ricaricano meteo e aurora.
  Geo.onFix((g) => {
    if (Cache.get('manualPos') || new URLSearchParams(location.search).get('lat')) return;
    const cur = App.pos;
    if (!cur) return;
    const km = L.latLng(cur.lat, cur.lon).distanceTo([g.lat, g.lon]) / 1000;
    if (cur.source !== 'gps' || km > 3 || Date.now() - lastFull > 20 * 60e3) {
      setPosition(Object.assign({}, g, { name: km < 3 && cur.source === 'gps' ? cur.name : '' }));
    } else {
      Object.assign(cur, { lat: g.lat, lon: g.lon, acc: g.acc, at: g.at });
      if (MapView.map) MapView.setMarker(cur);
      if (AuroraMap.map) AuroraMap.setMarker(cur);
      Dinner.updateMe(); Fuel.updateMe();
      paintPlace(cur);
    }
  });

  const Loc = {
    results: [],
    open() {
      const p = App.pos;
      const manual = !!Cache.get('manualPos');
      $('loc-diag').innerHTML =
        `Fonte attuale: <b>${p ? SOURCE_TEXT[p.source] || p.source : '—'}</b><br>`
        + `GPS: ${App.diag.gps}${App.diag.gps === 'permesso negato' ? ' — consenti la posizione a questo sito nelle impostazioni del browser' : ''}`;
      $('btn-gps').textContent = manual ? 'Torna al GPS del telefono' : (p && p.source === 'gps' ? 'GPS attivo · aggiorna' : 'Usa il GPS del telefono');
    },
    render() {
      $('loc-results').innerHTML = this.results.length
        ? this.results.map((x, i) => `<li data-i="${i}">${esc(x.name)}<small>${esc(x.detail)}</small></li>`).join('')
        : '<li><small>Nessun risultato</small></li>';
    },
    choose(i) {
      const x = this.results[i]; if (!x) return;
      Cache.set('manualPos', x);
      setPosition(x);
      goBack();
    }
  };
  $('loc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const $in = $('loc-input');
    const text = $in.value.trim(); if (!text) return;
    $in.blur();
    $('loc-results').innerHTML = '<li><small>Ricerca…</small></li>';
    try { Loc.results = await searchPlaces(text); } catch (err) { Loc.results = []; }
    Loc.render();
  });
  $('loc-results').addEventListener('click', (e) => {
    const li = e.target.closest('li[data-i]'); if (li) Loc.choose(+li.dataset.i);
  });
  $('btn-gps').addEventListener('click', async () => {
    Cache.set('manualPos', null);
    $('btn-gps').textContent = 'Ricerca GPS…';
    Geo.stop(); Geo.last = null; App.diag.gps = 'non provato';
    const pos = await getPosition();
    setPosition(pos);
    if (pos.source === 'gps') goBack(); else Loc.open();
  });

  // ---------- Installazione come app ----------
  const Install = {
    deferred: null,
    standalone: () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    show(html) {
      if (this.standalone() || Cache.get('installHintClosed')) return;
      const el = $('install-hint');
      el.innerHTML = html + '<button aria-label="Chiudi">×</button>';
      el.classList.remove('hidden');
      el.querySelector('button[aria-label="Chiudi"]').onclick = () => { el.classList.add('hidden'); Cache.set('installHintClosed', true); };
    }
  };
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); Install.deferred = e;
    Install.show('<span><b>Installa Trip</b> sulla schermata Home per aprirla come un\'app.</span><button class="chip" id="btn-install">Installa</button>');
    const b = $('btn-install');
    if (b) b.onclick = async () => { Install.deferred.prompt(); await Install.deferred.userChoice; $('install-hint').classList.add('hidden'); };
  });
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !Install.standalone()) {
    Install.show('<span>Per installare Trip: tocca <b>Condividi</b> e poi <b>Aggiungi alla schermata Home</b>.</span>');
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

  // ---------- Avvio ----------
  getPosition().then((pos) => {
    setPosition(pos);
    if (pos.source !== 'manual' && pos.source !== 'url') Geo.start(); // continua a seguire il GPS
  });

  // Aggiorna meteo e aurora ogni 15 minuti; al ritorno sull'app riattiva il GPS e controlla gli aggiornamenti
  setInterval(() => {
    if (!App.pos) return;
    Meteo.load(App.pos);
    loadAurora(current.startsWith('aurora')).then(() => { if (current === 'aurora') Aurora.renderA(); });
    Roads.load(true).then(() => { roadsTile(); if (current === 'roads') { Roads.draw(); if (!Roads.result) Roads.renderSheet(App.pos, true); } });
  }, 15 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    checkUpdate();
    if (!Cache.get('manualPos') && App.diag.gps !== 'permesso negato') Geo.start();
    if (App.pos && Date.now() - lastFull > 15 * 60e3) setPosition(App.pos);
  });

  // Aggiornamento automatico: se su GitHub c'è una versione nuova, ricarica una volta
  async function checkUpdate() {
    try {
      const mine = document.querySelector('meta[name="app-version"]').content;
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      const latest = String((await r.json()).version);
      const q = new URLSearchParams(location.search);
      if (latest !== mine && q.get('v') !== latest) {
        q.set('v', latest);
        location.replace(location.pathname + '?' + q.toString());
      }
    } catch (e) { /* offline: si tiene la versione attuale */ }
  }
  checkUpdate();
  setInterval(checkUpdate, 30 * 60 * 1000);
})();
