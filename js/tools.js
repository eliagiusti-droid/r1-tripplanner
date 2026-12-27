// Strumenti: convertitore di valuta e traduttore (servizi gratuiti, senza chiave).
//
// Valuta:     cambi BCE da Frankfurter (riserva: open.er-api.com, poi ultimo cambio salvato,
//             poi il cambio del documento del viaggio 1 € = 136,40 ISK).
// Traduttore: MyMemory (gratuito, limite giornaliero) + frasi utili salvate nell'app (offline).

const FX = {
  NAMES: { EUR: ['€', 'Euro'], ISK: ['kr', 'Corona islandese'], USD: ['$', 'Dollaro USA'], GBP: ['£', 'Sterlina'], CHF: ['CHF', 'Franco svizzero'] },
  DOC_RATE: 136.40,          // cambio usato nel documento del viaggio
  PEOPLE: 4,                 // persone in auto: per la divisione a testa
  rates: null, date: null, source: null,
  a: 'ISK', b: 'EUR', amount: 1000,

  async load() {
    const c = Cache.get('fx');
    if (c) Object.assign(this, { rates: c.rates, date: c.date, source: c.source });
    if (c && Date.now() - c.at < 6 * 3600e3) return;
    const want = Object.keys(this.NAMES).filter((k) => k !== 'EUR');
    const tries = [
      async () => {
        const j = await (await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=' + want.join(','))).json();
        if (!j.rates || !j.rates.ISK) throw new Error('no ISK');
        return { rates: j.rates, date: (j.date || '').split('-').reverse().join('/'), source: 'BCE' };
      },
      async () => {
        const j = await (await fetch('https://open.er-api.com/v6/latest/EUR')).json();
        if (j.result !== 'success' || !j.rates.ISK) throw new Error('no ISK');
        const r = {}; want.forEach((k) => { if (j.rates[k]) r[k] = j.rates[k]; });
        return { rates: r, date: (j.time_last_update_utc || '').slice(5, 16), source: 'ExchangeRate-API' };
      }
    ];
    for (const t of tries) {
      try {
        const x = await t();
        Object.assign(this, x);
        Cache.set('fx', Object.assign({ at: Date.now() }, x));
        return;
      } catch (e) { /* prova il prossimo */ }
    }
    if (!this.rates) Object.assign(this, { rates: { ISK: this.DOC_RATE }, date: null, source: 'documento' });
  },
  perEur(cur) { return cur === 'EUR' ? 1 : (this.rates && this.rates[cur]); },
  convert(v, from, to) { return v / this.perEur(from) * this.perEur(to); },
  parse(t) {
    t = String(t).replace(/\s|€|kr/gi, '');
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const v = parseFloat(t);
    return isFinite(v) ? v : NaN;
  },
  fmt(v, cur) {
    if (!isFinite(v)) return '';
    const dec = cur === 'ISK' || Math.abs(v) >= 10000 || Number.isInteger(v) ? 0 : 2;
    return v.toLocaleString('it-IT', { useGrouping: 'always', minimumFractionDigits: dec, maximumFractionDigits: dec });
  },
  money(v, cur) { const s = this.NAMES[cur][0]; return cur === 'EUR' || cur === 'USD' || cur === 'GBP' ? s + ' ' + this.fmt(v, cur) : this.fmt(v, cur) + ' ' + s; },

  init() {
    const saved = Cache.get('fxPair');
    if (saved) Object.assign(this, saved);
    const $ = (id) => document.getElementById(id);
    $('fx-av').addEventListener('input', () => { this.amount = this.parse($('fx-av').value); this.render('a'); });
    $('fx-bv').addEventListener('input', () => { const v = this.parse($('fx-bv').value); this.amount = this.convert(v, this.b, this.a); this.render('b'); });
    $('fx-a').addEventListener('change', () => { this.a = $('fx-a').value; if (this.a === this.b) this.b = this.a === 'EUR' ? 'ISK' : 'EUR'; this.amount = this.parse($('fx-av').value); this.render(); });
    $('fx-b').addEventListener('change', () => { this.b = $('fx-b').value; if (this.a === this.b) this.a = this.b === 'EUR' ? 'ISK' : 'EUR'; this.render('a'); });
    $('fx-swap').addEventListener('click', () => {
      const v = this.parse($('fx-bv').value);
      [this.a, this.b] = [this.b, this.a]; this.amount = isFinite(v) ? Math.round(v * 100) / 100 : this.amount; this.render();
    });
    $('fx-quick').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; this.amount = +b.dataset.v; this.render(); });
  },
  async open() { this.render(); await this.load(); this.render(); },
  // what: 'a' = l'utente scrive nel primo campo (non lo tocco), 'b' = nel secondo
  render(what) {
    const $ = (id) => document.getElementById(id);
    if (!this.rates) return;
    const curs = Object.keys(this.NAMES).filter((k) => this.perEur(k));
    const opts = (sel) => curs.map((k) => `<option value="${k}"${k === sel ? ' selected' : ''}>${this.NAMES[k][0]}  ${k}</option>`).join('');
    $('fx-a').innerHTML = opts(this.a); $('fx-b').innerHTML = opts(this.b);
    const out = this.convert(this.amount, this.a, this.b);
    if (what !== 'a') $('fx-av').value = isFinite(this.amount) ? this.fmt(this.amount, this.a) : '';
    if (what !== 'b') $('fx-bv').value = isFinite(out) ? this.fmt(out, this.b) : '';
    const q = this.a === 'ISK' ? [500, 1000, 2000, 5000, 10000, 20000] : this.a === 'EUR' ? [5, 10, 20, 50, 100, 200] : [5, 10, 20, 50, 100, 200];
    $('fx-quick').innerHTML = q.map((v) => `<button class="fx-q" data-v="${v}"><b>${this.money(v, this.a)}</b><span>${this.money(this.convert(v, this.a, this.b), this.b)}</span></button>`).join('');
    $('fx-split').innerHTML = isFinite(out) && this.amount > 0
      ? `👥 Diviso in ${this.PEOPLE}: <b>${this.money(this.amount / this.PEOPLE, this.a)}</b> = <b>${this.money(out / this.PEOPLE, this.b)}</b> a testa` : '';
    const isk = this.perEur('ISK');
    $('fx-note').textContent = (this.source === 'documento'
      ? 'Offline: uso il cambio del documento del viaggio, 1 € = 136,40 kr.'
      : `Cambio ${this.source}${this.date ? ' del ' + this.date : ''}: 1 € = ${this.fmt(isk, 'ISK')} kr. Il documento del viaggio usa 136,40 kr.`)
      + ' Pagando con carta scegliete sempre l\'addebito in ISK, non in euro.';
    const t = document.getElementById('t-fx-sub');
    if (t) t.textContent = `1 € = ${this.fmt(isk, 'ISK')} kr`;
    Cache.set('fxPair', { a: this.a, b: this.b, amount: this.amount });
  }
};

