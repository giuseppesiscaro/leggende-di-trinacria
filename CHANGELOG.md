# Changelog

Tutte le modifiche rilevanti al gioco, dalla più recente.



## [Prototipo azione, prova 4: il capitolo 1, Catania] — ramo `nuova-versione`, 2026-12-08

La storia riparte dall'inizio, come nel gioco a turni.

- **Si parte da: Capitolo 1** (nuova scelta di base), oltre a Fiumicino e Stretto. Il capitolo 1 si gioca solo con Aurora.
- **Testi originali** del capitolo 1 (copiati nel file `dati/azione/dialoghi.json`). Cambiate solo le spiegazioni dei comandi
  (Parla, attacco, AIUTO), la sorgente, il negozio e la frase finale.
- **Catania**: Piazza del Duomo (Liotru, Duomo, Amenano, bancarelle), Via Etnea, bottega dei pupi di Mastro Turi,
  armeria di Mastro Nino. Personaggi nuovi disegnati: Za' Pina, Don Saro, Gnazio, Mastro Turi, il turista, Mastro Nino.
  Cartelli sopra le porte della piazza.
- **Armeria = negozio semplice**: arancino (+3 vita) 10 tarì, scudo in più 30, cuore in più 40.
- **Cugini e cani come aiutanti**: chi si unisce al gruppo (Antonio, Carla, Isabella) e Sole si chiamano col tasto AIUTO.
  Sole gira la coda e stordisce i nemici vicini; Ciro (per i capitoli dopo) abbaia e li spinge via.
- **Le Terme sotto il Duomo**, sette stanze: buio finché non si accendono le torce, sabbia dove Sole scava, canali d'acqua,
  la sorgente che cura. Nemici nuovi: lapillo, vampata, scarrafuni, pupo stregato. Boss: **Turbine di Sabbia**.
- Il cibo trovato nei dialoghi cura subito (se la vita è piena diventa tarì).
- La Za Pina dello Stretto si chiama ora **Za Nunzia**, per non confonderla con la Za' Pina di Catania.
- Nomi delle stanze più corti, perché non coprano il nome del cugino in alto.
- **Versione nella schermata iniziale**, in fondo: "Prova 4 - aggiornata il …" (giorno della build), così si vede se sul telefono
  c'è l'ultimo aggiornamento. Il numero della prova è in `src/azione/Inizio.ts` (`VERSIONE_AZIONE`).
- Pilota automatico: `node strumenti/prova-azione.mjs <difficoltà> aurora cap1` gioca il capitolo 1; la prova dei tocchi
  controlla anche la scelta del capitolo 1.

## [Prototipo azione, prova 3: lo Stretto di Messina] — ramo `nuova-versione`, 2026-12-08

Dopo la prova dei ragazzi ("un po' più divertente", difficoltà giusta, dialoghi troppo lunghi): un livello nuovo e dialoghi brevi.

- **Dialoghi brevi**: i dialoghi del capitolo 4 nel prototipo sono stati riscritti più corti (file `dati/azione/dialoghi.json`;
  il gioco a turni tiene quelli lunghi). Stessi flag della storia.
- **Torre Faro** (paese da esplorare): il Pilone, la feluca del pesce spada, i laghetti, le casette. Personaggi nuovi:
  Za Nunzia, il Capitano Ninu, Nonna Tindara, Colapesce. Il Capitano dà il giubbotto: senza, il cancello verso la costa resta chiuso.
- **Sei stanze sulla costa** e una grotta: spiaggia, reti, barca rovesciata (sorgente che cura, Fata Morgana, forziere col
  corallo portafortuna), scogli, faro di Capo Peloro, gorgo di Cariddi, grotta di Colapesce.
- **Nemici nuovi**: granchio (scatto e pizzico), gabbiano (gira e si tuffa, vola sopra gli ostacoli), medusa (scossa ad anello).
- **Boss Cariddi**: gorgo che risucchia, anello di gocce, gocce mirate, chiama meduse. Fa male al contatto solo mentre risucchia
  ("GLU GLU GLU!"), così anche Carla, che combatte corpo a corpo, ha i momenti per colpirla.
