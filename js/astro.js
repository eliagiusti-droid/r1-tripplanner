// Calcoli astronomici senza internet: altezza di sole e luna, luna illuminata, latitudine geomagnetica.
// Formule semplificate (precisione di qualche decimo di grado), sufficienti per decidere se è buio.
const Astro = (() => {
  const rad = Math.PI / 180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = rad * 23.4397;
  const toDays = (d) => d.valueOf() / dayMs - 0.5 + J1970 - J2000;
  const ra = (l, b) => Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = (l, b) => Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const alt = (H, phi, d) => Math.asin(Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(H));
  const sidereal = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;

  function sunCoords(d) {
    const M = rad * (357.5291 + 0.98560028 * d);
    const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
    const L = M + C + rad * 102.9372 + Math.PI;
    return { dec: dec(L, 0), ra: ra(L, 0) };
  }
  function moonCoords(d) {
    const L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.229350 * d);
    const l = L + rad * 6.289 * Math.sin(M), b = rad * 5.128 * Math.sin(F);
    return { ra: ra(l, b), dec: dec(l, b), dist: 385001 - 20905 * Math.cos(M) };
  }
  // Altezza del sole in gradi (negativa = sotto l'orizzonte; sotto -12° è buio per l'aurora)
  function sunAlt(date, lat, lon) {
    const d = toDays(date), c = sunCoords(d);
    return alt(sidereal(d, rad * -lon) - c.ra, rad * lat, c.dec) / rad;
  }
  function moonAlt(date, lat, lon) {
    const d = toDays(date), c = moonCoords(d);
    return alt(sidereal(d, rad * -lon) - c.ra, rad * lat, c.dec) / rad;
  }
  // Frazione illuminata della luna (0 = nuova, 1 = piena)
  function moonIllum(date) {
    const d = toDays(date), s = sunCoords(d), m = moonCoords(d), sd = 149598000;
    const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
    const inc = Math.atan2(sd * Math.sin(phi), m.dist - sd * Math.cos(phi));
    return (1 + Math.cos(inc)) / 2;
  }
  // Latitudine geomagnetica (modello a dipolo, polo nord geomagnetico ≈ 80,8° N 72,7° O)
  function magLat(lat, lon) {
    const pl = 80.8 * rad, pL = -72.7 * rad, a = lat * rad, o = lon * rad;
    return Math.asin(Math.sin(a) * Math.sin(pl) + Math.cos(a) * Math.cos(pl) * Math.cos(o - pL)) / rad;
  }
  return { sunAlt, moonAlt, moonIllum, magLat };
})();