const Translate = {
  DIRS: [['it', 'is', 'IT → Islandese'], ['it', 'en', 'IT → Inglese'], ['is', 'it', 'Islandese → IT'], ['en', 'it', 'Inglese → IT']],
  LANG_NAME: { it: 'Italiano', is: 'Islandese', en: 'Inglese' },
  dir: 0,
  // [islandese, pronuncia indicativa, italiano]
  PHRASES: [
    ['Saluti', [
      ['Halló / Góðan daginn', 'àllo / góudhan dàiin', 'Ciao / Buongiorno'],
      ['Takk / Takk fyrir', 'tak / tak fìrir', 'Grazie'],
      ['Bless', 'bless', 'Ciao (andando via)'],
      ['Já / Nei', 'iàu / nei', 'Sì / No'],
      ['Afsakið', 'àfsakidh', 'Mi scusi'],
      ['Talar þú ensku?', 'tàlar thu ènsku', 'Parli inglese?'],
      ['Ég skil ekki', 'ieg skil èhki', 'Non capisco'],
      ['Gleðilegt nýtt ár!', 'glèdhilekt nit àur', 'Buon anno!']
    ]],
    ['Negozi e ristoranti', [
      ['Hvað kostar þetta?', 'kvadh kòstar thètta', 'Quanto costa?'],
      ['Reikninginn, takk', 'rèiknin-ginn, tak', 'Il conto, per favore'],
      ['Eitt kaffi, takk', 'eitt kàffi, tak', 'Un caffè, per favore'],
      ['Hvar er klósettið?', 'kvar er klóusettidh', 'Dov\'è il bagno?'],
      ['Skál!', 'skàul', 'Salute! (brindisi)'],
      ['Opið / Lokað', 'òpidh / lòkadh', 'Aperto / Chiuso (cartelli)']
    ]],
    ['Strada e cartelli', [
      ['Er vegurinn opinn?', 'er vègurinn òpinn', 'La strada è aperta?'],
      ['Lokað', 'lòkadh', 'Chiuso (strada chiusa)'],
      ['Ófært', 'óufairt', 'Impraticabile, non si passa'],
      ['Hálka', 'hàulka', 'Ghiaccio sulla strada'],
      ['Einbreið brú', 'èinbreidh brù', 'Ponte a una corsia: precedenza a chi arriva prima'],
      ['Bensínstöð', 'bènsinstöth', 'Distributore di benzina'],
      ['Norðurljós', 'nòrdhurliòus', 'Aurora boreale']
    ]],
    ['Emergenza', [
      ['Hjálp!', 'hiàulp', 'Aiuto!'],
      ['Hringdu í 112', 'hrìngdu i einn-einn-tvèir', 'Chiama il 112'],
      ['Bíllinn er fastur', 'bìdlinn er fàstur', 'L\'auto è bloccata']
    ]]
  ],

  init() {
    const $ = (id) => document.getElementById(id);
    this.dir = Cache.get('trDir') || 0;
    $('tr-dirs').addEventListener('click', (e) => { const b = e.target.closest('[data-dir]'); if (!b) return; this.dir = +b.dataset.dir; Cache.set('trDir', this.dir); this.renderDirs(); });
    $('tr-go').addEventListener('click', () => this.go());
    $('tr-in').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.go(); } });
    $('tr-phrases').innerHTML = this.PHRASES.map(([g, list], gi) => `<details class="tnote"${gi === 0 ? ' open' : ''}><summary>${escH(g)}</summary>`
      + list.map(([is, pr, it], i) => `<button class="phrase" data-p="${gi}.${i}"><b>${escH(is)}</b><span>${escH(it)}</span><small>pronuncia circa: ${escH(pr)}</small></button>`).join('')
      + '</details>').join('');
    $('tr-phrases').addEventListener('click', (e) => {
      const b = e.target.closest('[data-p]'); if (!b) return;
      const [gi, i] = b.dataset.p.split('.').map(Number), [is, pr, it] = this.PHRASES[gi][1][i];
      this.show(is, 'is', it + ' · pronuncia circa: ' + pr);
    });
    $('tr-out').addEventListener('click', (e) => {
      if (e.target.closest('#tr-copy')) navigator.clipboard && navigator.clipboard.writeText(this.last.text).then(() => showError('Copiato'), () => {});
      if (e.target.closest('#tr-say')) this.say();
    });
    this.renderDirs();
  },
  renderDirs() {
    document.getElementById('tr-dirs').innerHTML = this.DIRS.map(([, , l], i) => `<button class="tr-dir${i === this.dir ? ' on' : ''}" data-dir="${i}">${l}</button>`).join('');
    document.getElementById('tr-in').placeholder = 'Scrivi in ' + this.LANG_NAME[this.DIRS[this.dir][0]].toLowerCase() + '…';
  },
  voice(lang) {
    if (!('speechSynthesis' in window)) return null;
    return speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith(lang)) || null;
  },
  say() {
    const v = this.voice(this.last.lang); if (!v) return;
    const u = new SpeechSynthesisUtterance(this.last.text); u.voice = v; u.lang = v.lang; u.rate = 0.85;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  },
  show(text, lang, sub) {
    this.last = { text, lang };
    const $o = document.getElementById('tr-out');
    $o.innerHTML = `<div class="tr-lang">${escH(this.LANG_NAME[lang] || lang)}</div><div class="tr-text">${escH(text)}</div>`
      + (sub ? `<div class="tr-sub">${escH(sub)}</div>` : '')
      + `<div class="tr-acts"><button class="chip ghost" id="tr-copy">Copia</button>${this.voice(lang) ? '<button class="chip ghost" id="tr-say">🔊 Ascolta</button>' : ''}</div>`;
    $o.classList.remove('hidden');
    $o.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  },
  async go() {
    const q = document.getElementById('tr-in').value.trim();
    if (!q) return;
    const [from, to] = this.DIRS[this.dir], $b = document.getElementById('tr-go');
    $b.disabled = true; $b.textContent = 'Traduco…';
    try {
      const r = await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(q.slice(0, 450)) + '&langpair=' + from + '|' + to);
      const j = await r.json();
      const t = j.responseData && j.responseData.translatedText;
      if (!r.ok || +j.responseStatus !== 200 || !t || /MYMEMORY WARNING|QUERY LENGTH/i.test(t)) throw new Error(j.responseDetails || 'limite raggiunto');
      const tmp = document.createElement('textarea'); tmp.innerHTML = t;   // entità HTML → testo
      this.show(tmp.value, to);
    } catch (e) {
      showError(navigator.onLine === false ? 'Serve la rete per tradurre: usa le frasi utili qui sotto' : 'Traduzione non riuscita, riprova più tardi');
    } finally { $b.disabled = false; $b.textContent = 'Traduci'; }
  }
};

