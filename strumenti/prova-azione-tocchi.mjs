// Prova dei comandi a tocco del prototipo azione (sviluppo, richiede Playwright):
// scelta del cugino, dialoghi, due dita insieme (joystick + attacco), abilità, "Parla" vicino a un personaggio,
// porta del porto, cugino chiamato in aiuto, pausa; partenza dallo Stretto e giubbotto del Capitano;
// capitolo 1 (solo Aurora, piazza del Duomo).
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
  return { controllato: st.controllato, compagno: st.compagno, x: Math.round(e.spr.x), y: Math.round(e.spr.y), proiettili: st.proiettili.length, energia: st.energia, fase: st.fase, colpo: e.fendenteInizio };
});
const inDialogo = () => p.evaluate(() => window.__azione.scene.getScene('Stanza').inDialogo);
/** Tocca lo schermo finché il dialogo non finisce (restituisce quante battute). */
const finisciDialogo = async () => {
  let n = 0;
  while ((await inDialogo()) && n < 200) {
    await tap(conv.W / 2, 150);
    n++;
  }
  return n;
};
const ok = (cond, msg) => { console.log(cond ? 'OK  ' : 'NO  ', msg); if (!cond) process.exitCode = 1; };

// pulsanti "Si parte da:" (Capitolo 1, Fiumicino, Stretto), larghi come quelli della difficoltà
const lw = Math.floor((conv.W - 48) / 3);
const partenzaX = (i) => 20 + i * (lw + 4) + lw / 2;
const partenzaY = conv.H - 62 - 22 + 9;
// all'inizio si parte dal capitolo 1, che si gioca solo con Aurora
ok(await p.evaluate(() => window.__azione.scene.getScene('InizioAzione').partenza === 'catania'), 'di base si parte dal capitolo 1');
await tap(conv.W / 2 - 0.5 * 44, 46);
await p.waitForTimeout(300);
await p.screenshot({ path: OUT + 'scelta-capitolo1.png' });
ok(await p.evaluate(() => window.__azione.scene.getScene('InizioAzione').eroe === 'aurora'), 'nel capitolo 1 resta Aurora anche toccando Carla');
// si sceglie Fiumicino, poi Carla (seconda testa), poi "Gioca"
await tap(partenzaX(1), partenzaY);
await p.waitForTimeout(300);
await tap(conv.W / 2 - 0.5 * 44, 46);
await p.waitForTimeout(300);
await p.screenshot({ path: OUT + 'scelta-carla.png' });
ok(await p.evaluate(() => window.__azione.scene.getScene('InizioAzione').eroe === 'carla'), 'toccando la testa si sceglie Carla');
await tap(conv.W / 2, conv.H - 62 + 24 + 13);
await p.waitForTimeout(1200);
ok(await inDialogo(), 'a Fiumicino parte il dialogo d\'arrivo');
await p.screenshot({ path: OUT + 'tocchi-dialogo.png' });
const battute = await finisciDialogo();
ok(battute > 3 && !(await inDialogo()), `toccando lo schermo il dialogo va avanti e finisce (${battute} tocchi)`);
await p.waitForTimeout(300);
let s0 = await stato();
ok(s0.controllato === 'carla' && s0.compagno === null, `si gioca con Carla, da sola (${s0.controllato}, aiuto: ${s0.compagno})`);
// dito sinistro: joystick verso l'alto; dito destro: attacco, insieme
const jx = 46, jy = conv.H - 40;
await tocco('touchStart', [P(jx, jy, 1)]);
await tocco('touchMove', [P(jx, jy - 25, 1)]);
await tocco('touchStart', [P(jx, jy - 25, 1), P(conv.W - 36, conv.H - 40, 2)]);
await p.waitForTimeout(800);
let s1 = await stato();
await tocco('touchEnd', []);
ok(s1.y < s0.y - 20, `con il joystick Carla va in su (y ${s0.y} -> ${s1.y})`);
ok(s1.colpo > 0 && s1.proiettili === 0, 'tenendo premuto attacco Carla tira fendenti (nessun proiettile)');
await p.screenshot({ path: OUT + 'tocchi-carla.png' });
// tasto abilità
const e0 = (await stato()).energia;
await tap(conv.W - 86, conv.H - 22);
await p.waitForTimeout(200);
ok((await stato()).energia < e0, 'il tasto abilità consuma energia');
// vicino a zio Peppe il tasto d'attacco diventa "Parla"
await p.evaluate(() => { const st = window.__azione.scene.getScene('Stanza'); st.eroi[st.controllato].spr.setPosition(9 * 16 + 6, 9 * 16 + 4); });
await p.waitForTimeout(300);
ok(await p.evaluate(() => window.__azione.scene.getScene('Stanza').vicino?.dialogo === 'zio_peppe'), 'vicino a zio Peppe compare "Parla"');
await p.screenshot({ path: OUT + 'tocchi-parla.png' });
await tap(conv.W - 36, conv.H - 40);
await p.waitForTimeout(300);
ok(await inDialogo(), 'toccando "Parla" zio Peppe racconta la sua storia');
await finisciDialogo();
// il cancello del parco è chiuso senza il permesso di Sor Settimio
await p.evaluate(() => { const st = window.__azione.scene.getScene('Stanza'); st.eroi[st.controllato].spr.setPosition(7 * 16, 19 * 16 + 4); });
await p.waitForTimeout(500);
ok(await p.evaluate(() => window.__azione.scene.getScene('Stanza').area.id === 'fiumicino'), 'senza permesso non si entra nel parco');
// Sor Settimio dà il permesso e il cancello si apre: poi giù col joystick fino al porto
await p.evaluate(() => { const st = window.__azione.scene.getScene('Stanza'); st.eroi[st.controllato].spr.setPosition(9 * 16 + 8, 17 * 16 + 6); });
await p.waitForTimeout(300);
await tap(conv.W - 36, conv.H - 40);
await p.waitForTimeout(300);
await finisciDialogo();
await p.waitForTimeout(1000);
ok(await p.evaluate(() => window.__azione.scene.getScene('Stanza').porte.every((d) => d.aperta)), 'dopo Sor Settimio il cancello del parco è aperto');
await p.evaluate(() => { const st = window.__azione.scene.getScene('Stanza'); st.eroi[st.controllato].spr.setPosition(7 * 16, 18 * 16 + 8); });
await tocco('touchStart', [P(jx, jy, 1)]);
await tocco('touchMove', [P(jx, jy + 25, 1)]);
await p.waitForTimeout(1500);
await tocco('touchEnd', []);
await p.waitForTimeout(600);
ok(await p.evaluate(() => window.__azione.scene.getScene('Stanza').area.id === 'porto_ingresso'), 'dalla porta aperta si passa al porto');
await finisciDialogo();
await p.waitForTimeout(500);
await finisciDialogo();
ok(await p.evaluate(() => window.__azione.scene.getScene('Stanza').porte.every((d) => !d.aperta)), 'nella stanza con i nemici le porte si chiudono');
// aiuto: si aspetta l'inizio dell'ondata, tocco su AIUTO, poi sulla prima bolla (Aurora)
await p.waitForFunction(() => window.__azione.scene.getScene('Stanza').fase === 'gioco');
await p.screenshot({ path: OUT + 'tocchi-porto.png' });
await tap(conv.W - 82, conv.H - 60);
await p.waitForTimeout(200);
await p.screenshot({ path: OUT + 'tocchi-scelta-aiuto.png' });
await tap(conv.W / 2 - 60, conv.H - 78 - 30);
await p.waitForTimeout(600);
let s2 = await stato();
ok(s2.compagno === 'aurora', `dalla bolla arriva Aurora in aiuto (${s2.compagno})`);
await p.screenshot({ path: OUT + 'tocchi-aiuto.png' });
await p.waitForTimeout(10500);
ok((await stato()).compagno === null, 'dopo 10 secondi Aurora torna a casa');
// pausa
await tap(conv.W - 9, 9);
await p.waitForTimeout(300);
ok(await p.evaluate(() => window.__azione.scene.isPaused('Stanza')), 'il tasto pausa ferma il gioco');
// lo Stretto: dalla schermata iniziale si sceglie "Si parte da: Stretto"
await p.evaluate(() => { window.__azione.scene.getScenes(true).forEach((sc) => sc.scene.stop()); window.__azione.scene.start('InizioAzione'); });
await p.waitForTimeout(800);
await tap(partenzaX(2), partenzaY);
await p.waitForTimeout(300);
await p.screenshot({ path: OUT + 'scelta-stretto.png' });
ok(await p.evaluate(() => window.__azione.scene.getScene('InizioAzione').partenza === 'torre_faro'), 'toccando "Stretto" si parte dallo Stretto');
await tap(conv.W / 2, conv.H - 62 + 24 + 13);
await p.waitForTimeout(1200);
ok(await p.evaluate(() => window.__azione.scene.getScene('Stanza').area.id === 'torre_faro'), 'si arriva a Torre Faro');
await finisciDialogo();
const cancello = () => p.evaluate(() => window.__azione.scene.getScene('Stanza').porte.find((d) => d.porta === 'S')?.aperta);
ok(!(await cancello()), 'senza giubbotto il cancello verso la costa è chiuso');
await p.evaluate(() => { const st = window.__azione.scene.getScene('Stanza'); st.eroi[st.controllato].spr.setPosition(5 * 16 + 8, 3 * 16 + 4); });
await p.waitForTimeout(300);
ok(await p.evaluate(() => window.__azione.scene.getScene('Stanza').vicino?.dialogo === 'st_capitano_ninu'), 'vicino al Capitano Ninu compare "Parla"');
await tap(conv.W - 36, conv.H - 40);
await p.waitForTimeout(300);
await finisciDialogo();
await p.waitForTimeout(300);
ok(await cancello(), 'col giubbotto del Capitano il cancello si apre');
await p.screenshot({ path: OUT + 'tocchi-torre-faro.png' });
// capitolo 1: si parte da Piazza del Duomo con Aurora, e all'inizio non c'è nessuno da chiamare
await p.evaluate(() => { window.__azione.scene.getScenes(true).forEach((sc) => sc.scene.stop()); window.__azione.scene.start('InizioAzione'); });
await p.waitForTimeout(800);
await tap(partenzaX(0), partenzaY);
await p.waitForTimeout(300);
await tap(conv.W / 2, conv.H - 62 + 24 + 13);
await p.waitForTimeout(1200);
ok(await p.evaluate(() => { const st = window.__azione.scene.getScene('Stanza'); return st.area.id === 'catania' && st.controllato === 'aurora'; }), 'il capitolo 1 parte in Piazza del Duomo con Aurora');
ok(await inDialogo(), 'in piazza parte il dialogo d\'inizio');
await finisciDialogo();
await p.waitForTimeout(300);
ok(await p.evaluate(() => window.__azione.scene.getScene('Stanza').aiutiDisponibili().length === 0), 'all\'inizio non c\'è nessuno da chiamare con AIUTO');
await p.screenshot({ path: OUT + 'tocchi-catania.png' });
ok(errori.length === 0, `nessun errore nella pagina ${errori.slice(0, 3).join(' | ')}`);
await b.close();
