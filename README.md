# Le Leggende di Trinacria

RPG a turni in pixel art, ambientato in una Sicilia fantasy, da giocare sul telefono.
È una PWA: si installa sulla schermata Home e funziona anche offline.

**Stato attuale: Fase 1 (prototipo)**: titolo, piazza del Duomo di Catania, Aurora che cammina con i comandi touch.

---

## Come si gioca (Fase 1)

- **Croce direzionale** (in basso a sinistra): tieni premuto per camminare. Puoi far scivolare il dito per cambiare direzione.
- **Tocca un punto della mappa**: Aurora ci va da sola, girando attorno agli ostacoli.
- **Pulsante A** (in basso a destra): per ora ti dice il nome del luogo vicino (U Liotru, Duomo, Pescheria...).
- Sul computer: frecce della tastiera + barra spaziatrice.

### Installarlo sul telefono

- **Android (Chrome)**: apri il link del gioco → menu ⋮ → *Installa app* (o *Aggiungi a schermata Home*).
- **iPhone (Safari)**: apri il link → pulsante Condividi □↑ → *Aggiungi alla schermata Home*.
  Su iPhone la barra di stato in alto resta visibile: è un limite di Safari.

### Indirizzi speciali (per prove)

- `...?salta`: salta il titolo e va subito sulla mappa.
- `...?galleria`: mostra tutti i personaggi generati, per controllare aspetto e proporzioni.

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
| `node strumenti/prova-mobile.mjs` | Test automatico su telefoni simulati (serve Playwright; avvia prima `npm run anteprima`) |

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
| `dati/mappe/catania.json` | La mappa di Catania |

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
`inizio` è il punto di partenza dell'eroe; `luoghi` sono i nomi mostrati premendo A.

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

## Pubblicarlo online (gratis, con repository privato)

GitHub Pages è gratis solo per repository **pubblici**: il nostro è privato, quindi usiamo **Cloudflare Pages**,
che costruisce e pubblica il gioco da solo a ogni aggiornamento su GitHub.

1. Crea un account gratuito su https://dash.cloudflare.com/sign-up
2. Nel pannello: **Compute (Workers & Pages)** → **Create** → scheda **Pages** → **Connect to Git**.
3. Autorizza GitHub e scegli il repository `leggende-di-trinacria`.
4. Impostazioni di build:
   - *Framework preset*: **None** (oppure *Vite*)
   - *Build command*: `npm run build`
   - *Build output directory*: `dist`
5. **Save and Deploy**. Dopo un paio di minuti il gioco è online su un indirizzo tipo `https://leggende-di-trinacria.pages.dev`.

I nomi dei menu di Cloudflare cambiano spesso: se non trovi una voce, cerca "Pages" nel pannello.
L'indirizzo `.pages.dev` è raggiungibile da chiunque lo conosca, ma non è collegato al codice e non è pubblicizzato.

### Aggiornamenti

Ogni volta che il codice su GitHub cambia, Cloudflare ripubblica da solo. Sul telefono la nuova versione arriva
**alla seconda apertura** del gioco: alla prima il gioco la scarica in sottofondo, alla successiva la usa.
Il numero di versione è scritto in alto nella schermata del titolo.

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
  scene/         ← schermate: Avvio, Titolo, Mappa, Comandi (croce e pulsanti), Galleria
  oggetti/       ← l'eroe che cammina
  sistemi/       ← scala dello schermo, ricerca del percorso, service worker
strumenti/       ← script di supporto (verifica dati, icone, test, modello del service worker)
```

**Tecnologie**: [Phaser 3.90](https://phaser.io) (motore di gioco), TypeScript, [Vite](https://vite.dev).
La risoluzione interna è 180 pixel di larghezza e da 320 a 400 di altezza, secondo il telefono.
È ingrandita sempre di un numero intero di pixel reali, così la pixel art resta nitida.
