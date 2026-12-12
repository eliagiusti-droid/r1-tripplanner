#!/usr/bin/env python3
"""Scarica le condizioni delle strade islandesi da Vegagerðin e prepara due file leggeri per l'app.

Uso:  python3 tools/roads.py <cartella_di_uscita>

  roads-status.json  stato di ogni tratto (aggiornato a ogni esecuzione, ~15 min)
  roads-geo.json     tracciati semplificati dei tratti (riscaricati solo se più vecchi di 7 giorni)

Fonti (dati aperti Vegagerðin, CC BY 4.0):
  https://gagnaveita.vegagerdin.is/api/faerd2017_1                       condizioni per tratto
  https://gagnaveita.vegagerdin.is/geoserver/gis/ows ... faerdferlar2017_1  tracciati (WFS)
Solo libreria standard di Python, nessuna dipendenza.
"""
import json, math, os, sys, time, urllib.request
from datetime import datetime, timezone

STATUS_URL = 'https://gagnaveita.vegagerdin.is/api/faerd2017_1'
GEO_URL = ('https://gagnaveita.vegagerdin.is/geoserver/gis/ows?service=WFS&version=1.0.0&request=GetFeature'
           '&typeName=gis:faerdferlar2017_1&srsName=EPSG:4326&outputFormat=application/json')
GEO_MAX_AGE = 7 * 24 * 3600
TOL_M = 60          # tolleranza della semplificazione dei tracciati (metri)
KX = 111320 * math.cos(math.radians(65))  # metri per grado di longitudine in Islanda
KY = 110540                                # metri per grado di latitudine


def get_json(url, tries=3):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'trip-webapp/1.0 (github.com; dati aperti Vegagerdin)',
                                                       'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:  # rete instabile: riprova
            last = e
            time.sleep(5 * (i + 1))
    raise last


def level(code, en, extra):
    """Classe semplice usata dall'app: ok, care (attenzione), warn (difficile), closed, unknown."""
    c, e = (code or '').upper(), (en or '').lower()
    if extra == 'ALLUR_AKSTUR_BANN' or c in ('LOKAD', 'OFAERT', 'OFAERT_ANNAD') or 'closed' in e or 'impassable' in e:
        return 'closed'
    if c == 'GREIDFAERT' or e.startswith('easily') or e == 'passable':
        return 'ok'
    if c in ('EKKI_I_THJONUSTU', 'OTHEKKT') or 'not known' in e or 'not in service' in e or 'unknown' in e:
        return 'unknown'
    if c == 'HALKUBLETTIR' or 'spots' in e or 'patches' in e:
        return 'care'
    return 'warn'  # scivolosa, neve, fanghiglia, guida difficile…


def build_status(out):
    rows = get_json(STATUS_URL)
    seg = {}
    for r in rows:
        try:
            sid = str(int(float(r.get('IdButur'))))
        except (TypeError, ValueError):
            continue
        seg[sid] = [
            level(r.get('AstandYfirbord'), r.get('AstandLysingEn'), r.get('AstandVidbotaruppl')),
            r.get('AstandYfirbord') or '',
            r.get('AstandLysingEn') or r.get('AstandLysing') or '',
            r.get('FulltNafnButs') or r.get('StuttNafnButs') or '',
            r.get('DagsSkrad') or r.get('DagsButurBreyttist') or '',
            r.get('AsthungiLysingEn') or '',
        ]
    data = {'v': 1, 'updated': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'source': 'Vegagerðin',
            'fields': ['level', 'code', 'desc_en', 'name', 'recorded', 'weight_limit'], 'seg': seg}
    with open(os.path.join(out, 'roads-status.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(f'stato: {len(seg)} tratti')


def rdp(pts, tol):
    """Douglas–Peucker su punti già in metri."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]; bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        L2 = dx * dx + dy * dy
        best, bi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            if L2 == 0:
                d = math.hypot(px - ax, py - ay)
            else:
                t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L2))
                d = math.hypot(px - (ax + t * dx), py - (ay + t * dy))
            if d > best:
                best, bi = d, i
        if best > tol:
            keep[bi] = True
            stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]


def build_geo(out):
    path = os.path.join(out, 'roads-geo.json')
    if os.path.exists(path):
        try:
            with open(path, encoding='utf-8') as f:
                old = json.load(f)
            age = time.time() - datetime.strptime(old['updated'], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc).timestamp()
            if age < GEO_MAX_AGE and old.get('f'):
                print(f'tracciati: uso la copia di {int(age / 3600)} h fa ({len(old["f"])} tratti)')
                return
        except Exception:
            pass
    fc = get_json(GEO_URL)
    by_id = {}
    for ft in fc.get('features', []):
        p, g = ft.get('properties') or {}, ft.get('geometry') or {}
        sid = p.get('IDBUTUR')
        if sid is None or not g:
            continue
        sid = str(int(float(sid)))
        lines = [g['coordinates']] if g.get('type') == 'LineString' else g.get('coordinates', []) if g.get('type') == 'MultiLineString' else []
        e = by_id.setdefault(sid, {'road': str(p.get('VEGNR') or '').lstrip('0'), 'name': p.get('STUTTNAFNLEIDAR') or p.get('STADARLYSING') or '', 'lines': []})
        for ln in lines:
            m = [(x * KX, y * KY) for x, y, *rest in ln]
            s = rdp(m, TOL_M)
            if len(s) >= 2:
                e['lines'].append([[round(x / KX, 4), round(y / KY, 4)] for x, y in s])
    feats = [[sid, e['road'], e['name'], e['lines']] for sid, e in by_id.items() if e['lines']]
    data = {'v': 1, 'updated': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'source': 'Vegagerðin',
            'fields': ['id', 'road', 'name', 'lines'], 'f': feats}
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    npts = sum(len(l) for x in feats for l in x[3])
    print(f'tracciati: {len(feats)} tratti, {npts} punti, {os.path.getsize(path) // 1024} KB')


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'out'
    os.makedirs(out, exist_ok=True)
    build_status(out)
    build_geo(out)
