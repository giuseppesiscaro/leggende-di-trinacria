// Prova del prototipo azione: il pilota automatico gioca la stanza; schermate in OUT (sviluppo, richiede Playwright).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT = process.env.OUT || 'test-screenshot/azione/';
require('node:fs').mkdirSync(OUT, { recursive: true });

const diff = process.argv[2] || 'normale';
const eroe = process.argv[3] || 'aurora';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 216 * 2, height: 420 * 2 }, deviceScaleFactor: 1 });
const errori = [];
p.on('pageerror', (e) => errori.push(String(e)));
p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
await p.goto('http://localhost:4173/?autopilota');
await p.waitForTimeout(1200);
await p.screenshot({ path: OUT + 'titolo.png' });
await p.evaluate(([d, e]) => window.__azione.scene.getScene('InizioAzione').scene.start('Stanza', { difficolta: d, eroe: e, autopilota: true }), [diff, eroe]);
const t0 = Date.now();
let ultimo = '';
let foto1 = false, foto2 = false;
for (let i = 0; i < 480; i++) {
  await p.waitForTimeout(500);
  const s = await p.evaluate(() => {
    const st = window.__azione.scene.getScene('Stanza');
    const e = st.eroi?.[st.controllato];
    if (!e) return { fase: 'non pronta' };
    return { fase: st.fase, ondata: st.ondata, nemici: st.nemici.length, tari: st.tari, pv: `${st.controllato}:${e.pv}`, comp: st.compagno, x: Math.round(e.spr.x), y: Math.round(e.spr.y) };
  });
  const r = JSON.stringify(s);
  if (errori.length) { console.log('ERRORI', errori.slice(0, 3)); break; }
  if (i % 20 === 0 || s.fase !== ultimo) console.log(i, r);
  ultimo = s.fase;
  if (s.nemici >= 3 && !foto1) { foto1 = true; await p.screenshot({ path: OUT + `${diff}-${eroe}-combattimento.png` }); }
  if (s.ondata === 3 && s.nemici >= 2 && !foto2) { foto2 = true; await p.screenshot({ path: OUT + `${diff}-${eroe}-centurione.png` }); }
  if (s.fase === 'vittoria' || s.fase === 'sconfitta') { await p.waitForTimeout(1500); await p.screenshot({ path: OUT + `${diff}-${eroe}-fine.png` }); break; }
}
const fine = await p.evaluate(() => { const st = window.__azione.scene.getScene('Stanza'); const s = st.statistiche; return { fase: st.fase, tempo: Math.round((s.fine - s.inizio) / 1000), colpi: s.colpiSubiti, cadute: s.cadute, nemici: s.nemiciSconfitti, tari: st.tari }; });
console.log('RISULTATO', diff, eroe, JSON.stringify(fine));
console.log('secondi', Math.round((Date.now() - t0) / 1000), 'errori', errori.slice(0, 5));
await b.close();
