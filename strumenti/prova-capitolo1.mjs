// Test automatico (sviluppo, richiede Playwright). Gioca da solo tutto il capitolo 1 (Fase 2): unisce il gruppo, entra nella bottega, va in Via Etnea e sveglia U Liotru.
// Avvia prima "npm run anteprima", poi: node strumenti/prova-capitolo1.mjs [indirizzo] [cartella-screenshot]
// Gioca tutto il capitolo 1 (Fase 2) toccando le persone e usando le uscite.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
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
const schermo = (x, y) => page.evaluate(([x, y]) => { const g = window.__trinacria; const r = g.canvas.getBoundingClientRect(); const k = r.width / g.scale.width; return { x: r.left + x * k, y: r.top + y * k }; }, [x, y]);
const tap = async (x, y) => { const p = await schermo(x, y); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(80); };
const tapRiga = async (scena, i) => { const r = await page.evaluate(([s, i]) => { const l = window.__trinacria.scene.getScene(s).lista; return { x: l.x + 30, y: l.y + 13 + i * 20 }; }, [scena, i]); await tap(r.x, r.y); };
const dial = () => page.evaluate(() => { const d = window.__trinacria.scene.getScene('Dialogo'); return { attivo: d.attivo, lista: !!d.lista, righe: d.righe.map((r) => r.text).join(' ') }; });
async function dialogo(scelte = []) {
  let ultimo = '';
  for (let k = 0; k < 300; k++) {
    const d = await dial();
    if (!d.attivo) return;
    if (d.lista) { await page.waitForTimeout(80); await tapRiga('Dialogo', scelte.shift() ?? 0); }
    else { await tap(90, 60); }
    await page.waitForTimeout(50);
  }
  ok(false, 'dialogo bloccato');
}
const m = () => page.evaluate(() => { const s = window.__trinacria.scene.getScene('Mappa'); return { x: s.eroe.tx, y: s.eroe.ty, mappa: s.mappa.id }; });
async function fermo() { for (let i = 0; i < 200; i++) { const s = await page.evaluate(() => { const s = window.__trinacria.scene.getScene('Mappa'); return s.eroe.inMovimento || s.percorso.length > 0 || !!s.interazioneInAttesa; }); if (!s) return; await page.waitForTimeout(100); } }
async function tapTile(tx, ty) { const p = await page.evaluate(([tx, ty]) => { const s = window.__trinacria.scene.getScene('Mappa'); const c = s.cameras.main; return { x: tx * 16 + 8 - c.worldView.x, y: ty * 16 + 8 - c.worldView.y }; }, [tx, ty]); await tap(p.x, p.y); }
// va verso un tile lontano a pezzi (il tocco funziona solo su ciò che si vede)
async function vai(tx, ty, vicino = 0) {
  for (let i = 0; i < 12; i++) {
    const p = await m(); if (Math.abs(p.x - tx) + Math.abs(p.y - ty) <= vicino) return;
    const { cx, cy } = await page.evaluate(([tx, ty]) => {
      const s = window.__trinacria.scene.getScene('Mappa'); const c = s.cameras.main.worldView;
      const x0 = Math.ceil(c.x / 16), y0 = Math.ceil(c.y / 16) + 1, x1 = Math.floor((c.x + c.width) / 16) - 1, y1 = Math.floor((c.y + c.height) / 16) - 1; const cm = window.__trinacria.scene.getScene('Comandi');
      let best = null, bd = 1e9;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (!s.libero(x, y) || s.uscitaIn(x, y, 'calpesta') || cm.inZonaComandi(x * 16 + 8 - c.x, y * 16 + 8 - c.y) || (y * 16 + 8 - c.y) > c.height - 12) continue;
        const d = Math.abs(x - tx) + Math.abs(y - ty);
        if (d < bd) { bd = d; best = { cx: x, cy: y }; }
      }
      return best;
    }, [tx, ty]);
    await tapTile(cx, cy); await page.waitForTimeout(150); await fermo();
  }
}
async function parla(tx, ty, scelte) {
  await vai(tx, ty, 1);
  const p = await m();
  const tasto = p.x < tx ? 'ArrowRight' : p.x > tx ? 'ArrowLeft' : p.y < ty ? 'ArrowDown' : 'ArrowUp';
  await page.keyboard.down(tasto); await page.waitForTimeout(40); await page.keyboard.up(tasto); await page.waitForTimeout(300);
  await page.keyboard.press('Space'); await page.waitForTimeout(300);
  const d = await dial(); if (!d.attivo) { ok(false, `nessun dialogo con (${tx},${ty}) da ${JSON.stringify(await m())}`); return; }
  await dialogo(scelte);
}
async function tieni(tasto, ms) { await page.keyboard.down(tasto); await page.waitForTimeout(ms); await page.keyboard.up(tasto); await page.waitForTimeout(500); }
const gruppo = () => page.evaluate(() => JSON.parse(localStorage.getItem('trinacria-auto')).gruppo);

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
const f2 = await page.evaluate(() => JSON.parse(localStorage.getItem('trinacria-auto')));
ok(f2.flag.fase2_fine, `fine capitolo raggiunta. inventario ${JSON.stringify(f2.inventario)}, glossario ${f2.glossario.length}`);
await page.screenshot({ path: `${OUT}/23-fine.png` });
ok(errori.length === 0, `errori: ${JSON.stringify(errori)}`);
await b.close();
process.exit(esiti.includes(false) ? 1 : 0);
