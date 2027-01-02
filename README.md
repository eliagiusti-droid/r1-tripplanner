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
| **Home** | Meteo di oggi (temperatura, max/min, raffiche, alba/tramonto, prossime 12 ore) con sotto una seconda fila: probabilità di aurora ora per ora (luce di giorno, punteggio 0–100 di notte) e in basso le 5 giornate dell'itinerario; in alto a destra il tasto **Strumenti** |
| **Strumenti** | Meteo, Aurora, Strade, Valuta, Traduttore, Benzina, Cena, Posizione |
| **Benzina** | Mappa di tutte le ~240 stazioni d'Islanda con il prezzo (benzina 95 o diesel, colori dal più economico al più caro) e lista dal basso delle più economiche vicine in ordine di distanza, con € al litro, risparmio su 40 l e "Vai" in Google Maps. Dati: [Gasvaktin](https://github.com/gasvaktin/gasvaktin), open source |
| **Cena** | Mappa con tutti i ristoranti (numeri e colori per tipo; tocca una scheda per centrarla) e 16 posti economici di Reykjavík (`js/dinner.js`): tipo di cibo, prezzo a persona in ISK e in € al cambio del giorno, orari, indirizzo con link a Maps; filtri per tipo e ordine per prezzo o distanza |
| **Valuta** | Convertitore €/ISK (anche USD, GBP, CHF) con cambio BCE (Frankfurter, riserva ExchangeRate-API, offline il cambio del documento), importi veloci e divisione in 4 |
| **Traduttore** | Italiano ⇄ islandese/inglese con MyMemory (gratuito) + frasi utili con pronuncia, anche offline |
| **Itinerario** | Le 5 giornate del viaggio (1–5 gennaio 2027), le tappe di ogni giorno e la scheda di ogni tappa con curiosità, cose da sapere e link a Google Maps; ogni giornata e tappa ha un verdetto Consigliata / Con cautela / Sconsigliata |
| **Meteo** | Condizioni attuali, prossime 24 ore e i 5 giorni successivi (striscia da scorrere in orizzontale); raffiche ≥ 13 m/s in terracotta, ≥ 20 m/s evidenziate |
| **Mappa meteo** | Nuvole, pioggia e neve per 24 ore: cursore del tempo, ‹ › e ▶ per l'animazione |
| **Aurora** | Riepilogo → Ora per ora → Mappa → Spot (swipe orizzontale o puntini in alto) |
| **Strade (Islanda)** | Mappa delle condizioni di tutte le strade monitorate; percorso verso una destinazione con lo stato di ogni tratto |
| **Posizione** | GPS del telefono (predefinito) oppure città cercata a mano |

Il tasto ‹ e il tasto "indietro" del telefono tornano alla schermata precedente.

## Posizione

GPS del telefono, aggiornato mentre l'app è aperta: spostamenti piccoli aggiornano il punto sulle mappe,
oltre 3 km (o ogni 20 minuti) si ricaricano meteo e aurora.
Ordine delle fonti: città scelta a mano → GPS → connessione internet (approssimativa) → ultima nota → Reykjavík.

## Itinerario

