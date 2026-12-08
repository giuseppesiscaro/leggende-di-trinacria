# Le Leggende di Trinacria

> **Ramo `nuova-versione` — prototipo azione (prova 4: il capitolo 1, Catania).** Su questo ramo la pagina del gioco apre il **prototipo
> in tempo reale** (stile action a stanze, ispirato a Soul Knight, tutto disegnato da zero). La versione a turni
> resta su `main` ed è quella pubblicata. Il codice del gioco a turni è ancora qui (`src/main.ts` e scene), ma non viene avviato.
>
> **La prova 4**: la storia riparte **dal capitolo 1**, come nel gioco a turni, con i **testi originali**
> (cambiate solo le spiegazioni dei comandi e la frase finale). Nella schermata iniziale **Si parte da: Capitolo 1**
> (l'inizio della storia), **Fiumicino** o **Stretto**. Il capitolo 1 si gioca **tutto con Aurora**.
> - **Piazza del Duomo**: il Liotru, la facciata del Duomo, l'Amenano, le bancarelle del pesce. Ci sono Za' Pina, Gnazio,
>   Antonio e Carla; da lì si va in **Via Etnea** (Don Saro, Isabella, il turista), nella **bottega dei pupi** di Mastro Turi
>   e nell'**armeria** di Mastro Nino. I cugini trovati non giocano al posto di Aurora: si chiamano col tasto **AIUTO**.
> - **L'armeria è un negozio semplice**: arancino (+3 vita), scudo in più, cuore in più, pagati in tarì.
> - **Le Terme sotto il Duomo** (sette stanze): buie finché non si accendono le torce, poi pupi stregati, lapilli che saltano,
>   vampate che sparano fiammelle, scarrafuni che zigzagano. Si trova **Sole** (si chiama con AIUTO: gira la coda e stordisce),
>   c'è la sorgente che cura e alla fine il boss **Turbine di Sabbia** (anelli di granelli, spirale, carica contro i muri).
> - Tornati in piazza, il Liotru chiude il capitolo. I capitoli 2 (Aci Trezza) e 3 (Arcile) non sono ancora fatti in tempo reale:
>   per ora dopo il capitolo 1 compare il riquadro di fine.
> - Sopra le porte della piazza c'è il cartello (Via Etnea, Pupi, Armeria).
> - In fondo alla schermata iniziale c'è la versione ("Prova 4 - aggiornata il …"): se la data è vecchia, il telefono ha ancora
>   la copia precedente: l'aggiornamento si scarica in sottofondo, basta chiudere e riaprire il gioco.
>
> **La prova 3**: dopo la festa a Fiumicino si parte per lo **Stretto di Messina**. Nella schermata iniziale si può
> scegliere **Si parte da: Fiumicino** (tutta la storia) o **Stretto** (direttamente il livello nuovo).
> - **Torre Faro**: il paese da esplorare, col Pilone, la passerella del pesce spada, i laghetti e le casette.
>   Ci sono zio Peppe, zia Sarah, Za Nunzia (cura), Nonna Tindara (racconta il cuntu di Colapesce) e il Capitano Ninu,
>   che dà il giubbotto di salvataggio: senza, il cancello verso la costa non si apre.
> - **La costa**: sei stanze (spiaggia, reti dei pescatori, barca rovesciata con la sorgente e la Fata Morgana, scogli,
>   faro di Capo Peloro, gorgo di Cariddi) con **nemici nuovi**: granchi che scattano di lato e pizzicano, gabbiani che
>   girano in tondo e poi si tuffano, meduse lente che danno la scossa tutt'intorno.
> - **Cariddi** è il boss: un gorgo fermo al centro che risucchia, spara gocce in cerchio e chiama meduse.
>   Dopo, nella grotta, **Colapesce** dà il premio e indica le Isole Eolie.
> - **Dialoghi più corti**: anche quelli del capitolo 4 sono stati accorciati (dopo la prova dei ragazzi: "troppo lunghi").
>
> **La prova 2**: il capitolo di Fiumicino rifatto in tempo reale, con i dialoghi del capitolo 4 (ora in versione breve).
> - **Fiumicino**: si arriva in aereo; in piazza ci sono zio Peppe, zia Sarah, Sora Nina (bar), Livia l'archeologa, il pilota e,
>   vicino al cancello del parco, Sor Settimio. Vicino a una persona il tasto d'attacco diventa **Parla**.
>   Il cancello del parco si apre solo col permesso di Sor Settimio.
> - **Porto di Traiano**: sette stanze collegate da porte (ingresso, magazzini, lago esagonale, fontana, sala della legione,
>   sala del Centurione, sala del mosaico). Nelle stanze con i nemici **le porte si chiudono** finché non si ripulisce.
>   La **minimappa** in alto a destra mostra le stanze viste, quella dove sei e quelle accanto ancora da scoprire.
> - Forzieri (tarì, e un **elmo di bronzo** che dà un cuore in più), la **fontana** che cura (si può tornare a bere),
>   il **Centurione** alla fine, poi il mosaico di Tifeo da svelare e la festa al bar di Sora Nina a Fiumicino.
> - Vita, scudo ed energia passano da una stanza all'altra. Se il tuo cugino cade si riprova la stanza dalla porta da cui eri entrato
>   (con almeno metà della vita).
>
> **Comandi**: all'inizio si sceglie il cugino (scheda con vita, attacco, velocità, distanza, arma e abilità), poi la difficoltà.
> - **Pollice sinistro**: joystick (compare dove appoggi il dito). **Pollice destro**: tieni premuto per attaccare, la mira è automatica.
> - **Tasto arancio**: abilità (costa energia; le gocce blu la ricaricano).
> - **AIUTO**: tre bolle con gli altri cugini; quello che tocchi arriva, usa subito la sua abilità e combatte con te per 10 secondi.
>   Si può richiamare ogni 20 secondi.
> - Aurora: palla di fuoco che esplode, *Pioggia di lapilli*. Carla: **pugnale, solo corpo a corpo** (para i pilum), *Scatto furtivo*.
>   Antonio: pallone che rimbalza, *Windmill*. Isabella su Cassatella: scintille che attraversano, *Corno curativo*.
> - Nei dialoghi si tocca lo schermo per andare avanti.
> - Sul computer: WASD/frecce, J o spazio per attaccare e parlare, K abilità, L aiuto (poi 1-2-3), ESC pausa. Nella scelta: frecce e Invio.
>
> Dove sono le cose: regole (danni, vita, difficoltà) in cima a `src/azione/ScenaStanza.ts`; stanze, porte, nemici e personaggi
> in `src/azione/aree.ts`; pittura delle stanze in `src/azione/stanza.ts`; sprite in `src/azione/sprite.ts`; interfaccia e minimappa
> in `src/azione/Hud.ts`. I dialoghi sono quelli di `dati/dialoghi/capitolo4.json`, mostrati con la scena `Dialogo` del gioco a turni.
> Prove automatiche (con l'anteprima avviata): `node strumenti/prova-azione.mjs normale carla` (il pilota automatico gioca tutta la prova; aggiungi `cap1` per il capitolo 1 o `stretto` per lo Stretto,
> dialoghi compresi) e `node strumenti/prova-azione-tocchi.mjs` (scelta, dialoghi, joystick e attacco insieme, Parla, cancello, porte, aiuto, pausa, Stretto, capitolo 1).
> Le prove del gioco a turni (`prova-capitolo*.mjs`) funzionano solo su `main`.

RPG a turni in pixel art, ambientato in una Sicilia fantasy, da giocare sul telefono.
È una PWA: si installa sulla schermata Home e funziona anche offline.

**Stato attuale: versione 0.6 (Fase 4, contenuti)**: i capitoli 1, 2, 3 e 4 sono giocabili dall'inizio alla fine. Catania (piazza del Duomo, Via Etnea, bottega dei pupi, armeria), i quattro cugini che si riuniscono, i sotterranei con il primo Guardiano; poi Aci Trezza, il cane Ciro e Polifemo, il ciclope triste; poi Arcile, la grotta marina e U Purpu, il polpo gigante che ha rapito zio Ale e zia Vale; infine il volo per Fiumicino, zio Peppe e zia Sarah, i resti del porto romano di Claudio e Traiano e il mosaico che svela il colpevole. Tarì, equipaggiamento, negozi, mappa della Sicilia e percentuale di completamento. Musica ed effetti sonori chiptune.

---

## Come si gioca

- **Croce direzionale** (in basso a sinistra): tieni premuto per camminare. Puoi far scivolare il dito per cambiare direzione.
- **Tocca un punto della mappa**: il gruppo ci va da solo, girando attorno agli ostacoli.
  Se tocchi una persona o un forziere, ci si avvicina e ci parla / lo apre.
- **Pulsante A** (in basso a destra): parla con chi hai davanti, apri forzieri, guarda le cose (U Liotru, la fontana, le bancarelle...).
- **Pulsante ≡** (sopra la A): menu. Nei dialoghi **tocca lo schermo** per andare avanti.
- Sul computer: frecce + barra spaziatrice (A) + ESC (menu).

**Capitolo 1**: trova Antonio, Carla e Isabella (una è in Via Etnea, a nord della piazza).
Quando il gruppo è completo succede qualcosa in piazza... U Liotru apre la strada per i sotterranei:
lì ci sono le battaglie, Sole (un golden retriever che diventa vostro aiutante), una sorgente che cura tutti
e, in fondo, il Guardiano. Poi si torna dal Liotru per la fine del capitolo. Ci sono anche la bottega dei pupi
di Mastro Turi (la porta sotto l'insegna), l'armeria di Mastro Nino (la porta sotto l'insegna con spada e scudo) e diversi forzieri.

**Capitolo 2**: U Liotru vi fa accompagnare ad Aci Trezza da Zu Tano, col suo carretto (e col mulo Ferrari).
Polifemo lancia massi sulle barche dei pescatori: parlate con Zu Alfio sul pontile, trovate Ciro (il cane di Nedda,
nascosto sotto le reti) e salite con lui sulla scogliera fino alla grotta del ciclope. Zu Tano vi riporta a Catania quando volete.

**Capitolo 3**: finito il capitolo 2, Zu Tano (o U Liotru) vi porta ad **Arcile**, un villaggio di mare a sud di Catania.
Zio Ale e zia Vale sono spariti col loro pedalò: chiedete in paese (Rosalia, in spiaggia, ha visto tutto) ed entrate nella
grotta marina tra gli scogli a nord. Meduse, murene, scorfani e pesci palla sorvegliano i passaggi; la Murena gigante fa la
guardia a zio Ale (Carla può provare a passare di nascosto), e in fondo U Purpu tiene prigioniera zia Vale.
Zio Ale e zia Vale diventano aiutanti. Al chiosco di Donna Carmela si comprano armi e armature nuove.

**Capitolo 4**: finito il capitolo 3, Zu Tano (o U Liotru) vi porta all'aeroporto di Catania e si vola a **Fiumicino**, vicino a Roma,
dove vi aspettano **zio Peppe e zia Sarah**. La sabbia rossa di Scirocco ha svegliato statue e anfore nel parco archeologico dei
**Porti di Claudio e Traiano**: fatevi aprire il cancello da Sor Settimio, il custode, attraversate le rovine attorno al lago esagonale
e battete il Centurione di bronzo. Nella sala del mosaico scoprirete chi c'è dietro Scirocco e i guai dell'Etna.
Al bar di Sora Nina si comprano supplì, maritozzi e l'equipaggiamento del quarto livello; il pilota vi riporta a Catania.

### Tarì, equipaggiamento e negozi

- I **tarì** (le monete dell'antico Regno di Sicilia) li lasciano i nemici e si trovano nei forzieri.
- All'**armeria** di Mastro Nino (piazza del Duomo), alla **bottega di Za' Concetta** (Aci Trezza), al **chiosco di Donna Carmela** (Arcile) e al **bar di Sora Nina** (Fiumicino) si compra e si vende
  (a metà prezzo). Dopo la fine del capitolo 1 Mastro Nino ha merce nuova.
- Ogni eroe ha tre posti: **arma** (ognuno la sua), **armatura** e **accessorio** (per tutti). Si cambiano dal menu, *Equipaggia*:
  la descrizione mostra di quanto cambiano le statistiche (es. "MAG 15>19").

### La mappa e il completamento

Dal menu, *Mappa* mostra la Sicilia: il punto rosso è dove siete, quelli dorati i luoghi già visitati, quelli grigi
i luoghi ancora da scoprire (toccali per sapere cosa sono). Sotto c'è l'**obiettivo** attuale, se non sapete cosa fare.

La **percentuale di completamento** (nel menu, sulla mappa e nei salvataggi) vale per l'80% la storia
(10% per ognuno degli 8 capitoli) e per il 20% gli extra: forzieri aperti, parole del dizionario e aiutanti trovati.
Attenzione: quando arrivano nuovi capitoli con nuovi forzieri e parole, la parte "extra" può scendere un po'.

### Le battaglie

Si combatte quando si tocca un nemico sulla mappa (alcuni ti vengono incontro). I nemici non si fanno male:
quando perdono, *svaniscono o tornano buoni*.

- **In alto** c'è l'ordine dei turni: chi è più veloce agisce prima. Il ritratto illuminato è chi agisce adesso.
- **Comandi**: *Attacca*, *Abilità* (consumano PE), *Oggetti* (arancini, granite...), *Difendi* (dimezza i danni fino al tuo prossimo turno),
  *Aiuto* e *Fuga* (non funziona con i Guardiani). Per scegliere il bersaglio tocca la lista oppure direttamente il nemico.
- **Leggere prima di scegliere**: nelle liste di abilità e oggetti, il primo tocco mostra la descrizione (l'effetto è scritto
  per primo, es. "Ridà 40 PV."), il secondo tocco la sceglie. I messaggi della battaglia restano fermi finché non tocchi lo schermo
  (il segno ~ in fondo al messaggio). Chi preferisce i messaggi che scorrono da soli può scegliere *Opzioni > Battaglie: Automatici*.
- **PV** (punti vita) e **PE** (punti energia). Un eroe a 0 PV è KO: Isabella può rianimarlo con *Soffio vitale*.
  Dopo una vittoria chi era KO si rialza con 1 PV.
- **Elementi**: Fuoco, Acqua, Vento, Pietra. Ogni nemico ha debolezze (danni ×1,5) e resistenze (danni ×0,5).
- **Stati**: stordito (salta il turno), accecato (spesso manca il colpo), scottato (perde PV ogni turno), difesa su, attacco su, invisibile.
- **Aiutanti**: la barra *Aiuto* si riempie di uno a ogni turno; quando è piena (4) l'aiutante interviene.
  Sole (golden retriever) dà un *Colpo di coda* che stordisce sempre un nemico. Gli aiutanti salgono di livello usandoli.
  Ciro (capitolo 2) fa un *Abbaio tonante* che può stordire tutti i nemici. Zio Ale (capitolo 3) fa un *Tuffo a bomba* su tutti i nemici,
  zia Vale offre la *Merenda della zia* che cura tutto il gruppo. Zio Peppe (capitolo 4) attacca col *Racconto infinito*
  (i nemici si addormentano: spesso li stordisce tutti), zia Sarah con la *Grinta della zia* (tutti attaccano più forte per qualche turno). In battaglia ne vengono al massimo **due**: si scelgono dal menu *Gruppo*
  (quando ne arriva uno nuovo prende il posto di quello scelto da più tempo).
  **Fuori dalle battaglie**, se Ciro è nel gruppo, quando toccate un nemico debole (pecore, gabbiani) potete farlo
  scappare con un abbaio: niente battaglia, ma niente esperienza né tarì.
- **Guardiani** (i boss): sono più resistenti (il primo agisce due volte per turno), dopo uno stordimento ne sono immuni per qualche turno,
  e gli aiutanti fanno metà danni.
- **Livelli**: vincendo si guadagna esperienza; salendo di livello aumentano le statistiche e si imparano nuove abilità.
- **Sconfitta**: si può *riprovare la battaglia* o tornare al titolo: in tutti e due i casi oggetti, PV e PE tornano com'erano prima dello scontro.
  Anche se l'app si chiude a metà battaglia, si riparte da prima dello scontro.

Prima di ogni battaglia il gioco salva in automatico.

**Menu ≡**
- *Gruppo*: tocca un personaggio per farlo camminare davanti; tocca un aiutante per portarlo in battaglia o lasciarlo a riposo.
- *Zaino*: gli oggetti raccolti e i tarì, con la descrizione. Il **cibo si può usare anche qui**, fuori dalla battaglia:
  tocca l'oggetto, poi chi lo mangia (primo tocco: vedi di quanto salgono PV o PE; secondo tocco: lo usa).
- *Equipaggia*: armi, armature e accessori di ogni eroe.
- *Mappa*: la mappa della Sicilia, l'obiettivo attuale e il completamento.
- *Dizionario*: le parole siciliane incontrate, con il significato.
- *Salva*: 3 slot, più **Salva su file** (sul telefono apre "Condividi": puoi salvarlo in File, Drive, WhatsApp...).
- *Carica*: salvataggio automatico, 3 slot, oppure **Carica da file**.
- *Opzioni*: difficoltà, velocità del testo, comandi per mancini, messaggi delle battaglie (a tocco o automatici), audio (musica ed effetti, si/no).
  Su iPhone, se l'interruttore laterale del silenzioso è attivo, il gioco potrebbe non suonare.

**Salvataggio automatico**: avviene a ogni cambio di zona, dopo ogni dialogo, all'apertura del menu e quando
si chiude o si nasconde l'app. Al titolo, *Continua* riprende da lì. I salvataggi stanno nel browser del telefono:
se si cancellano i dati del sito si perdono, per questo c'è *Salva su file*.

### Installarlo sul telefono (solo se pubblicato online, vedi sotto)

- **Android (Chrome)**: apri il link del gioco → menu ⋮ → *Installa app* (o *Aggiungi a schermata Home*).
- **iPhone (Safari)**: apri il link → pulsante Condividi □↑ → *Aggiungi alla schermata Home*.
  Su iPhone la barra di stato in alto resta visibile: è un limite di Safari.

### Indirizzi speciali (per prove)

- `...?salta`: salta il titolo e l'introduzione e inizia una partita di prova (attenzione: sostituisce il salvataggio automatico).
- `...?galleria`: mostra tutti i personaggi generati, per controllare aspetto e proporzioni.
- `...?battaglia=lapillo,vampata`: inizia subito una battaglia di prova con quei nemici (massimo 3) e il gruppo completo.
  Si può aggiungere `&livello=5` (livello degli eroi), `&aiuto=4` (barra Aiuto già piena) e `&boss` (battaglia contro un Guardiano,
  es. `?battaglia=turbine&boss&livello=5`). Nemici: `lapillo`, `vampata`, `scarrafuni`, `pupo_stregato`, `turbine`, `granchio`, `gabbiano`, `riccio`, `pecora`, `polifemo`.
  Anche questo sostituisce il salvataggio automatico.

---

## Avviarlo sul computer (sviluppo)

Serve [Node.js](https://nodejs.org) versione 22 o successiva.

```bash
npm install        # solo la prima volta
npm run dev        # avvia il gioco su http://localhost:5173
```

`npm run dev` mostra anche un indirizzo tipo `http://192.168.x.x:5173`: se il telefono è sulla stessa Wi-Fi
lo puoi aprire da lì (in questa modalità il gioco non funziona offline e non si installa: è normale).

Altri comandi:

| Comando | A cosa serve |
|---|---|
| `npm run verifica` | Controlla i file di dati e il codice, senza costruire niente |
| `npm run build` | Prepara la versione da pubblicare nella cartella `dist/` |
| `npm run anteprima` | Prova la versione di `dist/` (con modalità offline) su http://localhost:4173 |
| `npm run icone` | Rigenera le icone dell'app dallo sprite dell'Etna |
| `npm run simula` | Simula migliaia di partite (battaglie obbligatorie dei capitoli 1, 2 e 3) per ogni difficoltà e stampa quanti superano ogni Guardiano (per bilanciare) |
| `node strumenti/prova-mobile.mjs` | Test automatico su telefoni simulati (serve Playwright; avvia prima `npm run anteprima`) |
| `node strumenti/prova-capitolo1.mjs` | Gioca da solo tutto il capitolo 1, battaglie comprese (qualche minuto); alla fine salva `fine-capitolo1.json` nella cartella degli screenshot |
| `node strumenti/prova-capitolo2.mjs` | Riparte da quel salvataggio e gioca tutto il capitolo 2 (va lanciato dopo il precedente); alla fine salva `fine-capitolo2.json` |
| `node strumenti/prova-capitolo3.mjs` | Riparte da `fine-capitolo2.json` e gioca tutto il capitolo 3, compreso l'uso di un oggetto dallo Zaino; alla fine salva `fine-capitolo3.json` |
| `node strumenti/prova-capitolo4.mjs` | Riparte da `fine-capitolo3.json` e gioca tutto il capitolo 4 (volo, Fiumicino, Porti di Claudio e Traiano); alla fine salva `fine-capitolo4.json` |
| `node strumenti/prova-battaglia.mjs` | Prova tre battaglie su schermi di misure diverse e salva gli screenshot |

---

## Modificare il gioco senza toccare il codice

Tutto quello che si può cambiare sta nella cartella **`dati/`**. Dopo ogni modifica esegui `npm run verifica`:
se hai sbagliato qualcosa (una riga troppo corta, un colore inesistente...) ti dice esattamente dove.

| File | Cosa contiene |
|---|---|
| `dati/palette.json` | I colori del gioco (massimo 32). Ognuno ha un **carattere** (usato nei disegni), un **nome** e un'**ombra** |
| `dati/personaggi.json` | Aspetto di protagonisti e aiutanti: altezza, capelli, occhiali, barba, colori |
| `dati/grafica/tile.json` | I disegni dei tile 16×16 della mappa |
| `dati/grafica/sprite.json` | Disegni più grandi (U Liotru, l'Etna del titolo) |
| `dati/grafica/font.json` | Il font pixel (lettere disegnate con `#`) |
| `dati/npc.json` | Aspetto delle altre persone (Za Pina, Don Saro...) e dei personaggi speciali (U Liotru) |
| `dati/dialoghi/capitolo1.json` | Tutti i dialoghi del capitolo 1 (spiegazione dei comandi nel campo `_nota`) |
| `dati/dialoghi/capitolo2.json` | I dialoghi del capitolo 2 (Aci Trezza). Un dialogo può far viaggiare il gruppo con l'evento `viaggio:<mappa>:<x>:<y>:<direzione>` e aprire un negozio con `negozio:<id>` |
| `dati/dialoghi/capitolo3.json` | I dialoghi del capitolo 3 (Arcile). Nel dialogo prima di uno scontro, `"imposta": "evita_scontro"` fa evitare la battaglia (il nemico sparisce senza dare esperienza) |
| `dati/dialoghi/capitolo4.json` | I dialoghi del capitolo 4 (Fiumicino e i Porti di Claudio e Traiano) |
| `dati/oggetti.json` | Gli oggetti (arancino, cannolo, granita...) con nome e descrizione |
| `dati/glossario.json` | Le parole siciliane e il loro significato |
| `dati/mappe/*.json` | Le mappe: piazza del Duomo, Via Etnea, bottega dei pupi, armeria, sotterranei, Aci Trezza, scogliera, Arcile, grotta marina, Fiumicino, Porti di Claudio e Traiano (con i nemici; `"debole": true` = Ciro lo fa scappare). Le condizioni si possono unire con `&` (es. `"purpu_sconfitto & !capitolo3_fine"`) |
| `dati/equipaggiamento.json` | Armi, armature e accessori: bonus alle statistiche, chi li può usare, prezzo |
| `dati/negozi.json` | Cosa vendono l'armeria e la bottega (anche merce che compare più avanti nella storia) e i prezzi del cibo |
| `dati/mondo.json` | La mappa della Sicilia (luoghi e capitoli), gli obiettivi mostrati nel menu e i pesi della percentuale di completamento |
| `dati/battaglia/eroi.json` | Statistiche degli eroi, crescita per livello, abilità e a che livello si imparano, esperienza per livello |
| `dati/battaglia/abilita.json` | Le abilità (di eroi e nemici): costo in PE, bersaglio, potenza, elemento, stati |
| `dati/battaglia/nemici.json` | I nemici: statistiche, debolezze, resistenze, esperienza, tarì e oggetti che lasciano |
| `dati/battaglia/aiutanti.json` | Gli aiutanti (Sole, Ciro, zio Ale, zia Vale) e quanto serve per riempire la barra Aiuto. `bersaglio: "tutti_alleati"` = cura tutto il gruppo; `personaggio: true` = in battaglia compare il personaggio disegnato |
| `dati/musica.json` | Le musiche chiptune, scritte come note (es. `A4:.5`) |

### Cambiare l'aspetto di un personaggio

In `dati/personaggi.json` ogni personaggio ha un blocco `aspetto`. Esempio:

```json
"altezza": 24,                 // in pixel, da 16 a 28
"corporatura": "snella",       // snella | robusta
"capelli": "ricci",            // ricci | ricci_lunghi | lisci_lunghi | spazzola
"coloreCapelli": "castano",    // un NOME di colore della palette
"occhiali": "rosso_scuro",     // colore della montatura, oppure null (senza occhiali)
"barba": false,
"vestito": "tunica",           // tunica | maglia | armatura
"coloreVestito": "viola",
"dettaglio": "arancio",        // sciarpa, cintura, righe o stemma
"righe": false,                // maglia a righe verticali
"pantaloni": "viola_scuro",
"scarpe": "legno_scuro"
```

Lo sprite viene ridisegnato da solo. Controlla il risultato con `?galleria`.

### Disegnare un tile o uno sprite

Un disegno è una lista di righe di testo: ogni carattere è un pixel, con il colore indicato in `palette.json`
(`.` = trasparente). Per esempio `"KKKKgggg"` sono 4 pixel di basalto scuro e 4 di basalto.
Un tile deve avere esattamente 16 righe da 16 caratteri.

Scorciatoie:
- `"da": "basolato", "sostituisci": {"g": "w"}` → copia il tile *basolato* cambiando i colori.
- `"base": "basolato"` + `"disegno"` → disegna sopra il *basolato* (i `.` lasciano vedere il tile sotto).

### Modificare la mappa

In `dati/mappe/catania.json`, `righe` è la mappa vista dall'alto: un carattere per tile.
La `legenda` dice quale tile corrisponde a ogni carattere (es. `"T": "tetto"`). Tutte le righe devono essere lunghe uguali.
`inizio` è il punto di partenza dell'eroe. Altri campi:
- `uscite`: collegamenti con altre mappe (`bordo` = uscendo dal bordo, `calpesta` = passando sopra una porta).
- `npc`: le persone, con posizione, dialogo e `condizione` (es. `"!gruppo:carla"` = c'è solo finché Carla non è nel gruppo).
- `forzieri`: posizione e contenuto. `interazioni`: zone che si possono "guardare" con A.

### Sostituire la grafica con immagini PNG vere

Ogni tile, sprite e personaggio accetta un campo facoltativo `"png"`:

1. Metti l'immagine nella cartella `public/` (es. `public/grafica/aurora.png`).
2. Aggiungi `"png": "grafica/aurora.png"` al personaggio (o al tile o allo sprite) nel JSON.

Formati richiesti:
- **tile**: 16×16 pixel;
- **sprite**: le stesse dimensioni indicate da `larghezza` e `altezza`;
- **personaggio**: una striscia orizzontale di 9 fotogrammi da 16×28 pixel (144×28 in tutto), in quest'ordine:
  giù (fermo, passo 1, passo 2), su (fermo, passo 1, passo 2), destra (fermo, passo 1, passo 2).
  La camminata verso sinistra si ottiene specchiando quella verso destra.

Se un PNG manca, la console del browser lo segnala e il gioco usa il disegno in codice.

---

## Giocare sul telefono in locale (senza pubblicarlo online)

1. Sul computer, nella cartella del gioco: `npm install` (solo la prima volta), poi `npm run build` e `npm run anteprima`.
2. Il terminale mostra un indirizzo tipo `Network: http://192.168.1.23:4173/`.
3. Con il telefono **sulla stessa Wi-Fi** del computer, apri quell'indirizzo nel browser.
4. Il computer deve restare acceso con il comando in funzione mentre si gioca. Per fermarlo: `Ctrl+C`.

**Limite importante**: aperto così (indirizzo `http://` della rete di casa), il gioco **non si installa come app
e non funziona offline**. Per motivi di sicurezza, i browser lo permettono solo ai siti `https://`.
Si gioca comunque normalmente nel browser del telefono.
Se il firewall del computer blocca la connessione, consenti l'accesso a Node.js sulle reti private.

### Pubblicarlo online (facoltativo, per il futuro)

Per avere l'icona sulla Home e il gioco offline serve un indirizzo `https://`. Un'opzione gratuita compatibile
con i repository privati è **Cloudflare Pages** (build command `npm run build`, cartella `dist`).
Nota: GitHub Pages è gratis solo per i repository pubblici.

---

## Struttura del codice

```
dati/            ← i file JSON modificabili (vedi sopra)
public/          ← file copiati così come sono (manifest, icone, eventuali PNG)
src/
  main.ts        ← avvio di Phaser e scala "pixel perfect"
  config.ts      ← costanti (risoluzione, dimensione tile, velocità)
  dati.ts        ← raccoglie i JSON
  grafica/       ← generazione della grafica in codice (palette, tile, sprite, personaggi, font)
  scene/         ← schermate: Avvio, Titolo, Mappa, Comandi, Dialogo, MenuPausa (anche negozi), MappaMondo, Battaglia, Galleria
  battaglia/     ← motore delle battaglie (regole, senza grafica: si può simulare) e progressione (livelli)
  oggetti/       ← personaggi che camminano (Figura) e l'eroe con il gruppo che lo segue (Eroe)
  ui/            ← finestre e liste toccabili
  sistemi/       ← stato e salvataggi, interprete dei dialoghi, completamento, audio, scala, percorso, service worker
strumenti/       ← script di supporto (verifica dati, icone, test, modello del service worker)
```

**Tecnologie**: [Phaser 3.90](https://phaser.io) (motore di gioco), TypeScript, [Vite](https://vite.dev).
La risoluzione interna è 180 pixel di larghezza e da 320 a 400 di altezza, secondo il telefono.
È ingrandita sempre di un numero intero di pixel reali, così la pixel art resta nitida.