- **Si parte da**: nella schermata iniziale si sceglie se cominciare da Fiumicino o direttamente dallo Stretto.
- La minimappa mostra solo le stanze del livello in cui sei; la barra del boss dice il nome giusto.
- Pilota automatico: `node strumenti/prova-azione.mjs <difficoltà> <cugino> stretto` gioca solo lo Stretto.

## [Prototipo azione, prova 2: Fiumicino e il Porto di Traiano] — ramo `nuova-versione`, 2026-12-08

Dopo la prova dei ragazzi ("più stanze e varietà, la storia, progressi e premi"): il capitolo 4 rifatto in tempo reale.

- **Fiumicino da esplorare**: aeroporto, piazza di sampietrini, bar di Sora Nina, canale col ponte, prati, alberi e lampioni.
  Personaggi nuovi disegnati per l'azione: zia Sarah, Sora Nina, Livia, Sor Settimio, il pilota; zio Peppe ora ha la maglia verde e la barba.
- **I dialoghi veri del capitolo 4** (stessi testi del gioco a turni, con ritratti e dizionario siciliano). Vicino a una persona
  il tasto d'attacco diventa **Parla** ("Guarda", "Bevi" per le cose). Il cancello del parco si apre col permesso di Sor Settimio.
- **Porto di Traiano a stanze**: ingresso, magazzini, lago esagonale, fontana, sala della legione, sala del Centurione, sala del mosaico.
  Porte che si chiudono finché ci sono nemici, **minimappa** in alto a destra, ondate diverse in ogni stanza.
- **Premi**: forzieri con i tarì, l'**elmo di bronzo** (un cuore in più per tutta la partita), la fontana che cura.
  Vita, scudo ed energia passano da una stanza all'altra.
- Il **Centurione** alla fine, poi il **mosaico di Tifeo** da svelare (coperto di sabbia rossa finché non lo si guarda) e la festa al bar di Sora Nina.
- Se il cugino cade si riprova la stanza dalla porta da cui si era entrati, con almeno metà della vita.
- Il bar di Sora Nina e il volo per Catania per ora non si possono usare: lo dice una scritta.
- Prove automatiche aggiornate: il pilota automatico gioca tutta la prova (dialoghi compresi); la prova dei tocchi controlla anche dialoghi,
  "Parla", cancello e porte.

## [Prototipo azione, fase 0 — seconda versione] — ramo `nuova-versione`, 2026-12-08

Cambiamenti dopo la prima prova dei ragazzi.

- **Un cugino alla volta**, scelto all'inizio in una schermata con le sue statistiche (vita, attacco, velocità, distanza), arma e abilità.
- **Il tasto Aiuto chiama un cugino**: si sceglie quale fra tre bolle; arriva, usa subito la sua abilità e combatte per 10 secondi (ricarica 20 secondi). Zio Peppe per ora non c'è più.
- **Carla combatte solo corpo a corpo** con il pugnale: fendenti rapidi davanti a sé che parano i pilum e i cocci. *Scatto furtivo* ora balza verso il nemico più vicino e colpisce chi attraversa.
- Un po' più di vita (Facile 10, Normale 7, Difficile 5; Aurora una in meno, Isabella una in più). Se il tuo cugino cade si riprova la stanza.
- Antonio tira il pallone un po' più spesso.
- Bolle dell'aiuto più grandi, in fila sopra i comandi, con il nome del cugino sotto (dopo la seconda prova dei ragazzi).

## [Prototipo azione, fase 0] — ramo `nuova-versione`, 2026-12-08

Prima prova del gioco rifatto in tempo reale (stile action a stanze, ispirato a Soul Knight; nessun asset copiato).
Non sostituisce la versione 0.6: serve a far provare ai ragazzi se il nuovo modo di giocare è divertente.

- Schermo verticale 216 pixel di larghezza, scala a numero intero (pixel nitidi), fascia alta per le informazioni e fascia bassa per i comandi.
- Una sala del Porto di Traiano (pavimento di travertino, mosaico, muri di mattoni romani in vista 3/4, colonne, bracieri, casse e vasi da rompere).
- Due cugini in campo (uno guidato dal computer), cambio toccando i ritratti; armi e abilità diverse per Aurora, Carla, Antonio e Isabella su Cassatella.
- Tasto Aiuto con zio Peppe; mira automatica; vita, scudo che si ricarica, energia.
- Nemici: pantegane, anfore che sparano cocci, legionari col pilum, Centurione (ventaglio di pilum e carica). Tre ondate, tre difficoltà.
- Forziere e cancello a stanza ripulita, riepilogo finale; se cadono tutti e due i cugini si riprova la stanza.
- Prove automatiche: pilota automatico che gioca la stanza in tutte le difficoltà, prova dei comandi a tocco con due dita.

