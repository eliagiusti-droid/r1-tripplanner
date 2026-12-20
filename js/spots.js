// Sezione AURORA · SPOT: punti fotografici attorno a Reykjavík con la probabilità di fotografare l'aurora stanotte.
// Per ogni spot: nuvole previste in quel punto (Open-Meteo, una sola richiesta per tutti) + attività (Kp NOAA),
// buio e luna calcolati sul posto. Stesso punteggio della pagina Riepilogo, ora per ora; si mostra l'ora migliore.
const Spots = {
  LIST: [
    { n: 1, name: 'Grótta Lighthouse', lat: 64.1650, lon: -22.0220, dist: '~15 min', desc: 'Faro rosso e bianco su un isolotto, aurora sul mare. Molto frequentato.' },
    { n: 2, name: 'Rauðhólar', lat: 64.0939, lon: -21.7452, dist: '~15 min', desc: 'Coni vulcanici rossi in Heiðmörk, primo piano insolito e cielo abbastanza buio.' },
    { n: 3, name: 'Kleifarvatn', lat: 63.9257, lon: -21.9716, dist: '~30 min', desc: 'Grande lago su Reykjanes, sponde di sabbia nera e riflessi nelle notti calme.' },
    { n: 4, name: 'Garðskagaviti', lat: 64.0829, lon: -22.6944, dist: '~50 min', desc: 'Due fari sulla punta nord-ovest di Reykjanes, orizzonte aperto sull\'oceano.' },
    { n: 5, name: 'Old Akranes Lighthouse', lat: 64.3078, lon: -22.0954, dist: '~45 min', desc: 'Faro del 1918 sugli scogli, accanto a quello più recente.' },
    { n: 6, name: 'Þórufoss', lat: 64.2607, lon: -21.3701, dist: '~40 min', desc: 'Cascata poco frequentata vicino a Þingvellir. D\'inverno il terreno è ghiacciato.' },
    { n: 7, name: 'Þingvallakirkja', lat: 64.2574, lon: -21.1211, dist: '~50 min', desc: 'Chiesetta nel parco di Þingvellir, tra le placche tettoniche. Cielo molto buio.' },
    { n: 8, name: 'Kerið', lat: 64.0413, lon: -20.8851, dist: '~1 h', desc: 'Cratere vulcanico con lago. Ingresso a pagamento e orari diurni, da verificare.' },
    { n: 9, name: 'Gullfoss', lat: 64.3271, lon: -20.1199, dist: '~1 h 45', desc: 'Grande cascata a due salti nel canyon dell\'Hvítá. Piattaforme spesso ghiacciate.' },
    { n: 10, name: 'Seljalandsfoss', lat: 63.6156, lon: -19.9886, dist: '~1 h 45', desc: 'Cascata iconica della costa sud. D\'inverno il passaggio dietro è chiuso.' }
  ],
  // Codice colori (stesse soglie del giudizio del Riepilogo)
  CLASSES: [
    { min: 60, cls: 'good', label: 'Ottime', color: '#abb557' },
    { min: 30, cls: 'mid', label: 'Discrete', color: '#f2efe9' },
    { min: 10, cls: 'low', label: 'Scarse', color: '#d7816a' },
    { min: -1, cls: 'none', label: 'Quasi nulle', color: '#7c9299' }
  ],
  classOf(score) { return this.CLASSES.find((c) => score >= c.min); },

  // Foto dell'aurora scattate dallo spot: ricerca di immagini (le foto restano dei loro autori, non vengono copiate nell'app)
  photosUrl(s) {
    return 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(`"${s.name}" northern lights aurora`);
  },
  CAMERA: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',

  res: null, loadedAt: 0, map: null, markers: {},

  async load(force) {
    if (!force && this.res && Date.now() - this.loadedAt < 30 * 60e3) return true;
    if (!Aurora.kpOk) await Aurora.loadKp();
    const L0 = this.LIST;
    const url = 'https://api.open-meteo.com/v1/forecast'
      + `?latitude=${L0.map((s) => s.lat).join(',')}&longitude=${L0.map((s) => s.lon).join(',')}`
      + '&hourly=cloud_cover&timezone=GMT&forecast_hours=40';
    let data;
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      data = await r.json();
      if (!Array.isArray(data)) data = [data];
      Cache.set('spotsClouds', { at: Date.now(), data });
    } catch (e) {
      const c = Cache.get('spotsClouds');
      if (!c) { this.error = e.message; return false; }
      data = c.data; this.offline = true;
    }
    this.res = L0.map((s, i) => {
      const clouds = data[i].hourly.time.map((t, k) => ({ t: new Date(t + ':00Z'), cloud: data[i].hourly.cloud_cover[k] }));
      const h = Aurora.nightHours(s.lat, s.lon, clouds);
      if (!h || !h.length) return { s, score: 0, none: true };
      const best = h.reduce((m, x) => (x.score > m.score ? x : m), h[0]);
      let a = h.indexOf(best), b = a;
      const thr = Math.max(5, best.score * 0.8);
      while (a > 0 && h[a - 1].score >= thr) a--;
      while (b < h.length - 1 && h[b + 1].score >= thr) b++;
      return { s, score: best.score, best, from: h[a].t, to: new Date(+h[b].t + 3600e3), hours: h };
    });
    this.loadedAt = Date.now();
    return true;
  },

  // ---------- Mappa ----------
  initMap() {
    if (this.map) { setTimeout(() => this.map.invalidateSize(), 50); return; }
    this.map = L.map('spots-map', { zoomControl: false, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 13, className: 'osm-dark', attribution: '© OpenStreetMap · Open-Meteo · NOAA'
    }).addTo(this.map);
    this.map.fitBounds(L.latLngBounds(this.LIST.map((s) => [s.lat, s.lon])), { padding: [24, 24] });
  },
  drawMarkers() {
    Object.values(this.markers).forEach((m) => this.map.removeLayer(m));
    this.markers = {};
    (this.res || this.LIST.map((s) => ({ s, score: null }))).forEach((r) => {
      const c = r.score == null ? null : this.classOf(r.score);
      const icon = L.divIcon({ className: '', iconSize: [28, 28], iconAnchor: [14, 14],
        html: `<div class="spot-pin ${c ? c.cls : ''}" style="${c ? 'background:' + c.color : ''}">${r.s.n}</div>` });
      const m = L.marker([r.s.lat, r.s.lon], { icon }).addTo(this.map);
      m.bindPopup(() => this.popup(r), { className: 'road-pop', maxWidth: 240 });
      this.markers[r.s.n] = m;
    });
  },
  popup(r) {
    const c = r.score == null ? null : this.classOf(r.score);
    return `<b>${r.s.n}. ${escH(r.s.name)}</b><br>`
      + (c ? `<span class="dot" style="background:${c.color}"></span>${c.label} · ${r.score}/100` : 'Caricamento…')
      + (r.best && r.score >= 10 ? `<br>Meglio ${fmtTime(r.from)}–${fmtTime(r.to)} · nuvole ${Math.round(r.best.cloud)}%` : '')
      + `<br><small>${r.s.lat.toFixed(4)}, ${r.s.lon.toFixed(4)} · da Reykjavík ${r.s.dist}</small>`
      + `<br><a class="sp-photo-link" href="${this.photosUrl(r.s)}" target="_blank" rel="noopener">${this.CAMERA} Foto dell'aurora da qui</a>`;
  },

  // ---------- Tabella ----------
  render() {
    const $t = document.getElementById('spots-table');
    const rows = this.res || this.LIST.map((s) => ({ s, score: null }));
    $t.innerHTML = `<table class="spots"><thead><tr><th>#</th><th>Punto</th><th>Stanotte</th></tr></thead><tbody>`
      + rows.map((r) => {
        const c = r.score == null ? null : this.classOf(r.score);
        const when = r.best && r.score >= 10 ? `${fmtTime(r.from)}–${fmtTime(r.to)}` : r.none ? 'non fa buio' : '';
        return `<tr data-n="${r.s.n}">
          <td><span class="spot-pin sm ${c ? c.cls : ''}" style="${c ? 'background:' + c.color : ''}">${r.s.n}</span></td>
          <td class="sp-main"><b>${escH(r.s.name)} <a class="sp-photo" href="${this.photosUrl(r.s)}" target="_blank" rel="noopener" aria-label="Foto dell'aurora da ${escH(r.s.name)}">${this.CAMERA}</a></b><span>${escH(r.s.desc)}</span>
            <small>${r.s.lat.toFixed(4)}, ${r.s.lon.toFixed(4)} · da Reykjavík ${r.s.dist}</small>
            <button class="sp-route" data-route="${r.s.n}">Strada ›</button></td>
          <td class="sp-score">${c ? `<b style="color:${c.color === '#f2efe9' ? 'var(--ink)' : c.color}">${r.score}</b><span>${c.label}</span><small>${when}${r.best ? `<br>nuvole ${Math.round(r.best.cloud)}%` : ''}</small>` : '<span>…</span>'}</td>
        </tr>`;
      }).join('') + '</tbody></table>';
    const upd = this.loadedAt ? `Aggiornato alle ${fmtTime(new Date(this.loadedAt))}${this.offline ? ' (offline)' : ''}` : '';
    document.getElementById('spots-foot').textContent = upd ? upd + ' · Open-Meteo · NOAA' : (this.error ? 'Dati non disponibili' : 'Caricamento…');
  },
  focus(n) {
    const m = this.markers[n]; if (!m) return;
    this.map.flyTo(m.getLatLng(), 11, { duration: .6 });
    setTimeout(() => m.openPopup(), 650);
  },

  async open() {
    this.initMap();
    this.render(); this.drawMarkers();
    if (await this.load()) { this.render(); this.drawMarkers(); }
    else this.render();
  }
};
