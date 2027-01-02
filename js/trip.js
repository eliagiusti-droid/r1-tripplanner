// Sezione ITINERARIO: le 5 giornate del viaggio, le tappe e il loro stato (strade + meteo).
//
// Strade: per ogni giornata un solo percorso OSRM base → tappe → base; ogni tratto tra due tappe
//         viene confrontato con le condizioni Vegagerðin attuali (come nella sezione Strade).
// Meteo:  Open-Meteo, previsione oraria nel punto della tappa all'ora prevista di arrivo.
// Verdetto: Consigliata · Con cautela · Sconsigliata (il peggiore tra strada e meteo).
const Trip = {
  wx: null, wxError: null, wxAt: 0,   // meteo: wx[stopId] = { t, temp, code, gust, precip, snow }
  roads: {}, roadsAt: 0,              // strade: roads[dayId] = { legs: { stopId: { runs, worst } }, error }
  day: null, poi: null,

  VERDICT: {
    ok:      { label: 'Consigliata', color: 'var(--olive)', rank: 0 },
    caution: { label: 'Con cautela', color: 'var(--ink)', rank: 1 },
    no:      { label: 'Sconsigliata', color: 'var(--terra)', rank: 2 },
    unknown: { label: 'Da verificare', color: 'var(--slate)', rank: -1 }
  },
  DAYS_IT: ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'],
  MONTHS_IT: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'],
  dayLabel(d) { const x = new Date(d.date + 'T12:00:00Z'); return `${this.DAYS_IT[x.getUTCDay()]} ${x.getUTCDate()} ${this.MONTHS_IT[x.getUTCMonth()]}`; },
  allStops() { return TRIP.days.flatMap((d) => d.stops.map((s) => Object.assign({ day: d }, s))); },
  stop(id) { return this.allStops().find((s) => s.id === id); },
  mapsUrl(s) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.maps || s.name + ', Iceland'); },
  // Link Google Maps del documento per la giornata: [[etichetta, url], ...]
  dayLinks(d) {
    const g = (TRIP.gmaps || {})[d.id];
    if (g && g.length) return g;
    const pts = this.fallbackWaypoints(d).map((w) => `${w.lat},${w.lon}`);
    return [['Itinerario del giorno', 'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' + pts[0]
      + '&destination=' + pts[pts.length - 1] + '&waypoints=' + encodeURIComponent(pts.slice(1, -1).join('|'))]];
  },
  dayMapsUrl(d) { return this.dayLinks(d)[0][1]; },

  // ---------- Percorso definito da Google Maps ----------
  // Legge origine → tappe → destinazione dal link Google Maps del documento e riconosce ogni luogo
  // (tappa dell'app, casa, aeroporto o luogo noto). È l'ordine di Maps a definire il percorso.
  norm(t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ð/g, 'd').replace(/þ/g, 'th').replace(/æ/g, 'ae').replace(/ö/g, 'o'); },
  tokens(t) {
    const STOP = ['iceland', 'reykjavik', 'national', 'park', 'the', 'cave', 'beach', 'crater'];
    return this.norm(t).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP.includes(w));
  },
  matchPlace(text, d) {
    const n = this.norm(text);
    if (/blue mountain|urdarhvarf/.test(n)) return Object.assign({ id: 'base' }, TRIP.base);
    if (/keflavik international|airport/.test(n)) return Object.assign({ id: 'airport' }, TRIP.airport);
    const tk = this.tokens(text.split(',')[0]);
    let best = null, score = 0;
    const cand = d.stops.concat(this.allStops().filter((s) => s.day.id !== d.id));
    cand.forEach((s) => {
      const st = this.tokens(s.name + ' ' + s.id);
      const sc = tk.filter((w) => st.some((x) => x === w || (w.length >= 5 && (x.startsWith(w) || w.startsWith(x))))).length;
      if (sc > score) { score = sc; best = s; }
    });
    if (best) return best;
    for (const [k, pl] of Object.entries(TRIP.places || {})) if (n.includes(this.norm(k))) return Object.assign({ id: 'place:' + k }, pl);
    return null;
  },
  gmapsRoute(url, d) {
    let q;
    try { q = new URL(url).searchParams; } catch (e) { return null; }
    const names = [q.get('origin')].concat((q.get('waypoints') || '').split('|').filter(Boolean), [q.get('destination')]).filter(Boolean);
    const pts = names.map((nm) => ({ nm, p: this.matchPlace(nm, d) }));
    pts.filter((x) => !x.p).forEach((x) => console.warn('Luogo del link Maps non riconosciuto:', x.nm));
    return pts.filter((x) => x.p).map((x) => Object.assign({ gname: x.nm.replace(/, Iceland$/, '') }, x.p));
  },
  // Percorsi della giornata: uno per ogni link Maps del documento
  routes(d) {
    const g = (TRIP.gmaps || {})[d.id];
    if (!g) return [{ label: 'Itinerario', pts: this.fallbackWaypoints(d), google: false }];
    return g.map(([label, url]) => ({ label, url, pts: this.gmapsRoute(url, d) || [], google: true }));
  },
  // Tappe dell'app che il link Maps non tocca (es. Glanni): deviazione dalla tappa precedente
  sideStops(d) {
    const inRoute = new Set(this.routes(d).flatMap((r) => r.pts.map((p) => p.id)));
    return d.stops.map((s, i) => ({ s, prev: d.stops.slice(0, i).reverse().find((x) => inRoute.has(x.id)) }))
      .filter((x) => !inRoute.has(x.s.id));
  },
  // Senza link: partenza → tappe (la sera del giorno 1 si passa da casa) → casa
  fallbackWaypoints(d) {
    const base = Object.assign({ id: 'base' }, TRIP.base), out = [d.start === 'airport' ? Object.assign({ id: 'airport' }, TRIP.airport) : base];
    let wasEvening = false;
    d.stops.forEach((s) => { if (s.evening && !wasEvening) { out.push(base); wasEvening = true; } out.push(s); });
    out.push(base);
    return out;
  },

  // ---------- Meteo nelle tappe, all'ora di arrivo ----------
  async loadWeather(force) {
    if (!force && this.wx && Date.now() - this.wxAt < 30 * 60e3) return;
    const stops = this.allStops(), first = TRIP.days[0].date, last = TRIP.days[TRIP.days.length - 1].date;
    const url = 'https://api.open-meteo.com/v1/forecast'
      + `?latitude=${stops.map((s) => s.lat).join(',')}&longitude=${stops.map((s) => s.lon).join(',')}`
      + '&hourly=temperature_2m,weather_code,wind_gusts_10m,precipitation,snowfall'
      + `&wind_speed_unit=ms&timezone=GMT&start_date=${first}&end_date=${last}`;
    try {
      const r = await fetch(url);
      const j = await r.json();
      if (!r.ok || j.error) throw new Error(j.reason || 'HTTP ' + r.status);
      const arr = Array.isArray(j) ? j : [j];
      const wx = {};
      stops.forEach((s, i) => {
        const h = arr[i].hourly, key = `${s.day.date}T${s.time.slice(0, 2)}:00`; // Islanda = UTC
        const k = h.time.indexOf(key);
        if (k < 0 || h.temperature_2m[k] == null) return;
        wx[s.id] = { t: key, temp: h.temperature_2m[k], code: h.weather_code[k], gust: h.wind_gusts_10m[k] ?? 0,
          precip: h.precipitation[k] ?? 0, snow: h.snowfall[k] ?? 0 };
      });
      this.wx = wx; this.wxAt = Date.now(); this.wxError = null;
      Cache.set('tripWx', { at: this.wxAt, wx });
    } catch (e) {
      const c = Cache.get('tripWx');
      if (c) { this.wx = c.wx; this.wxAt = c.at; this.wxError = 'offline'; }
      else { this.wx = {}; this.wxError = /out of allowed range|range/i.test(e.message) ? 'lontano' : e.message; }
    }
  },
  wxLevel(w) {
    if (!w) return { level: 'unknown', why: [] };
    const why = [];
    let level = 'ok';
    if (w.gust >= 20) { level = 'no'; why.push(`raffiche fino a ${Math.round(w.gust)} m/s`); }
    else if (w.gust >= 13) { level = 'caution'; why.push(`raffiche ${Math.round(w.gust)} m/s`); }
    if ([75, 86, 95, 96, 99].includes(w.code) || w.snow >= 2) { level = 'no'; why.push(wmo(w.code)[1].toLowerCase()); }
    else if ([56, 57, 65, 66, 67, 73, 82, 85].includes(w.code) || w.snow >= 0.5) { if (level === 'ok') level = 'caution'; why.push(wmo(w.code)[1].toLowerCase()); }
    return { level, why };
  },

  // ---------- Strade sul percorso di ogni giornata ----------
  async loadRoads(force) {
    if (!force && Object.keys(this.roads).length && Date.now() - this.roadsAt < 15 * 60e3) return;
    if (!(await Roads.load())) { this.roadsError = Roads.error || 'dati strade non disponibili'; return; }
    const stopIds = new Set(this.allStops().map((s) => s.id));
    const osrm = async (wp) => {
      const url = 'https://router.project-osrm.org/route/v1/driving/' + wp.map((w) => `${w.lon},${w.lat}`).join(';')
        + '?overview=false&steps=true&geometries=geojson';
      const r = await fetch(url);
      const j = await r.json();
      if (j.code !== 'Ok') throw new Error(j.message || j.code);
      await new Promise((ok) => setTimeout(ok, 400)); // servizio dimostrativo: richieste distanziate
      return j.routes[0].legs;
    };
    // geometria del tratto alleggerita (un punto ogni ~80 m) per disegnarlo evidenziato sulla mappa delle strade
    const thin = (cs) => {
      const out = [];
      cs.forEach(([x, y], i) => {
        const l = out[out.length - 1];
        if (!l || i === cs.length - 1 || Math.hypot((x - l[1]) * 47000, (y - l[0]) * 111000) > 80) out.push([y, x]);
      });
      return out;
    };
    const evalLeg = (leg, from, extra) => {
      const cs = leg.steps.flatMap((st) => st.geometry.coordinates);
      return Object.assign({ km: leg.distance / 1000, min: leg.duration / 60, from, coords: thin(cs) }, extra, Roads.evalCoords(cs));
    };
    for (const d of TRIP.days) {
      const legs = {}, errors = [];
      for (const rt of this.routes(d)) {
        if (rt.pts.length < 2) continue;
        try {
          (await osrm(rt.pts)).forEach((leg, i) => {
            const to = rt.pts[i + 1];
            if (to && stopIds.has(to.id) && !legs[to.id]) legs[to.id] = evalLeg(leg, rt.pts[i], { google: rt.google, label: rt.label });
          });
        } catch (e) { errors.push(e.message); }
      }
      for (const { s, prev } of this.sideStops(d)) {
        const from = prev || (d.start === 'airport' ? Object.assign({ id: 'airport' }, TRIP.airport) : Object.assign({ id: 'base' }, TRIP.base));
        try { legs[s.id] = evalLeg((await osrm([from, s]))[0], from, { side: true }); } catch (e) { errors.push(e.message); }
      }
      this.roads[d.id] = { legs, error: errors[0] };
    }
    this.roadsAt = Date.now();
    this.roadsError = null;
  },
  roadLevel(stop) {
    const leg = (this.roads[stop.day.id] || { legs: {} }).legs[stop.id];
    if (!leg) return { level: 'unknown', why: [], leg: null };
    const bad = leg.runs.filter((x) => x.id && (x.level === 'closed' || x.level === 'warn' || x.level === 'care'));
    const name = (x) => (x.road ? 'strada ' + x.road : x.name || 'tratto');
    if (leg.worst >= 3) return { level: 'no', leg, why: ['strada chiusa: ' + [...new Set(bad.filter((x) => x.level === 'closed').map(name))].join(', ')] };
    if (leg.worst >= 1) {
      const w = bad.filter((x) => x.level === 'warn'), c = bad.filter((x) => x.level === 'care');
      const why = [];
      if (w.length) why.push('neve o fondo scivoloso (' + [...new Set(w.map(name))].join(', ') + ')');
      if (c.length) why.push('ghiaccio a chiazze (' + [...new Set(c.map(name))].join(', ') + ')');
      return { level: 'caution', leg, why };
    }
    return { level: 'ok', leg, why: [] };
  },

  // Verdetto finale di una tappa: il peggiore tra strada e meteo
  verdict(stop) {
    const r = this.roadLevel(stop), w = this.wxLevel(this.wx && this.wx[stop.id]);
    const rank = (l) => (this.VERDICT[l] || this.VERDICT.unknown).rank;
    let level = rank(r.level) >= rank(w.level) ? r.level : w.level;
    if (r.level === 'unknown' && w.level !== 'unknown') level = w.level; // in città Vegagerðin non dà dati
    return { level, road: r, wx: w, why: r.why.concat(w.why) };
  },
  dayVerdict(d) {
    const vs = d.stops.map((s) => ({ s, v: this.verdict(Object.assign({ day: d }, s)) }));
    const worst = vs.reduce((m, x) => (this.VERDICT[x.v.level].rank > this.VERDICT[m].rank ? x.v.level : m), 'unknown');
    const n = (l) => vs.filter((x) => x.v.level === l).length;
    return { level: worst, vs, no: n('no'), caution: n('caution'), ok: n('ok') };
  },

  async load(force) {
    await Promise.all([this.loadWeather(force), this.loadRoads(force)]);
  },

  // ---------- Schermate ----------
  badge(level, small) {
    const v = this.VERDICT[level] || this.VERDICT.unknown;
    return `<span class="vbadge ${level}${small ? ' sm' : ''}"><i style="background:${v.color}"></i>${v.label}</span>`;
  },
  wxMini(w) {
    if (!w) return '<span class="wx-mini none">meteo non ancora disponibile</span>';
    return `<span class="wx-mini">${wmo(w.code)[0]} ${Math.round(w.temp)}° · <span class="w ${windClass(w.gust)}">${Math.round(w.gust)} m/s</span></span>`;
  },
  sourcesNote() {
    const parts = [];
    if (this.wxError === 'lontano') parts.push('Il meteo per le date del viaggio sarà disponibile circa 2 settimane prima.');
    else if (this.wxError === 'offline') parts.push('Meteo: ultimi dati salvati (offline).');
    else if (this.wxError) parts.push('Meteo non disponibile.');
    if (this.roadsError) parts.push('Strade non disponibili: ' + this.roadsError + '.');
    const upd = Roads.lastRecorded && Roads.lastRecorded();
    parts.push('Strade: condizioni attuali Vegagerðin' + (upd ? ' (rilievo delle ' + fmtTime(upd) + ')' : '')
      + '; per i giorni futuri sono solo un\'indicazione. Meteo: previsione all\'ora di arrivo di ogni tappa.');
    return parts.join(' ');
  },

  renderList() {
    const $l = document.getElementById('trip-days');
    $l.innerHTML = TRIP.days.map((d) => {
      const dv = this.dayVerdict(d);
      const why = dv.no ? `${dv.no} tapp${dv.no > 1 ? 'e' : 'a'} sconsigliat${dv.no > 1 ? 'e' : 'a'}` : dv.caution ? `${dv.caution} tapp${dv.caution > 1 ? 'e' : 'a'} con cautela` : dv.ok ? 'Tutte le tappe consigliate' : 'In attesa di meteo e strade';
      const w = d.stops.map((s) => this.wx && this.wx[s.id]).filter(Boolean);
      const wx = w.length ? `${wmo(w[0].code)[0]} ${Math.round(Math.min(...w.map((x) => x.temp)))}°/${Math.round(Math.max(...w.map((x) => x.temp)))}° · raffiche fino a ${Math.round(Math.max(...w.map((x) => x.gust)))} m/s` : '';
      return `<button class="trip-day" data-day="${d.id}">
        <span class="td-top"><span class="td-date">${d.emoji} Giorno ${d.id} · ${this.dayLabel(d)}</span>${this.badge(dv.level, true)}</span>
        <span class="td-title">${escH(d.title)}</span>
        <span class="td-meta">${d.stops.length} tappe · ${escH(d.km)} · partenza ${escH(d.depart.split(' ')[0])}</span>
        <span class="td-why">${escH(why)}${wx ? ' · ' + wx : ''}</span>
      </button>`;
    }).join('') + `<div class="trip-dep">✈️ <b>6 gennaio · Partenza.</b> ${escH(TRIP.departure)}</div>`;
    document.getElementById('trip-note').textContent = this.sourcesNote();
  },

  renderDay() {
    const d = this.day; if (!d) return;
    const dv = this.dayVerdict(d), L = TRIP.light[d.date];
    document.getElementById('trip-day-title').textContent = `Giorno ${d.id} · ${this.dayLabel(d)}`;
    const head = `<div class="tdh">
        <div class="tdh-title">${d.emoji} ${escH(d.title)}</div>
        <div class="tdh-status">${this.badge(dv.level)}<span>${dv.no ? dv.no + ' sconsigliate · ' : ''}${dv.caution ? dv.caution + ' con cautela · ' : ''}${dv.ok} consigliate</span></div>
        ${d.hard ? '<p class="warnbox">⚠️ Giornata più impegnativa: solo con strade 54, 574 e 56 aperte e meteo accettabile, altrimenti piano B (in fondo).</p>' : ''}
        <dl class="tdh-facts">
          <dt>Partenza</dt><dd>${escH(d.depart)}</dd>
          <dt>Percorso</dt><dd>${escH(d.km)}</dd>
          <dt>Carburante</dt><dd>${escH(d.fuel)}</dd>
          ${L ? `<dt>Luce</dt><dd>prima luce ${L[0]} · alba ${L[1]} · tramonto ${L[2]} · ultima luce ${L[3]}</dd>` : ''}
          <dt>Costi</dt><dd>${escH(d.costs)}</dd>
          <dt>Aurora</dt><dd>${escH(d.aurora)}</dd>
        </dl>
        ${this.dayLinks(d).map(([label, url]) => `<a class="btn ghost maps-btn" href="${escH(url)}" target="_blank" rel="noopener">🗺️ ${escH(label)} in Google Maps</a>`).join('')}
        <p class="route-note">Il percorso è quello dei link Google Maps del documento; l'app ne controlla i tratti con i dati Vegagerðin.${this.sideStops(d).length ? ' Non nel link Maps: ' + this.sideStops(d).map((x) => escH(x.s.name)).join(', ') + ' (deviazione dalla tappa precedente).' : ''}</p>
      </div>`;
    const tiles = d.stops.map((s, i) => {
      const st = Object.assign({ day: d }, s), v = this.verdict(st), w = this.wx && this.wx[s.id];
      const leg = v.road.leg, why = v.why[0];
      return `<button class="poi-tile ${v.level}" data-poi="${s.id}">
        <span class="pt-when"><b>${s.time}</b>${s.end ? `<small>${s.end}</small>` : ''}</span>
        <span class="pt-main">
          <span class="pt-name"><span class="pt-n">${i + 1}</span>${escH(s.name)}</span>
          ${s.optional || s.evening ? `<span class="pt-opt">${escH([s.optional, s.evening ? 'serata' : ''].filter(Boolean).join(' · '))}</span>` : ''}
          <span class="pt-wx">${this.wxMini(w)}${leg ? `<span class="pt-km">· ${Math.round(leg.km)} km</span>` : ''}</span>
          <span class="pt-status">${this.badge(v.level, true)}${why ? `<span class="pt-why">${escH(why)}</span>` : ''}</span>
        </span>
        <span class="pt-chev">›</span>
      </button>`;
    }).join('');
    const notes = d.notes.map(([t, txt]) => `<details class="tnote"><summary>${escH(t)}</summary><p>${escH(txt)}</p></details>`).join('');
    document.getElementById('trip-day-body').innerHTML = head + `<div class="poi-grid">${tiles}</div>` + notes
      + `<p class="sheet-note">${escH(this.sourcesNote())}</p>`;
  },

  renderPoi() {
    const s = this.poi; if (!s) return;
    const d = s.day, v = this.verdict(s), w = this.wx && this.wx[s.id], L = v.road.leg;
    document.getElementById('trip-poi-title').textContent = s.name;
    const roadTxt = !L ? (this.roadsError ? 'Dati strade non disponibili' : 'Percorso non ancora calcolato')
      : L.worst < 0 ? 'Strade urbane o locali, senza dati Vegagerðin'
      : L.worst === 0 ? 'Tutti i tratti monitorati percorribili'
      : v.road.why.join(' · ');
    const wxTxt = w ? `${wmo(w.code)[0]} ${wmo(w.code)[1]} · ${Math.round(w.temp)}° · raffiche <span class="w ${windClass(w.gust)}">${Math.round(w.gust)} m/s</span>${w.precip >= 0.1 ? ` · ${w.precip.toFixed(1)} mm` : ''}`
      : (this.wxError === 'lontano' ? 'Previsione disponibile circa 2 settimane prima' : 'Meteo non disponibile');
    const list = (arr) => `<ul class="poi-list">${arr.map((x) => `<li>${escH(x)}</li>`).join('')}</ul>`;
    document.getElementById('trip-poi-body').innerHTML = `
      <div class="verdict ${v.level === 'no' ? 'closed' : v.level === 'caution' ? 'warn' : 'ok'}">
        <div class="v-title" style="color:${this.VERDICT[v.level].color}">${this.VERDICT[v.level].label}</div>
        <div class="v-row"><b>Strade</b><span>${escH(roadTxt)}${L ? ` <small>· ${Math.round(L.km)} km da ${escH(L.from.id === 'base' ? 'casa' : L.from.name)}</small>` : ''}</span></div>
        ${L ? `<div class="v-row"><b>Percorso</b><span>${L.side ? 'deviazione dalla tappa precedente: non è nel link Maps del documento' : 'come da ' + escH(L.label || 'itinerario') + ' Google Maps (documento)'}</span></div>` : ''}
        <div class="v-row"><b>Meteo ${s.time}</b><span>${wxTxt}</span></div>
        ${L ? Roads.closedButton(L.runs) + Roads.nearButton(L.near) : ''}
      </div>
      <dl class="tdh-facts">
        <dt>Quando</dt><dd>${this.dayLabel(d)} · ${s.time}${s.end ? '–' + s.end : ''}${s.optional ? ' · ' + escH(s.optional) : ''}</dd>
        <dt>Tragitto</dt><dd>${escH(s.drive)}</dd>
        <dt>Prezzo</dt><dd>${escH(s.price)}</dd>
      </dl>
      <p class="poi-desc">${escH(s.desc)}</p>
      ${s.facts && s.facts.length ? '<h3 class="poi-h">Curiosità</h3>' + list(s.facts) : ''}
      ${(TRIP.tech || {})[s.id] ? '<h3 class="poi-h">⚙️ Ingegneria e tecnica</h3>' + list(TRIP.tech[s.id]) : ''}
      ${s.tips && s.tips.length ? '<h3 class="poi-h">Cose da sapere</h3>' + list(s.tips) : ''}
      <h3 class="poi-h">Foto</h3>
      <div class="gallery" id="poi-gallery"><p class="gal-wait">Carico le foto da Wikimedia Commons…</p></div>
      ${(TRIP.links && TRIP.links[s.id] || []).length ? '<h3 class="poi-h">Schede e fonti dal documento</h3><div class="poi-links">'
        + TRIP.links[s.id].map(([t, u]) => `<a class="poi-link" href="${escH(u)}" target="_blank" rel="noopener"><span>📖 ${escH(t)}</span><small>${escH(new URL(u).hostname.replace(/^www\./, ''))} ›</small></a>`).join('')
        + `<a class="poi-link" href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(s.name.split(' e ')[0] + ' Iceland winter')}" target="_blank" rel="noopener"><span>🔎 Altre foto invernali</span><small>Google Immagini ›</small></a></div>` : ''}
      <div class="poi-actions">
        <a class="btn primary" href="${this.mapsUrl(s)}" target="_blank" rel="noopener">📍 Apri in Google Maps</a>
        <button class="btn ghost" id="poi-route">🛣️ Strade dal punto precedente</button>
      </div>
      <p class="sheet-note">Le curiosità sono state aggiunte all'app e vanno prese come spunti; orari e prezzi vengono dal documento del viaggio (dicembre 2026).</p>`;
    this.loadGallery(s);
  },

  // ---------- Galleria foto (Wikimedia Commons, licenze libere, con autore e licenza) ----------
  // Le foto non vengono copiate: si mostrano le miniature ospitate da Commons e ogni foto apre la sua pagina.
  COMMONS: 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=480&iiextmetadatafilter=Artist|LicenseShortName|DateTimeOriginal',
  async commonsQuery(params) {
    const r = await fetch(this.COMMONS + '&' + params);
    const j = await r.json();
    return Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  },
  MONTHS: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'],
  photoOf(p) {
    const ii = p.imageinfo && p.imageinfo[0];
    if (!ii || !/jpeg|png|webp/.test(ii.mime || '') || !ii.thumburl) return null;
    const m = ii.extmetadata || {}, txt = (v) => String((v && v.value) || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    // data di scatto (EXIF) se c'è; altrimenti un mese o "inverno/neve" scritto nel titolo
    const d = txt(m.DateTimeOriginal).match(/(\d{4})[-:](\d{2})/);
    let month = d ? +d[2] : null, year = d ? d[1] : null;
    const t = this.norm(p.title);
    if (!month) {
      const W = (re) => new RegExp('(^|[^a-z])(' + re + ')([^a-z]|$)').test(t);
      month = W('jan|january|januar|janvier|gennaio') ? 1 : W('feb|february|februar|febbraio') ? 2 : W('dec|december|desember|dicembre') ? 12 : null;
    }
    const snowy = /winter|snow|vetur|snjo|frozen|frost|ice|icicle|aurora|northern.lights|nordurljos/.test(t);
    const winter = month ? [12, 1, 2, 3].includes(month) : snowy;
    return { title: p.title, thumb: ii.thumburl, page: ii.descriptionurl, author: txt(m.Artist).slice(0, 60) || 'autore su Commons',
      license: txt(m.LicenseShortName) || 'licenza su Commons', month, year, winter, jan: month === 1, snowy };
  },
  // Solo foto invernali (dicembre–marzo, meglio gennaio): data di scatto EXIF o titolo con neve/inverno
  async photos(s) {
    const key = 'gal2:' + s.id, c = Cache.get(key);
    if (c && Date.now() - c.at < 7 * 864e5) return c.list;
    const tk = this.tokens(s.name + ' ' + s.id), seen = new Set(), cand = [];
    const add = (p) => { const x = p && this.photoOf(p); if (x && x.winter && !seen.has(x.title)) { seen.add(x.title); cand.push(x); } };
    const pinned = (TRIP.commons || {})[s.id];
    if (pinned) (await this.commonsQuery('titles=' + encodeURIComponent(pinned.join('|')))).forEach(add);
    const name = s.name.split(' e ')[0].replace(/[()]/g, '');
    const queries = [
      `generator=geosearch&ggscoord=${s.lat}|${s.lon}&ggsradius=2000&ggslimit=50&ggsnamespace=6`,
      'generator=search&gsrnamespace=6&gsrlimit=30&gsrsearch=' + encodeURIComponent(name + ' winter'),
      'generator=search&gsrnamespace=6&gsrlimit=30&gsrsearch=' + encodeURIComponent(name + ' snow')
    ];
    for (const q of queries) {
      try { (await this.commonsQuery(q)).forEach(add); } catch (e) { /* prossima ricerca */ }
      if (cand.filter((x) => x.jan).length >= 4) break;
    }
    // ordine: nome del luogo nel titolo, gennaio, poi gli altri mesi invernali
    const score = (x) => { const t = this.norm(x.title); return (tk.some((w) => t.includes(w)) ? 3 : 0) + (x.jan ? 4 : 0) + (x.month ? 1 : 0); };
    const out = cand.sort((a, b) => score(b) - score(a)).slice(0, 4);
    Cache.set(key, { at: Date.now(), list: out });
    return out;
  },
  async loadGallery(s) {
    const $g = document.getElementById('poi-gallery');
    let list;
    try { list = await this.photos(s); } catch (e) { list = null; }
    if (this.poi !== s || !$g.isConnected) return;
    if (!list || !list.length) {
      $g.innerHTML = `<p class="gal-wait">${list ? 'Nessuna foto invernale con licenza libera per questa tappa.' : 'Foto non disponibili offline.'} Usa «Altre foto invernali» qui sotto.</p>`;
      return;
    }
    $g.innerHTML = list.map((p) => `<a class="gal-item" href="${escH(p.page)}" target="_blank" rel="noopener">
        <img src="${escH(p.thumb)}" alt="${escH(p.title.replace(/^File:|\.\w+$/g, '').replace(/_/g, ' '))}" loading="lazy" referrerpolicy="no-referrer">
        ${p.month ? `<span class="gal-when">❄︎ ${this.MONTHS[p.month - 1]}${p.year ? ' ' + p.year : ''}</span>` : '<span class="gal-when">❄︎ inverno</span>'}
        <span class="gal-cap">© ${escH(p.author)} · ${escH(p.license)}</span></a>`).join('')
      + '<p class="gal-src">Solo foto invernali (dicembre–marzo, prima quelle di gennaio) da Wikimedia Commons, con licenza libera: tocca una foto per autore e licenza.</p>';
  }
};
