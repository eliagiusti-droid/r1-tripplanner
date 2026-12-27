// Programma del viaggio "Islanda 1–6 gennaio 2027" (dal documento del gruppo).
// Per modificare il viaggio basta cambiare questo file: giornate, tappe, orari, note.
// Ogni tappa: nome, coordinate, ora di arrivo (per il meteo), tragitto, prezzo, descrizione,
// cose da sapere (dal documento) e curiosità (aggiunte nell'app, da verificare sul posto).
const TRIP = {
  title: 'Islanda · 1–6 gennaio 2027',
  base: { name: 'Blue Mountain Apartments', address: 'Urðarhvarf 2, 203 Kópavogur', lat: 64.0945, lon: -21.8190 },
  airport: { name: 'Aeroporto di Keflavík', lat: 63.9850, lon: -22.6056 },
  info: [
    'Arrivo 1 gennaio 09:50 a Keflavík · partenza 6 gennaio circa 11:00 (documento originale 11:50: verificare prenotazione).',
    'Siete in 4 sulla stessa auto: ingressi a persona ×4, parcheggi e carburante a auto da dividere in 4.',
    'Cambio: 1 € = 136,40 ISK. Prezzi dicembre 2026, ricontrollare prima di partire. 💰 = opzione più economica.'
  ],
  rules: [
    '⏰ Guidare al buio prima delle 10:00, arrivare alla prima tappa con la prima luce, foto tra 10:00 e 16:00. Dopo le 17:00: rientro, cena, terme o aurora.',
    'La sera prima e prima di partire: vedur.is (meteo/aurora) · umferdin.is (strade) · safetravel.is (allerte). Strade 1777, emergenze 112.',
    'Tempesta o strade chiuse: si taglia o si scambia giornata, non si corre. Costa sud e Snæfellsnes nei giorni col meteo migliore.',
    'Parcheggi quasi ovunque a pagamento (Parka/QR/telecamera): niente sbarra non vuol dire gratis. Pagare subito: oltre 24 h di ritardo ≈ +1.960 ISK ≈ 14,37 €.',
    'Ramponcini/microspikes a cascate e crateri, frontale dopo le 16:30. Mai fermarsi in carreggiata per foto o aurora.',
    '⛽ Benzina più vicina: Orkan Suðurfell 4, 2,4 km, self-service 24/7, 235 ISK/L ≈ 1,72 €/L. Carta con PIN, addebito sempre in ISK.',
    '🥐 Colazione quasi sempre in appartamento (partenze 07:10–08:50). Bónus vicino casa (190 m, circa 09:00–21:00, chiuso 1 gennaio).',
    '🎟️ Da prenotare/verificare: Víðgelmir 4 gen ore 10:00 (9.000 ISK/persona), Krauma 4 gen (8.200 ISK/persona), torre Hallgrímskirkja (chiusa 1 gen).'
  ],
  light: { '2027-01-01': ['10:03', '11:19', '15:43', '16:59'], '2027-01-02': ['10:02', '11:18', '15:45', '17:01'],
    '2027-01-03': ['10:02', '11:17', '15:47', '17:02'], '2027-01-04': ['10:01', '11:16', '15:49', '17:04'],
    '2027-01-05': ['10:00', '11:14', '15:51', '17:06'] },
  days: [
    {
      id: 1, date: '2027-01-01', emoji: '🌋', title: 'Reykjanes + Reykjavík', start: 'airport',
      depart: '11:00 dall\'aeroporto', km: 'circa 130 km con serata Reykjavík', fuel: '9,8 L ≈ 16,80 €/auto · 4,20 € a testa',
      costs: 'Seltún parcheggio 750 ISK ≈ 5,50 €/auto, resto gratis', aurora: 'Heiðmörk/Álftanes se sereno',
      notes: [
        ['Programma', '09:50 atterraggio, bagagli e ritiro auto. 10:30–11:00 video completo dell\'auto (lati, tetto, cerchi, parabrezza, interni, sotto) e foto ai segni; mappe offline già scaricate. Dopo le 11:30 tagliare Gunnuhver; dopo le 12:00 anche il Ponte, dritti verso Seltún/Kópavogur.'],
        ['Rientro e spesa', '15:05–15:40 check-in in appartamento. 15:40–16:20 spesa a Hagkaup Garðabær (Bónus chiuso oggi): solo il necessario per 2 giorni, è più caro 💰. Rifornimento all\'Orkan Suðurfell, pieno per domani.'],
        ['Colazione', 'In volo o in aeroporto: il 1 gennaio bakery e Bónus sono chiusi. 💰 Qualcosa da casa o in aeroporto.'],
        ['Dove mangiare', 'Pranzo: alle 10:30 al Point arrivi Keflavík panino/skyr/caffè da mangiare in auto 💰. Rientrando: piatti pronti a Nettó Hafnarfjörður (11:00–23:59) o Hagkaup Garðabær. Cena: Bæjarins Beztu (aperto 1 gen 09:00–06:00), hot dog 920 ISK ≈ 6,74 € 💰; seduti: Kaffi Loki 10:00–22:00, La Poblana 12:00–21:00.'],
        ['Extra serata', 'Sky Lagoon Kópavogur 1 gen 09:00–22:00, 16.990 ISK ≈ 124,56 €/persona, prenotare. 💰 Kópavogslaug 1.330 ISK ≈ 9,75 €/persona (orari 1 gen da verificare). Blue Lagoon solo con incastro comodo, prenotazione indispensabile.'],
        ['Aperto / chiuso il 1 gennaio', 'Aperti: Nettó 11:00–23:59, Hagkaup dalle 12:00, Bæjarins Beztu, Harpa 10:00–20:00, Sky Lagoon, Blue Lagoon, Perlan 10:00–18:00, pompe self-service. Chiusi: Bónus, Krónan (salvo Vík), Costco, Vínbúðin, Grandi Mathöll, torre Hallgrímskirkja, National Museum.'],
        ['Tagli se in ritardo', 'Gunnuhver → Krýsuvíkurkirkja → cat café/Cristo Re → Reykjavík ridotta a Harpa + hot dog.']
      ],
      stops: [
        { id: 'bridge', name: 'Bridge Between Continents', maps: 'Bridge Between Continents, Iceland', lat: 63.8681, lon: -22.6755, time: '11:25', end: '11:45',
          drive: '20 km · 25 min dall\'aeroporto (strade 44 e 425)', price: 'Gratis, ingresso e parcheggio',
          desc: 'Passerella sulla fessura tra la placca eurasiatica e quella nordamericana: si cammina "tra due continenti" in un deserto di lava. Sosta breve e scenografica, perfetta appena atterrati.',
          tips: ['Restare sui percorsi: fratture, bordi instabili e vento.', 'Se si parte dall\'aeroporto dopo le 12:00, si salta.'],
          facts: ['È chiamato anche Leif the Lucky Bridge, in onore di Leifur Eiríksson, il primo europeo arrivato in Nord America.', 'Le due placche si allontanano di circa 2 cm all\'anno: l\'Islanda si sta lentamente allargando.'] },
        { id: 'gunnuhver', name: 'Gunnuhver e Reykjanesviti', maps: 'Gunnuhver, Iceland', lat: 63.8191, lon: -22.6834, time: '11:55', end: '12:15', optional: 'consigliata',
          drive: '8 km · 10 min', price: 'Gratis',
          desc: 'Campo geotermale con fumarole, pozze di fango bollente e il faro più antico d\'Islanda sullo sfondo. Colori e vapori fortissimi: si gira solo sui punti segnati.',
          tips: ['Gas e crosta sottile: non uscire dai percorsi.', 'Con vento forte o in ritardo (dopo le 11:30 alla partenza): saltare.'],
          facts: ['Prende il nome da Gunna, un fantasma che secondo la leggenda fu intrappolato nella sorgente bollente da un prete.', 'Il primo faro d\'Islanda (1878) sorgeva qui; il faro attuale di Reykjanesviti è del 1908.'] },
        { id: 'krysuvikurkirkja', name: 'Krýsuvíkurkirkja', maps: 'Krýsuvíkurkirkja, Iceland', lat: 63.8787, lon: -22.0838, time: '13:15', end: '13:30',
          drive: '55 km · 60 min sulla costa sud (425/427) solo se aperte; se chiuse: 41 + 42 via Kleifarvatn e si salta la chiesetta', price: 'Gratis',
          desc: 'Chiesetta nera isolata in mezzo al campo lavico, ricostruita dopo l\'incendio del 2010. Solo esterno, foto iconica in pochi minuti.',
          tips: ['Zona del vulcano di Grindavík: controllare umferdin.is e safetravel.is, seguire i cartelli e non il navigatore.'],
          facts: ['La chiesa originale era del 1857 ed è stata distrutta da un incendio doloso nel 2010.', 'La copia fedele è stata costruita dagli studenti di una scuola tecnica e rimessa al suo posto nel 2020.'] },
        { id: 'seltun', name: 'Seltún (Krýsuvík)', maps: 'Seltún geothermal area, Iceland', lat: 63.8963, lon: -22.0525, time: '13:40', end: '14:20',
          drive: '3 km · 10 min', price: 'Ingresso gratis · parcheggio 750 ISK ≈ 5,50 €/auto',
          desc: 'Passerelle tra fumarole, pozze di fango e argille gialle e rosse: sembra un altro pianeta. Anello di circa 1,8 km, il piatto forte del giorno.',
          tips: ['Passerelle ghiacciate: ramponcini.', 'Il parcheggio si paga subito (Parka/QR).'],
          facts: ['Krýsuvík è un\'area geotermale ad alta temperatura sulla dorsale medio-atlantica.', 'Nel XVIII e XIX secolo qui si estraeva zolfo, usato per la polvere da sparo.'] },
        { id: 'kleifarvatn', name: 'Kleifarvatn', maps: 'Kleifarvatn, Iceland', lat: 63.9257, lon: -21.9716, time: '14:30', end: '14:40',
          drive: '10 km sulla strada 42, poi 35 km · 45 min fino a casa', price: 'Gratis',
          desc: 'Lago scuro tra colline vulcaniche: sosta foto di 10 minuti da una piazzola. Di notte è anche uno spot aurora buio.',
          tips: ['Fermarsi solo nelle piazzole, mai in carreggiata.'],
          facts: ['Dopo il terremoto del 2000 il lago ha perso circa un quinto della superficie: l\'acqua è filtrata nelle nuove fratture.', 'Una leggenda locale parla di un mostro simile a un grande verme che vivrebbe nel lago.'] },
        { id: 'harpa', name: 'Harpa', maps: 'Harpa Concert Hall, Reykjavík', lat: 64.1504, lon: -21.9325, time: '17:00', end: '17:40', evening: true,
          drive: '10 km · 15–20 min da casa (partenza 16:30)', price: 'Gratis · il 1 gennaio aperta 10:00–20:00',
          desc: 'Sala concerti in vetro colorato sul porto, foyer libero da girare.',
          tips: ['Parcheggio in centro a pagamento salvo cartelli; il gratuito nel weekend va verificato.'],
          facts: ['Inaugurata nel 2011, è la sede dell\'orchestra sinfonica islandese.', 'La facciata di vetro, con moduli geometrici ispirati alle colonne di basalto, è stata disegnata con l\'artista Olafur Eliasson.'] },
        { id: 'sunvoyager', name: 'Sun Voyager', maps: 'Sun Voyager, Reykjavík', lat: 64.1476, lon: -21.9223, time: '17:40', end: '18:10', evening: true,
          drive: 'A piedi dal porto', price: 'Gratis',
          desc: 'Scultura d\'acciaio a forma di nave vichinga sul lungomare: foto con le luci della città e il monte Esja.',
          tips: ['Lungomare esposto al vento: vestirsi bene.'],
          facts: ['Si chiama Sólfar ed è opera di Jón Gunnar Árnason, inaugurata nel 1990.', 'L\'autore la descriveva come una "nave dei sogni", un\'ode al sole, più che una vera nave vichinga.'] },
        { id: 'hallgrimskirkja', name: 'Skólavörðustígur e Hallgrímskirkja', maps: 'Hallgrímskirkja, Reykjavík', lat: 64.1417, lon: -21.9266, time: '18:10', end: '19:00', evening: true,
          drive: 'A piedi dal centro', price: 'Gratis · torre 1.500 ISK ≈ 11 €/persona (chiusa il 1 gen, ultimo ingresso 16:45)',
          desc: 'La strada arcobaleno porta alla chiesa simbolo di Reykjavík, in cemento con colonne che ricordano il basalto. La sera si vede da fuori; la torre con vista sulla città solo gli altri giorni.',
          tips: ['Cena: Bæjarins Beztu Tryggvagata, 19:00–19:30.', 'Aurora alle 21:00 solo se sereno e non distrutti.'],
          facts: ['È alta 74,5 m: la progettò Guðjón Samúelsson e fu costruita tra il 1945 e il 1986.', 'È dedicata al poeta Hallgrímur Pétursson; la statua di Leifur Eiríksson davanti fu un dono degli Stati Uniti nel 1930.'] }
      ]
    },
    {
      id: 2, date: '2027-01-02', emoji: '⭕', title: 'Circolo d\'Oro', start: 'base',
      depart: '08:50 · Kerið alle 10:00', km: 'circa 247 km', fuel: '18,5 L ≈ 31,92 €/auto · 7,98 € a testa',
      costs: 'Tappe circa 50,50 € in totale, 12,62 € a testa (Kerið 700 ISK/persona, parcheggi a auto)', aurora: 'Heiðmörk/Álftanes o Þingvellir se sereno lì',
      notes: [
        ['Colazione', 'In appartamento 08:00–08:40 (skyr, pane e marmellata o uova, caffè) 💰. Lungo la strada: Almar Hveragerði, Almar/GK Selfoss dalle 08:00.'],
        ['Carburante', 'Pieno a Kópavogur o Selfoss: niente pompe a Þingvellir e Gullfoss.'],
        ['Rientro', '45 km · 50 min sulla strada 36, circa 17:00 in appartamento. Facoltativa Þórufoss (gratis) se resta luce.'],
        ['Dove mangiare', '💰 Pranzo al sacco in auto. Gullfoss Café: zuppa d\'agnello 2.000–2.600 ISK ≈ 14,66–19,06 €. Geysir Glíma: zuppa circa 2.500 ISK. Friðheimar (serra di pomodori, buffet 3.740 ISK ≈ 27,42 €, prenotare) solo tagliando Brúarfoss. Rientro: Tommi\'s Burger Selfoss 2.990 ISK ≈ 21,92 € 💰.'],
        ['Extra a scelta', 'Secret Lagoon Flúðir 4.500 ISK ≈ 32,99 €/persona 💰 · Laugarvatn Fontana 8.900 ISK · Silfra snorkeling 16.990–22.999 ISK (sostituisce gran parte della giornata) · Snowmobile Langjökull da Gullfoss 33.500 ISK/persona in due.'],
        ['Tagli se in ritardo', 'Þórufoss → Silfra viewpoint → Brúarfoss → Þingvellir breve. Domani partenza 07:10.']
      ],
      stops: [
        { id: 'kerid', name: 'Kerið', maps: 'Kerið crater, Iceland', lat: 64.0413, lon: -20.8851, time: '10:00', end: '10:35',
          drive: '65 km · 70 min via Hellisheiði', price: '700 ISK ≈ 5,13 €/persona, parcheggio incluso',
          desc: 'Cratere vulcanico rosso con un lago sul fondo, spesso ghiacciato a gennaio. Giro sul bordo con vista a 360°; discesa al lago solo se il sentiero è sicuro.',
          tips: ['Bordo solo con ramponcini.', '💰 Alternativa gratuita simile: Grábrók il giorno 4.'],
          facts: ['Il cratere si è formato circa 3.000 anni fa ed è profondo circa 55 m.', 'Il rosso delle pareti viene dal ferro ossidato nella roccia vulcanica.'] },
        { id: 'gullfoss', name: 'Gullfoss', maps: 'Gullfoss, Iceland', lat: 64.3271, lon: -20.1199, time: '11:30', end: '12:10',
          drive: '55 km · 55 min', price: 'Ingresso gratis · parcheggio 1.080 ISK ≈ 7,92 €/auto',
          desc: 'La "cascata d\'oro": il fiume Hvítá precipita in due salti in una gola profonda, con spruzzi e ghiaccio ovunque. Punto alto sempre, sentiero basso solo se aperto.',
          tips: ['Piattaforme spesso ghiacciate: ramponcini.', 'Il sentiero basso d\'inverno può essere chiuso: rispettare le catene.'],
          facts: ['I due salti misurano circa 11 e 21 m e la gola è lunga circa 2,5 km.', 'Si racconta che Sigríður Tómasdóttir, figlia del proprietario, si batté contro il progetto di una centrale idroelettrica; dal 1979 la cascata è area protetta.'] },
        { id: 'geysir', name: 'Geysir e Strokkur', maps: 'Strokkur, Iceland', lat: 64.3104, lon: -20.3024, time: '12:25', end: '13:05',
          drive: '10 km · 15 min', price: 'Ingresso gratis · parcheggio 1.169 ISK ≈ 8,57 €/auto',
          desc: 'Area geotermale storica: Strokkur erutta ogni 5–10 minuti fino a circa 20 m, il Geysir originale è quasi dormiente. Pozze bollenti colorate.',
          tips: ['Restare dietro le corde e sopravento: l\'acqua è bollente.'],
          facts: ['Il Geysir ha dato il nome a tutti i geyser del mondo: "geysa" in islandese significa sgorgare.', 'Nei periodi più attivi il Geysir arrivava a 70 m; oggi erutta raramente, spesso dopo i terremoti.'] },
        { id: 'bruarfoss', name: 'Brúarfoss', maps: 'Brúarfoss, Iceland', lat: 64.2645, lon: -20.5154, time: '13:30', end: '13:55',
          drive: '15 km · 25 min', price: 'Ingresso gratis · parcheggio Hlauptunga 839 ISK ≈ 6,15 €/auto',
          desc: 'Cascata turchese su rocce scure, una delle più fotogeniche d\'Islanda. Accesso corto dal parcheggio Hlauptunga, 5 minuti a piedi fino al ponte.',
          tips: ['Il sentiero lungo è chiuso in inverno.', 'Se la stradina d\'accesso è ghiacciata: saltare.'],
          facts: ['Il nome significa "cascata del ponte": un tempo un arco di roccia naturale attraversava il fiume Brúará.', 'Il colore turchese viene dall\'acqua di disgelo che scorre su rocce scure di basalto.'] },
        { id: 'thingvellir', name: 'Þingvellir', maps: 'Þingvellir National Park Hakið, Iceland', lat: 64.2559, lon: -21.1300, time: '14:45', end: '16:00',
          drive: '40 km · 50 min via Laugarvatn', price: 'Ingresso gratis · parcheggio 1.000 ISK ≈ 7,33 €/auto/giorno',
          desc: 'Parco nazionale UNESCO: la faglia di Almannagjá tra le placche, la sede del primo parlamento e la cascata Öxarárfoss. Percorso P1 → Almannagjá → Lögberg → Öxarárfoss, circa 3,2 km.',
          tips: ['Tramonto alle 15:45 nel parco: frontale per il rientro.', 'Silfra viewpoint +30 minuti se in anticipo.'],
          facts: ['Qui nel 930 nacque l\'Alþingi, uno dei parlamenti più antichi del mondo.', 'È patrimonio UNESCO dal 2004 e nella faglia di Almannagjá sono state girate scene di Game of Thrones.'] }
      ]
    },
    {
      id: 3, date: '2027-01-03', emoji: '🌊', title: 'Costa sud fino a Vík', start: 'base',
      depart: '07:10 · Dyrhólaey alle 10:00', km: 'circa 391 km', fuel: '29,3 L ≈ 50,52 €/auto · 12,63 € a testa',
      costs: 'Parcheggi circa 34,22 €/auto, 8,55 € a testa', aurora: 'Solo vicino casa se ci sono energie',
      notes: [
        ['Colazione', 'In appartamento 06:30–07:00 abbondante, panini e termos pronti 💰. Caffè solo se in orario: Almar Hveragerði, GK Selfoss (dom 08:00–14:00).'],
        ['Carburante', 'Serbatoio pieno dalla sera prima. Pompe a Hveragerði, Selfoss, Hella, Hvolsvöllur; pieno a Vík.'],
        ['Allerte', 'Allerte vento a Reynisfjara o strada 1 chiusa: scambiare giornata.'],
        ['Rientro', '125 km · 1 h 45, circa 17:35 in appartamento. Sera letto presto: domani partenza 07:45.'],
        ['Dove mangiare', '💰 Panini o Krónan Vík. Skool Beans Vík dom 09:00–17:00, caffè 650–900 ISK. Ströndin 12:00–21:00, zuppa di lenticchie 2.790 ISK ≈ 20,45 €. Black Crust pizza da 3.390 ISK da dividere. Rientro: Almar fino 18:00, Greenhouse food hall 11:30–21:00.'],
        ['Extra a scelta (sostituiscono)', 'Ice cave Katla da Vík 29.900 ISK ≈ 219,21 €/persona, 2,5–3 h · Glacier hike Sólheimajökull 12.990–17.499 ISK, 3,5–4 h.'],
        ['Tagli se in ritardo', 'Kvernufoss → Dyrhólaey alto → pranzo lungo a Vík → gola di Gljúfrabúi → scala di Skógafoss.']
      ],
      stops: [
        { id: 'dyrholaey', name: 'Dyrhólaey', maps: 'Dyrhólaey, Iceland', lat: 63.4022, lon: -19.1306, time: '10:00', end: '10:40',
          drive: '180 km · 2 h 50 sulla strada 1, sosta tecnica 10 min', price: 'Ingresso gratis · parcheggio 839 ISK ≈ 6,15 €/auto',
          desc: 'Promontorio con un arco di lava e vista sulle spiagge nere, Reynisfjara e il ghiacciaio Mýrdalsjökull. Livello basso (Lágey) sicuro; alto (Háey, faro) solo se la strada è aperta e il vento gestibile (+30 min).',
          tips: ['La spiaggia sotto il promontorio è chiusa per le onde.', 'La strada per la parte alta è ripida e spesso chiusa d\'inverno.'],
          facts: ['Il nome significa più o meno "isola della collina con la porta", per il grande arco di roccia.', 'Il faro in cima è del 1927; il promontorio un tempo era un\'isola vulcanica.'] },
        { id: 'reynisfjara', name: 'Reynisfjara', maps: 'Reynisfjara, Iceland', lat: 63.4044, lon: -19.0447, time: '11:00', end: '11:40',
          drive: '20 km · 20 min', price: 'Ingresso gratis · parcheggio 1.089 ISK ≈ 7,98 €/auto',
          desc: 'La spiaggia nera più famosa: colonne di basalto, la grotta Hálsanefshellir e i faraglioni Reynisdrangar. Bellissima ma con onde improvvise letali: massima attenzione.',
          tips: ['⚠️ Semaforo all\'ingresso: giallo cautela, arancione almeno 25 m dal mare, rosso spiaggia chiusa.', 'Mai dare le spalle all\'oceano, mai sulla sabbia bagnata per le foto.', 'A gennaio non ci sono le pulcinelle di mare.'],
          facts: ['Secondo la leggenda i faraglioni Reynisdrangar sono troll pietrificati dalla luce del sole mentre trascinavano una nave a riva.', 'Le "onde sneaker" arrivano molto più in alto delle altre senza preavviso: sono la causa degli incidenti più gravi.'] },
        { id: 'vik', name: 'Vík í Mýrdal', maps: 'Vík í Mýrdal, Iceland', lat: 63.4186, lon: -19.0060, time: '11:55', end: '12:35',
          drive: '12 km · 15 min', price: 'Gratis, chiesa (esterno) e parcheggio',
          desc: 'Paesino sotto le scogliere con la chiesetta sulla collina e vista sui Reynisdrangar. Sosta per spesa, bagni e carburante.',
          tips: ['Fare il pieno qui.', 'Krónan Vík è uno dei pochi supermercati sulla costa sud.'],
          facts: ['È il villaggio più a sud dell\'Islanda continentale.', 'La chiesa sulla collina è del 1934: in caso di eruzione del vulcano Katla è considerata il punto più sicuro dalle alluvioni glaciali.'] },
        { id: 'skogafoss', name: 'Skógafoss', maps: 'Skógafoss, Iceland', lat: 63.5321, lon: -19.5114, time: '13:10', end: '13:45',
          drive: '35 km · 35 min', price: 'Ingresso gratis · parcheggio 1.089 ISK ≈ 7,98 €/auto',
          desc: 'Cascata larga 25 m e alta 60 m: si arriva quasi sotto il getto. Scala laterale di circa 500 gradini solo se non ghiacciati, con vista dall\'alto sul fiume.',
          tips: ['Vicino al getto spruzzi e ghiaccio: ramponcini.'],
          facts: ['La leggenda dice che il vichingo Þrasi nascose un forziere d\'oro dietro la cascata.', 'Un anello del forziere, secondo la tradizione, sarebbe conservato nel museo di Skógar.'] },
        { id: 'kvernufoss', name: 'Kvernufoss', maps: 'Kvernufoss, Iceland', lat: 63.5279, lon: -19.4810, time: '13:50', end: '14:35',
          drive: '2 km · 5 min', price: 'Cascata gratis · parcheggio 750 ISK ≈ 5,50 €/auto · Skógar Museum 3.000 ISK/persona (extra)',
          desc: 'Cascata nascosta in un canyon dietro il museo di Skógar, molto meno affollata di Skógafoss. Sentiero di 1,4 km andata e ritorno.',
          tips: ['In inverno non passare dietro la cascata.', 'Con oltre 20 minuti di ritardo è la prima da tagliare.'],
          facts: ['È alta circa 30 m e si può raggiungere seguendo il torrente nella gola.', 'Il museo di Skógar ha case di torba tradizionali e racconta la vita rurale islandese.'] },
        { id: 'seljalandsfoss', name: 'Seljalandsfoss e Gljúfrabúi', maps: 'Seljalandsfoss, Iceland', lat: 63.6156, lon: -19.9886, time: '15:00', end: '15:50',
          drive: '30 km · 25 min', price: 'Ingresso gratis · parcheggio 900 ISK ≈ 6,60 €/auto, unico per entrambe',
          desc: 'Seljalandsfoss cade da una scogliera; d\'estate ci si passa dietro, a gennaio il giro dietro è chiuso per il ghiaccio: vista frontale al tramonto. Gljúfrabúi è nascosta in una gola a 600 m, solo se pietre e guado sono sicuri.',
          tips: ['Tramonto alle 15:47 qui.', 'Gola di Gljúfrabúi: piedi bagnati e sassi scivolosi.'],
          facts: ['È alta circa 60 m e il fiume Seljalandsá nasce dal ghiacciaio sopra il vulcano Eyjafjallajökull, quello dell\'eruzione del 2010.', 'Gljúfrabúi significa "abitante della gola".'] }
      ]
    },
    {
      id: 4, date: '2027-01-04', emoji: '🥈', title: 'Circolo d\'Argento, grotta e Krauma', start: 'base',
      depart: '07:45 · Víðgelmir alle 09:45 per il tour delle 10:00', km: 'circa 296 km con Glanni', fuel: '22,2 L ≈ 38,24 €/auto · 9,56 € a testa',
      costs: 'Tappe circa 507–515 € in 4 (Víðgelmir 9.000 e Krauma 8.200 ISK/persona), 127–129 € a testa', aurora: 'Heiðmörk/Álftanes alle 21:00 se sereno',
      notes: [
        ['Colazione', 'In appartamento 07:00–07:35 💰, più economica e sicura. Bakery solo asporto rapido: rischia di far perdere il tour della grotta.'],
        ['Perché la grotta prima', 'La grotta è sotterranea e non ha bisogno di luce: prima lei, poi le cascate con la luce e Krauma nel pomeriggio.'],
        ['Carburante', 'Pieno prima di partire o a Borgarnes; fuori dalla capitale rifornire a metà serbatoio.'],
        ['Rientro', '25 km · 25 min a Borgarnes, poi 75 km · 60 min a Kópavogur. 17:00–17:30 Borgarnes, circa 18:30 in appartamento.'],
        ['Dove mangiare', '💰 Pranzo al sacco o soup buffet a Krauma (lun–gio circa 12:00–16:00). Húsafell: bistrot chiuso, minimarket circa 09:30–17:00. Borgarnes: N1/Hyrnan zuppa 1.690 ISK ≈ 12,39 € 💰, Þúfan pizza, BARAbistró. Bónus/Nettó circa fino alle 20:00.'],
        ['Extra', 'Snowmobile Langjökull da Húsafell circa 33.490 ISK/persona, circa 2 h, solo come attività principale.'],
        ['Tagli se in ritardo', 'Glanni → anello di Grábrók → Borgarnes lunga → Krauma 1 ora.']
      ],
      stops: [
        { id: 'vidgelmir', name: 'The Cave Víðgelmir', maps: 'The Cave Víðgelmir, Iceland', lat: 64.7449, lon: -20.8203, time: '09:45', end: '11:30',
          drive: '140 km · 2 h via Borgarnes/Húsafell', price: '9.000 ISK ≈ 65,98 €/persona adulta (4.500 ISK 7–15 anni) · prenotare',
          desc: 'Una delle grotte laviche più grandi d\'Islanda: tour guidato con casco e torcia tra tunnel, formazioni di lava e ghiaccio sotterraneo. L\'esperienza principale della giornata.',
          tips: ['Check-in 09:45, tour 10:00–11:30.', 'Slot invernali pubblicati 10:00, 11:30, 13:00, 15:00: confermare il 4 gennaio. Se manca il 10:00: Hraunfossar alla prima luce, grotta 11:30, Krauma accorciata.', '💰 Alternativa: Vatnshellir il giorno 5 (una grotta basta).'],
          facts: ['È lunga circa 1,6 km e si è formata circa 1.100 anni fa nella colata di lava Hallmundarhraun.', 'Nella grotta sono stati trovati oggetti dell\'epoca vichinga, segno che era frequentata già allora.'] },
        { id: 'hraunfossar', name: 'Hraunfossar e Barnafoss', maps: 'Hraunfossar, Iceland', lat: 64.7027, lon: -20.9776, time: '12:00', end: '12:45',
          drive: '35 km · 30 min', price: 'Gratis, ingresso e parcheggio',
          desc: 'Una serie di cascatelle esce direttamente dal campo lavico nel fiume Hvítá; Barnafoss, a 5 minuti, è una gola turbolenta con un ponte naturale.',
          tips: ['Sentieri ghiacciati dagli spruzzi: ramponcini obbligatori.'],
          facts: ['L\'acqua scorre sotto la lava di Hallmundarhraun e riemerge lungo un fronte di quasi un chilometro.', 'Barnafoss ("cascata dei bambini") deve il nome alla leggenda di due bambini caduti da un arco di roccia: la madre lo fece abbattere.'] },
        { id: 'deildartunguhver', name: 'Deildartunguhver', maps: 'Deildartunguhver, Iceland', lat: 64.6634, lon: -21.4114, time: '13:15', end: '13:30',
          drive: '35 km · 30 min', price: 'Gratis, belvedere e parcheggio',
          desc: 'La sorgente calda più potente d\'Europa: vapore enorme e acqua quasi bollente vista dalle passerelle. Sosta breve.',
          tips: ['Non toccare l\'acqua, niente bagno qui.'],
          facts: ['Sgorgano circa 180 litri al secondo a quasi 100 °C.', 'L\'acqua viene portata con lunghe tubature fino a Borgarnes e Akranes per riscaldare le case.'] },
        { id: 'krauma', name: 'Krauma', maps: 'Krauma, Iceland', lat: 64.6644, lon: -21.4104, time: '13:30', end: '15:30',
          drive: '2 km · 5 min', price: '8.200 ISK ≈ 60,12 €/persona · asciugamano extra circa 1.400 ISK',
          desc: 'Terme moderne alimentate da Deildartunguhver: vasche calde, sauna e relax con vista sul fiume. Pranzo qui o al sacco prima.',
          tips: ['Aperta 12:00–20:00. Uscire alle 15:30 per il tramonto a Grábrók.', '💰 Bagno caldo più economico: piscina di Kópavogur 1.330 ISK la sera.'],
          facts: ['È stata aperta nel 2017.', 'L\'acqua bollente della sorgente viene mescolata con acqua fredda che scende dal ghiacciaio Ok.'] },
        { id: 'glanni', name: 'Glanni', maps: 'Glanni waterfall, Iceland', lat: 64.7375, lon: -21.5527, time: '15:50', end: '16:05', optional: 'solo se in anticipo',
          drive: '20 km · 20 min', price: 'Ingresso gratis · parcheggio 1.000 ISK ≈ 7,33 €/auto',
          desc: 'Cascata nel bosco con una piattaforma a 2–3 minuti dal parcheggio: sosta lampo.',
          tips: ['Solo uscendo da Krauma entro 15:00–15:10: è la prima da tagliare.', 'Sentiero e piattaforma ghiacciano.'],
          facts: ['Si trova sul fiume Norðurá, uno dei fiumi da salmone più noti d\'Islanda.'] },
        { id: 'grabrok', name: 'Grábrók', maps: 'Grábrók, Iceland', lat: 64.7716, lon: -21.5440, time: '16:00', end: '16:35',
          drive: '30 km · 30 min da Krauma se Glanni è saltata', price: 'Gratis, ingresso e parcheggio',
          desc: 'Cratere vulcanico con scale e passerelle fino al bordo, vista enorme al tramonto.',
          tips: ['Tramonto alle 15:49: frontale per la discesa.', 'Anello del bordo solo se fondo e vento sono a posto.'],
          facts: ['Fa parte di una piccola fila di crateri nati circa 3.000 anni fa.', 'La colata di lava coperta di muschio attorno, Grábrókarhraun, viene da questi crateri.'] },
        { id: 'borgarnes', name: 'Borgarnes', maps: 'Borgarnes, Iceland', lat: 64.5383, lon: -21.9206, time: '17:00', end: '17:30',
          drive: '25 km · 25 min, poi 75 km · 60 min a Kópavogur', price: 'Gratis',
          desc: 'Cittadina sul fiordo: sosta carburante, supermercato e bagno prima del tunnel di Hvalfjörður.',
          tips: ['Geirabakarí il lunedì chiude circa alle 16:30.'],
          facts: ['È il paese della saga di Egill Skallagrímsson, guerriero e poeta vichingo.', 'Il Settlement Centre racconta la colonizzazione dell\'Islanda.'] }
      ]
    },
    {
      id: 5, date: '2027-01-05', emoji: '🏔️', title: 'Snæfellsnes', start: 'base', hard: true,
      depart: '07:30 · Ytri Tunga alle 10:00', km: 'circa 448 km', fuel: '33,6 L ≈ 57,89 €/auto · 14,47 € a testa',
      costs: 'Parcheggi circa 24,93 €/auto, 6,23 € a testa, resto gratis', aurora: 'Solo vicino casa',
      notes: [
        ['⚠️ Giornata più impegnativa', 'Solo con strade 54, 574 e 56 aperte e meteo accettabile, altrimenti piano B.'],
        ['Colazione', 'In appartamento 06:45–07:20, panini e termos pronti 💰. Kaffi 59 a Grundarfjörður apre alle 11:00: pranzo al sacco.'],
        ['Carburante', 'Pieno a Borgarnes, poi Grundarfjörður, Ólafsvík, Hellissandur. Niente distributori a Búðir, Arnarstapi, Hellnar.'],
        ['Rientro', '10 km · 15 min a Grundarfjörður, poi 180 km · 2 h 45 via 56 Vatnaleið/Borgarnes/strada 1, circa 19:15 in appartamento. Restare a Kirkjufell al buio = rientro dopo le 22:00, non consigliato.'],
        ['Dove mangiare', '💰 Pranzo al sacco. 16:00–16:30 Grundarfjörður: carburante, bagno, snack; Kaffi 59 cucina fino circa alle 21:00. Samkaup circa 09:00–18:00. 💰 Cena in appartamento.'],
        ['🅱️ Piano B (Reykjavík indoor)', 'Partenza 09:30. Torre Hallgrímskirkja 1.500 ISK, Harpa e Sun Voyager gratis. Perlan (grotta di ghiaccio artificiale, planetario) 7.090 ISK online. National Museum 3.300 ISK 💰, Whales of Iceland, FlyOver Iceland, Lava Show. Pomeriggio Sky Lagoon o piscina Kópavogur 1.330 ISK 💰. Sera aurora vicino casa.'],
        ['Tagli se in ritardo', 'Grundarfoss/Selvallafoss fuori base → Ytri Tunga lunga → Svöðufoss → Lóndrangar lunga → Arnarstapi 20 min.']
      ],
      stops: [
        { id: 'ytritunga', name: 'Ytri Tunga', maps: 'Ytri Tunga beach, Iceland', lat: 64.8031, lon: -23.0817, time: '10:00', end: '10:30',
          drive: '160 km · 2 h 30 via Borgarnes/54, sosta tecnica inclusa', price: 'Ingresso gratis · parcheggio 900 ISK ≈ 6,60 €/auto',
          desc: 'Spiaggia di sabbia dorata, rara in Islanda, nota per le foche sugli scogli.',
          tips: ['A gennaio gli avvistamenti sono meno affidabili e dipendono dalla marea.', 'Non avvicinarsi troppo alle foche.'],
          facts: ['Sugli scogli si vedono sia foche comuni sia foche grigie.', 'La sabbia chiara viene da frammenti di conchiglie, al contrario delle spiagge nere vulcaniche.'] },
        { id: 'budakirkja', name: 'Búðakirkja', maps: 'Búðakirkja, Iceland', lat: 64.8215, lon: -23.3841, time: '10:55', end: '11:15',
          drive: '20 km · 25 min', price: 'Gratis, esterno e parcheggio',
          desc: 'Chiesetta nera solitaria tra lava e mare, una delle foto più iconiche d\'Islanda. Solo esterno: chiesa attiva senza orari regolari.',
          tips: ['Il campo di lava attorno (Búðahraun) è riserva naturale: restare sui sentieri.'],
          facts: ['La prima chiesa qui risale al 1703; quella attuale è del 1848 ed è stata ricostruita nel 1987.', 'Búðir era un piccolo porto commerciale: oggi restano la chiesa e un hotel.'] },
        { id: 'arnarstapi', name: 'Arnarstapi', maps: 'Arnarstapi, Iceland', lat: 64.7678, lon: -23.6223, time: '11:40', end: '12:20',
          drive: '20 km · 25 min', price: 'Gratis, sentiero e parcheggi (verificare i cartelli)',
          desc: 'Villaggio di pescatori con scogliere, l\'arco naturale Gatklettur e la statua di Bárður. Sentiero costiero breve; il percorso completo fino a Hellnar (1,5–2 h d\'inverno) non oggi.',
          tips: ['Extra vicino: Vatnshellir, grotta lavica, tour 45 min 6.900 ISK/persona 💰, poche partenze d\'inverno (circa 11:00–15:00), prenotare.'],
          facts: ['La grande statua di pietra raffigura Bárður Snæfellsás, metà uomo e metà troll, protettore della penisola nella saga.', 'Le scogliere sono colonne di basalto abitate d\'estate da migliaia di uccelli marini.'] },
        { id: 'londrangar', name: 'Lóndrangar', maps: 'Lóndrangar, Iceland', lat: 64.7369, lon: -23.7766, time: '12:35', end: '12:50',
          drive: '10 km · 15 min', price: 'Ingresso gratis · service fee del parco 1.100 ISK ≈ 8,06 €/auto/giorno (vale anche per Djúpalón)',
          desc: 'Due torri di basalto sul mare, resti di un cratere eroso, viste da una piattaforma panoramica nel parco nazionale Snæfellsjökull.',
          tips: ['Sosta breve: vento forte sulla costa.'],
          facts: ['I due pinnacoli sono alti circa 75 e 61 m.', 'Sono ciò che resta di un antico cratere vulcanico consumato dal mare.'] },
        { id: 'djupalonssandur', name: 'Djúpalónssandur', maps: 'Djúpalónssandur, Iceland', lat: 64.7517, lon: -23.8992, time: '13:10', end: '13:45',
          drive: '15 km · 20 min sulla strada 574', price: 'Incluso nella service fee del parco già pagata',
          desc: 'Spiaggia di ciottoli neri con le pietre da sollevamento dei pescatori e i resti del relitto Epine.',
          tips: ['Onde improvvise: stare lontani dall\'acqua e dai ciottoli bagnati.', 'Non portare via i ciottoli: è vietato.'],
          facts: ['Le quattro pietre pesano circa 154, 100, 54 e 23 kg: per imbarcarsi come pescatore bisognava sollevare almeno quella da 54 kg.', 'I pezzi di ferro arrugginito sono del peschereccio britannico Epine, naufragato qui nel 1948.'] },
        { id: 'svodufoss', name: 'Svöðufoss', maps: 'Svöðufoss, Iceland', lat: 64.8893, lon: -23.8462, time: '14:20', end: '14:50',
          drive: '35 km · 35 min via Hellissandur/Rif', price: 'Gratis, ingresso e parcheggio',
          desc: 'Cascata tra colonne di basalto con vista sul ghiacciaio Snæfellsjökull. Percorso di circa 1,2 km su tappeti e passerelle, tratti ghiacciati.',
          tips: ['In ritardo: tagliarla per arrivare a Kirkjufell al tramonto.'],
          facts: ['È alta circa 10 m.', 'Lo Snæfellsjökull sullo sfondo è il vulcano da cui parte il "Viaggio al centro della Terra" di Jules Verne.'] },
        { id: 'kirkjufell', name: 'Kirkjufell e Kirkjufellsfoss', maps: 'Kirkjufellsfoss, Iceland', lat: 64.9267, lon: -23.3101, time: '15:25', end: '16:00',
          drive: '30 km · 35 min via Ólafsvík', price: 'Ingresso gratis · parcheggio 1.400 ISK ≈ 10,26 €/auto',
          desc: 'La montagna più fotografata d\'Islanda con la cascata in primo piano: al tramonto è il finale perfetto.',
          tips: ['Tramonto alle 15:51.', 'Non salire sul Kirkjufell in inverno.', 'Extra gratis normalmente tagliati: Grundarfoss (60–75 min), Selvallafoss (solo se la 56 è ottima).'],
          facts: ['È alta 463 m e il nome significa "monte chiesa".', 'Compare in Game of Thrones come la "montagna a punta di freccia".'] }
      ]
    }
  ],
  departure: 'Nessuna visita. Keflavík circa 45 km · 45 min; carburante circa 3,4 L più il pieno secondo contratto, riconsegna auto e video finale. Prima luce circa alle 10:00: trasferimento al buio.'
};

