// Sezione STRADE (Islanda): mappa delle condizioni e verifica di un percorso tratto per tratto.
//
// Dati: Vegagerðin (amministrazione stradale islandese, dati aperti), preparati ogni 15 minuti
// dall'automazione GitHub (tools/roads.py) e pubblicati nel ramo "data" del repository.
// Percorso: OSRM (router.project-osrm.org, gratuito, basato su OpenStreetMap).
// Il percorso viene sovrapposto ai tratti di Vegagerðin per sapere lo stato di ogni tratto.
const Roads = {
  status: null, geo: null, index: null, byId: {},
  map: null, layer: null, routeLayer: null, markers: null,
  from: null, to: null, result: null, sheetOpen: false,

  // Classi di stato → aspetto sulla mappa (palette dell'app)
  LEVELS: {
    ok:      { label: 'Percorribile',            color: '#abb557', weight: 3, dash: null,  rank: 0 },
    care:    { label: 'Ghiaccio a chiazze',      color: '#f2efe9', weight: 3, dash: '6 5', rank: 1 },
    warn:    { label: 'Neve / scivolosa',        color: '#f2efe9', weight: 4, dash: null,  rank: 2 },
    closed:  { label: 'Chiusa / impraticabile',  color: '#d7816a', weight: 5, dash: null,  rank: 3 },
    unknown: { label: 'Senza informazioni',      color: '#7c9299', weight: 2, dash: '3 5', rank: -1 }
  },
  // Islanda (per capire se la posizione è nel paese)
  ICELAND: [[63.2, -24.6], [66.6, -13.4]],
  KX: 111320 * Math.cos(65 * Math.PI / 180), KY: 110540,

  // Dove sono i dati: ramo "data" dello stesso repository GitHub dell'app
  dataUrl(file) {
    const m = location.hostname.match(/^([^.]+)\.github\.io$/);
    const repo = location.pathname.split('/').filter(Boolean)[0];
    const owner = m ? m[1] : 'eliagiusti-droid', name = m && repo ? repo : 'r1-tripplanner';
    return `https://raw.githubusercontent.com/${owner}/${name}/data/${file}`;
  },

  // ---------- Dati ----------
  async load(force) {
    const fresh = this.status && Date.now() - this.loadedAt < 10 * 60e3;
    if (fresh && !force) return true;
    try {
      const jobs = [fetch(this.dataUrl('roads-status.json'), { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })];
      if (!this.geo) jobs.push(fetch(this.dataUrl('roads-geo.json')).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }));
      const [st, geo] = await Promise.all(jobs);
      this.status = st;
      if (geo) { this.geo = geo; this.buildIndex(); }
      this.loadedAt = Date.now();
      return true;
    } catch (e) {
      this.error = e.message;
      return !!this.status;
    }
  },
  seg(id) {
    const s = this.status && this.status.seg[id];
    return s ? { level: s[0], code: s[1], desc: s[2], name: s[3], recorded: s[4], weight: s[5] } : { level: 'unknown', desc: '' };
  },
  lastRecorded() {
    let m = '';
    if (this.status) for (const k in this.status.seg) { const r = this.status.seg[k][4]; if (r > m) m = r; }
    return m ? new Date(m) : null;
  },

  // Traduzione delle condizioni di Vegagerðin: codice dello stato + note (es. "Slippery/fog")
  CODE_IT: {
    GREIDFAERT: 'Percorribile', HALKUBLETTIR: 'Ghiaccio a chiazze', HALKA: 'Scivolosa', FLUGHALT: 'Molto scivolosa',
    SNJOTHEKJA: 'Neve', KRAPI: 'Fanghiglia', THUNGFAERT: 'Guida difficile', THAEFINGUR: 'Neve e scivolosa',
    OFAERT_ANNAD: 'Impraticabile', OFAERT_VEDUR: 'Impraticabile per maltempo', OFAERT: 'Impraticabile', LOKAD: 'Chiusa',
    OTHEKKT: 'Stato sconosciuto', EKKI_I_THJONUSTU: 'Senza manutenzione (nessun controllo)'
  },
  TR: {
    'easily passable': 'Percorribile', 'passable': 'Percorribile', 'spots of ice': 'Ghiaccio a chiazze',
    'slippery': 'Scivolosa', 'extremely slippery': 'Molto scivolosa', 'snowy': 'Innevata', 'snow': 'Neve',
    'snowshowers': 'rovesci di neve', 'snow showers': 'rovesci di neve', 'fog': 'nebbia', 'slush': 'Fanghiglia',
    'wet snow': 'Neve bagnata', 'difficult driving': 'Guida difficile', 'difficult': 'Difficile', 'heavy going': 'Guida molto difficile',
    'impassable': 'Impraticabile', 'closed': 'Chiusa', 'not in service': 'Senza manutenzione', 'not known': 'Stato sconosciuto',
    'icy': 'Ghiacciata', 'ice': 'Ghiaccio', 'wet': 'Bagnata', 'snow drifts': 'Cumuli di neve', 'drifting snow': 'neve trasportata dal vento',
    'strong wind': 'vento forte', 'storm': 'tempesta', 'spots of slush': 'Fanghiglia a tratti', 'snow and slush': 'Neve e fanghiglia'
  },
  it(desc, code) {
    const parts = (desc || '').split(/\s*\/\s*|\s+and\s+|,\s*/).map((p) => p.trim().toLowerCase()).filter(Boolean);
    const tr = parts.map((p) => this.TR[p] || p);
    const main = this.CODE_IT[code];
    if (main) {
      // il primo elemento della descrizione spesso ripete lo stato: si tiene la versione del codice
      const first = this.TR[parts[0]];
      const extra = first && (first === main || this.levelOfWord(parts[0]) === this.levelOfCode(code)) ? tr.slice(1) : tr;
      const out = [main].concat(extra.filter((x) => x && x.toLowerCase() !== main.toLowerCase()));
      return out.map((x, i) => (i ? x.toLowerCase() : x)).join(' · ');
    }
    if (!tr.length) return '';
    const t = tr.map((x, i) => (i ? x.toLowerCase() : x)).join(' · ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  },
  levelOfCode(c) { return { GREIDFAERT: 'ok', HALKUBLETTIR: 'care', LOKAD: 'closed', OFAERT_ANNAD: 'closed', OFAERT_VEDUR: 'closed' }[c] || 'warn'; },
  levelOfWord(w) { return /passable$/.test(w) && !/impassable/.test(w) ? 'ok' : /spots of ice/.test(w) ? 'care' : /impassable|closed/.test(w) ? 'closed' : 'warn'; },

  // ---------- Indice spaziale per sovrapporre il percorso ai tratti ----------
  CELL: 2000,
  buildIndex() {
    const idx = new Map(), K = this.CELL;
    this.byId = {};
    this.geo.f.forEach(([id, road, name, lines]) => {
      const rec = this.byId[id] = { road, name, lines, km: 0 };
      lines.forEach((ln) => {
        for (let i = 0; i + 1 < ln.length; i++) {
          const ax = ln[i][0] * this.KX, ay = ln[i][1] * this.KY, bx = ln[i + 1][0] * this.KX, by = ln[i + 1][1] * this.KY;
          rec.km += Math.hypot(bx - ax, by - ay) / 1000;
          const s = [ax, ay, bx, by, id];
          for (let cx = Math.floor(Math.min(ax, bx) / K); cx <= Math.floor(Math.max(ax, bx) / K); cx++) {
            for (let cy = Math.floor(Math.min(ay, by) / K); cy <= Math.floor(Math.max(ay, by) / K); cy++) {
              const key = cx + ',' + cy; let a = idx.get(key); if (!a) idx.set(key, a = []); a.push(s);
            }
          }
        }
      });
    });
    this.index = idx;
  },
  // Tratto Vegagerðin più vicino a un punto del percorso, entro maxD metri e con direzione simile
  // (|angolo| ≤ 35°): le strade che incrociano il percorso non vengono prese.
  nearest(x, y, maxD, ux, uy) {
    const K = this.CELL, cx = Math.floor(x / K), cy = Math.floor(y / K), COS = Math.cos(35 * Math.PI / 180);
    let best = null, bd = maxD;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const a = this.index.get((cx + i) + ',' + (cy + j)); if (!a) continue;
      for (const [ax, ay, bx, by, id] of a) {
        const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
        if (ux !== undefined && L2 > 0 && Math.abs((dx * ux + dy * uy) / Math.sqrt(L2)) < COS) continue;
        const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)) : 0;
        const d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
        if (d < bd) { bd = d; best = id; }
      }
    }
    return best;
  },
  // Divide il percorso in tratti Vegagerðin (campioni ogni 200 m)
  matchRoute(coords) {
    const STEP = 200, pts = coords.map(([lon, lat]) => [lon * this.KX, lat * this.KY]);
    const samples = []; let carry = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay);
      let s = carry;
      const ux = L ? (bx - ax) / L : 0, uy = L ? (by - ay) / L : 0;
      while (s < L) { const t = s / L; samples.push(this.nearest(ax + t * (bx - ax), ay + t * (by - ay), 80, ux, uy)); s += STEP; }
      carry = s - L;
    }
    // tratti consecutivi; un campione isolato (≤200 m, tipico agli incroci) viene assorbito dal tratto vicino
    let runs = [];
    samples.forEach((id) => { const r = runs[runs.length - 1]; if (r && r.id === id) r.n++; else runs.push({ id, n: 1 }); });
    runs = runs.reduce((out, r, i) => {
      if (r.n === 1 && out.length && i < runs.length - 1) { out[out.length - 1].n++; return out; }
      const last = out[out.length - 1];
      if (last && last.id === r.id) last.n += r.n; else out.push({ ...r });
      return out;
    }, []);
    return runs.map((r) => ({ id: r.id, km: r.n * STEP / 1000 }));
  },

  // ---------- Percorso ----------
  async route(from, to) {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lon},${from.lat};${to.lon},${to.lat}`
      + '?overview=full&geometries=geojson&alternatives=3';
    const r = await fetch(url);
    if (!r.ok) throw new Error('servizio percorsi non disponibile (HTTP ' + r.status + ')');
    const j = await r.json();
    if (j.code !== 'Ok' || !j.routes || !j.routes.length) throw new Error('nessun percorso trovato su strada');
    // Valuta tutte le alternative e scegli la prima senza tratti chiusi
    const evald = j.routes.map((rt, i) => Object.assign({ i, rt, km: rt.distance / 1000, min: rt.duration / 60 }, this.evalCoords(rt.geometry.coordinates)));
    const best = evald.find((e) => e.worst < 3) || evald[0];
    return { best, shortest: evald[0], all: evald };
  },

  // Stato dei tratti Vegagerðin lungo una linea [[lon,lat],…]: elenco compatto e livello peggiore
  evalCoords(coords) {
    const raw = this.matchRoute(coords);
    // km del percorso su ogni tratto (prima di accorpare)
    const cover = {};
    raw.forEach((x) => { if (x.id) cover[x.id] = (cover[x.id] || 0) + x.km; });
    // Un tratto CHIUSO conta solo se il percorso lo percorre davvero: almeno 1 km o metà della sua lunghezza.
    // Altrimenti è una strada chiusa vicina (incroci, parcheggi all'inizio di una laterale): la si segnala a parte.
    const near = new Set();
    let runs = raw.map((x) => {
      if (!x.id) return Object.assign(x, { level: 'none' });
      const s = this.seg(x.id), g = this.byId[x.id] || {};
      const r = Object.assign(x, s, { road: g.road || '', name: s.name || g.name || '' });
      if (r.level === 'closed' && !(cover[x.id] >= 1 || (g.km && cover[x.id] >= g.km * 0.5))) { near.add(x.id); r.near = true; }
      return r;
    });
    // i pezzi "vicini" vengono assorbiti dal tratto precedente (o seguente)
    runs = runs.reduce((acc, x, i) => {
      if (!x.near) { acc.push(x); return acc; }
      if (acc.length) acc[acc.length - 1].km += x.km;
      else if (runs[i + 1]) runs[i + 1].km += x.km;
      return acc;
    }, []);
    runs = this.compact(runs);
    const worst = runs.reduce((m, x) => Math.max(m, (this.LEVELS[x.level] || { rank: -1 }).rank), -1);
    return { runs, worst, near: [...near].filter((id) => !runs.some((x) => x.id === id && x.level === 'closed')) };
  },

  // Rende leggibile l'elenco dei tratti:
  //  - stessa strada e stesso stato, anche se Vegagerðin la divide per senso di marcia → un solo elemento
  //  - pezzi brevi (≤ 600 m) tra due tratti uguali, tipici degli incroci con strade laterali → assorbiti
  compact(runs) {
    const key = (x) => {
      if (!x.id) return 'none';
      // "Strada: A - B" e "Strada: B - A" sono lo stesso tratto nei due sensi di marcia
      const n = x.name || '', c = n.indexOf(':');
      const head = c >= 0 ? n.slice(0, c).trim() : '', tail = c >= 0 ? n.slice(c + 1) : n;
      const ends = tail.split(/\s*[-–]\s*/).map((t) => t.trim()).sort().join('|');
      return [x.road, x.level, head, ends].join('#');
    };
    const roadKey = (x) => (x.id ? x.road + '#' + x.level : 'none');
    let out = runs.map((x) => Object.assign({}, x, { k: key(x), rk: roadKey(x) }));
    // pezzi brevissimi (≤ 400 m) di un'altra strada all'inizio o alla fine: sono l'incrocio di partenza/arrivo
    const edge = (a, b) => a && b && a.km <= 0.4 && a.road !== b.road && b.km > a.km;
    if (edge(out[0], out[1])) { out[1].km += out[0].km; out.shift(); }
    if (edge(out[out.length - 1], out[out.length - 2])) { out[out.length - 2].km += out[out.length - 1].km; out.pop(); }
    for (let pass = 0; pass < 2; pass++) {
      // pezzi brevi tra due tratti della stessa strada con lo stesso stato (incroci con strade laterali)
      out = out.filter((x, i) => {
        const a = out[i - 1], b = out[i + 1];
        if (x.km <= 1.2 && a && b && a.rk === b.rk && a.rk !== 'none' && x.road !== a.road) { a.km += x.km; return false; }
        if (x.km <= 0.6 && a && b && a.rk === b.rk && a.rk !== 'none') { a.km += x.km; return false; }
        return true;
      });
      // tratti consecutivi equivalenti (anche il senso opposto della stessa strada)
      out = out.reduce((acc, x) => {
        const last = acc[acc.length - 1];
        if (last && (last.k === x.k || (last.rk === x.rk && x.rk !== 'none' && last.road && x.road === last.road && x.level === last.level && x.name === last.name))) {
          last.km += x.km;
        } else if (last && last.rk === x.rk && x.rk !== 'none' && x.km < 1.5 && last.road === x.road) {
          last.km += x.km; // sottotratto molto corto della stessa strada con lo stesso stato
        } else acc.push(x);
        return acc;
      }, []);
    }
    return out;
  },

  verdict(res) {
    const b = res.best, closed = b.runs.filter((x) => x.level === 'closed');
    if (closed.length) return { cls: 'closed', title: 'Non raggiungibile', text: `Strada chiusa o impraticabile: ${[...new Set(closed.map((x) => this.label(x)))].join(', ')}.` };
    if (b.worst === 2) return { cls: 'warn', title: 'Raggiungibile con cautela', text: 'Ci sono tratti con neve o scivolosi.' };
    if (b.worst === 1) return { cls: 'care', title: 'Raggiungibile', text: 'Attenzione: ghiaccio a chiazze su alcuni tratti.' };
    return { cls: 'ok', title: 'Raggiungibile', text: 'Tutti i tratti monitorati sono percorribili.' };
  },
  label(x) { return (x.road ? 'strada ' + x.road + ' ' : '') + (x.name || ''); },

  // ---------- Mappa ----------
  init(pos) {
    if (this.map) return;
    this.map = L.map('roads-map', { zoomControl: false, preferCanvas: true, minZoom: 5 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 13, className: 'osm-dark', attribution: '© OpenStreetMap · Vegagerðin · OSRM'
    }).addTo(this.map);
    this.renderer = L.canvas({ tolerance: 10 });
    const inIce = pos && this.inIceland(pos);
    if (inIce) this.map.setView([pos.lat, pos.lon], 8); else this.map.fitBounds(this.ICELAND);
    // Tocco prolungato sulla mappa = destinazione
    this.map.on('contextmenu', (e) => this.setTo({ lat: e.latlng.lat, lon: e.latlng.lng, name: 'Punto sulla mappa' }));
  },
  inIceland(p) { return p.lat > 63 && p.lat < 66.8 && p.lon > -25 && p.lon < -13; },
  show() { if (this.map) setTimeout(() => this.map.invalidateSize(), 50); },

  draw() {
    if (!this.map || !this.geo || !this.status) return;
    if (this.layer) this.map.removeLayer(this.layer);
    const g = L.layerGroup(), order = ['unknown', 'ok', 'care', 'warn', 'closed']; // i più gravi disegnati sopra
    const items = this.geo.f.map((f) => ({ f, s: this.seg(f[0]) })).sort((a, b) => order.indexOf(a.s.level) - order.indexOf(b.s.level));
    items.forEach(({ f: [id, road, name, lines], s }) => {
      const L0 = this.LEVELS[s.level] || this.LEVELS.unknown;
      const pl = L.polyline(lines.map((ln) => ln.map(([x, y]) => [y, x])),
        { renderer: this.renderer, color: L0.color, weight: L0.weight, dashArray: L0.dash, opacity: .95 });
      pl.bindPopup(() => this.popup(id, road, name, s), { className: 'road-pop', maxWidth: 260 });
      g.addLayer(pl);
    });
    this.layer = g.addTo(this.map);
    if (this.routeLayer) this.routeLayer.bringToFront && this.routeLayer.eachLayer((l) => l.bringToFront());
    if (this.hlLayer) this.hlLayer.eachLayer((l) => l.bringToFront && l.bringToFront());
  },

  // Pulsante "Vedi sulla mappa" per i tratti chiusi: HTML riutilizzato da Strade e Itinerario
  closedButton(runs) {
    const closed = runs.filter((x) => x.id && x.level === 'closed');
    if (!closed.length) return '';
    const ids = [...new Set(closed.map((x) => x.id))];
    const names = [...new Set(closed.map((x) => (x.road ? 'strada ' + x.road : x.name)))].join(', ');
    return `<button class="btn closed-btn" data-closed="${ids.join(',')}">🚧 Vedi sulla mappa: ${escH(names)}</button>`;
  },
  nearButton(ids) {
    if (!ids || !ids.length) return '';
    const names = [...new Set(ids.map((id) => { const g = this.byId[id] || {}; return g.road ? 'strada ' + g.road : g.name; }))].join(', ');
    return `<p class="near-note">Vicino al percorso c'è una strada chiusa (${escH(names)}), ma non ci passate: non cambia il giudizio.</p>`
      + `<button class="btn near-btn" data-closed="${ids.join(',')}">Vedi sulla mappa la strada chiusa vicina</button>`;
  },
  // Elenco strada per strada di un percorso (tratti Vegagerðin con stato e km progressivi)
  segList(runs) {
    let html = '<ol class="segs">', km = 0;
    runs.forEach((x, i) => {
      const lv = x.id ? this.LEVELS[x.level] || this.LEVELS.unknown : null;
      const desc = x.id ? (this.it(x.desc, x.code) || lv.label) : 'Strada non monitorata (centri abitati, strade locali)';
      html += `<li data-i="${i}" class="${x.id ? '' : 'none'}">`
        + `<span class="seg-bar" style="background:${lv ? lv.color : 'transparent'};${lv && lv.dash ? 'background:repeating-linear-gradient(' + lv.color + ' 0 5px, transparent 5px 9px)' : ''}"></span>`
        + `<span class="seg-main"><b>${x.id ? (x.road ? 'Strada ' + escH(x.road) + ' · ' : '') + escH(x.name || '') : 'Altre strade'}</b><span>${escH(desc)}${x.weight ? ' · ' + escH(x.weight) : ''}</span></span>`
        + `<span class="seg-km">km ${Math.round(km)}<small>${x.km < 1 ? '<1' : Math.round(x.km)} km</small></span></li>`;
      km += x.km;
    });
    return html + '</ol>';
  },
  // Evidenzia dei tratti sulla mappa e mostra il loro stato ATTUALE (se riaperti, lo si vede subito)
  // opts.route = { coords: [[lat, lon]...], from, to, km }: il percorso previsto della tappa, evidenziato sotto i tratti chiusi
  async highlight(ids, opts = {}) {
    await this.load();
    if (!this.map || !this.geo) return;
    this.draw();
    if (this.hlLayer) { this.map.removeLayer(this.hlLayer); this.hlLayer = null; }
    const g = L.layerGroup(), all = [], rt = opts.route && opts.route.coords && opts.route.coords.length > 1 ? opts.route : null;
    if (rt) {
      g.addLayer(L.polyline(rt.coords, { renderer: this.renderer, color: '#183059', weight: 12, opacity: .9, interactive: false }));
      g.addLayer(L.polyline(rt.coords, { renderer: this.renderer, color: '#abb557', weight: 6, opacity: 1, interactive: false }));
      const end = (ll, t) => L.marker(ll, { interactive: false, icon: L.divIcon({ className: '', iconSize: [24, 24], iconAnchor: [12, 12], html: `<div class="rt-end">${t}</div>` }) });
      g.addLayer(end(rt.coords[0], 'A')); g.addLayer(end(rt.coords[rt.coords.length - 1], 'B'));
      all.push(...rt.coords);
    }
    ids.forEach((id) => {
      const f = this.byId[id]; if (!f) return;
      const ll = f.lines.map((ln) => ln.map(([x, y]) => [y, x]));
      all.push(...ll.flat());
      const s = this.seg(id), lv = this.LEVELS[s.level] || this.LEVELS.unknown;
      g.addLayer(L.polyline(ll, { renderer: this.renderer, color: '#183059', weight: 16, opacity: .95, interactive: false }));
      g.addLayer(L.polyline(ll, { renderer: this.renderer, color: lv.color, weight: 7, opacity: 1, dashArray: lv.dash }));
      g.addLayer(L.polyline(ll, { renderer: this.renderer, color: '#f2efe9', weight: 1.5, opacity: .9, interactive: false }));
    });
    if (!all.length) return;
    this.hlLayer = g.addTo(this.map);
    this.hlIds = ids; this.hlRoute = rt;
    this.setSheet(false);
    this.renderHighlight(ids);
    setTimeout(() => this.fitFree(L.latLngBounds(all), 11), 280);
  },
  renderHighlight(ids) {
    const items = ids.map((id) => {
      const s = this.seg(id), g = this.byId[id] || {}, lv = this.LEVELS[s.level] || this.LEVELS.unknown;
      const open = s.level !== 'closed';
      return `<div class="hl-item ${open ? 'open' : ''}">
        <div class="hl-state" style="color:${lv.color === '#f2efe9' ? 'var(--ink)' : lv.color}">${open ? '✅ Ora non è più chiusa' : '🚧 Ancora chiusa'}</div>
        <b>${g.road ? 'Strada ' + escH(g.road) + ' · ' : ''}${escH(s.name || g.name || '')}</b>
        <span>${escH(this.it(s.desc, s.code) || lv.label)}${s.recorded ? ' · rilevato alle ' + fmtTime(new Date(s.recorded)) : ''}</span>
      </div>`;
    }).join('');
    const rt = this.hlRoute;
    document.getElementById('roads-sheet-body').innerHTML =
      `<div class="sheet-title">Tratt${ids.length > 1 ? 'i chiusi evidenziati' : 'o evidenziato'} sulla mappa</div>${items}`
      + (rt ? `<div class="hl-route"><span class="hl-sw"></span><span><b>Percorso previsto, strada per strada</b><br>A ${escH(rt.from)} → B ${escH(rt.to)}${rt.km ? ' · ' + Math.round(rt.km) + ' km' : ''}</span></div>`
        + (rt.runs && rt.runs.length ? this.segList(rt.runs) : '')
        + (rt.gmaps ? `<a class="btn ghost" href="${escH(rt.gmaps)}" target="_blank" rel="noopener">🗺️ Confronta con questo tratto in Google Maps</a>` : '') : '')
      + '<p class="sheet-note">Stato attuale secondo Vegagerðin, aggiornato ogni 15 minuti. Per conferma: umferdin.is o 1777.</p>'
      + `<button class="btn ghost" id="hl-close">${this.result ? 'Torna al percorso' : 'Chiudi'}</button>`;
    document.getElementById('hl-close').onclick = () => this.unhighlight();
  },
  unhighlight() {
    if (this.hlLayer) { this.map.removeLayer(this.hlLayer); this.hlLayer = null; }
    this.hlIds = null; this.hlRoute = null;
    if (this.result) { this.renderResult(); this.drawRoute(); } else this.renderSheet(App.pos, !!this.status);
  },
  popup(id, road, name, s) {
    const lv = this.LEVELS[s.level] || this.LEVELS.unknown;
    const t = s.recorded ? 'Rilevato alle ' + fmtTime(new Date(s.recorded)) : '';
    return `<b>${road ? 'Strada ' + road + ' · ' : ''}${escH(s.name || name)}</b><br>`
      + `<span class="dot" style="background:${lv.color}"></span>${escH(this.it(s.desc, s.code) || lv.label)}`
      + (s.weight ? `<br>Limite di peso: ${escH(s.weight)}` : '') + (t ? `<br><small>${t}</small>` : '');
  },

  // Riepilogo attorno a una posizione (per la home e il pannello)
  near(pos, km = 50) {
    const c = { ok: 0, care: 0, warn: 0, closed: 0, unknown: 0 }, me = L.latLng(pos.lat, pos.lon);
    if (!this.geo) return null;
    this.geo.f.forEach(([id, , , lines]) => {
      const p = lines[0][Math.floor(lines[0].length / 2)];
      if (me.distanceTo([p[1], p[0]]) / 1000 <= km) c[this.seg(id).level]++;
    });
    return c;
  },
  totals() {
    const c = { ok: 0, care: 0, warn: 0, closed: 0, unknown: 0 };
    if (this.status) for (const k in this.status.seg) c[this.status.seg[k][0]]++;
    return c;
  },

  // ---------- Pannello in basso ----------
  async refresh(pos) {
    const ok = await this.load();
    this.draw();
    this.renderSheet(pos, ok);
  },
  renderSheet(pos, ok) {
    if (this.hlIds) return this.renderHighlight(this.hlIds); // un tratto evidenziato resta in primo piano
    const $s = document.getElementById('roads-sheet-body');
    if (this.result) return this.renderResult();
    const upd = this.lastRecorded();
    let html = '';
    if (!ok) html += `<p class="warnbox">Dati sulle strade non disponibili${this.error ? ' (' + escH(this.error) + ')' : ''}. Controlla umferdin.is o chiama il 1777.</p>`;
    else {
      const inIce = pos && this.inIceland(pos), c = inIce ? this.near(pos) : this.totals();
      html += `<div class="sheet-title">${inIce ? 'Entro 50 km da te' : 'In tutta l\'Islanda'}</div>`;
      html += '<div class="counts">' + ['closed', 'warn', 'care', 'ok'].map((k) =>
        `<div><b style="color:${k === 'ok' ? 'var(--olive)' : k === 'closed' ? 'var(--terra)' : 'var(--ink)'}">${c[k]}</b><span>${this.LEVELS[k].label}</span></div>`).join('') + '</div>';
      html += `<div class="sheet-note">Tratti segnalati da Vegagerðin${upd ? ' · ultimo rilievo alle ' + fmtTime(upd) : ''}. Tocca una strada per i dettagli; tieni premuto sulla mappa per sceglierla come destinazione.</div>`;
    }
    html += this.legendHtml();
    $s.innerHTML = html;
  },
  legendHtml() {
    return '<div class="road-legend">' + ['ok', 'care', 'warn', 'closed', 'unknown'].map((k) => {
      const l = this.LEVELS[k];
      return `<span><svg width="22" height="8"><line x1="1" y1="4" x2="21" y2="4" stroke="${l.color}" stroke-width="${Math.min(4, l.weight)}" ${l.dash ? `stroke-dasharray="${l.dash}"` : ''} stroke-linecap="round"/></svg>${l.label}</span>`;
    }).join('') + '</div>';
  },
  renderResult() {
    const res = this.result, b = res.best, v = this.verdict(res);
    const $s = document.getElementById('roads-sheet-body');
    const h = Math.floor(b.min / 60), m = Math.round(b.min % 60);
    const monitored = b.runs.filter((x) => x.id).reduce((s, x) => s + x.km, 0);
    let html = `<div class="verdict ${v.cls}"><div class="v-title">${v.title}</div><div class="v-text">${escH(v.text)}</div>`
      + `<div class="v-meta">${escH(this.from.name)} → ${escH(this.to.name)} · ${Math.round(b.km)} km · ${h ? h + ' h ' : ''}${m} min</div></div>`;
    html += this.closedButton(b.runs);
    if (b !== res.shortest) html += this.closedButton(res.shortest.runs).replace('Vedi sulla mappa:', 'Vedi il tratto chiuso del percorso più breve:');
    if (b !== res.shortest) html += `<p class="warnbox">Il percorso più breve passa da una strada chiusa: ti mostro un'alternativa più lunga (${Math.round(b.km)} km invece di ${Math.round(res.shortest.km)} km).</p>`;
    html += this.segList(b.runs);
    html += `<div class="sheet-note">${Math.round(monitored)} km su ${Math.round(b.km)} km coperti dai dati di Vegagerðin. `
      + 'Il percorso è calcolato da OSRM (OpenStreetMap), che non conosce le chiusure: per questo ogni tratto viene verificato con Vegagerðin. '
      + 'Prima di partire controlla sempre <a href="https://umferdin.is/en" target="_blank" rel="noopener">umferdin.is</a> o chiama il <a href="tel:1777">1777</a>.</div>';
    html += `<button class="btn ghost" id="roads-clear">Nuova ricerca</button>`;
    $s.innerHTML = html;
    $s.querySelector('#roads-clear').onclick = () => this.clear();
    $s.querySelectorAll('[data-closed]').forEach((btn) => btn.onclick = () => this.highlight(btn.dataset.closed.split(',')));
    $s.querySelectorAll('.segs li[data-i]').forEach((li) => li.onclick = () => this.focusRun(+li.dataset.i));
  },

  drawRoute() {
    if (this.routeLayer) this.map.removeLayer(this.routeLayer);
    const b = this.result.best, ll = b.rt.geometry.coordinates.map(([x, y]) => [y, x]);
    this.routeLayer = L.layerGroup([
      L.polyline(ll, { renderer: this.renderer, color: '#183059', weight: 11, opacity: .9, interactive: false }),
      L.polyline(ll, { renderer: this.renderer, color: '#f2efe9', weight: 3, opacity: 1, dashArray: '1 7', interactive: false }),
      L.circleMarker([this.from.lat, this.from.lon], { renderer: this.renderer, radius: 7, color: '#183059', weight: 3, fillColor: '#f2efe9', fillOpacity: 1 }),
      L.circleMarker([this.to.lat, this.to.lon], { renderer: this.renderer, radius: 8, color: '#183059', weight: 3, fillColor: '#abb557', fillOpacity: 1 })
    ]).addTo(this.map);
    this.fitFree(L.latLngBounds(ll));
  },
  // Zoom su un'area tenendo conto della barra in alto e del pannello in basso
  fitFree(bounds, maxZoom) {
    const top = document.querySelector('.roads-top').offsetHeight + 10;
    const bottom = document.getElementById('roads-sheet').offsetHeight + 10;
    this.map.fitBounds(bounds, { paddingTopLeft: [24, top], paddingBottomRight: [24, bottom], maxZoom: maxZoom || 12 });
  },
  focusRun(i) {
    const x = this.result.best.runs[i]; if (!x || !x.id || !this.byId[x.id]) return;
    const ll = this.byId[x.id].lines.flat().map(([a, b]) => [b, a]);
    this.setSheet(false);
    setTimeout(() => this.fitFree(L.latLngBounds(ll), 11), 280); // dopo l'animazione del pannello
  },

  async go() {
    const $s = document.getElementById('roads-sheet-body');
    if (!this.from || !this.to) return;
    this.setSheet(true);
    $s.innerHTML = '<div class="sheet-title">Calcolo del percorso…</div>';
    const ok = await this.load();
    if (!ok) { this.renderSheet(App.pos, false); return; }
    try {
      this.result = await this.route(this.from, this.to);
      this.renderResult();
      this.drawRoute();
    } catch (e) {
      this.result = null;
      $s.innerHTML = `<p class="warnbox">Non riesco a calcolare il percorso: ${escH(e.message)}.</p>` + this.legendHtml();
    }
  },
  setTo(p) { this.to = p; document.getElementById('roads-to').value = p.name; this.ensureFrom(); this.go(); },
  ensureFrom() {
    if (!this.from) {
      const p = App.pos;
      if (p && this.inIceland(p)) this.from = { lat: p.lat, lon: p.lon, name: 'La mia posizione' };
    }
    if (!this.from) {
      document.getElementById('roads-sheet-body').innerHTML =
        '<p class="warnbox">La tua posizione non è in Islanda: scegli anche un punto di partenza nel campo «Da».</p>' + this.legendHtml();
      this.setSheet(true);
    }
  },
  clear() {
    if (this.hlLayer) { this.map.removeLayer(this.hlLayer); this.hlLayer = null; }
    this.hlIds = null; this.hlRoute = null;
    this.result = null; this.to = null;
    document.getElementById('roads-to').value = '';
    if (this.routeLayer) { this.map.removeLayer(this.routeLayer); this.routeLayer = null; }
    this.renderSheet(App.pos, !!this.status);
  },
  setSheet(open) {
    this.sheetOpen = open;
    document.getElementById('roads-sheet').classList.toggle('open', open);
  }
};

function escH(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