// Sezione CENA: posti economici di Reykjavík, prezzi a persona convertiti in euro con il cambio del giorno
const Dinner = {
  kind: 'all', sort: 'price',
  init() {
    const $ = (id) => document.getElementById(id);
    $('dn-filters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'); if (b) { this.kind = b.dataset.k; this.fitNext = true; this.render(); }
      const o = e.target.closest('[data-sort]'); if (o) { this.sort = o.dataset.sort; this.render(); }
    });
    // tocco su una scheda (non sul link) → la mappa va al ristorante
    $('dn-list').addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const c = e.target.closest('[data-dn]'); if (!c || !this.map) return;
      const m = this.markers[c.dataset.dn]; if (!m) return;
      this.map.flyTo(m.getLatLng(), 16, { duration: 0.6 }); m.openPopup();
    });
  },
  // ---------- Mappa dei ristoranti ----------
  KIND_COLOR: { islandese: 'var(--olive)', street: 'var(--terra)', foodhall: 'var(--ink)', etnico: 'var(--slate)' },
  initMap() {
    if (this.map) { setTimeout(() => this.map.invalidateSize(), 50); return; }
    this.map = L.map('dn-map', { zoomControl: false, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, className: 'osm-dark', attribution: '© OpenStreetMap' }).addTo(this.map);
    this.map.setView([64.147, -21.935], 14);
    this.markers = {};
    this.fitNext = true;
  },
  // Punto blu "Tu" che segue il GPS mentre la schermata è aperta
  updateMe() {
    if (!this.map || !App.pos) return;
    if (this.me) this.me.setLatLng([App.pos.lat, App.pos.lon]);
    else this.me = L.circleMarker([App.pos.lat, App.pos.lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#4a90e2', fillOpacity: 1 }).addTo(this.map).bindTooltip('Tu');
  },
  drawMap(list) {
    if (!this.map) return;
    Object.values(this.markers).forEach((m) => this.map.removeLayer(m));
    this.markers = {};
    list.forEach((x, i) => {
      const icon = L.divIcon({ className: '', iconSize: [26, 26], iconAnchor: [13, 13],
        html: `<div class="dn-pin" style="background:${this.KIND_COLOR[x.kind]}">${i + 1}</div>` });
      const m = L.marker([x.lat, x.lon], { icon }).addTo(this.map);
      m.bindPopup(`<b>${i + 1}. ${escH(x.name)}</b><br>${escH(x.food)}<br><b class="dn-pop-eur">${this.range(x.isk)}</b> a persona<br>`
        + `<a class="sp-photo-link" href="#" data-card="${x.id}">Vedi la scheda ›</a>`, { className: 'road-pop', maxWidth: 240 });
      this.markers[x.id] = m;
    });
    this.updateMe();
    if (this.fitNext && list.length) {
      // inquadra il centro: i posti fuori città (IKEA) solo se sono gli unici del filtro
      const city = list.filter((x) => !x.near);
      this.map.fitBounds(L.latLngBounds((city.length ? city : list).map((x) => [x.lat, x.lon])), { padding: [28, 28], maxZoom: 16 });
      this.fitNext = false;
    }
  },
  eur(isk) { const r = (FX.rates && FX.perEur('ISK')) || FX.DOC_RATE; return isk / r; },
  range([a, b]) {
    const e = (v) => Math.round(this.eur(v));
    return a === b ? `€ ${e(a)}` : `€ ${e(a)}–${e(b)}`;
  },
  dist(x) {
    const p = App.pos; if (!p) return null;
    const k = Math.PI / 180, dx = (x.lon - p.lon) * Math.cos(p.lat * k) * 111.32, dy = (x.lat - p.lat) * 110.57;
    return Math.hypot(dx, dy);
  },
  async open() {
    this.initMap(); this.fitNext = true; this.render();
    if (!this.popHook) {
      this.popHook = true;
      document.getElementById('dn-map').addEventListener('click', (e) => {
        const a = e.target.closest('[data-card]'); if (!a) return;
        e.preventDefault();
        const c = document.querySelector(`.dn-card[data-dn="${a.dataset.card}"]`);
        if (c) { c.scrollIntoView({ block: 'center', behavior: 'smooth' }); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1200); }
      });
    }
    if (!FX.rates) { await FX.load(); this.render(); }
  },
  render() {
    const $ = (id) => document.getElementById(id);
    $('dn-filters').innerHTML = Object.entries(DINNER_KINDS).map(([k, l]) => `<button class="tr-dir${k === this.kind ? ' on' : ''}" data-k="${k}">${this.KIND_COLOR[k] ? `<i class="dn-dot" style="background:${this.KIND_COLOR[k]}"></i>` : ''}${l}</button>`).join('')
      + `<span class="dn-sort"><button class="${this.sort === 'price' ? 'on' : ''}" data-sort="price">€ prezzo</button><button class="${this.sort === 'dist' ? 'on' : ''}" data-sort="dist">📍 vicini</button></span>`;
    let list = DINNER.filter((x) => this.kind === 'all' || x.kind === this.kind);
    list = list.slice().sort((a, b) => this.sort === 'dist' && App.pos ? this.dist(a) - this.dist(b) : (a.isk[0] + a.isk[1]) - (b.isk[0] + b.isk[1]));
    $('dn-list').innerHTML = list.map((x, i) => {
      const d = this.dist(x);
      const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(x.name + ' ' + x.addr + ' Iceland');
      return `<div class="dn-card" data-dn="${x.id}">
        <div class="dn-top"><span class="dn-name"><span class="dn-pin sm" style="background:${this.KIND_COLOR[x.kind]}">${i + 1}</span>${escH(x.name)}</span><span class="dn-eur">${this.range(x.isk)}</span></div>
        <div class="dn-food">${escH(x.food)}</div>
        <div class="dn-why">${escH(x.why)}</div>
        <div class="dn-meta">${escH(DINNER_KINDS[x.kind])} · ${x.isk[0] === x.isk[1] ? FX.fmt(x.isk[0], 'ISK') : FX.fmt(x.isk[0], 'ISK') + '–' + FX.fmt(x.isk[1], 'ISK')} kr a persona${d != null && d < 200 ? ' · ' + (d < 10 ? d.toFixed(1) : Math.round(d)) + ' km' : ''}</div>
        <div class="dn-meta">🕒 ${escH(x.hours)}</div>
        <a class="dn-maps" href="${maps}" target="_blank" rel="noopener">📍 ${escH(x.addr)} ›</a>
      </div>`;
    }).join('');
    this.drawMap(list);
    const r = (FX.rates && FX.perEur('ISK')) || FX.DOC_RATE;
    $('dn-note').textContent = `Prezzi indicativi a persona (bevande escluse), aggiornati a dicembre 2026; in euro al cambio 1 € = ${FX.fmt(r, 'ISK')} kr. `
      + 'Orari da ricontrollare, soprattutto il 1 gennaio (molti posti chiusi o con orari ridotti). L\'acqua del rubinetto è gratis ovunque: chiedete "vatn".';
  }
};