// ---------- Dal documento del viaggio (Islanda_Muse.docx) ----------
// Itinerari Google Maps del documento: sono loro a definire il percorso di ogni giornata.
// L'app legge le tappe di questi link (origine → tappe → destinazione) e ne verifica la percorribilità.
TRIP.gmaps = {
 "1": [
  [
   "Itinerario giorno 1",
   "https://www.google.com/maps/dir/?api=1&origin=Keflav%C3%ADk+International+Airport%2C+Iceland&destination=Blue+Mountain+Apartments%2C+Ur%C3%B0arhvarf+2%2C+K%C3%B3pavogur%2C+Iceland&waypoints=Bridge+Between+Continents%2C+Iceland%7CGunnuhver%2C+Iceland%7CKr%C3%BDsuv%C3%ADkurkirkja%2C+Iceland%7CSelt%C3%BAn%2C+Kr%C3%BDsuv%C3%ADk%2C+Iceland%7CKleifarvatn%2C+Iceland&travelmode=driving"
  ],
  [
   "Serata Reykjavík",
   "https://www.google.com/maps/dir/?api=1&origin=Blue+Mountain+Apartments%2C+Ur%C3%B0arhvarf+2%2C+K%C3%B3pavogur%2C+Iceland&destination=Blue+Mountain+Apartments%2C+Ur%C3%B0arhvarf+2%2C+K%C3%B3pavogur%2C+Iceland&waypoints=Harpa%2C+Reykjav%C3%ADk%2C+Iceland%7CSun+Voyager%2C+Reykjav%C3%ADk%2C+Iceland%7CHallgr%C3%ADmskirkja%2C+Reykjav%C3%ADk%2C+Iceland%7CB%C3%A6jarins+Beztu%2C+Tryggvagata%2C+Reykjav%C3%ADk%2C+Iceland&travelmode=driving"
  ]
 ],
 "2": [
  [
   "Itinerario giorno 2",
   "https://www.google.com/maps/dir/?api=1&origin=Blue+Mountain+Apartments%2C+Ur%C3%B0arhvarf+2%2C+K%C3%B3pavogur%2C+Iceland&destination=Blue+Mountain+Apartments%2C+Ur%C3%B0arhvarf+2%2C+K%C3%B3pavogur%2C+Iceland&waypoints=Keri%C3%B0%2C+Iceland%7CGullfoss%2C+Iceland%7CGeysir%2C+Iceland%7CBr%C3%BAarfoss%2C+Iceland%7C%C3%9Eingvellir+National+Park%2C+Iceland&travelmode=driving"
  ]
 ],
 "3": [
  [
   "Itinerario giorno 3",
   "https://www.google.com/maps/dir/?api=1&origin=Blue+Mountain+Apartments%2C+Ur%C3%B0arhvarf+2%2C+K%C3%B3pavogur%2C+Iceland&destination=Blue+Mountain+Apartments%2C+Ur%C3%B0arhvarf+2%2C+K%C3%B3pavogur%2C+Iceland&waypoints=Dyrh%C3%B3laey%2C+Iceland%7CReynisfjara%2C+Iceland%7CV%C3%ADk+%C3%AD+M%C3%BDrdal%2C+Iceland%7CSk%C3%B3gafoss%2C+Iceland%7CKvernufoss%2C+Iceland%7CSeljalandsfoss%2C+Iceland&travelmode=driving"
  ]
 ],
 "4": [
  [
   "Itinerario giorno 4",
   "https://www.google.com/maps/dir/?api=1&origin=Blue+Mountain+Apartments%2C+Ur%C3%B0arhvarf+2%2C+K%C3%B3pavogur%2C+Iceland&destination=Blue+Mountain+Apartments%2C+Ur%C3%B0arhvarf+2%2C+K%C3%B3pavogur%2C+Iceland&waypoints=V%C3%AD%C3%B0gelmir%2C+Flj%C3%B3tstunga%2C+Iceland%7CHraunfossar%2C+Iceland%7CDeildartunguhver%2C+Iceland%7CKrauma%2C+Iceland%7CGr%C3%A1br%C3%B3k%2C+Iceland%7CBorgarnes%2C+Iceland&travelmode=driving"
  ]
 ],
 "5": [
  [
   "Itinerario giorno 5",
   "https://www.google.com/maps/dir/?api=1&origin=Blue+Mountain+Apartments%2C+Ur%C3%B0arhvarf+2%2C+K%C3%B3pavogur%2C+Iceland&destination=Blue+Mountain+Apartments%2C+Ur%C3%B0arhvarf+2%2C+K%C3%B3pavogur%2C+Iceland&waypoints=Ytri+Tunga%2C+Iceland%7CB%C3%BA%C3%B0akirkja%2C+Iceland%7CArnarstapi%2C+Iceland%7CL%C3%B3ndrangar%2C+Iceland%7CDj%C3%BApal%C3%B3nssandur%2C+Iceland%7CSv%C3%B6%C3%B0ufoss%2C+Iceland%7CKirkjufell%2C+Iceland%7CGrundarfj%C3%B6r%C3%B0ur%2C+Iceland&travelmode=driving"
  ]
 ]
};

