# Iceland Trip – creation per Rabbit r1

Hello World della creation. Pagina web statica 240×282 px, nessun build step.

## File

- `index.html` – l'app: schermata **Meteo** (posizione attuale, prossime 12 ore) e **Mappa** (nuvole e precipitazioni per le prossime 24 ore)
- `js/` – logica (`meteo.js`, `map.js`, `app.js`, `common.js`), `css/app.css` – stile, `lib/` – Leaflet
- `hello.html` – il primo Hello World
- `install.html` – genera il QR code da scansionare con l'r1

## Comandi sull'r1

| Comando | Meteo | Mappa |
|---|---|---|
| Rotella giù / su | ora successiva / precedente | avanti / indietro di un'ora |
| Tasto laterale | apre la mappa | torna al meteo |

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
