// Test automatico (sviluppo, richiede Playwright). Gioca da solo il capitolo 3: parte dal salvataggio di fine capitolo 2
// (creato da prova-capitolo2.mjs), va ad Arcile col carretto, parla con Rosalia, entra nella grotta marina,
// combatte la Murena gigante e libera zio Ale, batte U Purpu, libera zia Vale, chiude il capitolo e torna a Catania.
// Prova anche a usare un oggetto fuori dalla battaglia (menu Zaino).
// Avvia prima "npm run anteprima", poi: node strumenti/prova-capitolo3.mjs [indirizzo] [cartella-screenshot] [salvataggio.json]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { creaBot } from './bot-gioco.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const URL_GIOCO = process.argv[2] ?? 'http://localhost:4173/';
const OUT = process.argv[3] ?? 'test-screenshot';
const SALVATAGGIO = process.argv[4] ?? `${OUT}/fine-capitolo2.json`;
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
const menuAttivo = () => page.evaluate(() => window.__trinacria.scene.isActive('MenuPausa'));
const vociMenu = () => page.evaluate(() => window.__trinacria.scene.getScene('MenuPausa').lista.voci.map((v) => v.testo));

await page.addInitScript((s) => { if (!sessionStorage.getItem('iniettato')) { sessionStorage.setItem('iniettato', '1'); localStorage.setItem('trinacria-auto', s); } }, iniziale);
await page.goto(URL_GIOCO);
await page.waitForFunction(() => window.__trinacria?.scene.isActive('Titolo'));
await page.waitForTimeout(300);
await tapRiga('Titolo', 0); // Continua
await page.waitForFunction(() => window.__trinacria.scene.isActive('Mappa'));
await page.waitForTimeout(800);
ok((await m()).mappa === 'catania', `si riparte da Catania: ${JSON.stringify(await m())}`);

// ---- U Liotru propone Arcile (scelte: Arcile, Aci Trezza, Restiamo)
await parla(11, 13, [0]);
await page.waitForTimeout(800);
await gestisci();
ok((await m()).mappa === 'arcile', `arrivati ad Arcile: ${JSON.stringify(await m())}`);
ok((await salv()).flag.arrivati_arcile, 'dialogo di arrivo (le ciabatte di zio Ale)');
await page.screenshot({ path: `${OUT}/c3-01-arcile.png` });

// ---- Senza aver parlato con Rosalia la grotta non si apre
await vai(13, 1); await tieni('ArrowUp', 500);
ok((await m()).mappa === 'arcile', 'prima di sentire Rosalia la grotta è chiusa');

// ---- Rosalia (testimone) e Zu Melo
const granitePrima = (await salv()).inventario.granita ?? 0;
const ros = await posNpc('rosalia');
await parla(ros.x, ros.y, []);
ok((await salv()).flag.sentito_rosalia, 'Rosalia racconta del polpo gigante');
await parla(19, 11, []);
ok((await salv()).inventario.granita === granitePrima + 1, 'Zu Melo regala una granita');