// Luoghi dei link Maps che non sono tappe dell'app (coordinate approssimate)
TRIP.places = {
  'bæjarins beztu': { name: 'Bæjarins Beztu', lat: 64.1484, lon: -21.9405 },
  'grundarfjörður': { name: 'Grundarfjörður', lat: 64.9244, lon: -23.2563 }
};

// Schede e siti indicati dal documento per ogni tappa. commons = foto con licenza libera
// citate dal documento (le altre foto della galleria arrivano da Wikimedia Commons vicino alla tappa).
TRIP.links = (() => {
  const IF = (p) => ['IslandaFacile', 'https://www.islandafacile.it/itinerario/' + p + '/'];
  return {
    bridge: [IF('il-ponte-tra-i-continenti-in-islanda'), ['Visit Reykjanes · geositi', 'https://www.visitreykjanes.is/en/destinations/nature/geosites']],
    gunnuhver: [IF('gunnuhver-hot-springs')],
    krysuvikurkirkja: [IF('krysuvikurkirkja')],
    seltun: [IF('seltun-area-geotermale')],
    kleifarvatn: [['Visit Reykjanes · geositi', 'https://www.visitreykjanes.is/en/destinations/nature/geosites']],
    harpa: [IF('reykjavik'), ['Harpa · sito ufficiale', 'https://www.harpa.is/en/news/holidays']],
    sunvoyager: [IF('reykjavik')],
    hallgrimskirkja: [IF('reykjavik'), ['Hallgrímskirkja · orari', 'https://www.hallgrimskirkja.is/en-gb/opnunartimar']],
    kerid: [IF('kerid-crater')],
    gullfoss: [IF('gullfoss')],
    geysir: [IF('geysir-strokkur')],
    bruarfoss: [IF('bruarfoss')],
    thingvellir: [IF('thingvellir')],
    dyrholaey: [IF('dyrholaey')],
    reynisfjara: [IF('reynisfjara-beach')],
    vik: [IF('vik-i-myrdal')],
    skogafoss: [IF('skogafoss')],
    kvernufoss: [IF('kvernufoss')],
    seljalandsfoss: [['IslandaFacile · Seljalandsfoss', 'https://www.islandafacile.it/itinerario/seljalandsfoss/'], ['IslandaFacile · Gljúfrabúi', 'https://www.islandafacile.it/itinerario/gljufrabui/']],
    vidgelmir: [IF('vidgelmir'), ['The Cave · prenotazione', 'https://thecave.is/tours/']],
    hraunfossar: [['IslandaFacile · Hraunfossar', 'https://www.islandafacile.it/itinerario/hraunfossar/'], ['IslandaFacile · Barnafoss', 'https://www.islandafacile.it/itinerario/barnafoss-la-cascata-dei-bambini/']],
    deildartunguhver: [IF('deildartunguhver')],
    krauma: [IF('krauma'), ['Krauma · orari', 'https://www.krauma.is/en/opening-hours']],
    glanni: [IF('glanni-cascata')],
    grabrok: [IF('grabrok')],
    borgarnes: [['Visit West Iceland · Borgarnes', 'https://www.west.is/en/moya/toy/index/municipality/borgarnes']],
    ytritunga: [IF('ytri-tunga')],
    budakirkja: [IF('budakirkja')],
    arnarstapi: [IF('arnarstapi-e-lo-stone-bridge')],
    londrangar: [IF('londrangar')],
    djupalonssandur: [IF('djupalonssandur')],
    svodufoss: [IF('svodufoss')],
    kirkjufell: [IF('kirkjufellsfoss'), ['IslandaFacile · Grundarfoss', 'https://www.islandafacile.it/itinerario/grundarfoss/'], ['IslandaFacile · Selvallafoss', 'https://www.islandafacile.it/itinerario/selvallafoss/']]
  };
})();
TRIP.commons = {
  kirkjufell: ['File:Aurora_Borealis_activity_on_top_of_the_Kirkjufell_mountain_in_September_2018.jpg']
};

