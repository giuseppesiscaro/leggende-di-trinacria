// Prova del prototipo azione: il pilota automatico gioca la stanza; schermate in OUT (sviluppo, richiede Playwright).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT = process.env.OUT || 'test-screenshot/azione/';
require('node:fs').mkdirSync(OUT, { recursive: true });

const diff = process.argv[2] || 'normale';
const eroe = process.argv[3] || 'aurora';
// terzo argomento facoltativo: "stretto" per partire da Torre Faro, "cap1" dal capitolo 1 (Catania)
const partenza = process.argv[4] === 'stretto' ? 'torre_faro' : process.argv[4] === 'cap1' ? 'catania' : 'fiumicino';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 216 * 2, height: 420 * 2 }, deviceScaleFactor: 1 });
const errori = [];
p.on('pageerror', (e) => errori.push(String(e)));
p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
await p.goto('http://localhost:4173/?autopilota');
await p.waitForTimeout(1200);
await p.screenshot({ path: OUT + 'titolo.png' });
await p.evaluate(([d, e, a]) => window.__azione.scene.getScene('InizioAzione').scene.start('Stanza', { difficolta: d, eroe: e, autopilota: true, area: a, porta: null, nuova: true }), [diff, eroe, partenza]);
const t0 = Date.now();
let ultimo = '';
const viste = new Set();
let fotoBoss = false;
let riprove = 0;
for (let i = 0; i < 3000; i++) {
  await p.waitForTimeout(400);
  const s = await p.evaluate(() => {
    const st = window.__azione.scene.getScene('Stanza');
    const e = st.eroi?.[st.controllato];
    if (!e || !st.area) return { fase: 'non pronta' };
    return { area: st.area.id, fase: st.fase, dialogo: st.inDialogo, ondata: st.ondata, nemici: st.nemici.length, tari: st.tari, pv: `${st.controllato}:${e.pv}/${e.pvMax}`, comp: st.compagno, x: Math.round(e.spr.x), y: Math.round(e.spr.y) };
  });
  const r = JSON.stringify(s);
  if (errori.length) { console.log('ERRORI', errori.slice(0, 3)); break; }
  const chiave = `${s.area}/${s.fase}`;
  if (i % 25 === 0 || chiave !== ultimo) console.log(i, r);
  ultimo = chiave;
  if (s.area && !viste.has(s.area) && !s.dialogo) { viste.add(s.area); await p.waitForTimeout(500); await p.screenshot({ path: OUT + `${diff}-${eroe}-${s.area}.png` }); }
  if (s.dialogo && !viste.has('dialogo')) { viste.add('dialogo'); await p.waitForTimeout(200); await p.screenshot({ path: OUT + `${diff}-${eroe}-dialogo.png` }); }
  if ((s.area === 'porto_centurione' || s.area === 'stretto_cariddi' || s.area === 'sott_turbine') && s.nemici >= 2 && !viste.has('boss-' + s.area)) { viste.add('boss-' + s.area); fotoBoss = true; await p.screenshot({ path: OUT + `${diff}-${eroe}-${s.area}-boss.png` }); }
  if (false) { fotoBoss = true; await p.screenshot({ path: OUT + `${diff}-${eroe}-centurione.png` }); }
  if (s.fase === 'sconfitta') {
    if (riprove++ >= 3) { await p.screenshot({ path: OUT + `${diff}-${eroe}-fine.png` }); break; }
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const h = window.__azione.scene.getScene('Hud'); h['chiudiPannello'](); window.__azione.scene.getScene('Stanza').riprovaStanza(); });
  }
  if (s.fase === 'vittoria') { await p.waitForTimeout(1500); await p.screenshot({ path: OUT + `${diff}-${eroe}-fine.png` }); break; }
}
const fine = await p.evaluate(() => { const st = window.__azione.scene.getScene('Stanza'); const s = st.statistiche; return { area: st.area.id, fase: st.fase, tempo: Math.round(((s.fine || Date.now()) - s.inizio) / 1000), colpi: s.colpiSubiti, cadute: s.cadute, nemici: s.nemiciSconfitti, tari: st.tari, pvMax: s.pvMax }; });
console.log('RISULTATO', diff, eroe, JSON.stringify(fine));
console.log('secondi', Math.round((Date.now() - t0) / 1000), 'errori', errori.slice(0, 5));
await b.close();
