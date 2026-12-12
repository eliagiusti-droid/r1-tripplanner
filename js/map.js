// Mappe con previsioni ora per ora (usate da Meteo e da Aurora).
// Dati: griglia di punti Open-Meteo che copre l'area visibile (una sola richiesta, gratuita).
// Quando sposti o allarghi la mappa la griglia viene ricaricata per la nuova area.
// La griglia viene interpolata e disegnata su un canvas sovrapposto alla mappa.
//
// mode 'weather': nuvole + pioggia/neve
// mode 'aurora' : ovale dell'aurora (Kp/OVATION) + nuvole + punto con il cielo più sereno vicino
function createWxMap(opts) {
  const $ = (id) => document.getElementById(id);
  const M = {
    mode: opts.mode, HOURS: 24, ROWS: 9, COLS: 11,
    map: null, overlay: null, marker: null, spot: null, grid: null, gridBounds: null,
    hour: 0, times: [], ready: false, loading: false, _timer: null, _play: null,
    cacheKey: opts.mode === 'aurora' ? 'augrid' : 'mapgrid2',

    init(pos) {
      if (this.map) return;
      this.map = L.map(opts.el, { zoomControl: false, attributionControl: true, minZoom: 3, worldCopyJump: true });
      // Sfondo: OpenStreetMap (gratuito, senza chiave) scurito via CSS.
      // Se in futuro si ottiene una chiave CARTO gratuita, metterla in App.CARTO_KEY (common.js).
      if (App.CARTO_KEY) {
        L.tileLayer(`https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=${App.CARTO_KEY}`, {
          maxZoom: 12, attribution: '© OpenStreetMap · © CARTO · ' + opts.credit
        }).addTo(this.map);
      } else {
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 12, className: 'osm-dark', attribution: '© OpenStreetMap · ' + opts.credit
        }).addTo(this.map);
      }
      this.map.setView([pos.lat, pos.lon], opts.zoom || 7);
      // Griglia orientata come lo schermo: più righe se il telefono è in verticale
      const sz = this.map.getSize();
      if (sz.y > sz.x * 1.15) { this.ROWS = 12; this.COLS = 9; }
      this.setMarker(pos);
      this.bindControls();
      this.map.on('moveend', () => {
        clearTimeout(this._timer);
        this._timer = setTimeout(() => { if (!this.covers()) this.load(); }, 500);
      });
      // aspetta che la schermata abbia le sue dimensioni prima di calcolare l'area visibile
      setTimeout(() => { this.map.invalidateSize(); this.load(); }, 100);
    },

    moveTo(pos) {
      if (!this.map) return;
      this.setMarker(pos);
      this.map.setView([pos.lat, pos.lon], opts.zoom || 7);
    },
    setMarker(pos) {
      if (this.marker) this.marker.setLatLng([pos.lat, pos.lon]);
      else this.marker = L.marker([pos.lat, pos.lon], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [14, 14] }) }).addTo(this.map);
    },
    show() { if (this.map) setTimeout(() => { this.map.invalidateSize(); if (!this.covers()) this.load(); }, 50); },

    covers() {
      if (!this.gridBounds) return false;
      const v = this.map.getBounds(), g = this.gridBounds;
      if (!g.contains(v)) return false;
      const area = (b) => (b.getNorth() - b.getSouth()) * (b.getEast() - b.getWest());
      return area(v) > area(g) / 6; // se hai zoomato molto, ricarica più dettagliata
    },
    targetBounds() {
      const b = this.map.getBounds().pad(0.2);
      const n = Math.min(80, b.getNorth()), s = Math.max(-80, b.getSouth());
      let w = b.getWest(), e = b.getEast();
      if (e - w > 359) { const c = (e + w) / 2; w = c - 179.5; e = c + 179.5; }
      return L.latLngBounds([s, w], [n, e]);
    },
    // Righe equidistanti in proiezione Mercator, così la griglia combacia con la mappa anche da lontano
    rowLat(b, r, rows) {
      const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
      const yN = merc(b.getNorth()), yS = merc(b.getSouth());
      const y = yN - (yN - yS) * r / (rows - 1);
      return (2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180 / Math.PI;
    },
    points(b) {
      const lats = [], lons = [];
      for (let r = 0; r < this.ROWS; r++) {
        const lat = this.rowLat(b, r, this.ROWS);
        for (let c = 0; c < this.COLS; c++) {
          let lon = b.getWest() + (b.getEast() - b.getWest()) * c / (this.COLS - 1);
          lon = ((lon + 540) % 360) - 180;
          lats.push(lat.toFixed(3)); lons.push(lon.toFixed(3));
        }
      }
      return { lats, lons };
    },

    async load() {
      if (this.loading) return;
      const $msg = $(opts.msg);
      const b = this.targetBounds();
      try {
        const cached = Cache.get(this.cacheKey);
        if (cached && cached.sw && cached.ne && Array.isArray(cached.data) && cached.rows === this.ROWS
            && Date.now() - cached.at < 30 * 60 * 1000) {
          const cb = L.latLngBounds(cached.sw, cached.ne);
          const area = (x) => (x.getNorth() - x.getSouth()) * (x.getEast() - x.getWest());
          if (cb.contains(this.map.getBounds()) && area(this.map.getBounds()) > area(cb) / 6) {
            this.setGrid(cached.data, cb); $msg.classList.add('hidden'); return;
          }
        }
      } catch (e) { Cache.set(this.cacheKey, null); }
      const { lats, lons } = this.points(b);
      const vars = this.mode === 'aurora' ? 'cloud_cover' : 'cloud_cover,precipitation,snowfall';
      const url = 'https://api.open-meteo.com/v1/forecast'
        + `?latitude=${lats.join(',')}&longitude=${lons.join(',')}`
        + `&hourly=${vars}&timezone=GMT&forecast_hours=${this.HOURS}`;
      this.loading = true;
      if (!this.ready) { $msg.textContent = 'Caricamento…'; $msg.classList.remove('hidden'); }
      try {
        const r = await fetch(url);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        let data = await r.json();
        if (!Array.isArray(data)) data = [data];
        const sw = [b.getSouth(), b.getWest()], ne = [b.getNorth(), b.getEast()];
        Cache.set(this.cacheKey, { at: Date.now(), sw, ne, rows: this.ROWS, data });
        this.setGrid(data, L.latLngBounds(sw, ne));
        $msg.classList.add('hidden');
      } catch (e) {
        const old = Cache.get(this.cacheKey);
        if (old && old.sw && old.ne && Array.isArray(old.data) && !this.ready) {
          this.setGrid(old.data, L.latLngBounds(old.sw, old.ne));
          $msg.textContent = 'Offline: dati salvati';
          setTimeout(() => $msg.classList.add('hidden'), 2000);
        } else if (!this.ready) {
          $msg.textContent = 'Meteo non disponibile: ' + (e && e.message ? e.message : 'nessuna connessione');
        }
      } finally { this.loading = false; }
      if (this.ready && !this.covers()) setTimeout(() => this.load(), 100);
    },

    setGrid(data, bounds) {
      this.gridBounds = bounds;
      this.times = data[0].hourly.time.map((t) => new Date(t + ':00Z'));
      const n = this.times.length, k = data.length;
      this.grid = [];
      for (let h = 0; h < n; h++) {
        const cc = new Float32Array(k), pr = new Float32Array(k), sn = new Float32Array(k);
        for (let i = 0; i < k; i++) {
          const hd = data[i].hourly;
          cc[i] = hd.cloud_cover[h] || 0;
          pr[i] = (hd.precipitation && hd.precipitation[h]) || 0;
          sn[i] = (hd.snowfall && hd.snowfall[h]) || 0;
        }
        this.grid.push({ cc, pr, sn });
      }
      this.ready = true;
      this.setHour(this.hour);
    },

    // Interpolazione bilineare della griglia su un canvas piccolo (leggero anche su telefoni economici)
    draw(h) {
      const sz = this.map.getSize();
      const W = 120, H = Math.max(60, Math.min(220, Math.round(120 * sz.y / Math.max(1, sz.x)))), g = this.grid[h], R = this.ROWS, C = this.COLS, b = this.gridBounds;
      const cv = this._cv || (this._cv = document.createElement('canvas'));
      cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      const img = ctx.createImageData(W, H), px = img.data;
      const lerp = (arr, fr, fc) => {
        const r0 = Math.floor(fr), c0 = Math.floor(fc);
        const r1 = Math.min(r0 + 1, R - 1), c1 = Math.min(c0 + 1, C - 1);
        const dr = fr - r0, dc = fc - c0;
        const a = arr[r0 * C + c0], bq = arr[r0 * C + c1], c = arr[r1 * C + c0], d = arr[r1 * C + c1];
        return (a * (1 - dc) + bq * dc) * (1 - dr) + (c * (1 - dc) + d * dc) * dr;
      };
      const aur = this.mode === 'aurora', t = this.times[h];
      for (let y = 0; y < H; y++) {
        const fr = (y / (H - 1)) * (R - 1);
        const lat = aur ? this.rowLat(b, y, H) : 0;
        for (let x = 0; x < W; x++) {
          const fc = (x / (W - 1)) * (C - 1);
          const k = (y * W + x) * 4;
          const cc = lerp(g.cc, fr, fc) / 100;
          let r, gg, bb, a;
          if (aur) {
            // Aurora (oliva) sotto, nuvole (ardesia) sopra
            const lon = b.getWest() + (b.getEast() - b.getWest()) * x / (W - 1);
            const av = Aurora.activity(t, lat, lon).a;
            const a1 = av * 0.42, a2 = Math.max(0, cc - 0.1) * 0.8;
            a = a2 + a1 * (1 - a2);
            if (a < 0.003) { px[k + 3] = 0; continue; }
            r = (124 * a2 + 171 * a1 * (1 - a2)) / a; gg = (146 * a2 + 181 * a1 * (1 - a2)) / a; bb = (153 * a2 + 87 * a1 * (1 - a2)) / a;
          } else {
            const p = lerp(g.pr, fr, fc);
            // Colori dalla palette: nuvole ardesia, pioggia oliva → terracotta se forte, neve bianco caldo
            r = 124; gg = 146; bb = 153; a = Math.max(0, cc - 0.15) * 0.8;
            if (p > 0.05) {
              const snowShare = Math.min(1, lerp(g.sn, fr, fc) / 0.7 / p); // 1 cm neve ≈ 0,7 mm acqua
              const u = Math.min(1, Math.max(0, (p - 1) / 4));
              let pr = 171 + 44 * u, pg = 181 - 52 * u, pb = 87 + 19 * u;
              if (snowShare > 0) {
                const sv = Math.min(1, snowShare * 1.5);
                pr += (242 - pr) * sv; pg += (239 - pg) * sv; pb += (233 - pb) * sv;
              }
              const tt = Math.min(1, (p - 0.05) / 0.45);
              r += (pr - r) * tt; gg += (pg - gg) * tt; bb += (pb - bb) * tt;
              a += (Math.min(1, 0.55 + p / 5) - a) * tt;
            }
          }
          px[k] = r; px[k + 1] = gg; px[k + 2] = bb; px[k + 3] = Math.round(a * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
      const url = cv.toDataURL();
      if (this.overlay) { this.overlay.setUrl(url); this.overlay.setBounds(b); }
      else this.overlay = L.imageOverlay(url, b, { opacity: 0.85, className: 'wx-layer' }).addTo(this.map);
      if (aur) this.bestSpot(h);
    },

    // Aurora: punto della griglia con la combinazione migliore di attività e cielo sereno, vicino alla posizione
    bestSpot(h) {
      const p = App.pos; if (!p) return;
      const g = this.grid[h], t = this.times[h], b = this.gridBounds;
      const here = Aurora.activity(t, p.lat, p.lon).a * Aurora.darkness(Astro.sunAlt(t, p.lat, p.lon));
      let best = null, mine = 0, dMin = Infinity;
      for (let r = 0; r < this.ROWS; r++) {
        const lat = this.rowLat(b, r, this.ROWS);
        for (let c = 0; c < this.COLS; c++) {
          const lon = b.getWest() + (b.getEast() - b.getWest()) * c / (this.COLS - 1);
          const clear = Math.pow(1 - g.cc[r * this.COLS + c] / 100, 1.3);
          const km = L.latLng(p.lat, p.lon).distanceTo([lat, lon]) / 1000;
          // cielo sulla posizione: punto della griglia più vicino
          if (km < dMin) { dMin = km; mine = here * clear; }
          const s = Aurora.activity(t, lat, lon).a * clear * Aurora.darkness(Astro.sunAlt(t, lat, lon));
          const v = s - km / 1500; // penalità per la distanza
          if (km < 250 && (!best || v > best.v)) best = { v, s, lat, lon, km };
        }
      }
      if (this.spot) { this.map.removeLayer(this.spot); this.spot = null; }
      if (best && best.s > 0.2 && best.s > mine + 0.15 && best.km > 10) {
        this.spot = L.marker([best.lat, best.lon], { icon: L.divIcon({ className: '',
          html: `<div class="spot"><i></i><span>Più sereno<br><small>${Math.round(best.km)} km</small></span></div>`,
          iconSize: [12, 12], iconAnchor: [6, 6] }) }).addTo(this.map);
      }
    },

    setHour(h) {
      if (!this.ready) return;
      this.hour = Math.max(0, Math.min(this.times.length - 1, h));
      this.draw(this.hour);
      const d = this.times[this.hour];
      const days = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
      $(opts.time).textContent = this.hour === 0 ? `Ora · ${fmtTime(d)}` : `${days[d.getDay()]} ${fmtTime(d)} (+${this.hour}h)`;
      const sl = $(opts.slider);
      sl.max = this.times.length - 1; sl.value = this.hour;
      sl.style.setProperty('--p', (this.hour / Math.max(1, this.times.length - 1) * 100) + '%');
    },
    step(dh) { if (this.ready) this.setHour(this.hour + dh); },

    // Comandi touch: cursore del tempo, ◀ ▶ e riproduzione automatica
    bindControls() {
      const sl = $(opts.slider), root = $(opts.el).parentElement;
      sl.addEventListener('input', () => { this.stopPlay(); this.setHour(+sl.value); });
      root.querySelector('[data-step="-1"]').addEventListener('click', () => { this.stopPlay(); this.step(-1); });
      root.querySelector('[data-step="1"]').addEventListener('click', () => { this.stopPlay(); this.step(1); });
      root.querySelector('[data-play]').addEventListener('click', () => (this._play ? this.stopPlay() : this.startPlay()));
    },
    startPlay() {
      if (!this.ready) return;
      if (this.hour >= this.times.length - 1) this.setHour(0);
      $(opts.el).parentElement.querySelector('[data-play]').classList.add('on');
      this._play = setInterval(() => {
        if (this.hour >= this.times.length - 1) return this.stopPlay();
        this.step(1);
      }, 700);
    },
    stopPlay() {
      clearInterval(this._play); this._play = null;
      const b = $(opts.el).parentElement.querySelector('[data-play]'); if (b) b.classList.remove('on');
    }
  };
  return M;
}

const MapView = createWxMap({ mode: 'weather', el: 'map', msg: 'map-msg', time: 'map-time', slider: 'map-slider', credit: 'Open-Meteo' });
const AuroraMap = createWxMap({ mode: 'aurora', el: 'au-map', msg: 'au-map-msg', time: 'au-map-time', slider: 'au-slider', credit: 'NOAA · Open-Meteo', zoom: 6 });
