// Schermata MAPPA: nuvole e precipitazioni previste, ora per ora.
// Dati: griglia di punti Open-Meteo che copre l'area visibile (una sola richiesta, gratuita).
// Quando sposti o allarghi la mappa la griglia viene ricaricata per la nuova area.
// La griglia viene interpolata e disegnata su un canvas sovrapposto alla mappa.
const MapView = {
  HOURS: 24,          // ore di previsione navigabili
  ROWS: 9, COLS: 11,  // punti della griglia sull'area visibile
  map: null, overlay: null, marker: null, grid: null, gridBounds: null,
  hour: 0, times: [], ready: false, loading: false, _timer: null,

  init(pos) {
    if (this.map) return;
    this.map = L.map('map', { zoomControl: false, attributionControl: true, minZoom: 3, worldCopyJump: true });
    // Sfondo: OpenStreetMap (gratuito, senza chiave) scurito via CSS.
    // Se in futuro si ottiene una chiave CARTO gratuita, metterla in App.CARTO_KEY (common.js).
    if (App.CARTO_KEY) {
      L.tileLayer(`https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=${App.CARTO_KEY}`, {
        maxZoom: 12, attribution: '© OpenStreetMap · © CARTO · Open-Meteo'
      }).addTo(this.map);
    } else {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 12, className: 'osm-dark', attribution: '© OpenStreetMap · Open-Meteo'
      }).addTo(this.map);
    }
    this.map.setView([pos.lat, pos.lon], 7);
    this.setMarker(pos);
    // Dopo ogni spostamento/zoom: se l'area visibile non è coperta, ricarica (con un piccolo ritardo)
    this.map.on('moveend', () => {
      clearTimeout(this._timer);
      this._timer = setTimeout(() => { if (!this.covers()) this.load(); }, 500);
    });
    // aspetta che la schermata abbia le sue dimensioni prima di calcolare l'area visibile
    setTimeout(() => { this.map.invalidateSize(); this.load(); }, 100);
  },

  // Ricentra la mappa quando cambia la posizione (GPS o città scelta a mano)
  moveTo(pos) {
    if (!this.map) return;
    this.setMarker(pos);
    this.map.setView([pos.lat, pos.lon], 7);
  },
  setMarker(pos) {
    if (this.marker) this.marker.setLatLng([pos.lat, pos.lon]);
    else this.marker = L.marker([pos.lat, pos.lon], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [16, 16] }) }).addTo(this.map);
  },

  // Quando la schermata diventa visibile Leaflet deve ricalcolare le dimensioni
  show() { if (this.map) setTimeout(() => { this.map.invalidateSize(); if (!this.covers()) this.load(); }, 50); },

  // La griglia attuale copre l'area visibile ed è abbastanza fitta per questo zoom?
  covers() {
    if (!this.gridBounds) return false;
    const v = this.map.getBounds(), g = this.gridBounds;
    if (!g.contains(v)) return false;
    const area = (b) => (b.getNorth() - b.getSouth()) * (b.getEast() - b.getWest());
    return area(v) > area(g) / 6; // se hai zoomato molto, ricarica più dettagliata
  },

  // Area da caricare: quella visibile + 20% di margine, latitudini limitate a ±80°
  targetBounds() {
    const b = this.map.getBounds().pad(0.2);
    const n = Math.min(80, b.getNorth()), s = Math.max(-80, b.getSouth());
    let w = b.getWest(), e = b.getEast();
    if (e - w > 359) { const c = (e + w) / 2; w = c - 179.5; e = c + 179.5; }
    return L.latLngBounds([s, w], [n, e]);
  },

  // Righe equidistanti in proiezione Mercator, così la griglia combacia con la mappa anche da lontano
  points(b) {
    const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
    const unmerc = (y) => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180 / Math.PI;
    const yN = merc(b.getNorth()), yS = merc(b.getSouth());
    const lats = [], lons = [];
    for (let r = 0; r < this.ROWS; r++) {
      const lat = unmerc(yN - (yN - yS) * r / (this.ROWS - 1)); // riga 0 = nord
      for (let c = 0; c < this.COLS; c++) {
        let lon = b.getWest() + (b.getEast() - b.getWest()) * c / (this.COLS - 1);
        lon = ((lon + 540) % 360) - 180; // vicino alla linea del cambio di data
        lats.push(lat.toFixed(3));
        lons.push(lon.toFixed(3));
      }
    }
    return { lats, lons };
  },

  async load() {
    if (this.loading) return;
    const $msg = document.getElementById('map-msg');
    const b = this.targetBounds();
    const key = b.toBBoxString();
    // Riusa i dati salvati se hanno meno di 30 minuti e coprono l'area
    // (chiave 'mapgrid2': il formato vecchio 'mapgrid' non è compatibile)
    try {
      const cached = Cache.get('mapgrid2');
      if (cached && cached.sw && cached.ne && Array.isArray(cached.data) && cached.rows === this.ROWS
          && Date.now() - cached.at < 30 * 60 * 1000) {
        const cb = L.latLngBounds(cached.sw, cached.ne);
        const area = (x) => (x.getNorth() - x.getSouth()) * (x.getEast() - x.getWest());
        if (cb.contains(this.map.getBounds()) && area(this.map.getBounds()) > area(cb) / 6) {
          this.setGrid(cached.data, cb);
          $msg.classList.add('hidden');
          return;
        }
      }
    } catch (e) { Cache.set('mapgrid2', null); }
    const { lats, lons } = this.points(b);
    const url = 'https://api.open-meteo.com/v1/forecast'
      + `?latitude=${lats.join(',')}&longitude=${lons.join(',')}`
      + `&hourly=cloud_cover,precipitation,snowfall&timezone=GMT&forecast_hours=${this.HOURS}`;
    this.loading = true;
    if (!this.ready) { $msg.textContent = 'Caricamento meteo…'; $msg.classList.remove('hidden'); }
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      let data = await r.json();
      if (!Array.isArray(data)) data = [data];
      const sw = [b.getSouth(), b.getWest()], ne = [b.getNorth(), b.getEast()];
      Cache.set('mapgrid2', { at: Date.now(), sw, ne, rows: this.ROWS, data });
      this.setGrid(data, L.latLngBounds(sw, ne));
      $msg.classList.add('hidden');
    } catch (e) {
      const old = Cache.get('mapgrid2');
      if (old && old.sw && old.ne && Array.isArray(old.data) && !this.ready) {
        this.setGrid(old.data, L.latLngBounds(old.sw, old.ne));
        $msg.textContent = '⚠️ Offline: dati salvati';
        setTimeout(() => $msg.classList.add('hidden'), 2000);
      } else if (!this.ready) {
        $msg.textContent = 'Meteo non disponibile: ' + (e && e.message ? e.message : 'nessuna connessione');
      }
    } finally {
      this.loading = false;
    }
    // se nel frattempo l'utente si è spostato ancora, ricarica
    if (this.ready && !this.covers()) setTimeout(() => this.load(), 100);
  },

  setGrid(data, bounds) {
    this.gridBounds = bounds;
    // orari in UTC → convertiti nell'ora locale del dispositivo
    this.times = data[0].hourly.time.map((t) => new Date(t + ':00Z'));
    const n = this.times.length;
    // grid[ora] = { cc:Float32Array, pr:Float32Array, sn:Float32Array } in ordine riga/colonna
    this.grid = [];
    for (let h = 0; h < n; h++) {
      const cc = new Float32Array(data.length), pr = new Float32Array(data.length), sn = new Float32Array(data.length);
      for (let i = 0; i < data.length; i++) {
        const hd = data[i].hourly;
        cc[i] = hd.cloud_cover[h] || 0;
        pr[i] = hd.precipitation[h] || 0;
        sn[i] = hd.snowfall[h] || 0;
      }
      this.grid.push({ cc, pr, sn });
    }
    this.ready = true;
    this.setHour(this.hour); // mantiene l'ora scelta con la rotella
  },

  // Interpolazione bilineare della griglia su un canvas piccolo (leggero per l'r1)
  draw(h) {
    const W = 120, H = 96, g = this.grid[h], R = this.ROWS, C = this.COLS;
    const cv = this._cv || (this._cv = document.createElement('canvas'));
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(W, H), px = img.data;
    const lerp = (arr, fr, fc) => {
      const r0 = Math.floor(fr), c0 = Math.floor(fc);
      const r1 = Math.min(r0 + 1, R - 1), c1 = Math.min(c0 + 1, C - 1);
      const dr = fr - r0, dc = fc - c0;
      const a = arr[r0 * C + c0], b = arr[r0 * C + c1], c = arr[r1 * C + c0], d = arr[r1 * C + c1];
      return (a * (1 - dc) + b * dc) * (1 - dr) + (c * (1 - dc) + d * dc) * dr;
    };
    for (let y = 0; y < H; y++) {
      const fr = (y / (H - 1)) * (R - 1);
      for (let x = 0; x < W; x++) {
        const fc = (x / (W - 1)) * (C - 1);
        const k = (y * W + x) * 4;
        const p = lerp(g.pr, fr, fc);
        const cc = lerp(g.cc, fr, fc) / 100;
        // base: nuvole grigio chiaro, trasparenza in base alla copertura
        let r = 216, gg = 222, bb = 233, a = Math.max(0, cc - 0.15) * 0.75;
        if (p > 0.05) {
          const snowShare = Math.min(1, lerp(g.sn, fr, fc) / 0.7 / p); // 1 cm neve ≈ 0,7 mm acqua
          let pr, pg, pb;
          // pioggia: azzurro → blu → blu scuro in modo continuo (0,5 → 2 → 6 mm/h)
          const u = p < 2 ? Math.max(0, (p - 0.5) / 1.5) * 0.5 : 0.5 + Math.min(1, (p - 2) / 4) * 0.5;
          pr = u < .5 ? 90 - 86 * u : 47 - 34 * (u - .5);
          pg = u < .5 ? 160 - 74 * u : 123 - 126 * (u - .5);
          pb = u < .5 ? 255 : 255 - 110 * (u - .5);
          if (snowShare > 0) {                                    // neve: rosa/viola, sfumata
            const sv = Math.min(1, snowShare * 1.5);
            pr += (228 - pr) * sv; pg += (143 - pg) * sv; pb += (240 - pb) * sv;
          }
          // passaggio graduale nuvole → precipitazione tra 0,05 e 0,5 mm/h
          const t = Math.min(1, (p - 0.05) / 0.45);
          r = r + (pr - r) * t; gg = gg + (pg - gg) * t; bb = bb + (pb - bb) * t;
          a = a + (Math.min(1, 0.45 + p / 4) - a) * t;
        }
        px[k] = r; px[k + 1] = gg; px[k + 2] = bb; px[k + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    const url = cv.toDataURL();
    if (this.overlay) { this.overlay.setUrl(url); this.overlay.setBounds(this.gridBounds); }
    else this.overlay = L.imageOverlay(url, this.gridBounds, { opacity: 0.85, className: 'wx-layer' }).addTo(this.map);
  },

  setHour(h) {
    if (!this.ready) return;
    this.hour = Math.max(0, Math.min(this.times.length - 1, h));
    this.draw(this.hour);
    const d = this.times[this.hour];
    const days = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
    const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    document.getElementById('map-time').textContent = this.hour === 0 ? `Ora · ${hm}` : `${days[d.getDay()]} ${hm} (+${this.hour}h)`;
    document.getElementById('timeline-fill').style.width = ((this.hour + 1) / this.times.length * 100) + '%';
  },
  next() { this.setHour(this.hour + 1); },
  prev() { this.setHour(this.hour - 1); }
};
