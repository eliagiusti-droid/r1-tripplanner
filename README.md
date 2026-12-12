# Iceland Trip – creation per Rabbit r1

Hello World della creation. Pagina web statica 240×282 px, nessun build step.

## File

- `index.html` – l'app: **Home** con un riquadro per funzione (Meteo, Aurora, Strade in arrivo, Posizione)
- `js/meteo.js` – meteo attuale e prossime 12 ore
- `js/aurora.js` – aurora: dati NOAA (Kp, OVATION), punteggio della notte, pagine A e B
- `js/astro.js` – sole, luna e latitudine geomagnetica calcolati in locale
- `js/map.js` – mappe ora per ora (meteo e aurora)
- `js/app.js` – navigazione e comandi dell'r1 · `js/common.js` – funzioni condivise
- `js/relay.js` – collegamento cifrato telefono → r1 · `gps.html` – pagina da aprire sul telefono
- `css/app.css` – stile (palette #183059 #abb557 #d7816a #694a38 #7c9299) · `lib/` – Leaflet
- `hello.html` – il primo Hello World · `install.html` – genera il QR code

## Comandi sull'r1

| Schermata | Rotella giù / su | Tasto laterale |
|---|---|---|
| Home | riquadro successivo / precedente | apre il riquadro |
| Meteo | ora successiva / precedente | torna alla home |
| Mappa meteo | +1 ora / −1 ora | torna alla home |
| Aurora A (punteggio) | → pagina B | torna alla home |
| Aurora B (ora per ora) | ora successiva; dopo l'ultima → mappa | torna alla home |
| Mappa aurora | +1 ora; su dall'ora attuale → pagina B | torna alla home |

Il pulsante ◀ riporta sempre alla home.

## Posizione: GPS dal telefono

Rabbit non dà accesso al GPS alle creations, quindi la posizione precisa arriva da un telefono:

1. Sull'r1: riquadro **Posizione → Usa il telefono**: compare un QR code.
2. Inquadra il QR con la fotocamera del telefono e tocca **Avvia condivisione** nella pagina che si apre (`gps.html`).
3. Tieni la pagina aperta con lo schermo acceso: il telefono invia la posizione al massimo ogni 2 minuti in movimento
   (se ti sei spostato di oltre 300 m) e ogni 10 minuti da fermo. L'r1 la legge ogni minuto.

La posizione passa da [ntfy.sh](https://ntfy.sh) (servizio gratuito, senza account) **cifrata con AES-GCM**:
la chiave è solo nel QR code, dopo il `#`, e non viene mai inviata ai server.
Ordine delle fonti: telefono (se la posizione ha meno di 2 ore) → città scelta a mano → altre fonti.
Una città scelta a mano resta valida finché il telefono non invia una posizione nuova.

## Punteggio aurora (stima)

Punteggio orario = attività × cielo sereno × buio × luna.
- **Attività**: dal Kp previsto (NOAA) e dalla latitudine geomagnetica; nella prima ora e mezza si usa anche OVATION (NOAA).
- **Cielo sereno**: copertura nuvolosa Open-Meteo.
- **Buio**: sole sotto −12° = buio pieno, tra −6° e −12° crepuscolo.
- **Luna**: la luna alta e piena riduce il punteggio fino al 40%.

Dati: Open-Meteo (gratuito, senza chiave). Funziona in tutto il mondo. Ordine delle fonti di posizione: città scelta a mano (📌) → GPS (📍) → assistente dell'r1 (🐰) → connessione internet (📶 ≈, approssimativa) → ultima nota (🕘) → Reykjavík.
Tocca il nome della località per cercare una città a mano e vedere la diagnostica del GPS.
La mappa ricarica nuvole e precipitazioni per l'area visibile ogni volta che la sposti o la allarghi.
Per provare una località: `index.html?lat=63.42&lon=-19.0`.

## Pubblicare gratis con GitHub Pages

1. Crea un repository pubblico su GitHub, ad esempio `iceland-r1`.
2. Carica `index.html`, `install.html` e questo README (Add file → Upload files).
3. Settings → Pages → Source: *Deploy from a branch*, branch `main`, cartella `/ (root)` → Save.
4. Dopo 1–2 minuti il sito è su `https://<tuo-utente>.github.io/iceland-r1/`.

## Installare sull'r1

1. Dal computer apri `https://<tuo-utente>.github.io/iceland-r1/install.html`.
2. Sull'r1 apri la fotocamera e inquadra il QR code.
3. La creation compare tra le creations dell'r1.

## Provare senza r1

Apri `index.html` nel browser: freccia su/giù = rotella, spazio = tasto laterale.
Con gli strumenti sviluppatore imposta la finestra a 240×282 per vedere le dimensioni reali.

## Aggiornamenti

L'app controlla `version.json` all'avvio, quando torna in primo piano e ogni 30 minuti: se la versione è cambiata si ricarica da sola.
Prima di ogni commit che modifica l'app lancia `tools/bump-version.sh` per incrementare la versione.
GitHub Pages impiega 1–2 minuti a pubblicare le modifiche.
