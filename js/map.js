// Schermata MAPPA: nuvole e precipitazioni previste, ora per ora.
// Dati: griglia di punti Open-Meteo attorno alla posizione (una sola richiesta, gratuita).
// La griglia viene interpolata e disegnata su un canvas sovrapposto alla mappa.
const MapView = {
  HOURS: 24,          // ore di previsione navigabili
  ROWS: 9, COLS: 11,  // punti della griglia (≈ 30 km tra un punto e l'altro)
  SPAN_LAT: 1.3,      // ± gradi di latitudine (≈ 145 km a nord e a sud)
  SPAN_LON: 2.8,      // ricalcolato in init() in base alla latitudine
  map: null, overlay: null, grid: null, hour: 0, times: [], bounds: null, ready: false,

  init(pos) {
    if (this.map) return;
    this.map = L.map('map', { zoomControl: false, attributionControl: true });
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
    // Stessa area in km a qualsiasi latitudine: i gradi di longitudine si stringono verso i poli
    const cosLat = Math.max(0.2, Math.cos(pos.lat * Math.PI / 180));
    this.SPAN_LON = Math.min(30, this.SPAN_LAT * 1.15 * (240 / 282) / cosLat);
    const s = pos.lat, w = pos.lon;
    this.bounds = L.latLngBounds([s - this.SPAN_LAT, w - this.SPAN_LON], [s + this.SPAN_LAT, w + this.SPAN_LON]);
    this.map.fitBounds(this.bounds.pad(-0.15));
    L.marker([pos.lat, pos.lon], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [16, 16] }) }).addTo(this.map);
    this.load(pos);
  },

  // Quando la schermata diventa visibile Leaflet deve ricalcolare le dimensioni
  show() { if (this.map) setTimeout(() => this.map.invalidateSize(), 50); },

  points(pos) {
    const lats = [], lons = [];
    for (let r = 0; r < this.ROWS; r++) {
      for (let c = 0; c < this.COLS; c++) {
        // riga 0 = nord
        lats.push((pos.lat + this.SPAN_LAT - (2 * this.SPAN_LAT * r) / (this.ROWS - 1)).toFixed(3));
        let lon = pos.lon - this.SPAN_LON + (2 * this.SPAN_LON * c) / (this.COLS - 1);
        lon = ((lon + 540) % 360) - 180; // vicino alla linea del cambio di data
        lons.push(lon.toFixed(3));
      }
    }
    return { lats, lons };
  },

  async load(pos) {
    const $msg = document.getElementById('map-msg');
    // Riusa i dati se hanno meno di 30 minuti (meno richieste a Open-Meteo, apertura immediata)
    const cached = Cache.get('mapgrid');
    if (cached && Date.now() - cached.at < 30 * 60 * 1000 && cached.rows === this.ROWS
        && Math.abs(cached.lat - pos.lat) < 0.1 && Math.abs(cached.lon - pos.lon) < 0.1) {
      this.setGrid(cached.data);
      $msg.classList.add('hidden');
      return;
    }
    const { lats, lons } = this.points(pos);
    const url = 'https://api.open-meteo.com/v1/forecast'
      + `?latitude=${lats.join(',')}&longitude=${lons.join(',')}`
      + `&hourly=cloud_cover,precipitation,snowfall&timezone=auto&forecast_hours=${this.HOURS}`;
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      let data = await r.json();
      if (!Array.isArray(data)) data = [data];
      Cache.set('mapgrid', { at: Date.now(), lat: pos.lat, lon: pos.lon, rows: this.ROWS, data });
      this.setGrid(data);
      $msg.classList.add('hidden');
    } catch (e) {
      const old = Cache.get('mapgrid');
      if (old && Math.abs(old.lat - pos.lat) < 0.3 && Math.abs(old.lon - pos.lon) < 0.3) {
        this.setGrid(old.data);
        $msg.textContent = '⚠️ Offline: dati salvati';
        setTimeout(() => $msg.classList.add('hidden'), 2000);
      } else {
        $msg.textContent = 'Mappa non disponibile offline';
      }
    }
  },

  setGrid(data) {
    this.times = data[0].hourly.time;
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
    this.setHour(0);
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
    if (this.overlay) this.overlay.setUrl(url);
    else this.overlay = L.imageOverlay(url, this.bounds, { opacity: 0.85, className: 'wx-layer' }).addTo(this.map);
  },

  setHour(h) {
    if (!this.ready) return;
    this.hour = Math.max(0, Math.min(this.times.length - 1, h));
    this.draw(this.hour);
    const t = this.times[this.hour];
    const days = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
    const d = new Date(t + ':00');
    const lbl = `${days[d.getDay()]} ${hhmm(t)}`;
    document.getElementById('map-time').textContent = this.hour === 0 ? `Ora · ${hhmm(t)}` : `${lbl} (+${this.hour}h)`;
    document.getElementById('timeline-fill').style.width = ((this.hour + 1) / this.times.length * 100) + '%';
  },
  next() { this.setHour(this.hour + 1); },
  prev() { this.setHour(this.hour - 1); }
};
