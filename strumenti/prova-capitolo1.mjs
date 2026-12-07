// Test automatico (sviluppo, richiede Playwright). Gioca da solo tutto il capitolo 1: unisce il gruppo, entra nella bottega,
// va in Via Etnea, sveglia U Liotru, scende nei sotterranei, combatte (con un piccolo "bot"), trova Sole, batte il Turbine e chiude il capitolo.
// Avvia prima "npm run anteprima", poi: node strumenti/prova-capitolo1.mjs [indirizzo] [cartella-screenshot]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
import { creaBot } from './bot-gioco.mjs';
const URL_GIOCO = process.argv[2] ?? 'http://localhost:4173/';
const OUT = process.argv[3] ?? 'test-screenshot';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices['Galaxy S8'] });
const page = await ctx.newPage();
const errori = [];
page.on('pageerror', (e) => errori.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver')) errori.push(m.text()); if (m.type()==='warning') console.log('WARN', m.text()); });
const esiti = [];
const ok = (c, m) => { esiti.push(!!c && true); console.log(`${c ? '✓' : '✗'} ${m}`); };
const { tapRiga, dialogo, m, vai, parla, tieni, gruppo, battaglie, gestisci, salv, faccia, premi } = creaBot(page, ok, OUT);

await page.goto(URL_GIOCO);
await page.waitForFunction(() => window.__trinacria?.scene.isActive('Titolo'));
await page.waitForTimeout(300);
await tapRiga('Titolo', 0); await page.waitForTimeout(150); await tapRiga('Titolo', 1);
await page.waitForFunction(() => window.__trinacria.scene.isActive('Mappa'));
await page.waitForTimeout(1200); await dialogo();
await parla(8, 15, [1]);
await parla(21, 30, [1]);
ok((await gruppo()).length === 3, `gruppo dopo Carla: ${await gruppo()}`);
await parla(12, 27, []); // Gnazio
// Forziere della Pescheria (1,25): arancino x2
await vai(1, 25, 1);
{ const p = await m(); const t = p.x > 1 ? 'ArrowLeft' : p.y < 25 ? 'ArrowDown' : 'ArrowUp';
  await page.keyboard.down(t); await page.waitForTimeout(40); await page.keyboard.up(t); await page.waitForTimeout(300);
  await page.keyboard.press('Space'); await page.waitForTimeout(400); }
await page.screenshot({ path: `${OUT}/cap1-forziere.png` });
const inv = await page.evaluate(() => JSON.parse(localStorage.getItem('trinacria-auto')).inventario);
ok(inv.arancino === 2, `forziere aperto: ${JSON.stringify(inv)}`);
// Bottega dei pupi
await vai(19, 25); await tieni('ArrowUp', 400); await page.waitForTimeout(600);
ok((await m()).mappa === 'bottega_pupi', `entrati nella bottega: ${(await m()).mappa}`);
await page.screenshot({ path: `${OUT}/20-bottega.png` });
await parla(2, 6, [0]);
await vai(10, 7); await tieni('ArrowUp', 300); // forziere (10,6)
await page.screenshot({ path: `${OUT}/21-forziere.png` });
await vai(5, 9); await tieni('ArrowDown', 1500);
ok((await m()).mappa === 'catania', `usciti dalla bottega: ${JSON.stringify(await m())}`);
// Via Etnea
await vai(20, 0); await tieni('ArrowUp', 600); await page.waitForTimeout(600);
ok((await m()).mappa === 'via_etnea', `in Via Etnea: ${JSON.stringify(await m())}`);
await parla(6, 10, []); // don Saro
await parla(8, 12, [1]);
ok((await gruppo()).length === 4, `gruppo completo: ${await gruppo()}`);
await page.screenshot({ path: `${OUT}/22-gruppo-completo.png` });
const flag = await page.evaluate(() => JSON.parse(localStorage.getItem('trinacria-auto')).flag);
ok(flag.richiamo_liotru, `terremoto e richiamo del Liotru: ${JSON.stringify(flag)}`);
await vai(6, 29); await tieni('ArrowDown', 600); await page.waitForTimeout(600);
ok((await m()).mappa === 'catania', 'tornati in piazza');
await parla(11, 13, [0]);
ok((await salv()).flag.sotterranei_aperti, 'U Liotru apre la scala');
await page.screenshot({ path: `${OUT}/23-scala.png` });
// ---- Sotterranei
await vai(14, 15); await tieni('ArrowDown', 400); await page.waitForTimeout(800);
ok((await m()).mappa === 'sotterranei', `scesi nei sotterranei: ${JSON.stringify(await m())}`);
await page.screenshot({ path: `${OUT}/30-sotterranei-buio.png` });
await gestisci();
ok((await salv()).flag.torce_accese, 'Aurora accende le torce');
await page.screenshot({ path: `${OUT}/31-torce.png` });
// Pupi stregati nella strettoia: battaglia obbligata
await vai(9, 11); await faccia('ArrowDown'); await premi();
ok((await salv()).flag['nemico:sotterranei:pupi'], `pupi sconfitti (battaglie: ${JSON.stringify(battaglie)})`);
// Il ponte sul fiume è sorvegliato dai lapilli
await vai(5, 15); await faccia('ArrowDown'); await premi();
ok((await salv()).flag['nemico:sotterranei:lapilli'], 'lapilli del ponte sconfitti');
// Le guardie di Sole
await vai(1, 24); await faccia('ArrowRight'); await premi();
ok((await salv()).flag['nemico:sotterranei:guardie_sole'], 'scarrafuni sconfitti');
await parla(3, 23, []);
ok((await salv()).flag['aiutante:sole'], 'Sole si unisce');
await vai(3, 21); await premi();
ok((await salv()).flag.scavato_1, `Sole scava: ${JSON.stringify((await salv()).inventario)}`);
// Sorgente e boss
await vai(16, 31); await faccia('ArrowRight'); await premi();
console.log('  sorgente:', JSON.stringify(await m()));
await vai(10, 34); await page.screenshot({ path: `${OUT}/32-boss.png` }); await faccia('ArrowDown'); await premi();
ok((await salv()).flag.turbine_sconfitto, `Turbine sconfitto. Battaglie: ${JSON.stringify(battaglie)}`);
const eroi = (await salv()).eroi;
console.log('  livelli:', Object.entries(eroi).map(([k, e]) => `${k} ${e.livello}`).join(', '));
// Ritorno dal Liotru
await vai(8, 2); await tieni('ArrowUp', 500); await page.waitForTimeout(800); await gestisci();
ok((await m()).mappa === 'catania', `tornati in piazza: ${JSON.stringify(await m())}`);
await parla(11, 13, []);
const f2 = await salv();
ok(f2.flag.capitolo1_fine, `fine capitolo 1. inventario ${JSON.stringify(f2.inventario)}, glossario ${f2.glossario.length}`);
await page.screenshot({ path: `${OUT}/33-fine.png` });
writeFileSync(`${OUT}/fine-capitolo1.json`, JSON.stringify(f2)); // usato da prova-capitolo2.mjs
ok(errori.length === 0, `errori: ${JSON.stringify(errori)}`);
await b.close();
process.exit(esiti.includes(false) ? 1 : 0);
