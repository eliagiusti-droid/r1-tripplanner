// Sezione BENZINA (Strumenti): tutte le stazioni di servizio d'Islanda con i prezzi.
// Dati: progetto open source Gasvaktin (github.com/gasvaktin/gasvaktin), che legge i prezzi
// dai siti di N1, Olís, ÓB, Orkan, Atlantsolía e Costco e li pubblica in JSON (gratis, senza chiave).
const Fuel = {
  URL: 'https://raw.githubusercontent.com/gasvaktin/gasvaktin/master/vaktin/gas.min.json',
  COMMITS: 'https://api.github.com/repos/gasvaktin/gasvaktin/commits?path=vaktin/gas.min.json&per_page=1',
  type: 'bensin95', onlyCheap: true, stations: null, updated: null, map: null, markers: [],

  async load() {
    const c = Cache.get('fuel');
    if (c) { this.stations = c.stations; this.updated = c.updated; }
    if (c && Date.now() - c.at < 30 * 60e3) return;
    try {
      const j = await (await fetch(this.URL, { cache: 'no-cache' })).json();
      this.stations = j.stations.filter((s) => s.geo && s.geo.lat);
      try {
        const cm = await (await fetch(this.COMMITS)).json();
        this.updated = cm[0].commit.committer.date;
      } catch (e) { /* data non indispensabile */ }
      Cache.set('fuel', { at: Date.now(), stations: this.stations, updated: this.updated });
    } catch (e) {
      if (!this.stations) throw e;
    }
  },
  dist(s) {
    const p = App.pos; if (!p) return null;
    const k = Math.PI / 180, dx = (s.geo.lon - p.lon) * Math.cos(p.lat * k) * 111.32, dy = (s.geo.lat - p.lat) * 110.57;
    return Math.hypot(dx, dy);
  },
  members(s) { return /costco/i.test(s.company); },   // serve la tessera Costco
  price(s) { return s[this.type]; },
  disc(s) { return s[this.type + '_discount']; },

  // Stazioni per la lista dal basso: le più economiche della zona, in ordine di distanza
  pick() {
    const all = this.stations.filter((s) => this.price(s)).map((s) => ({ s, d: this.dist(s) }));
    all.sort((a, b) => (a.d ?? 0) - (b.d ?? 0));
    let near = all.filter((x) => x.d == null || x.d <= 30);
    if (near.filter((x) => !this.members(x.s)).length < 8) near = all.slice(0, 25);
    const pub = near.filter((x) => !this.members(x.s)).map((x) => this.price(x.s));
    const min = Math.min(...pub), max = Math.max(...pub);
    this.zone = { min, max };
    const list = this.onlyCheap ? near.filter((x) => this.price(x.s) <= min + 4 || (this.members(x.s) && this.price(x.s) < min)) : near;
    return list.slice(0, 40);
  },

  color(p) {
    const all = this.stations.map((s) => this.price(s)).filter(Boolean).sort((a, b) => a - b);
    const q = (f) => all[Math.floor(f * (all.length - 1))];
    return p <= q(0.2) ? 'var(--olive)' : p <= q(0.6) ? 'var(--ink)' : 'var(--terra)';
  },
  initMap() {
    if (this.map) { setTimeout(() => this.map.invalidateSize(), 50); return; }
    this.map = L.map('fuel-map', { zoomControl: false, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, className: 'osm-dark', attribution: '© OpenStreetMap · prezzi Gasvaktin' }).addTo(this.map);
    const p = App.pos || TRIP.base;
    this.map.setView([p.lat, p.lon], 13);
    // la lista copre la metà bassa: sposto la mappa perché la posizione resti visibile sopra
    setTimeout(() => { this.map.invalidateSize(); this.map.panBy([0, document.getElementById('fuel-sheet').offsetHeight / 2], { animate: false }); }, 60);
    this.map.on('zoomend', () => this.drawMap());
  },
  drawMap() {
    if (!this.map || !this.stations) return;
    this.markers.forEach((m) => this.map.removeLayer(m));
    this.markers = [];
    const big = this.map.getZoom() >= 11;   // da vicino il prezzo, da lontano solo un pallino colorato
    this.stations.forEach((s) => {
      const p = this.price(s); if (!p) return;
      const icon = big
        ? L.divIcon({ className: '', iconSize: [46, 22], iconAnchor: [23, 11], html: `<div class="fuel-pin" style="background:${this.color(p)}">${Math.round(p)}</div>` })
        : L.divIcon({ className: '', iconSize: [10, 10], iconAnchor: [5, 5], html: `<div class="fuel-dot" style="background:${this.color(p)}"></div>` });
      const m = L.marker([s.geo.lat, s.geo.lon], { icon }).addTo(this.map);
      m.bindPopup(() => this.popup(s), { className: 'road-pop', maxWidth: 240 });
      this.markers.push(m);
    });
    if (App.pos) {
      if (this.me) this.me.setLatLng([App.pos.lat, App.pos.lon]);
      else this.me = L.circleMarker([App.pos.lat, App.pos.lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#4a90e2', fillOpacity: 1 }).addTo(this.map).bindTooltip('Tu');
      this.me.bringToFront();
    }
  },
  isk1(v) { return v.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); },
  eur(isk) { return isk / ((FX.rates && FX.perEur('ISK')) || FX.DOC_RATE); },
  dirUrl(s) { return `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${s.geo.lat},${s.geo.lon}`; },
  popup(s) {
    const p = this.price(s), d = this.disc(s), km = this.dist(s);
    return `<b>${escH(s.company)} · ${escH(s.name)}</b><br>`
      + `${this.type === 'bensin95' ? 'Benzina 95' : 'Diesel'}: <b class="dn-pop-eur">${this.isk1(p)} kr/l</b> (€ ${this.eur(p).toFixed(2).replace('.', ',')})`
      + (d ? `<br><small>${FX.fmt(d, 'ISK')} kr con tessera/chiave sconto</small>` : '')
      + (this.members(s) ? '<br><small>Solo per soci Costco</small>' : '')
      + (km != null ? `<br><small>${km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)} km in linea d'aria</small>` : '')
      + `<br><a class="sp-photo-link" href="${this.dirUrl(s)}" target="_blank" rel="noopener">Portami qui con Google Maps ›</a>`;
  },

  async open() {
    this.initMap();
    const $l = document.getElementById('fuel-list');
    if (!this.stations) $l.innerHTML = '<p class="gal-wait">Carico i prezzi…</p>';
    try { await this.load(); } catch (e) { $l.innerHTML = '<p class="gal-wait">Prezzi non disponibili: serve la rete.</p>'; return; }
    if (!FX.rates) FX.load().then(() => this.render());
    this.render();
  },
  render() {
    if (!this.stations) return;
    const $ = (id) => document.getElementById(id);
    $('fuel-type').innerHTML = [['bensin95', 'Benzina 95'], ['diesel', 'Diesel']].map(([k, l]) => `<button class="tr-dir${k === this.type ? ' on' : ''}" data-ft="${k}">${l}</button>`).join('')
      + `<button class="tr-dir${this.onlyCheap ? ' on' : ''}" data-cheap>€ solo i più economici</button>`;
    const list = this.pick(), z = this.zone;
    $('fuel-head').innerHTML = App.pos
      ? `<b>${list.length}</b> ${this.onlyCheap ? 'più economiche' : 'stazioni'} vicino a te · in zona da <b>${FX.fmt(z.min, 'ISK')}</b> a ${FX.fmt(z.max, 'ISK')} kr/l`
      : 'Posizione non disponibile: ordine per prezzo';
    $('fuel-list').innerHTML = list.map(({ s, d }) => {
      const p = this.price(s), save = Math.round((z.max - p) * 40), disc = this.disc(s);
      return `<div class="fuel-row" data-fk="${escH(s.key)}">
        <span class="fuel-price" style="color:${this.color(p)}">${this.isk1(p)}<small>kr/l</small></span>
        <span class="fuel-main"><b>${escH(s.company)} · ${escH(s.name)}</b>
          <small>€ ${this.eur(p).toFixed(2).replace('.', ',')}/l${save > 0 ? ` · risparmi ${FX.fmt(save, 'ISK')} kr su 40 l` : ''}${disc ? ` · ${FX.fmt(disc, 'ISK')} con sconto` : ''}${this.members(s) ? ' · solo soci Costco' : ''}</small></span>
        <span class="fuel-km">${d == null ? '' : (d < 10 ? d.toFixed(1).replace('.', ',') : Math.round(d)) + ' km'}<a href="${this.dirUrl(s)}" target="_blank" rel="noopener">Vai ›</a></span>
      </div>`;
    }).join('') || '<p class="gal-wait">Nessuna stazione trovata qui vicino.</p>';
    const up = this.updated ? new Date(this.updated) : null;
    $('fuel-note').textContent = (up ? `Prezzi aggiornati al ${up.toLocaleDateString('it-IT')} ${fmtTime(up)} (Gasvaktin, dai siti delle compagnie). ` : 'Prezzi da Gasvaktin, dai siti delle compagnie. ')
      + 'Alla pompa si paga con carta e PIN: se la carta non ha PIN, comprate una carta prepagata alla cassa della stazione. Distanze in linea d\'aria.';
    this.drawMap();
  },
  init() {
    document.getElementById('fuel-type').addEventListener('click', (e) => {
      const b = e.target.closest('[data-ft]'); if (b) { this.type = b.dataset.ft; this.render(); }
      if (e.target.closest('[data-cheap]')) { this.onlyCheap = !this.onlyCheap; this.render(); }
    });
    document.getElementById('fuel-list').addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const r = e.target.closest('[data-fk]'); if (!r || !this.map) return;
      const s = this.stations.find((x) => x.key === r.dataset.fk);
      document.getElementById('fuel-sheet').classList.remove('open');
      this.map.flyTo([s.geo.lat, s.geo.lon], 14, { duration: 0.6 });
      setTimeout(() => L.popup({ className: 'road-pop', maxWidth: 240 }).setLatLng([s.geo.lat, s.geo.lon]).setContent(this.popup(s)).openOn(this.map), 650);
    });
    document.getElementById('fuel-grip').addEventListener('click', () => document.getElementById('fuel-sheet').classList.toggle('open'));
  },
  updateMe() { if (this.map && App.pos && this.me) this.me.setLatLng([App.pos.lat, App.pos.lon]); }
};
