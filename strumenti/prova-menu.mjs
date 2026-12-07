// Test automatico (sviluppo, richiede Playwright). Prova titolo, dialoghi, menu di pausa, salvataggi, file di salvataggio e "Continua".
// Avvia prima "npm run anteprima", poi: node strumenti/prova-menu.mjs [indirizzo] [cartella-screenshot]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const URL_GIOCO = process.argv[2] ?? 'http://localhost:4173/';
const OUT = process.argv[3] ?? 'test-screenshot';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['iPhone 13'], acceptDownloads: true });
let page = await ctx.newPage();
const errori = [];
page.on('pageerror', (e) => errori.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver')) errori.push(m.text()); });
const esiti = [];
const ok = (c, m) => { esiti.push(!!c && true); console.log(`${c ? '✓' : '✗'} ${m}`); };
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
// coordinate schermo di un punto di gioco (pixel di gioco, senza camera)
const schermo = (x, y) => page.evaluate(([x, y]) => { const g = window.__trinacria; const r = g.canvas.getBoundingClientRect(); const k = r.width / g.scale.width; return { x: r.left + x * k, y: r.top + y * k }; }, [x, y]);
const tap = async (x, y) => { const p = await schermo(x, y); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(120); };
// tocca la riga i della lista della scena
const tapRiga = async (scena, i) => {
  const r = await page.evaluate(([s, i]) => { const l = window.__trinacria.scene.getScene(s).lista; return { x: l.x + 30, y: l.y + 3 + i * 20 + 10 }; }, [scena, i]);
  await tap(r.x, r.y);
};
const dial = () => page.evaluate(() => { const d = window.__trinacria.scene.getScene('Dialogo'); return { attivo: d.attivo, lista: !!d.lista }; });
// fa avanzare il dialogo; scelte: array di indici da usare in ordine
async function avanzaDialogo(scelte = [], nomeShot) {
  let n = 0, fatto = false;
  for (let k = 0; k < 200; k++) {
    const d = await dial();
    if (!d.attivo) return n;
    if (d.lista) {
      if (nomeShot && !fatto) { await shot(nomeShot); fatto = true; }
      await page.waitForTimeout(100);
      await tapRiga('Dialogo', scelte.shift() ?? 0);
    } else { await tap(90, 60); n++; }
    await page.waitForTimeout(60);
  }
  return -1;
}
const mappa = () => page.evaluate(() => { const s = window.__trinacria.scene.getScene('Mappa'); return { x: s.eroe.tx, y: s.eroe.ty, mappa: s.mappa.id, occ: s.occupato }; });
// tocca il tile (tx,ty) della mappa
async function tapTile(tx, ty) {
  const p = await page.evaluate(([tx, ty]) => { const s = window.__trinacria.scene.getScene('Mappa'); const c = s.cameras.main; return { x: tx * 16 + 8 - c.worldView.x, y: ty * 16 + 8 - c.worldView.y }; }, [tx, ty]);
  await tap(p.x, p.y);
}
async function aspettaFermo(ms = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await page.evaluate(() => { const s = window.__trinacria.scene.getScene('Mappa'); return s.eroe.inMovimento || s.percorso.length > 0 || s.interazioneInAttesa; });
    if (!s) return; await page.waitForTimeout(100);
  }
}

await page.goto(URL_GIOCO);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForFunction(() => window.__trinacria?.scene.isActive('Titolo'));
await page.waitForTimeout(300);
await shot('01-titolo');
await tapRiga('Titolo', 0); // Nuova partita (nessun salvataggio)
await page.waitForTimeout(200);
await shot('02-difficolta');
await tapRiga('Titolo', 1); // Normale
await page.waitForFunction(() => window.__trinacria.scene.isActive('Mappa'));
await page.waitForTimeout(900);
await page.waitForTimeout(1500);
await shot('03-intro');
const nIntro = await avanzaDialogo();
ok(nIntro > 0, `intro completata (${nIntro} tocchi)`);
console.log(await mappa());

// Parla con Antonio (8,15) toccandolo
await tapTile(8, 15);
await page.waitForTimeout(300);
await aspettaFermo();
await page.waitForTimeout(400);
let d = await dial();
ok(d.attivo, 'toccando Antonio parte il dialogo');
await page.waitForTimeout(1500);
await shot('04-antonio');
await avanzaDialogo([1], '05-scelta');
let gruppo = await page.evaluate(() => window.__TRINACRIA_STATO__ ?? null);
gruppo = await page.evaluate(() => JSON.parse(localStorage.getItem('trinacria-auto')).gruppo);
ok(gruppo.includes('antonio'), `Antonio nel gruppo: ${gruppo}`);
await shot('06-con-antonio');

