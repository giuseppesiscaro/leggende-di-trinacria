// Test automatico (sviluppo, richiede Playwright). Gioca da solo il capitolo 4: parte dal salvataggio di fine capitolo 3
// (creato da prova-capitolo3.mjs), vola da Catania a Fiumicino, incontra zio Peppe e zia Sarah, ottiene il permesso
// di Sor Settimio, attraversa i Porti di Claudio e Traiano, batte il Centurione di bronzo, svela il mosaico di Tifeo,
// festeggia al bar di Sora Nina e torna a Catania in aereo.
// Avvia prima "npm run anteprima", poi: node strumenti/prova-capitolo4.mjs [indirizzo] [cartella-screenshot] [salvataggio.json]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { creaBot } from './bot-gioco.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const URL_GIOCO = process.argv[2] ?? 'http://localhost:4173/';
const OUT = process.argv[3] ?? 'test-screenshot';
const SALVATAGGIO = process.argv[4] ?? `${OUT}/fine-capitolo3.json`;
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
const menuAttivo = () => page.evaluate(() => window.__trinacria.scene.isActive('MenuPausa'));


await page.addInitScript((s) => { if (!sessionStorage.getItem('iniettato')) { sessionStorage.setItem('iniettato', '1'); localStorage.setItem('trinacria-auto', s); } }, iniziale);
await page.goto(URL_GIOCO);
await page.waitForFunction(() => window.__trinacria?.scene.isActive('Titolo'));
await page.waitForTimeout(300);
await tapRiga('Titolo', 0); // Continua
await page.waitForFunction(() => window.__trinacria.scene.isActive('Mappa'));
await page.waitForTimeout(800);
ok((await m()).mappa === 'catania', `si riparte da Catania: ${JSON.stringify(await m())}`);

// ---- U Liotru: dopo il capitolo 3 propone l'aeroporto (scelte: Aeroporto, Arcile, Aci Trezza, Restiamo)
await parla(11, 13, [0]);
await page.waitForTimeout(800);
await gestisci();
ok((await m()).mappa === 'fiumicino', `atterrati a Fiumicino: ${JSON.stringify(await m())}`);
const s1 = await salv();
ok(s1.flag.arrivati_fiumicino && s1.flag['aiutante:zio_peppe'] && s1.flag['aiutante:zia_sarah'], 'zio Peppe e zia Sarah si uniscono');
ok(JSON.stringify(s1.aiuto.scelti) === JSON.stringify(['zio_peppe', 'zia_sarah']), `in battaglia vengono loro due: ${JSON.stringify(s1.aiuto.scelti)}`);
await page.screenshot({ path: `${OUT}/c4-01-fiumicino.png` });

// ---- Il cancello del parco è chiuso finché Sor Settimio non dà il permesso
await vai(9, 28); await tieni('ArrowDown', 500); await gestisci();
ok((await m()).mappa === 'fiumicino', 'senza permesso il cancello è chiuso');
await parla(11, 26, []);
ok((await salv()).flag.permesso_custode, 'Sor Settimio apre il cancello');

// ---- Bar di Sora Nina: il negozio si apre e si chiude
await vai(11, 14, 0); await faccia('ArrowLeft'); await page.keyboard.press('Space'); await page.waitForTimeout(300);
let negozio = false;
for (let k = 0; k < 200; k++) {
  if (await menuAttivo()) {
    negozio = true; await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/c4-02-bar.png` });
    await page.keyboard.press('Escape'); await page.waitForTimeout(300); continue;
  }
  const d = await dial(); if (!d.attivo) break;
  await page.keyboard.press('Space'); await page.waitForTimeout(120);
}
ok(negozio && !(await dial()).attivo, 'il bar di Sora Nina si apre e si chiude');

// ---- Livia, l'archeologa
await parla(14, 20, []);

// ---- Porti di Claudio e Traiano
await vai(9, 28); await tieni('ArrowDown', 600); await page.waitForTimeout(700); await gestisci();
ok((await m()).mappa === 'porto_traiano', `nel parco: ${JSON.stringify(await m())}`);
ok((await salv()).flag.porto_visto, 'dialogo all\'arrivo nel parco');
await page.screenshot({ path: `${OUT}/c4-03-porto.png` });
const nBatt = battaglie.length;
await vai(9, 35, 0); await faccia('ArrowUp'); await premi();
ok((await salv()).flag['nemico:porto_traiano:ingresso'], 'ingresso: anfore e pantegana');
await vai(5, 28, 0); await faccia('ArrowUp'); await premi();
ok((await salv()).flag['nemico:porto_traiano:guardia_ovest'], 'guardia del lago (ovest)');
await vai(4, 21, 0); await faccia('ArrowRight'); await premi();
ok((await salv()).flag.lago_visto, 'il bacino esagonale di Traiano');
await vai(14, 11, 0); await faccia('ArrowRight'); await premi(); // fontana: cura
await vai(9, 10, 0); await faccia('ArrowUp'); await premi();
ok((await salv()).flag['nemico:porto_traiano:legione'], 'la legione (Forza Roma!)');
await vai(14, 11, 0); await faccia('ArrowRight'); await premi(); // di nuovo alla fontana
await vai(9, 8, 0); await page.screenshot({ path: `${OUT}/c4-04-centurione.png` }); await faccia('ArrowUp'); await premi();
const f2 = await salv();
ok(f2.flag['nemico:porto_traiano:centurione'] && f2.flag.centurione_sconfitto, `Centurione battuto (battaglie: ${JSON.stringify(battaglie.slice(nBatt))})`);
console.log('  livelli:', Object.entries(f2.eroi).map(([k, e]) => `${k} ${e.livello}`).join(', '));

// ---- Il mosaico: Antonio soffia (non funziona), poi Isabella chiede a Cassatella
await vai(9, 4, 0); await faccia('ArrowUp'); await page.keyboard.press('Space'); await page.waitForTimeout(400);
await dialogo([0, 2]);
const f3 = await salv();
ok(f3.flag.mosaico_svelato && f3.inventario.tessera_mosaico === 1, 'mosaico svelato, tessera del mosaico');
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/c4-05-mosaico.png` });
await vai(4, 2, 0); await faccia('ArrowUp'); await premi();
ok((await salv()).flag['forziere:forziere_porto_sala'], 'forziere della sala del mosaico');

// ---- Ritorno a Fiumicino: festa e fine capitolo
const tariPrima = (await salv()).tari;
await vai(9, 38); await tieni('ArrowDown', 600); await page.waitForTimeout(700); await gestisci();
ok((await m()).mappa === 'fiumicino', `tornati a Fiumicino: ${JSON.stringify(await m())}`);
const f4 = await salv();
ok(f4.flag.capitolo4_fine && f4.tari >= tariPrima + 250, `fine capitolo 4, 250 tarì dalla festa (più quelli di eventuali scontri lungo la strada) (tarì ${tariPrima} → ${f4.tari})`);
await page.screenshot({ path: `${OUT}/c4-06-fine.png` });

// ---- Il pilota riporta a Catania (scelte: Catania, Restiamo)
await parla(10, 6, [0]);
await page.waitForTimeout(800); await fermo();
ok((await m()).mappa === 'catania', `tornati a Catania in aereo: ${JSON.stringify(await m())}`);

writeFileSync(`${OUT}/fine-capitolo4.json`, JSON.stringify(await salv()));
ok(errori.length === 0, `errori: ${JSON.stringify(errori)}`);
await b.close();
process.exit(esiti.includes(false) ? 1 : 0);