## [0.6.0] - 2026-12-07 - Capitolo 4: Fiumicino

### Aggiunto
- **Capitolo 4, Fiumicino – Il mosaico di Tifeo**: alla festa di Arcile zia Vale riceve un messaggio di zia Sarah (sabbia rossa
  e statue che si muovono nel porto romano); U Liotru conferma che solo i Romani avevano scritto chi manda Scirocco.
  Zu Tano (o U Liotru) vi porta all'aeroporto di Catania e si vola a **Fiumicino**: l'aeroporto, il paese con il canale e le barche,
  il bar di Sora Nina, Livia l'archeologa, Sor Settimio il custode. Si incontrano finalmente **zio Peppe e zia Sarah**.
  Nel parco archeologico dei **Porti di Claudio e Traiano** (mattoni romani, colonne, pini e il bacino esagonale) anfore, pantegane
  e legionari animati dalla sabbia rossa; la fontana che cura; il **Centurione di bronzo** come quarto Guardiano.
  Momento di Isabella (scelta: chi toglie la sabbia dal mosaico? Ci riesce Cassatella), momento comico (il metal detector in aeroporto
  e la storia infinita di zio Peppe "del 1987"), Antonio che grida "Forza Roma!" ai legionari. Il mosaico rivela il colpevole: **Tifeo**,
  il gigante imprigionato sotto l'Etna, padre dei venti cattivi.
- **Zio Peppe** (*Racconto infinito*: può stordire tutti i nemici) e **zia Sarah** (*Grinta della zia*: tutti attaccano più forte) diventano aiutanti.
- Nemici nuovi: Legionario, Anfora, Pantegana; Centurione di bronzo. Sfondo di battaglia delle rovine.
- Supplì e maritozzo; equipaggiamento del quarto livello (Lucerna romana, Pugio, Pallone della Lupa, Corona d'alloro, Lorica,
  Moneta di Traiano) al bar di Sora Nina; la Tessera del mosaico.
