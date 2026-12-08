// Test automatico (sviluppo, richiede Playwright). Gioca da solo il capitolo 2: parte dal salvataggio di fine capitolo 1
// (creato da prova-capitolo1.mjs), va ad Aci Trezza col carretto, trova Ciro, sale sulla scogliera, batte Polifemo,
// lo fa diventare amico, chiude il capitolo e torna a Catania (salva fine-capitolo2.json per il capitolo 3).
// Avvia prima "npm run anteprima", poi: node strumenti/prova-capitolo2.mjs [indirizzo] [cartella-screenshot] [salvataggio.json]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { creaBot } from './bot-gioco.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const URL_GIOCO = process.argv[2] ?? 'http://localhost:4173/';
const OUT = process.argv[3] ?? 'test-screenshot';
const SALVATAGGIO = process.argv[4] ?? `${OUT}/fine-capitolo1.json`;
mkdirSync(OUT, { recursive: true });
const iniziale = readFileSync(SALVATAGGIO, 'utf8');
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices['Galaxy S8'] });
const page = await ctx.newPage();
const errori = [];
page.on('pageerror', (e) => errori.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver')) errori.push(m.text()); });
const esiti = [];
const ok = (c, msg) => { esiti.push(!!c); console.log(`${c ? '✓' : '✗'} ${msg}`); };
const { tapRiga, dialogo, dial, m, vai, parla, tieni, battaglie, gestisci, salv, faccia, premi, fermo } = creaBot(page, ok, OUT);
const posNpc = (id) => page.evaluate((id) => { const n = window.__trinacria.scene.getScene('Mappa').npc.find((x) => x.def.id === id); return n ? { x: n.figura.tx, y: n.figura.ty } : null; }, id);

// Salvataggio di fine capitolo 1 (iniettato una volta sola: il salvataggio automatico poi lo aggiorna)
await page.addInitScript((s) => { if (!sessionStorage.getItem('iniettato')) { sessionStorage.setItem('iniettato', '1'); localStorage.setItem('trinacria-auto', s); } }, iniziale);
await page.goto(URL_GIOCO);
await page.waitForFunction(() => window.__trinacria?.scene.isActive('Titolo'));
await page.waitForTimeout(300);
await tapRiga('Titolo', 0); // Continua
await page.waitForFunction(() => window.__trinacria.scene.isActive('Mappa'));
await page.waitForTimeout(800);
ok((await m()).mappa === 'catania', `si riparte da Catania: ${JSON.stringify(await m())}`);

// ---- U Liotru: prima "Non ancora", poi "Partiamo!"
await parla(11, 13, [1]);
ok((await m()).mappa === 'catania', 'con "Non ancora" si resta in piazza');
await parla(11, 13, [0]);
await page.waitForTimeout(800);
await gestisci();
ok((await m()).mappa === 'aci_trezza', `arrivati ad Aci Trezza: ${JSON.stringify(await m())}`);
ok((await salv()).flag.arrivati_trezza, 'dialogo di arrivo (massi in mare)');
await page.screenshot({ path: `${OUT}/c2-01-trezza.png` });

// ---- Pescatori, Nedda, sentiero chiuso
await parla(18, 15, []);
ok((await salv()).flag.pescatori_parlato, 'Zu Alfio racconta di Polifemo');
// Nedda gironzola: ci si avvicina finché non è davvero accanto, poi le si parla
let nedda = await posNpc('nedda');
for (let k = 0; k < 6; k++) {
  await vai(nedda.x, nedda.y, 1);
  const qui = await m(); nedda = await posNpc('nedda');
  if (Math.abs(qui.x - nedda.x) + Math.abs(qui.y - nedda.y) === 1) break;
}
await parla(nedda.x, nedda.y, []);
await vai(4, 0); await tieni('ArrowUp', 500);
ok((await m()).mappa === 'aci_trezza', 'senza Ciro il sentiero a nord è chiuso');

// ---- Ciro: arancino (non basta), poi il pallone di Antonio
await parla(14, 19, [1]);
ok(!(await salv()).flag['aiutante:ciro'], 'con l\'arancino Ciro non esce');
await parla(14, 19, [2]);
ok((await salv()).flag['aiutante:ciro'], 'col pallone di Antonio Ciro si unisce');
await page.screenshot({ path: `${OUT}/c2-02-ciro.png` });

// ---- Bottega di Za' Concetta: il negozio si apre e si chiude
await vai(8, 13, 0); await faccia('ArrowUp'); await page.keyboard.press('Space'); await page.waitForTimeout(300);
let negozio = false;
for (let k = 0; k < 200; k++) {
  if (await page.evaluate(() => window.__trinacria.scene.isActive('MenuPausa'))) {
    negozio = true; await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/c2-03-bottega.png` });
    await page.keyboard.press('Escape'); await page.waitForTimeout(300); continue;
  }
  const d = await dial(); if (!d.attivo) break;
  await page.keyboard.press('Space'); await page.waitForTimeout(120);
}
ok(negozio && !(await dial()).attivo, 'la bottega di Za\' Concetta si apre e si chiude');

// ---- Gabbiani del porto: Ciro li fa scappare senza combattere
const nBatt = battaglie.length;
await vai(15, 12, 0); await faccia('ArrowUp'); await premi();
const f1 = await salv();
ok(f1.flag['nemico:aci_trezza:gabbiani_porto'] && battaglie.length === nBatt, `l'abbaio di Ciro fa scappare i gabbiani (battaglie: ${battaglie.length - nBatt})`);

// ---- Scogliera
await vai(4, 0); await tieni('ArrowUp', 500); await page.waitForTimeout(700); await gestisci();
ok((await m()).mappa === 'scogliera', `sulla scogliera: ${JSON.stringify(await m())}`);
await page.screenshot({ path: `${OUT}/c2-04-scogliera.png` });
// Le tre strettoie sorvegliate: si combatte per forza
await vai(9, 28, 0); await faccia('ArrowUp'); await premi();
ok((await salv()).flag['nemico:scogliera:granchi'], 'strettoia 1: granchi');
await vai(10, 17, 0); await faccia('ArrowUp'); await premi();
ok((await salv()).flag['nemico:scogliera:misti_strettoia'], 'strettoia 2: granchio, gabbiano e pecora');
await vai(8, 8, 0); await faccia('ArrowUp'); await premi();
ok((await salv()).flag['nemico:scogliera:guardia'], 'strettoia 3: la guardia sotto la grotta');
await vai(11, 6, 0); await faccia('ArrowUp'); await premi(); // pozza: cura
const pv = Object.values((await salv()).eroi).map((e) => e.pv);
console.log('  battaglie sulla salita:', JSON.stringify(battaglie.slice(nBatt)), 'PV dopo la pozza', JSON.stringify(pv));
await vai(8, 4, 0); await page.screenshot({ path: `${OUT}/c2-05-polifemo.png` }); await faccia('ArrowUp'); await premi();
const f2 = await salv();
ok(f2.flag['nemico:scogliera:polifemo'], `Polifemo sconfitto (battaglie: ${JSON.stringify(battaglie.slice(nBatt))})`);
ok(f2.flag.polifemo_amico && f2.inventario.sabbia_rossa === 1, `Polifemo diventa amico e regala la sabbia rossa`);
console.log('  livelli:', Object.entries(f2.eroi).map(([k, e]) => `${k} ${e.livello}`).join(', '));
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/c2-06-polifemo-amico.png` });
await parla(7, 3, []);

// ---- Ritorno al porto e fine capitolo
await vai(8, 39); await tieni('ArrowDown', 600); await page.waitForTimeout(700); await gestisci();
ok((await m()).mappa === 'aci_trezza', `tornati in paese: ${JSON.stringify(await m())}`);
const tariPrima = (await salv()).tari;
await parla(18, 15, []);
const f3 = await salv();
ok(f3.flag.capitolo2_fine && f3.tari === tariPrima + 150, `fine capitolo 2 (tarì ${tariPrima} → ${f3.tari})`);
await page.screenshot({ path: `${OUT}/c2-07-fine.png` });

// ---- Carretto di Zu Tano: ritorno a Catania (scelte: Arcile, Catania, Restiamo)
await parla(6, 26, [1]);
await page.waitForTimeout(800); await fermo();
ok((await m()).mappa === 'catania', `tornati a Catania col carretto: ${JSON.stringify(await m())}`);
writeFileSync(`${OUT}/fine-capitolo2.json`, JSON.stringify(await salv())); // usato da prova-capitolo3.mjs
ok(errori.length === 0, `errori: ${JSON.stringify(errori)}`);
await b.close();
process.exit(esiti.includes(false) ? 1 : 0);
