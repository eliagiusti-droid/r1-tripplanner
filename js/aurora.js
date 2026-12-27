// Sezione AURORA: dati, punteggio della notte, pagina A (riepilogo) e pagina B (ora per ora).
//
// Fonti (gratuite, senza chiave):
//  - NOAA SWPC: indice Kp previsto (3 giorni, a blocchi di 3 ore)
//  - NOAA SWPC: modello OVATION, probabilità di aurora per i prossimi 30–90 minuti (~900 KB, max ogni 30 min)
//  - Open-Meteo: copertura nuvolosa oraria
//  - Astro (calcolo locale): buio, luna
//
// Punteggio orario (0–100) = attività × cielo sereno × buio × effetto luna.
// È una stima per decidere se uscire, non una previsione ufficiale.
const Aurora = {
  KP_URL: 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json',
  OVATION_URL: 'https://services.swpc.noaa.gov/json/ovation_aurora_latest.json',
  kp: [],            // [{ t: Date (inizio blocco di 3h, UTC), kp: Number }]
  ovation: null,     // { t: Date, grid: Uint8Array(360*181) } indice = lon*181 + (lat+90)
  hours: [],         // ore della notte con i fattori calcolati
  sel: 0, pos: null, loadedAt: 0, kpOk: false,

  // ---------- Dati ----------
  async load(pos, withOvation) {
    this.pos = pos;
    const jobs = [this.loadKp(), this.loadClouds(pos), this.loadOutlook()];
    if (withOvation) jobs.push(this.loadOvation());
    const [, clouds] = await Promise.all(jobs);
    if (!clouds) throw new Error('Meteo non disponibile');
    this.compute(pos, clouds);
    this.loadedAt = Date.now();
  },

  async loadKp() {
    const c = Cache.get('kp');
    if (c && Date.now() - c.at < 60 * 60 * 1000) { this.setKp(c.rows); return; }
    try {
      const r = await fetch(this.KP_URL);
      const j = await r.json();
      // Formato a tabella [["time_tag","kp",...], ["2026-12-11 21:00:00","3.33",...]] oppure lista di oggetti
      let rows;
      if (Array.isArray(j[0])) {
        const h = j[0], it = h.indexOf('time_tag'), ik = h.indexOf('kp');
        rows = j.slice(1).map((x) => [x[it], +x[ik]]);
      } else {
        rows = j.map((x) => [x.time_tag, +(x.kp ?? x.Kp ?? x.kp_index)]);
      }
      rows = rows.filter((x) => x[0] && isFinite(x[1]));
      Cache.set('kp', { at: Date.now(), rows });
      this.setKp(rows);
    } catch (e) {
      if (c) this.setKp(c.rows); else this.kp = [];
    }
  },
  setKp(rows) {
    this.kp = rows.map(([t, k]) => ({ t: new Date(String(t).replace(' ', 'T').replace(/Z?$/, 'Z')), kp: k }));
    this.kpOk = this.kp.length > 0;
  },
  kpAt(date) {
    const last = this.kp[this.kp.length - 1];
    if (!last || date >= +last.t + 3 * 3600e3) {
      // oltre la previsione a 3 giorni: Kp massimo del giorno dalla previsione a 27 giorni
      const o = this.outlook && this.outlook[date.toISOString().slice(0, 10)];
      if (o != null) return o;
    }
    let v = null;
    for (const x of this.kp) { if (x.t <= date) v = x.kp; else break; }
    return v ?? (last ? last.kp : 2); // senza dati: Kp 2 (attività tranquilla)
  },
  // Da dove viene il Kp per quell'ora: previsione a 3 giorni ('3d') o a 27 giorni ('27d')
  kpSource(date) {
    const last = this.kp[this.kp.length - 1];
    if (last && date < +last.t + 3 * 3600e3) return '3d';
    return this.outlook && this.outlook[date.toISOString().slice(0, 10)] != null ? '27d' : 'none';
  },

  // NOAA: previsione a 27 giorni (testo). Righe tipo "2026 Dec 21     150          12          4"
  OUTLOOK_URL: 'https://services.swpc.noaa.gov/text/27-day-outlook.txt',
  outlook: null,
  async loadOutlook() {
    const c = Cache.get('kpOutlook');
    if (c && Date.now() - c.at < 6 * 3600e3) { this.outlook = c.days; return; }
    try {
      const r = await fetch(this.OUTLOOK_URL);
      const txt = await r.text();
      const M = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
      const days = {};
      txt.split('\n').forEach((ln) => {
        const m = ln.match(/^\s*(\d{4})\s+([A-Z][a-z]{2})\s+(\d{1,2})\s+\d+\s+\d+\s+(\d+(?:\.\d+)?)/);
        if (m && M[m[2]]) days[`${m[1]}-${M[m[2]]}-${m[3].padStart(2, '0')}`] = +m[4];
      });
      if (Object.keys(days).length) { this.outlook = days; Cache.set('kpOutlook', { at: Date.now(), days }); }
    } catch (e) { if (c) this.outlook = c.days; }
  },

  async loadOvation() {
    if (this.ovation && Date.now() - this.ovation.at < 30 * 60 * 1000) return;
    try {
      const r = await fetch(this.OVATION_URL);
      const j = await r.json();
      const grid = new Uint8Array(360 * 181);
      for (const [lon, lat, v] of j.coordinates) grid[(Math.round(lon) % 360) * 181 + (Math.round(lat) + 90)] = Math.min(255, v);
      this.ovation = { at: Date.now(), t: new Date(j['Forecast Time'] || Date.now()), grid };
    } catch (e) { /* senza OVATION si usa solo il Kp */ }
  },
  // Valore OVATION (0–100) visto da un punto: guarda anche verso nord, dove l'aurora è visibile bassa sull'orizzonte
  ovationAt(lat, lon) {
    if (!this.ovation) return null;
    const g = this.ovation.grid, L = ((Math.round(lon) % 360) + 360) % 360;
    let best = 0;
    for (let d = 0; d <= 8; d++) {
      const la = Math.round(lat) + (lat >= 0 ? d : -d);
      if (la > 90 || la < -90) break;
      best = Math.max(best, g[L * 181 + la + 90] * (1 - d / 11));
    }
    return best;
  },

  async loadClouds(pos) {
    const url = 'https://api.open-meteo.com/v1/forecast'
      + `?latitude=${pos.lat.toFixed(3)}&longitude=${pos.lon.toFixed(3)}`
      + '&hourly=cloud_cover&timezone=GMT&forecast_hours=168';
    try {
      const r = await fetch(url);
      const j = await r.json();
      const out = j.hourly.time.map((t, i) => ({ t: new Date(t + ':00Z'), cloud: j.hourly.cloud_cover[i] }));
      Cache.set('auroraClouds', { lat: pos.lat, lon: pos.lon, out });
      return out;
    } catch (e) {
      const c = Cache.get('auroraClouds');
      if (c && Math.abs(c.lat - pos.lat) < 0.2 && Math.abs(c.lon - pos.lon) < 0.2) return c.out.map((x) => ({ t: new Date(x.t), cloud: x.cloud }));
      return null;
    }
  },

  // ---------- Modello ----------
  // Visibilità 0–1 dato il Kp e la latitudine geomagnetica: l'ovale scende verso sud quando il Kp sale.
  kpVisibility(kp, mlat) {
    const strength = Math.min(1, 0.45 + kp * 0.12);
    const edge = 66 - 2.1 * kp;        // bordo sud dell'ovale (aurora sopra la testa)
    const horizon = edge - 5;          // più a sud: visibile solo bassa all'orizzonte
    const pole = Math.max(70, 77 - kp); // bordo nord dell'ovale: oltre (calotta polare) l'aurora è meno frequente
    const m = Math.abs(mlat);
    if (m >= edge) return strength * (m > pole ? 0.6 : 1);
    if (m <= horizon) return 0;
    return strength * (m - horizon) / (edge - horizon);
  },
  activity(date, lat, lon) {
    const kp = this.kpAt(date);
    let a = this.kpVisibility(kp, Astro.magLat(lat, lon));
    // Nella prima ora e mezza c'è OVATION, più preciso: lo si combina con la stima da Kp
    if (this.ovation && Math.abs(date - Date.now()) < 90 * 60 * 1000) {
      const ov = Math.min(1, this.ovationAt(lat, lon) / 30);
      a = Math.max(a * 0.6, ov);
    }
    return { kp, a };
  },
  darkness(sun) { return sun <= -12 ? 1 : sun >= -6 ? 0 : (-6 - sun) / 6; },
  moonFactor(alt, illum) { return alt > 0 ? 1 - 0.4 * illum * Math.min(1, alt / 20 + 0.3) : 1; },

  // Ore della notte (sole sotto -6°) con i fattori calcolati, per un punto qualsiasi.
  // Se della notte in corso restano meno di 3 ore buie (es. al mattino), si usa la notte successiva.
  nightHours(lat, lon, clouds) {
    const { list, runs } = this.nightRuns(lat, lon, clouds);
    if (!runs.length) return null;
    const run = runs.find(([a, b]) => b - a + 1 >= 3) || runs[0];
    return list.slice(run[0], run[1] + 1);
  },
  // Tutte le notti (sequenze di ore con sole sotto -6°) presenti nei dati, con i fattori ora per ora
  nightRuns(lat, lon, clouds) {
    const now = new Date(); now.setMinutes(0, 0, 0);
    const list = clouds.filter((c) => c.t >= now - 1).map((c) => {
      const sun = Astro.sunAlt(c.t, lat, lon);
      const mAlt = Astro.moonAlt(c.t, lat, lon), illum = Astro.moonIllum(c.t);
      const { kp, a } = this.activity(c.t, lat, lon);
      const clear = Math.pow(1 - (c.cloud ?? 100) / 100, 1.3);
      const dark = this.darkness(sun), moon = this.moonFactor(mAlt, illum);
      return { t: c.t, cloud: c.cloud ?? 100, kp, a, clear, dark, sun, mAlt, illum, moon,
        score: Math.round(100 * a * clear * dark * moon) };
    });
    const runs = [];
    for (let i = 0; i < list.length; i++) {
      if (list[i].sun > -6) continue;
      let j = i;
      while (j + 1 < list.length && list[j + 1].sun <= -6 && j - i < 17) j++;
      runs.push([i, j]); i = j;
    }
    return { list, runs };
  },
  // Le 5 notti dopo quella mostrata come "stanotte"
  nextNights(lat, lon, clouds) {
    const { list, runs } = this.nightRuns(lat, lon, clouds);
    const k = runs.findIndex(([a, b]) => b - a + 1 >= 3);
    return runs.slice(k + 1).filter(([a, b]) => b - a + 1 >= 3).slice(0, 5).map(([a, b]) => {
      const h = list.slice(a, b + 1);
      const best = h.reduce((m, x) => (x.score > m.score ? x : m), h[0]);
      let i = h.indexOf(best), j = i;
      const thr = Math.max(5, best.score * 0.8);
      while (i > 0 && h[i - 1].score >= thr) i--;
      while (j < h.length - 1 && h[j + 1].score >= thr) j++;
      // la notte prende il nome del giorno in cui comincia
      return { start: h[0].t, best, from: h[i].t, to: new Date(+h[j].t + 3600e3), src: this.kpSource(best.t),
        complete: !(b === list.length - 1) };
    });
  },

  compute(pos, clouds) {
    this.nights = this.nextNights(pos.lat, pos.lon, clouds);
    this.all = this.nightRuns(pos.lat, pos.lon, clouds).list;   // tutte le ore (anche di giorno), per la home
    const h = this.nightHours(pos.lat, pos.lon, clouds);
    if (!h) { this.hours = []; this.night = { noDark: true }; return; }
    this.hours = h;
    this.night = this.summary(pos);
    this.sel = Math.max(0, this.hours.indexOf(this.night.best));
  },

  summary(pos) {
    const h = this.hours;
    const best = h.reduce((m, x) => (x.score > m.score ? x : m), h[0]);
    // finestra migliore: ore consecutive attorno al massimo con punteggio ≥ 80% del massimo
    let a = h.indexOf(best), b = a;
    const thr = Math.max(5, best.score * 0.8);
    while (a > 0 && h[a - 1].score >= thr) a--;
    while (b < h.length - 1 && h[b + 1].score >= thr) b++;
    // inizio del buio vero (sole sotto -12°), con passi di 10 minuti
    let darkFrom = null;
    for (let t = new Date(h[0].t - 3 * 3600e3); t < h[h.length - 1].t; t = new Date(+t + 6e5)) {
      if (Astro.sunAlt(t, pos.lat, pos.lon) <= -12) { darkFrom = t; break; }
    }
    return { best, from: h[a].t, to: new Date(+h[b].t + 3600e3), darkFrom };
  },

  verdict(s) {
    if (s >= 60) return ['Vale la pena', 'uscire', 'good'];
    if (s >= 30) return ['Possibile', 'tieni d\'occhio', 'mid'];
    if (s >= 10) return ['Poco probabile', 'stanotte', 'low'];
    return ['Stanotte no', '', 'none'];
  },
  kpWord(kp) { return kp >= 7 ? 'tempesta' : kp >= 5 ? 'forte' : kp >= 4 ? 'attiva' : kp >= 3 ? 'moderata' : 'debole'; },

  // ---------- Pagina A: riepilogo ----------
  renderA() {
    const $ = (id) => document.getElementById(id);
    const place = (App.pos && App.pos.name) || 'qui';
    $('au-where').textContent = 'Stanotte · ' + place;
    if (this.night && this.night.noDark) {
      $('au-score').innerHTML = '–'; $('au-verdict').textContent = 'Non fa buio';
      $('au-verdict2').textContent = 'in questa stagione'; $('au-window').innerHTML = 'Il sole non scende abbastanza';
      $('au-factors').innerHTML = ''; return;
    }
    const n = this.night, b = n.best, [v1, v2, cls] = this.verdict(b.score);
    $('au-score').innerHTML = `${b.score}<span>/100</span>`;
    $('au-verdict').textContent = v1; $('au-verdict').className = 'au-v ' + cls;
    $('au-verdict2').textContent = v2;
    $('au-window').innerHTML = b.score >= 10 ? `Finestra migliore <b>${fmtTime(n.from)} – ${fmtTime(n.to)}</b>` : 'Nessuna finestra utile';
    const moonTxt = `${Math.round(b.illum * 100)}% · ${b.mAlt > 0 ? 'sopra l\'orizzonte' : 'sotto l\'orizzonte'}`;
    const rows = [
      ['Attività (Kp)', `${b.kp.toFixed(1)} · ${this.kpWord(b.kp)}`, b.a],
      ['Cielo sereno', `${100 - Math.round(b.cloud)}%`, b.clear],
      ['Buio', n.darkFrom ? 'dalle ' + fmtTime(n.darkFrom) : 'parziale', b.dark],
      ['Luna', moonTxt, b.moon]
    ];
    $('au-factors').innerHTML = rows.map(([l, v, f]) =>
      `<div><div class="row"><span>${l}</span><span>${v}</span></div><div class="bar2"><i style="width:${Math.round(f * 100)}%"></i></div></div>`).join('');
    $('au-foot').textContent = (this.kpOk ? 'NOAA' : 'Kp non disponibile') + (this.ovation ? ' · OVATION' : '') + ' · Open-Meteo';
  },

  // ---------- Pagina B: ora per ora ----------
  renderB() {
    const $ = (id) => document.getElementById(id);
    const h = this.hours;
    $('aub-where').textContent = 'Stanotte · ' + ((App.pos && App.pos.name) || 'qui');
    if (!h.length) { $('aub-chart').innerHTML = ''; $('aub-title').textContent = 'Non fa buio'; return; }
    const box = $('aub-chart'), pad = 16;
    const W = Math.max(200, box.clientWidth - pad * 2), H = 170, n = h.length, gap = 5, bw = Math.max(6, (W - gap * (n - 1)) / n);
    const maxS = Math.max(...h.map((x) => x.score));
    const thr = Math.max(5, maxS * 0.8);
    let svg = '';
    h.forEach((x, i) => {
      const bh = Math.max(4, (x.score / 100) * (H - 16));
      const xx = i * (bw + gap), y = H - bh;
      const on = x.score >= thr && x.score >= 10;
      // area di tocco a tutta altezza, così è facile scegliere l'ora con il dito
      svg += `<rect data-i="${i}" x="${(xx - gap / 2).toFixed(1)}" y="0" width="${(bw + gap).toFixed(1)}" height="${H + 18}" fill="transparent"/>`;
      svg += `<rect x="${xx.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${on ? 'var(--olive)' : 'var(--line)'}" pointer-events="none"/>`;
      if (i === this.sel) svg += `<rect x="${(xx - 2.5).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="${(bw + 5).toFixed(1)}" height="${(bh + 6).toFixed(1)}" rx="4" fill="none" stroke="var(--ink)" stroke-width="1.5" pointer-events="none"/>`;
      if (i % 2 === 0) svg += `<text x="${(xx + bw / 2).toFixed(1)}" y="${H + 15}" text-anchor="middle" font-size="11" fill="var(--slate)" pointer-events="none">${String(x.t.getHours()).padStart(2, '0')}</text>`;
    });
    box.innerHTML = `<svg width="${W + pad * 2}" height="${H + 20}"><g transform="translate(${pad},2)">${svg}</g></svg>`;
    box.onclick = (e) => { const r = e.target.closest('[data-i]'); if (r) { this.sel = +r.dataset.i; this.renderB(); } };
    const s = h[this.sel];
    $('aub-title').textContent = this.verdict(maxS)[0] === 'Vale la pena' ? 'Buone possibilità' : this.verdict(maxS)[0];
    $('aub-max').textContent = maxS + '%';
    $('aub-hour').innerHTML = `<span>Ore ${fmtTime(s.t)}</span><b>${s.score}%</b>`;
    this.renderNights();
    $('aub-detail').textContent =
      `Kp ${s.kp.toFixed(1)} · nuvole ${Math.round(s.cloud)}% · ${s.dark < 1 ? 'crepuscolo' : 'buio'} · luna ${s.mAlt > 0 ? Math.round(s.illum * 100) + '%' : 'giù'}`;
  },
  // Prossime 5 notti, sotto il grafico della pagina B (striscia orizzontale, come i 5 giorni del meteo)
  renderNights() {
    const $d = document.getElementById('aub-nights');
    const n = this.nights || [];
    if (!n.length) { $d.classList.add('hidden'); return; }
    const names = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
    const C = [[60, 'good', 'Ottime', 'var(--olive)'], [30, 'mid', 'Discrete', 'var(--ink)'], [10, 'low', 'Scarse', 'var(--terra)'], [-1, 'none', 'Quasi nulle', 'var(--slate)']];
    const cards = n.map((x) => {
      const c = C.find((k) => x.best.score >= k[0]), d = x.start;
      const note = x.src === '27d' ? 'Kp stimato a 27 giorni' : x.src === '3d' ? 'Kp previsto' : 'Kp non disponibile';
      return `<div class="day night">
        <div class="day-name">Notte di ${names[d.getDay()]} ${d.getDate()}</div>
        <div class="night-score" style="color:${c[3]}">${x.best.score}<span>/100</span></div>
        <div class="day-desc" style="color:${c[3]}">${c[2]}</div>
        <div class="day-x">
          <span>${x.best.score >= 10 ? 'Meglio ' + fmtTime(x.from) + '–' + fmtTime(x.to) : 'Nessuna finestra utile'}</span>
          <span>Nuvole ${Math.round(x.best.cloud)}% · Kp ${x.best.kp.toFixed(1)}</span>
          <span class="night-src ${x.src === '27d' ? 'est' : ''}">${note}${x.complete ? '' : ' · dati parziali'}</span>
        </div>
      </div>`;
    }).join('');
    $d.innerHTML = `<div class="days-head">Prossime ${n.length} notti</div><div class="days-row">${cards}</div>`;
    $d.classList.remove('hidden');
  },

  // Ora precedente / successiva nella pagina B (si ferma ai bordi)
  step(d) {
    const n = Math.max(0, Math.min(this.hours.length - 1, this.sel + d));
    if (n !== this.sel) { this.sel = n; this.renderB(); }
  }
};