- Fiumicino compare sulla mappa della Sicilia (fuori dall'isola, in alto).
- `strumenti/prova-capitolo4.mjs` gioca tutto il capitolo 4; la simulazione delle battaglie comprende il capitolo 4.

### Modificato
- Capitoli sulla mappa: lo Stretto di Messina passa al capitolo 5 e "I fondali" è stato tolto; le Eolie restano il 6, Siracusa il 7, l'Etna l'8.
- La fine del capitolo 3 ora annuncia il volo per Fiumicino.
- Gli aiutanti che "aiutano il gruppo" possono anche dare uno stato a tutti gli eroi (come l'attacco su di zia Sarah).

### Corretto
- Test automatici: il bot delle battaglie poteva restare bloccato quando un eroe aveva pochi PE (sceglieva *Abilità*,
  non ne trovava una usabile e tornava indietro all'infinito) e non riconosceva il supplì come cibo.

## [0.5.1] - 2026-12-07

### Corretto
- Se durante una battaglia il telefono andava in background (schermo spento, notifica, cambio app), il salvataggio automatico
  registrava la situazione a metà scontro: dopo una sconfitta, tornando al titolo o riaprendo l'app, gli oggetti usati
  (e i PV persi) restavano persi. Ora durante una battaglia il salvataggio automatico conserva sempre la situazione di prima
  dello scontro, e dopo una sconfitta (*Riprova* o *Torna al titolo*) oggetti, PV e PE tornano com'erano prima della battaglia.

## [0.5.0] - 2026-12-07 - Capitolo 3: Arcile

### Aggiunto
- **Capitolo 3, Arcile – Le bestie del mare**: Zu Tano (da Aci Trezza) o U Liotru vi portano ad Arcile, villaggio di mare
  a sud di Catania. Zio Ale e zia Vale sono stati trascinati col pedalò nella grotta marina da U Purpu, il polpo gigante.
  Rosalia (la testimone), Zu Melo il pescatore, Nunzio il bagnino e il chiosco di Donna Carmela; la grotta marina con le alghe
  luminose, tre passaggi sorvegliati, la pozza che cura e la tana di U Purpu.
  Momento di Carla (scelta: passare di nascosto oppure combattere la Murena gigante), momento comico (zia Vale sgrida il polpo),
  scelta finale sul destino di U Purpu. Si scopre che Scirocco va verso lo Stretto di Messina.
- **Zio Ale** (*Tuffo a bomba*: danni a tutti i nemici) e **zia Vale** (*Merenda della zia*: cura tutto il gruppo) diventano aiutanti;
  in battaglia compaiono disegnati come personaggi.
- Nel menu **Gruppo** si scelgono i due aiutanti da portare in battaglia (prima venivano sempre i primi due).
- Nemici nuovi: Medusa, Murena, Scorfano, Pesce palla; Murena gigante; terzo Guardiano: U Purpu.
- Armi e armature del terzo livello al chiosco di Donna Carmela (tra cui il *Pallone giallorosso* per Antonio).
- **Oggetti fuori dalla battaglia**: dal menu *Zaino* il cibo si può dare a un eroe (primo tocco: vedi l'effetto; secondo: lo usa).
- Tile e sprite del mare di Arcile e della grotta, musica della grotta, parole nuove nel dizionario: *purpu*, *mischinu*.
- Le condizioni nei dati si possono unire con `&`; un dialogo prima di uno scontro può farlo evitare (`evita_scontro`).
- `strumenti/prova-capitolo3.mjs` gioca tutto il capitolo 3; la simulazione delle battaglie comprende il capitolo 3.

### Modificato
- Sulla mappa della Sicilia Arcile prende il posto di Taormina come luogo del capitolo 3. I dialoghi del capitolo 2
  che parlavano di Taormina ora indicano Arcile.
- Opzioni: nuova voce *Battaglie* (messaggi *A tocco* o *Automatici*).

### Corretto
- In battaglia i messaggi scorrevano da soli: ora restano finché non si tocca lo schermo (si può tornare a quelli automatici dalle Opzioni).
- Nelle liste di abilità e oggetti in battaglia il primo tocco sceglieva subito: ora il primo tocco mostra la descrizione, il secondo conferma.
- Le descrizioni degli oggetti in battaglia venivano tagliate e l'effetto (in fondo) non si leggeva: ora l'effetto è scritto per primo.
- Dopo aver visitato un negozio, il menu ≡ si riapriva come negozio invece che come menu normale.

## [0.4.0] - 2026-12-07 - Fase 4: armeria, mappa e capitolo 2

### Aggiunto
- **Capitolo 2, Aci Trezza – Il Ciclope triste**: U Liotru vi fa accompagnare dal carretto di Zu Tano (e dal mulo Ferrari).
  Polifemo lancia massi sulle barche perché Scirocco gli ha promesso compagnia. Il paese dei pescatori con i faraglioni,
  Zu Alfio, Nedda, Za' Concetta e la sua bottega; la scogliera di Polifemo, con la pozza che cura e tre passaggi sorvegliati.
  Battaglia con Polifemo, poi una scelta su come convincerlo: diventa vostro alleato. Momento comico (la lacrima su Carla),
  momento di Antonio (col pallone fa uscire Ciro dalle reti), Isabella che chiama "amo" pure il cane.
- **Ciro**, meticcio a pelo corto: in battaglia *Abbaio tonante*; sulla mappa fa scappare i nemici deboli (pecore, gabbiani) senza combattere.
- Nemici nuovi: Granchio, Gabbiano ladro, Riccio di mare, Pecora di Polifemo; secondo Guardiano: Polifemo.
- Tile e grafica del mare: ciottoli lavici, scogli, pontile, barche con l'occhio sulla prua, faraglioni, fichi d'india, reti, grotta, carretto siciliano.
  Sfondo di battaglia sul mare e una nuova musica.
- **Armeria di Mastro Nino** in piazza del Duomo e **tarì** (monete) lasciati dai nemici e trovati nei forzieri.
  Compra, vendi (a metà prezzo) ed equipaggia; dopo il capitolo 1 arriva merce nuova.
- **Equipaggiamento**: arma (diversa per ogni eroe), armatura e accessorio, con il confronto delle statistiche.
- **Mappa della Sicilia** nel menu: dove siete, luoghi visitati, luoghi da scoprire e l'obiettivo attuale.
- **Percentuale di completamento** (80% storia, 20% extra) nel menu, sulla mappa e nei salvataggi.
- Parole nuove nel dizionario: *varca*, *zu*.
- `strumenti/prova-capitolo2.mjs` gioca tutto il capitolo 2; la simulazione delle battaglie comprende il capitolo 2.

### Modificato
- Il salvataggio al titolo mostra luogo, tempo di gioco e completamento per intero.
- Le decorazioni solide (es. il carretto) occupano tutta la loro larghezza.
- I comandi dei test automatici sono in un modulo comune (`strumenti/bot-gioco.mjs`).

### Corretto
- In battaglia, il tasto Invio ora fa avanzare anche i messaggi finali (prima funzionavano solo il tocco e la barra spaziatrice).

## [0.3.0] - 2026-12-07 - Fase 3: battaglie

### Aggiunto
- Battaglie a turni: ordine dei turni in alto (secondo la velocità), PV e PE, Attacca / Abilità / Oggetti / Difendi / Aiuto / Fuga,
  scelta del bersaglio dalla lista o toccando il nemico, numeri dei danni e animazioni.
- Elementi (Fuoco, Acqua, Vento, Pietra) con debolezze e resistenze; stati (stordito, accecato, scottato, difesa su, attacco su, invisibile);
  colpi critici e colpi mancati.
- Abilità iniziali per tutti e quattro gli eroi, altre che si imparano salendo di livello. Isabella cura il gruppo, rianima e fa anche danni.
- Livelli ed esperienza (fino al 30), con le statistiche che crescono.
- Aiutanti: Sole, golden retriever trovato nei sotterranei (*Colpo di coda*, stordimento sicuro). Barra Aiuto che si riempie a ogni turno.
  Ciro è già nei dati, ma si incontra nel capitolo 2. Gli aiutanti salgono di livello con l'uso.
- 4 nemici (Lapillo, Vampata, Scarrafuni, Pupo stregato) e il primo Guardiano, il Turbine di Sabbia. I nemici sconfitti svaniscono o tornano buoni.
- Guardiani: resistenza crescente agli stordimenti, effetti degli aiutanti dimezzati, niente fuga.
- Sotterranei di Catania: buio finché Aurora non accende le torce, nemici visibili sulla mappa (fermi, vaganti o che inseguono),
  sabbia dove Sole scava, sorgente che cura, forzieri, la sala del Guardiano.
- Il capitolo 1 è completo, dalla piazza alla fine dopo il Guardiano (con la scelta, il momento comico e il momento di Aurora).
- Gag: Antonio tifa Roma, a Catania. Isabella chiama tutti "Amo".
- Audio chiptune generato dal browser: musica dei sotterranei, delle battaglie, del Guardiano e della vittoria; effetti sonori.
  Opzione Audio sì/no nel menu.
- Sconfitta: *Riprova la battaglia* (riparte da prima dello scontro) o *Torna al titolo*. Salvataggio automatico prima di ogni battaglia.
- Indirizzo di prova `?battaglia=...` per provare subito una battaglia.
- `npm run simula`: simula le battaglie del capitolo per controllare il bilanciamento; test `strumenti/prova-battaglia.mjs`;
  `strumenti/prova-capitolo1.mjs` ora gioca anche i sotterranei e le battaglie.
- La verifica dei dati controlla anche battaglie, nemici sulle mappe, musica e animazioni.

### Modificato
- U Liotru ora apre la scala per i sotterranei (prima il gioco si fermava lì con "Fine della Fase 2").
  Chi ha un salvataggio della Fase 2 deve solo riparlare con U Liotru.
- Gli sprite possono essere copie di altri sprite con i colori cambiati (`da` + `sostituisci`).
- Le decorazioni della mappa possono essere animate, solide o comparire solo a certe condizioni.
- Il pulsante A, se davanti non c'è niente, guarda il punto dove si sta in piedi (es. la sabbia da far scavare a Sole).

### Corretto
- Dopo un cambio di zona la croce (o le frecce) va lasciata e ripremuta: prima, tenendola premuta, si poteva finire
  sull'uscita accanto all'arrivo e tornare subito indietro (es. la scala dei sotterranei).
- La croce non può più restare "premuta da sola" se il dito si solleva mentre è aperto un dialogo o una battaglia.

## [0.2.0] - 2026-12-07 - Fase 2: gruppo e dialoghi

### Aggiunto
- Titolo con menu: *Continua*, *Nuova partita* (difficoltà Facile / Normale / Difficile), *Carica partita*.
- Dialoghi: testo a macchina da scrivere, ritratti, nome di chi parla, scelte, finestra "Dizionario siciliano"
  la prima volta che compare una parola in dialetto. Dialoghi scritti in `dati/dialoghi/capitolo1.json`.
- Capitolo 1 giocabile fino al risveglio di U Liotru: Antonio, Carla e Isabella (con l'unicorno Cassatella)
  si uniscono al gruppo, che segue il capofila in fila indiana.
- Nuove mappe: Via Etnea e bottega dei pupi di Mastro Turi, collegate alla piazza.
- Persone: Za Pina, Don Saro (granite), Gnazio (pescheria), Mastro Turi (pupi), un turista; tre forzieri.
- Oggetti (arancino, cannolo, granita, brioche col tuppo) e glossario di 12 parole siciliane.
- Pulsante A per parlare, aprire forzieri e guardare; tocco su persone e forzieri per raggiungerli e interagire.
- Menu di pausa (pulsante ≡ o ESC): Gruppo (cambio capofila), Zaino, Dizionario, Salva, Carica, Opzioni, Torna al titolo.
- Salvataggio automatico + 3 slot + salvataggio su file (esporta/importa).
- Opzioni: velocità del testo, comandi per mancini, audio (ancora senza suoni), difficoltà.
- La verifica dei dati controlla anche dialoghi, persone, forzieri e uscite.
- Test automatici `strumenti/prova-menu.mjs` e `strumenti/prova-capitolo1.mjs` (gioca da solo il capitolo).

### Modificato
- La palette ha ora 32 colori (aggiunto il rosa per la criniera di Cassatella).
- Il percorso "tocca per andare" non passa più sopra le porte (prima si poteva entrare per sbaglio nella bottega).

## [0.1.1] - 2026-12-07

### Aggiunto
- Messaggio quando si prova a uscire dalla piazza (Via Etnea, porto): le altre zone arriveranno nelle prossime fasi.
- Suggerimento iniziale "Usa la croce o tocca la mappa".
- Campo `uscite` nelle mappe, per collegare le zone tra loro.
- Pubblicazione su Cloudflare Workers (`wrangler.jsonc`) con richiesta di non indicizzazione ai motori di ricerca.

## [0.1.0] - 2026-12-07 - Fase 1: prototipo

### Aggiunto
- Progetto base: Phaser 3.90 + TypeScript + Vite.
- PWA installabile (manifest, icone, service worker per giocare offline).
- Scala "pixel perfect" a numero intero: larghezza 180 px, altezza da 320 a 400 px secondo il telefono.
  Avviso "gira il telefono" in orizzontale, rispetto delle zone sicure (notch) dell'iPhone.
- Palette unica di 31 colori in `dati/palette.json`.
- Grafica generata in codice da file JSON: 17 tile della piazza, U Liotru, l'Etna, font pixel con lettere accentate.
- Generatore di personaggi dall'aspetto in `dati/personaggi.json`: 4 protagonisti e 4 adulti (9 fotogrammi ciascuno).
- Supporto per sostituire tile, sprite e personaggi con immagini PNG (campo `png`).
- Schermata del titolo.
- Mappa di Catania, piazza del Duomo: Duomo, U Liotru, Fontana dell'Amenano, bottega dei pupi, Pescheria.
- Movimento a griglia di Aurora: croce direzionale touch (multitocco), "tocca per andare" con ricerca del percorso, tastiera.
- Pulsante A provvisorio, che mostra il nome del luogo vicino.
- Galleria dei personaggi (`?galleria`) e avvio rapido (`?salta`).
- Script `npm run verifica`, che controlla i dati e segnala gli errori in italiano.
- Test automatico su 4 telefoni simulati (`strumenti/prova-mobile.mjs`).
