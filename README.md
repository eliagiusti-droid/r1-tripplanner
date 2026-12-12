# Trip – meteo, aurora e strade

Web app per telefono (Android e iPhone) per il viaggio in Islanda, utilizzabile in tutto il mondo.
Pagine statiche su GitHub Pages, nessun server, nessuna chiave API, costo zero.

**Indirizzo:** https://eliagiusti-droid.github.io/r1-tripplanner/

## Installare sul telefono

- **Android (Chrome):** apri l'indirizzo, tocca **Installa** nel riquadro in basso nella home dell'app
  (oppure menu ⋮ → *Installa app* / *Aggiungi a schermata Home*).
- **iPhone (Safari):** apri l'indirizzo, tocca **Condividi** → **Aggiungi alla schermata Home**.

Al primo avvio il telefono chiede il permesso per la posizione: serve per meteo, aurora e (in futuro) strade.
L'app si apre anche senza rete, con gli ultimi dati salvati.

## Funzioni

| Sezione | Cosa fa |
|---|---|
| **Home** | Riquadri Meteo, Aurora, Strade (in arrivo), Posizione |
| **Meteo** | Condizioni attuali e prossime 24 ore; raffiche ≥ 13 m/s in terracotta, ≥ 20 m/s evidenziate |
| **Mappa meteo** | Nuvole, pioggia e neve per 24 ore: cursore del tempo, ‹ › e ▶ per l'animazione |
| **Aurora** | Riepilogo → Ora per ora → Mappa (swipe orizzontale o puntini in alto) |
| **Posizione** | GPS del telefono (predefinito) oppure città cercata a mano |

Il tasto ‹ e il tasto "indietro" del telefono tornano alla schermata precedente.

## Posizione

GPS del telefono, aggiornato mentre l'app è aperta: spostamenti piccoli aggiornano il punto sulle mappe,
oltre 3 km (o ogni 20 minuti) si ricaricano meteo e aurora.
Ordine delle fonti: città scelta a mano → GPS → connessione internet (approssimativa) → ultima nota → Reykjavík.

## Punteggio aurora (stima)

Punteggio orario = attività × cielo sereno × buio × luna.
- **Attività**: dal Kp previsto (NOAA) e dalla latitudine geomagnetica; nella prima ora e mezza si usa anche OVATION (NOAA).
- **Cielo sereno**: copertura nuvolosa Open-Meteo.
- **Buio**: sole sotto −12° = buio pieno, tra −6° e −12° crepuscolo.
- **Luna**: la luna alta e piena riduce il punteggio fino al 40%.
Se della notte in corso restano meno di 3 ore buie (es. al mattino), si mostra la notte successiva.

## Fonti dati (gratuite)

Open-Meteo (meteo, nuvole, ricerca città) · NOAA SWPC (Kp, OVATION) · OpenStreetMap (sfondo mappe) · BigDataCloud (nome della località).

## File

- `index.html` – l'app · `css/app.css` – stile (palette #183059 #abb557 #d7816a #694a38 #7c9299)
- `js/common.js` – funzioni condivise e posizione · `js/meteo.js` – meteo · `js/aurora.js` – aurora
- `js/astro.js` – sole, luna, latitudine geomagnetica (calcolo locale) · `js/map.js` – mappe ora per ora
- `js/app.js` – navigazione, GPS, installazione
- `manifest.webmanifest`, `sw.js`, `icons/` – installazione come app e funzionamento offline
- `lib/` – Leaflet

## Aggiornamenti

Prima di ogni commit che modifica l'app lancia `tools/bump-version.sh`: i telefoni scaricano la nuova versione
alla successiva apertura (GitHub Pages impiega 1–2 minuti a pubblicare).

## Provare dal computer

Apri l'indirizzo e usa la modalità telefono degli strumenti per sviluppatori.
Per provare una località senza GPS: `index.html?lat=63.42&lon=-19.0`.
