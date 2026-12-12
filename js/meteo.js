// Schermata METEO: condizioni attuali + prossime 24 ore (Open-Meteo, gratuito, senza chiave)
const Meteo = {
  url(lat, lon) {
    return 'https://api.open-meteo.com/v1/forecast'
      + `?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}`
      + '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m'
      + '&hourly=temperature_2m,weather_code,precipitation,wind_speed_10m,wind_gusts_10m'
      + '&wind_speed_unit=ms&timezone=auto&forecast_hours=24';
  },

  async load(pos) {
    const $foot = document.getElementById('foot');
    try {
      const r = await fetch(this.url(pos.lat, pos.lon));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      data._savedAt = Date.now();
      Cache.set('meteo', data);
      this.render(data, false);
    } catch (e) {
      const old = Cache.get('meteo');
      if (old) this.render(old, true);
      else $foot.textContent = 'Nessuna connessione e nessun dato salvato';
    }
  },

  render(d, offline) {
    const c = d.current;
    const [icon, desc] = wmo(c.weather_code);
    document.getElementById('now-icon').innerHTML = icon;
    document.getElementById('now-temp').textContent = Math.round(c.temperature_2m) + '°';
    document.getElementById('now-desc').textContent = desc;
    document.getElementById('now-feel').textContent = 'Perc. ' + Math.round(c.apparent_temperature) + '°';
    document.getElementById('now-wind').textContent = 'Vento ' + Math.round(c.wind_speed_10m) + ' m/s';
    const $g = document.getElementById('now-gust');
    $g.textContent = 'Raff. ' + Math.round(c.wind_gusts_10m) + ' m/s';
    $g.className = 'w ' + windClass(c.wind_gusts_10m);

    const h = d.hourly;
    const $list = document.getElementById('hours');
    let html = '';
    for (let i = 0; i < h.time.length; i++) {
      // valori mancanti (null) trattati come zero, così una lacuna nei dati non blocca la lista
      const p = h.precipitation[i] ?? 0;
      const g = h.wind_gusts_10m[i] ?? 0;
      html += `<li>
        <span class="t">${hhmm(h.time[i])}</span>
        <span class="i">${wmo(h.weather_code[i])[0]}</span>
        <span class="temp">${h.temperature_2m[i] == null ? '–' : Math.round(h.temperature_2m[i]) + '°'}</span>
        <span class="p ${p < 0.05 ? 'zero' : ''}">${p < 0.05 ? '–' : p.toFixed(1)}</span>
        <span class="w ${windClass(g)}">${Math.round(h.wind_speed_10m[i] ?? 0)}/${Math.round(g)}</span>
      </li>`;
    }
    $list.innerHTML = html;
    if ($list.firstElementChild) $list.firstElementChild.classList.add('sel'); // l'ora attuale

    const t = new Date(d._savedAt);
    const age = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
    document.getElementById('foot').innerHTML =
      `<span>${offline ? 'Offline · dati delle ' : 'Aggiornato '}${age}</span><span>Vento/raffiche m/s</span>`;
  }
};