// ---- Chiosco di Donna Carmela: il negozio si apre e si chiude
await vai(8, 12, 0); await faccia('ArrowUp'); await page.keyboard.press('Space'); await page.waitForTimeout(300);
let negozio = false;
for (let k = 0; k < 200; k++) {
  if (await menuAttivo()) {
    negozio = true; await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/c3-03-chiosco.png` });
    await page.keyboard.press('Escape'); await page.waitForTimeout(300); continue;
  }
  const d = await dial(); if (!d.attivo) break;
  await page.keyboard.press('Space'); await page.waitForTimeout(120);
}
ok(negozio && !(await dial()).attivo, 'il chiosco di Donna Carmela si apre e si chiude');

// ---- Grotta marina
await vai(13, 1); await tieni('ArrowUp', 500); await page.waitForTimeout(700); await gestisci();
ok((await m()).mappa === 'grotta_marina', `nella grotta: ${JSON.stringify(await m())}`);
ok((await salv()).flag.grotta_vista, 'dialogo all\'arrivo nella grotta');
await page.screenshot({ path: `${OUT}/c3-04-grotta.png` });
const nBatt = battaglie.length;
await vai(5, 35, 0); await faccia('ArrowUp'); await premi();
ok((await salv()).flag['nemico:grotta_marina:strettoia_1'], 'strettoia 1: medusa e murena');
await vai(12, 27, 0); await faccia('ArrowUp'); await premi();
ok((await salv()).flag['nemico:grotta_marina:strettoia_2'], 'strettoia 2: scorfano, pesce palla e medusa');
ok(!(await page.evaluate(() => window.__trinacria.scene.getScene('Mappa').libero(13, 17))), 'il masso chiude il passaggio a nord');
// ---- Usare un oggetto fuori dalla battaglia: Zaino > Granita, scelta dell'eroe (doppio tocco)
const prima = await salv();
const granite = prima.inventario.granita ?? 0;
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
ok(await menuAttivo(), 'menu aperto');
await tapRiga('MenuPausa', 1); await page.waitForTimeout(300); // Zaino
const voci = await vociMenu();
const iGranita = voci.findIndex((v) => v.startsWith('Granita'));
ok(iGranita >= 0 && granite > 0, `nello zaino c'è la granita: ${JSON.stringify(voci)}`);
if (iGranita >= 0) {
  await tapRiga('MenuPausa', iGranita); await page.waitForTimeout(300);
  const righe = await page.evaluate(() => window.__trinacria.scene.getScene('MenuPausa').lista.voci.map((v) => `${v.testo} ${v.destra}`));
  ok(righe.length === 4, `si sceglie chi la beve: ${JSON.stringify(righe)}`);
  // l'eroe con meno PE (dopo le battaglie)
  const pe = righe.map((r) => { const [a, b] = r.match(/PE (\d+)\/(\d+)/).slice(1).map(Number); return a / b; });
  const k = pe.indexOf(Math.min(...pe));
  await tapRiga('MenuPausa', k); await page.waitForTimeout(300);
  ok((await salv()).inventario.granita === granite, 'il primo tocco mostra solo l\'effetto, non consuma');
  await page.screenshot({ path: `${OUT}/c3-zaino.png` });
  await tapRiga('MenuPausa', k); await page.waitForTimeout(400);
  const dopo = await salv();
  ok(pe[k] < 1 ? dopo.inventario.granita === granite - 1 : true, `il secondo tocco la usa (granite ${granite} → ${dopo.inventario.granita}; PE ${righe[k]})`);
}
for (let k = 0; k < 4 && (await menuAttivo()); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
ok(!(await menuAttivo()), 'menu chiuso');

// Murena gigante: si sceglie di combattere (la via di Carla la prova la simulazione)
await vai(7, 21, 0); await faccia('ArrowLeft'); await page.keyboard.press('Space'); await page.waitForTimeout(400);
await dialogo([1]);
await gestisci();
const f1 = await salv();
ok(f1.flag['nemico:grotta_marina:murena_gigante'] && f1.flag['aiutante:zio_ale'], 'Murena gigante battuta, zio Ale libero e nel gruppo');
ok(JSON.stringify(f1.aiuto.scelti) === JSON.stringify(['ciro', 'zio_ale']), `zio Ale entra subito tra gli aiutanti in battaglia: ${JSON.stringify(f1.aiuto.scelti)}`);
ok(await page.evaluate(() => window.__trinacria.scene.getScene('Mappa').libero(13, 17)), 'il tuffo a bomba ha spostato il masso');
await page.screenshot({ path: `${OUT}/c3-05-zio-ale.png` });
await vai(10, 11, 0); await faccia('ArrowUp'); await premi();
ok((await salv()).flag['nemico:grotta_marina:strettoia_3'], 'strettoia 3: le guardie di U Purpu');
await vai(9, 8, 0); await faccia('ArrowLeft'); await premi(); // pozza: cura
console.log('  battaglie nella grotta:', JSON.stringify(battaglie.slice(nBatt)));
await vai(9, 5, 0); await page.screenshot({ path: `${OUT}/c3-06-purpu.png` }); await faccia('ArrowUp'); await premi();
const f2 = await salv();
ok(f2.flag['nemico:grotta_marina:purpu'] && f2.flag.purpu_sconfitto, `U Purpu sconfitto (battaglie: ${JSON.stringify(battaglie.slice(nBatt))})`);
ok(f2.flag['aiutante:zia_vale'] && f2.inventario.perla_purpu === 1, 'zia Vale libera e nel gruppo, perla di U Purpu');
console.log('  livelli:', Object.entries(f2.eroi).map(([k, e]) => `${k} ${e.livello}`).join(', '));
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/c3-07-zia-vale.png` });

// ---- Ritorno ad Arcile: festa e fine capitolo
const tariPrima = f2.tari;
await vai(9, 39); await tieni('ArrowDown', 600); await page.waitForTimeout(700); await gestisci();
ok((await m()).mappa === 'arcile', `tornati ad Arcile: ${JSON.stringify(await m())}`);
const f3 = await salv();
ok(f3.flag.capitolo3_fine && f3.tari === tariPrima + 200, `fine capitolo 3 (tarì ${tariPrima} → ${f3.tari})`);
ok(!!(await posNpc('zio_ale')) && !!(await posNpc('zia_vale')), 'zio Ale e zia Vale sulla spiaggia');
await page.screenshot({ path: `${OUT}/c3-08-fine.png` });
await parla(11, 26, []);

// ---- Carretto di Zu Tano: ritorno a Catania (scelte: Catania, Aci Trezza, Restiamo)
await parla(2, 25, [0]);
await page.waitForTimeout(800); await fermo();
ok((await m()).mappa === 'catania', `tornati a Catania col carretto: ${JSON.stringify(await m())}`);
writeFileSync(`${OUT}/fine-capitolo3.json`, JSON.stringify(await salv()));
ok(errori.length === 0, `errori: ${JSON.stringify(errori)}`);
await b.close();
process.exit(esiti.includes(false) ? 1 : 0);
