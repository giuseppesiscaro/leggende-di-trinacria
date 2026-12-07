# Changelog

Tutte le modifiche rilevanti al gioco, dalla più recente.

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