Programma del viaggio in `js/trip-data.js` (dal documento "Islanda 1–6 gennaio 2027"): per cambiare tappe,
orari o note basta modificare quel file. Per ogni tappa ci sono descrizione, cose da sapere, prezzi e curiosità
(le curiosità sono state aggiunte nell'app: spunti da verificare sul posto).

**Verdetto di ogni tappa** (il peggiore tra strada e meteo):
- **Strade:** il percorso è definito dai **link Google Maps del documento** (`TRIP.gmaps`): l'app legge origine,
  tappe e destinazione di ogni link nell'ordine di Maps, ne traccia la geometria con OSRM (gratuito, senza chiave)
  e confronta ogni tratto con lo stato Vegagerðin **attuale**: per i giorni futuri è un'indicazione. Le tappe che il
  link non tocca (es. Glanni) sono controllate come deviazione dalla tappa precedente.
- **Meteo:** previsione Open-Meteo nel punto della tappa all'ora di arrivo (disponibile circa 2 settimane prima).
- **Sconsigliata:** strada chiusa, oppure raffiche ≥ 20 m/s, neve forte o temporale.
  **Con cautela:** neve/scivolosa/ghiaccio a chiazze, raffiche ≥ 13 m/s, neve o pioggia gelata. Altrimenti **Consigliata**.

Ogni tappa ha *Apri in Google Maps*, *Strade dal punto precedente*, una **galleria di 4 foto** e le schede indicate
dal documento (IslandaFacile, siti ufficiali); ogni giornata apre gli stessi link Google Maps del documento.
Ogni tappa ha anche una sezione **Ingegneria e tecnica** (`TRIP.tech`). Le foto sono miniature di **Wikimedia Commons** con licenza libera, **solo invernali** (dicembre–marzo secondo la data di scatto EXIF o il titolo, prima quelle di gennaio),
mostrate con autore e licenza; non vengono copiate nel sito. Le foto del documento prese da altri siti restano come link.
Quando una strada risulta chiusa, il pulsante *Vedi sulla mappa* la evidenzia nella sezione Strade con il suo stato attuale (anche se nel frattempo è stata riaperta).

## Spot per l'aurora

Pagina **Spot** della sezione Aurora: 10 punti fotografici attorno a Reykjavík (elenco in `js/spots.js`),
su una mappa e in una tabella con coordinate, distanza da Reykjavík e descrizione.
Per ogni spot si scaricano le nuvole previste in quel punto (Open-Meteo, una richiesta per tutti) e si calcola
il punteggio della notte come nel Riepilogo; si mostra l'ora migliore. Colori: **Ottime** (≥ 60, oliva),
**Discrete** (30–59, bianco), **Scarse** (10–29, terracotta), **Quasi nulle** (< 10, ardesia).
Tocca una riga per vederla sulla mappa; *Strada ›* apre il percorso nella sezione Strade;
l'icona della fotocamera apre una ricerca di foto dell'aurora scattate da quel punto (le foto restano dei loro autori, non sono copiate nell'app).

## Strade (Islanda)

- **Dati:** Vegagerðin (amministrazione stradale islandese, dati aperti CC BY 4.0): stato di ~700 tratti
  e loro tracciati. Il personale li aggiorna dalle 7 alle 22 da ottobre ad aprile.
- **Automazione:** `.github/workflows/roads.yml` esegue `tools/roads.py` ogni 15 minuti su GitHub Actions
  (gratuito) e pubblica `roads-status.json` e `roads-geo.json` nel ramo **data** (sovrascritto ogni volta).
  L'app li legge da `raw.githubusercontent.com`. Per un aggiornamento immediato: tab *Actions* → *Dati strade* → *Run workflow*.
- **Stati:** Percorribile · Ghiaccio a chiazze · Neve / scivolosa · Chiusa / impraticabile · Senza informazioni.
- **Percorso:** calcolato da OSRM (OpenStreetMap, servizio dimostrativo gratuito), con fino a 3 alternative.
  Il percorso viene campionato ogni 200 m e associato al tratto Vegagerðin più vicino (entro 120 m):
  se il più breve passa da un tratto chiuso, l'app propone l'alternativa senza chiusure.
- OSRM non conosce le chiusure e le strade non monitorate (centri abitati, strade locali) non hanno stato:
  **prima di partire controllare sempre umferdin.is o chiamare il 1777.**
- GitHub sospende le automazioni programmate dopo 60 giorni senza modifiche al repository:
  se succede, basta un commit qualsiasi o *Actions → Dati strade → Enable workflow*.

## Punteggio aurora (stima)

Punteggio orario = attività × cielo sereno × buio × luna.
- **Attività**: dal Kp previsto (NOAA) e dalla latitudine geomagnetica; nella prima ora e mezza si usa anche OVATION (NOAA).
- **Cielo sereno**: copertura nuvolosa Open-Meteo.
- **Buio**: sole sotto −12° = buio pieno, tra −6° e −12° crepuscolo.
- **Luna**: la luna alta e piena riduce il punteggio fino al 40%.
Se della notte in corso restano meno di 3 ore buie (es. al mattino), si mostra la notte successiva.
Nella pagina *Ora per ora* la striscia **Prossime 5 notti** (da scorrere in orizzontale) mostra punteggio, ore migliori,
nuvole e Kp di ogni notte. Il Kp previsto della NOAA copre 3 giorni: per le notti successive si usa il Kp massimo
della previsione NOAA a 27 giorni (`27-day-outlook.txt`), meno precisa, e la scheda lo indica.

## Fonti dati (gratuite)

Open-Meteo (meteo, nuvole, ricerca città) · NOAA SWPC (Kp, OVATION) · Vegagerðin (strade) · OSRM (percorsi) · OpenStreetMap (sfondo mappe) · BigDataCloud (nome della località) · Frankfurter/BCE e ExchangeRate-API (cambi) · MyMemory (traduzioni) · Gasvaktin (prezzi carburante) · Wikimedia Commons (foto).

## File

- `index.html` – l'app · `css/app.css` – stile (palette #183059 #abb557 #d7816a #694a38 #7c9299)
- `js/common.js` – funzioni condivise e posizione · `js/meteo.js` – meteo · `js/aurora.js` – aurora
- `js/astro.js` – sole, luna, latitudine geomagnetica (calcolo locale) · `js/map.js` – mappe ora per ora
- `js/trip-data.js` – programma del viaggio · `js/trip.js` – sezione Itinerario
- `js/roads.js` – strade e percorsi · `tools/roads.py` + `.github/workflows/roads.yml` – dati strade ogni 15 minuti
- `js/app.js` – navigazione, GPS, installazione
- `manifest.webmanifest`, `sw.js`, `icons/` – installazione come app e funzionamento offline
- `lib/` – Leaflet

## Aggiornamenti

Prima di ogni commit che modifica l'app lancia `tools/bump-version.sh`: i telefoni scaricano la nuova versione
alla successiva apertura (GitHub Pages impiega 1–2 minuti a pubblicare).

## Provare dal computer

Apri l'indirizzo e usa la modalità telefono degli strumenti per sviluppatori.
Per provare una località senza GPS: `index.html?lat=63.42&lon=-19.0`.