// Ingegneria e tecnica: curiosità tecniche per tappa (fonti: HS Orka, ON Power, Landsvirkjun,
// Vegagerðin, IDDP, Carbfix, Hallgrímskirkja, Henning Larsen; numeri arrotondati).
TRIP.tech = {
  bridge: [
    'Tutto attorno corre la dorsale medio-atlantica emersa: è l\'unico posto al mondo dove una dorsale oceanica si vede così bene sulla terraferma, ed è per questo che Reykjanes è piena di centrali geotermiche.',
    'Dalla fine del 2023 attorno a Grindavík e alla centrale di Svartsengi sono stati costruiti argini anti-lava: oltre 13 km di terrapieni alti da 4 a 22 m, progettati simulando la lava come un fluido viscoso. Non fermano la colata, la deviano.'
  ],
  gunnuhver: [
    'Accanto alla sorgente c\'è la centrale Reykjanesvirkjun (2006): pozzi profondi circa 2,7 km pescano vapore e salamoia a 290–320 °C, tra le temperature più alte mai usate per produrre elettricità. Oggi rende circa 130 MW.',
    'Qui è stato trivellato il pozzo IDDP-2 (2017): 4.659 m di perforazione inclinata, circa 4,5 km in verticale, fino a 426 °C e 340 bar, oltre il punto critico dell\'acqua di mare. Lì l\'acqua non è né liquida né vapore.',
    'Il condensatore della centrale si raffredda con circa 4.000 litri al secondo di acqua di mare a 8 °C; l\'acqua che ne esce a circa 30 °C serve ad allevamenti ittici vicini.'
  ],
  krysuvikurkirkja: [
    'La strada costiera 427 attraversa colate recenti: in Islanda le strade sulla lava si costruiscono spianando e riempiendo la roccia porosa con ghiaia, perché la lava fratturata drena benissimo e non gela in profondità.'
  ],
  seltun: [
    'Krýsuvík è un campo geotermico ad alta temperatura studiato per decenni con pozzi esplorativi, ma a differenza di Reykjanes e Svartsengi qui non c\'è una centrale.',
    'Il fango bolle perché l\'acido solforico prodotto dai gas (H₂S che si ossida) scioglie la roccia in argilla: non è acqua che bolle per il fuoco, è vapore e gas che salgono attraverso l\'argilla.'
  ],
  kleifarvatn: [
    'L\'Islanda è uno dei posti più monitorati al mondo: l\'Ufficio meteorologico usa reti di sismometri e stazioni GPS che misurano il sollevamento del terreno al millimetro, così le eruzioni di Reykjanes vengono annunciate con ore o giorni di anticipo.'
  ],
  harpa: [
    'La facciata sud è fatta di "quasi-mattoni": moduli in acciaio e vetro a 12 facce che si impilano senza lasciare vuoti, ideati dal matematico Einar Thorsteinn e usati da Olafur Eliasson. Ricordano le colonne di basalto.',
    'Di notte la facciata si accende con oltre 700 strisce LED lunghe circa 1,5 m, una per modulo; il cantiere si fermò con la crisi bancaria del 2008 e fu completato dallo Stato.'
  ],
  sunvoyager: [
    'È in acciaio inox lucidato, scelto per resistere alla salsedine e al vento del lungomare: con il sole basso dell\'inverno riflette la luce come uno specchio.'
  ],
  hallgrimskirkja: [
    'Ci vollero 41 anni (1945–1986) per costruirla in calcestruzzo armato; la torre di 74,5 m imita le colonne di basalto.',
    'L\'organo Klais (1992) ha 5.275 canne, è alto 15 m, pesa circa 25 tonnellate e la canna più grande misura circa 10 m. Fu pagato anche vendendo le singole canne ai cittadini.',
    'Molti marciapiedi del centro di Reykjavík non hanno bisogno di spazzaneve: sotto passano tubi in cui scorre l\'acqua di ritorno del teleriscaldamento geotermico, ancora a circa 30 °C.'
  ],
  kerid: [
    'Per arrivare qui si passa accanto a Hellisheiði, una delle più grandi centrali geotermiche al mondo: 303 MW elettrici e 200 MW di acqua calda per Reykjavík, che arriva in città con un tubo coibentato di circa 20 km e quasi un metro di diametro.',
    'A Hellisheiði il progetto Carbfix scioglie la CO₂ nell\'acqua come in una bibita gassata e la inietta nel basalto: in meno di due anni diventa roccia (carbonati). Nel 2025 è stato aperto Silverstone, il primo impianto europeo di stoccaggio CO₂ sulla terraferma.'
  ],
  gullfoss: [
    'All\'inizio del Novecento investitori stranieri volevano sfruttare la cascata per una centrale idroelettrica: il progetto non partì e Gullfoss è diventata un simbolo della tutela della natura islandese.'
  ],
  geysir: [
    'Strokkur erupte ogni pochi minuti perché l\'acqua in fondo al condotto è sotto pressione e resta liquida sopra i 100 °C: quando una bolla di vapore sale e la pressione cala, tutta la colonna bolle di colpo (ebollizione esplosiva).',
    'In passato per far eruttare il Grande Geysir si versava sapone nel condotto: abbassa la tensione superficiale e accelera l\'ebollizione. Oggi è vietato.'
  ],
  bruarfoss: [
    'Il fiume Brúará è alimentato in buona parte da acqua che filtra nella lava: per questo è così limpido, mentre i fiumi glaciali come l\'Hvítá di Gullfoss sono grigi di limo.'
  ],
  thingvellir: [
    'Dal lago esce il Sog, il più grande fiume di sorgente d\'Islanda, con tre centrali idroelettriche: Ljósafoss (1937, la prima grande centrale del Paese, che quadruplicò l\'elettricità di Reykjavík), Írafoss (1953) e Steingrímsstöð (1959), quest\'ultima alimentata da una galleria che parte dal lago.',
    'L\'acqua della fessura di Silfra arriva dal ghiacciaio Langjökull dopo decenni di filtraggio nella lava: per questo è limpidissima, con visibilità che supera i 100 m.'
  ],
  dyrholaey: [
    'L\'arco è scavato dalle onde nella roccia vulcanica del promontorio, un antico vulcano sottomarino: le onde dell\'Atlantico lavorano soprattutto lungo le fratture, che si allargano fino a bucare la roccia.'
  ],
  reynisfjara: [
    'Le colonne di basalto sono un fenomeno fisico: la lava spessa, raffreddandosi, si contrae e si spacca come il fango che secca, formando prismi per lo più a 6 lati perpendicolari alla superficie di raffreddamento.',
    'Le onde sneaker nascono quando più onde lunghe dell\'oceano si sommano in fase: la spiaggia è ripida e senza scogli che le frenino, così risalgono molto più in alto senza preavviso.'
  ],
  vik: [
    'Il vulcano Katla sotto il ghiacciaio Mýrdalsjökull è monitorato in continuo: un\'eruzione scioglierebbe il ghiaccio e provocherebbe un\'alluvione glaciale (jökulhlaup). L\'eruzione del 1918 spostò la linea di costa di alcuni chilometri con i detriti portati al mare.'
  ],
  skogafoss: [
    'Sopra la cascata c\'è l\'Eyjafjallajökull: nell\'aprile 2010 la sua cenere bloccò lo spazio aereo europeo per giorni, con circa 100.000 voli cancellati. La cenere fine di vetro vulcanico può fondere nei motori a reazione.'
  ],
  kvernufoss: [
    'Il museo di Skógar ha una sezione dedicata a trasporti e comunicazioni: dalla posta a cavallo ai primi telefoni e alle auto che attraversavano i fiumi glaciali senza ponti.'
  ],
  seljalandsfoss: [
    'Si può passare dietro la cascata perché il salto cade da una vecchia scogliera marina: l\'erosione ha scavato la roccia più tenera alla base, lasciando una grotta dietro il getto.'
  ],
  vidgelmir: [
    'Un tunnel di lava nasce quando la superficie di una colata si raffredda e fa da tetto, mentre sotto la lava fusa continua a scorrere; a fine eruzione il fiume di lava si svuota e lascia la galleria.',
    'Nel 2017 sono state installate passerelle e luci per proteggere le formazioni (stalattiti di lava) che i visitatori rompevano: da allora si entra solo con guida.'
  ],
  hraunfossar: [
    'L\'acqua attraversa la lava porosa di Hallmundarhraun come una spugna e riemerge dove la lava poggia su uno strato di roccia impermeabile: è un esempio da manuale di falda acquifera.'
  ],
  deildartunguhver: [
    'È la sorgente calda con la portata più alta d\'Europa: circa 180 litri al secondo a 97–100 °C, usata per il riscaldamento dal 1925.',
    'L\'acqua raggiunge Borgarnes con un tubo di 34 km e Akranes con uno di 64 km, il più lungo d\'Islanda: arriva ancora a circa 78–80 °C. Ci sono serbatoi di riserva per alcune ore di riparazioni.'
  ],
  krauma: [
    'Le vasche mescolano l\'acqua di Deildartunguhver con acqua fredda del ghiacciaio Ok. Ok è stato il primo ghiacciaio islandese dichiarato scomparso per il riscaldamento climatico: nel 2019 gli è stata dedicata una targa.'
  ],
  glanni: [
    'Lungo le strade islandesi Vegagerðin ha stazioni meteo e webcam che misurano vento, temperatura dell\'asfalto e ghiaccio: sono gli stessi dati che l\'app usa nella sezione Strade.'
  ],
  grabrok: [
    'La strada 1 passa proprio accanto al cratere: per proteggerlo dall\'erosione dei visitatori, la salita è su scale e passerelle in legno.'
  ],
  borgarnes: [
    'Per arrivare qui si passa nella galleria Hvalfjarðargöng (1998): 5.770 m sotto il fiordo, fino a 165 m sotto il livello del mare, con pendenze fino all\'8%. Ha accorciato il viaggio di circa 45 km.'
  ],
  ytritunga: [
    'Le spiagge chiare di Snæfellsnes sono fatte di frammenti di conchiglie, cioè di carbonato di calcio: sono un\'eccezione in un\'isola dove quasi tutta la sabbia è basalto nero.'
  ],
  budakirkja: [
    'Le chiese nere islandesi erano trattate con catrame per proteggere il legno da pioggia e salsedine: in un\'isola quasi senza alberi il legname arrivava via nave ed era prezioso.'
  ],
  arnarstapi: [
    'Gli archi e le grotte della scogliera si formano perché il mare erode più in fretta le fratture tra le colonne di basalto: dove la roccia è più fratturata nasce un arco.'
  ],
  londrangar: [
    'I due pinnacoli sono "neck" vulcanici: il magma solidificato nel condotto di un cratere era più duro delle ceneri attorno, che il mare ha portato via.'
  ],
  djupalonssandur: [
    'I resti dell\'Epine (1948) sono lasciati sulla spiaggia apposta come memoriale; il ferro si consuma in fretta perché salsedine e vento accelerano la corrosione.'
  ],
  svodufoss: [
    'Pochi km a nord, a Gufuskálar, c\'è un traliccio radio di 412 m, la struttura più alta dell\'Europa occidentale: nato nel 1963 per il sistema di navigazione LORAN-C, poi usato dalla radio islandese in onde lunghe.'
  ],
  kirkjufell: [
    'La forma a punta viene dall\'erosione dei ghiacciai: durante l\'era glaciale la montagna sporgeva dal ghiaccio, che ne ha scolpito i fianchi lasciando strati di lava e sedimenti ben visibili.'
  ]
};