// Menu
const menuBtn = await page.evaluate(() => { const c = window.__trinacria.scene.getScene('Comandi'); return { x: c.pulsanteMenu.x, y: c.pulsanteMenu.y }; });
await tap(menuBtn.x, menuBtn.y);
await page.waitForTimeout(300);
ok(await page.evaluate(() => window.__trinacria.scene.isActive('MenuPausa')), 'menu di pausa aperto');
await shot('07-menu');
await tapRiga('MenuPausa', 0); await page.waitForTimeout(200); await shot('08-gruppo');
await tapRiga('MenuPausa', 1); await page.waitForTimeout(200); // Antonio davanti
await shot('08b-gruppo-antonio-davanti');
await page.keyboard.press('Escape'); await page.waitForTimeout(150);
// Ordine del menu: Gruppo, Zaino, Equipaggia, Mappa, Dizionario, Salva, Carica, Opzioni, Torna al titolo
await tapRiga('MenuPausa', 2); await page.waitForTimeout(200); await shot('08c-equipaggia');
await page.keyboard.press('Escape'); await page.waitForTimeout(150);
await tapRiga('MenuPausa', 3); await page.waitForTimeout(400);
ok(await page.evaluate(() => window.__trinacria.scene.isActive('MappaMondo')), 'mappa della Sicilia aperta');
await shot('08d-mappa');
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
ok(await page.evaluate(() => window.__trinacria.scene.isActive('MenuPausa') && !window.__trinacria.scene.isActive('MappaMondo')), 'mappa chiusa, menu ripreso');
await tapRiga('MenuPausa', 4); await page.waitForTimeout(200); await shot('09-dizionario');
await page.keyboard.press('Escape'); await page.waitForTimeout(150);
await tapRiga('MenuPausa', 5); await page.waitForTimeout(200);
await tapRiga('MenuPausa', 0); await page.waitForTimeout(200); await shot('10-salvato-slot1');
await tapRiga('MenuPausa', 0); await page.waitForTimeout(200); // OK
// Salva su file
const dl = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
await tapRiga('MenuPausa', 3);
const download = await dl;
ok(!!download, `download file: ${download?.suggestedFilename()}`);
const percorsoFile = download ? `${OUT}/salvataggio.json` : null;
if (download) await download.saveAs(percorsoFile);
await page.waitForTimeout(200);
await shot('11-file');
await tapRiga('MenuPausa', 0); await page.waitForTimeout(150);
await page.keyboard.press('Escape'); await page.waitForTimeout(150);
await tapRiga('MenuPausa', 7); await page.waitForTimeout(200); await shot('12-opzioni');
await tapRiga('MenuPausa', 2); await page.waitForTimeout(200); // comandi invertiti
await page.keyboard.press('Escape'); await page.waitForTimeout(150);
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
ok(!(await page.evaluate(() => window.__trinacria.scene.isActive('MenuPausa'))), 'menu chiuso');
await shot('13-mancini-antonio-davanti');
const capofila = await page.evaluate(() => window.__trinacria.scene.getScene('Mappa').eroe.id);
ok(capofila === 'antonio', `capofila dopo il cambio: ${capofila}`);

// Ricarica pagina: Continua
const prima = await mappa();
await page.reload();
await page.waitForFunction(() => window.__trinacria?.scene.isActive('Titolo'));
await page.waitForTimeout(300);
await shot('14-titolo-continua');
await tapRiga('Titolo', 0);
await page.waitForFunction(() => window.__trinacria.scene.isActive('Mappa'));
await page.waitForTimeout(500);
const dopo = await mappa();
ok(dopo.x === prima.x && dopo.y === prima.y, `Continua: posizione (${dopo.x},${dopo.y}) = (${prima.x},${prima.y})`);

// Importa da file dal titolo
if (percorsoFile) {
  // contesto nuovo = memoria vuota (come un altro telefono)
  const ctx2 = await browser.newContext({ ...devices['Pixel 7'] });
  const vecchia = page;
  page = await ctx2.newPage();
  page.on('pageerror', (e) => errori.push(e.message));
  await vecchia.close();
  await page.goto(URL_GIOCO);
  await page.waitForFunction(() => window.__trinacria?.scene.isActive('Titolo'));
  await page.waitForTimeout(300);
  await tapRiga('Titolo', 1); // Carica partita (no Continua)
  await page.waitForTimeout(300);
  await shot('15-carica-dal-titolo');
  const fc = page.waitForEvent('filechooser');
  await tapRiga('MenuPausa', 4);
  const chooser = await fc;
  await chooser.setFiles(percorsoFile);
  await page.waitForFunction(() => window.__trinacria.scene.isActive('Mappa'), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(400);
  const imp = await page.evaluate(() => window.__trinacria.scene.isActive('Mappa') && window.__trinacria.scene.getScene('Mappa').eroe.seguaci.length);
  ok(imp === 1, `importato da file (seguaci: ${imp})`);
  await shot('16-importato');
}
ok(errori.length === 0, `errori console: ${JSON.stringify(errori)}`);
await browser.close();
process.exit(esiti.includes(false) ? 1 : 0);
