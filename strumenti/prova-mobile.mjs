// Test automatico su telefoni simulati (per lo sviluppo; richiede Playwright installato).
// Avvia prima "npm run anteprima", poi: node strumenti/prova-mobile.mjs [indirizzo] [cartella-screenshot]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const url = process.argv[2] ?? 'http://localhost:4173/';
const out = process.argv[3] ?? 'test-screenshot';
mkdirSync(out, { recursive: true });
const errori = [];
const telefoni = ['iPhone 13', 'Pixel 7', 'iPhone SE', 'Galaxy S8'];
const browser = await chromium.launch();
let fallito = false;
const verifica = (cond, msg) => { console.log(`${cond ? '  ✓' : '  ✗'} ${msg}`); if (!cond) fallito = true; };

for (const nome of telefoni) {
  console.log(`\n== ${nome}`);
  const ctx = await browser.newContext({ ...devices[nome] });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errori.push(`${nome}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver')) errori.push(`${nome}: ${m.text()}`); });
  await page.goto(url);
  await page.waitForFunction(() => window.__trinacria?.scene.isActive('Titolo'));
  const info = await page.evaluate(() => {
    const g = window.__trinacria; const c = g.canvas.getBoundingClientRect();
    return { w: g.scale.width, h: g.scale.height, cssW: c.width, cssH: c.height, dpr: devicePixelRatio, vw: innerWidth, vh: innerHeight };
  });
  const fattore = (info.cssW * info.dpr) / info.w;
  console.log(`  schermo ${info.vw}x${info.vh} dpr ${info.dpr} -> gioco ${info.w}x${info.h}, canvas ${info.cssW}x${info.cssH} CSS`);
  verifica(Math.abs(fattore - Math.round(fattore)) < 0.01, `scala intera (${fattore.toFixed(2)} pixel reali per pixel)`);
  verifica(info.cssW <= info.vw + 0.5 && info.cssH <= info.vh + 0.5, 'il gioco sta tutto nello schermo');
  await page.screenshot({ path: `${out}/${nome.replace(/ /g, '_')}-1-titolo.png` });

  // Partita di prova senza titolo né introduzione (?salta)
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'salta');
  await page.waitForFunction(() => window.__trinacria?.scene.isActive('Mappa'));
  await page.waitForTimeout(300);
  const pos = () => page.evaluate(() => { const s = window.__trinacria.scene.getScene('Mappa'); return { x: s.eroe.tx, y: s.eroe.ty }; });
  const p0 = await pos();

  // Croce direzionale: tieni premuto "su" per ~1 secondo (via CDP, tocco vero)
  const cdp = await ctx.newCDPSession(page);
  const comandi = await page.evaluate(() => {
    const s = window.__trinacria.scene.getScene('Comandi'); const z = s.cameras.main.zoom;
    const r = window.__trinacria.canvas.getBoundingClientRect(); const k = r.width / window.__trinacria.scale.width;
    return { x: r.left + s.croce.x * k, y: r.top + s.croce.y * k, k };
  });
  const tocca = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await tocca('touchStart', comandi.x, comandi.y - 16 * comandi.k);
  await page.waitForTimeout(1000);
  await tocca('touchEnd');
  await page.waitForTimeout(400);
  const p1 = await pos();
  verifica(p1.y < p0.y && p1.x === p0.x, `croce "su": da (${p0.x},${p0.y}) a (${p1.x},${p1.y})`);
  await page.screenshot({ path: `${out}/${nome.replace(/ /g, '_')}-2-mappa.png` });

  // Tocco sulla mappa: vai 3 tile a destra
  const bersaglio = await page.evaluate(() => {
    const g = window.__trinacria; const s = g.scene.getScene('Mappa'); const cam = s.cameras.main;
    const r = g.canvas.getBoundingClientRect(); const k = r.width / g.scale.width;
    const wx = (s.eroe.tx + 3) * 16 + 8 - cam.scrollX, wy = s.eroe.ty * 16 + 8 - cam.scrollY;
    return { x: r.left + wx * k, y: r.top + wy * k, tx: s.eroe.tx + 3, ty: s.eroe.ty };
  });
  await page.touchscreen.tap(bersaglio.x, bersaglio.y);
  await page.waitForTimeout(1200);
  const p2 = await pos();
  verifica(p2.x === bersaglio.tx && p2.y === bersaglio.ty, `tocca per andare: arrivato a (${p2.x},${p2.y}), atteso (${bersaglio.tx},${bersaglio.ty})`);

  // Collisione: spingi "su" a lungo verso il Duomo, non deve attraversarlo
  await tocca('touchStart', comandi.x, comandi.y - 16 * comandi.k);
  await page.waitForTimeout(4000);
  await tocca('touchEnd');
  await page.waitForTimeout(300);
  const p3 = await pos();
  verifica(p3.y >= 5, `collisione con il Duomo rispettata (y=${p3.y})`);
  await page.screenshot({ path: `${out}/${nome.replace(/ /g, '_')}-3-duomo.png` });
  await ctx.close();
}

// Galleria personaggi (una sola volta)
const ctx = await browser.newContext({ ...devices['Pixel 7'] });
const page = await ctx.newPage();
await page.goto(url + '?galleria');
await page.waitForFunction(() => window.__trinacria?.scene.isActive('Galleria'));
await page.waitForTimeout(200);
await page.screenshot({ path: `${out}/galleria.png` });

// Modalità offline: dopo la prima visita il gioco deve partire anche senza rete
console.log('\n== Offline');
await page.goto(url);
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForTimeout(1000);
await ctx.setOffline(true);
await page.reload();
const offline = await page.waitForFunction(() => window.__trinacria?.scene.isActive('Titolo'), null, { timeout: 10000 }).then(() => true, () => false);
verifica(offline, 'il gioco si avvia senza connessione');
await browser.close();

if (errori.length) { console.log('\nErrori nella console:\n' + errori.join('\n')); fallito = true; }
console.log(fallito ? '\n✗ ALCUNI TEST NON SONO PASSATI' : '\n✓ Tutti i test passati');
process.exit(fallito ? 1 : 0);
