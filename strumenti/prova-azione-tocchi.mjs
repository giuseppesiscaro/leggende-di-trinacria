// Prova dei comandi a tocco del prototipo azione (sviluppo, richiede Playwright):
// due dita insieme (joystick + attacco), tasto abilità, cambio cugino toccando i ritratti.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT = process.env.OUT || 'test-screenshot/azione/';
require('node:fs').mkdirSync(OUT, { recursive: true });

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 432, height: 840 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
const errori = [];
p.on('pageerror', (e) => errori.push(String(e)));
await p.goto('http://localhost:4173/');
await p.waitForTimeout(1000);
const cdp = await ctx.newCDPSession(p);
// coordinate di gioco -> coordinate della pagina
const conv = await p.evaluate(() => {
  const r = window.__azione.canvas.getBoundingClientRect();
  return { x: r.left, y: r.top, k: r.width / window.__azione.scale.width, H: window.__azione.scale.height, W: window.__azione.scale.width };
});
const P = (x, y, id) => ({ x: conv.x + x * conv.k, y: conv.y + y * conv.k, id });
const tocco = (type, punti) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punti });
const tap = async (x, y) => { await tocco('touchStart', [P(x, y, 9)]); await p.waitForTimeout(60); await tocco('touchEnd', []); await p.waitForTimeout(150); };
const stato = () => p.evaluate(() => {
  const st = window.__azione.scene.getScene('Stanza');
  const e = st.eroi[st.controllato];
  return { controllato: st.controllato, compagno: st.compagno, x: Math.round(e.spr.x), y: Math.round(e.spr.y), proiettili: st.proiettili.length, energia: st.energia, fase: st.fase };
});
const ok = (cond, msg) => { console.log(cond ? 'OK  ' : 'NO  ', msg); if (!cond) process.exitCode = 1; };

// "Normale" (il secondo pulsante)
await tap(conv.W / 2, conv.H - 3 * 26 - 10 + 26 + 10);
await p.waitForTimeout(1500);
let s0 = await stato();
ok(s0.fase === 'inizio' || s0.fase === 'gioco', 'la stanza è partita');
// dito sinistro: joystick verso l'alto; dito destro: attacco, insieme
const jx = 46, jy = conv.H - 40;
await tocco('touchStart', [P(jx, jy, 1)]);
await tocco('touchMove', [P(jx, jy - 25, 1)]);
await tocco('touchStart', [P(jx, jy - 25, 1), P(conv.W - 36, conv.H - 40, 2)]);
let maxProiettili = 0;
for (let i = 0; i < 10; i++) { await p.waitForTimeout(100); maxProiettili = Math.max(maxProiettili, (await stato()).proiettili); }
let s1 = await stato();
await tocco('touchEnd', []);
ok(s1.y < s0.y - 20, `con il joystick il cugino va in su (y ${s0.y} -> ${s1.y})`);
ok(maxProiettili > 0, `tenendo premuto attacco parte la palla di fuoco (${maxProiettili} in volo)`);
await p.screenshot({ path: OUT + 'tocchi-1.png' });
// tasto abilità
const e0 = (await stato()).energia;
await tap(conv.W - 86, conv.H - 22);
await p.waitForTimeout(200);
ok((await stato()).energia < e0, 'il tasto abilità consuma energia');
// cambio cugino: tocco su Carla (non in campo) -> la guidi tu
await tap(4 + 1 * 25 + 10, 54);
await p.waitForTimeout(300);
let s2 = await stato();
ok(s2.controllato === 'carla' && s2.compagno === 'antonio', `toccando Carla la guidi tu (${s2.controllato} + ${s2.compagno})`);
// tocco sul compagno (Antonio) -> scambio
await p.waitForTimeout(600);
await tap(4 + 2 * 25 + 10, 54);
await p.waitForTimeout(300);
let s3 = await stato();
ok(s3.controllato === 'antonio' && s3.compagno === 'carla', `toccando il compagno lo guidi tu (${s3.controllato} + ${s3.compagno})`);
await p.waitForTimeout(600);
await tap(4 + 3 * 25 + 10, 54);
await p.waitForTimeout(1500);
ok((await stato()).controllato === 'isabella', 'Isabella in campo');
await p.screenshot({ path: OUT + 'tocchi-isabella.png' });
// pausa
await tap(conv.W - 9, 9);
await p.waitForTimeout(300);
ok(await p.evaluate(() => window.__azione.scene.isPaused('Stanza')), 'il tasto pausa ferma il gioco');
await p.screenshot({ path: OUT + 'tocchi-pausa.png' });
ok(errori.length === 0, `nessun errore nella pagina ${errori.slice(0, 3).join(' | ')}`);
await b.close();
