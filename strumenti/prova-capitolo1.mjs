// Test automatico (sviluppo, richiede Playwright). Gioca da solo tutto il capitolo 1: unisce il gruppo, entra nella bottega,
// va in Via Etnea, sveglia U Liotru, scende nei sotterranei, combatte (con un piccolo "bot"), trova Sole, batte il Turbine e chiude il capitolo.
// Avvia prima "npm run anteprima", poi: node strumenti/prova-capitolo1.mjs [indirizzo] [cartella-screenshot]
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
async function fermo() { for (let i = 0; i < 200; i++) { const s = await page.evaluate(() => { const g = window.__trinacria; if (g.scene.isActive('Battaglia') || g.scene.getScene('Dialogo').attivo) return false; const s = g.scene.getScene('Mappa'); return s.eroe.inMovimento || s.percorso.length > 0 || !!s.interazioneInAttesa; }); if (!s) return; await page.waitForTimeout(100); } }
const inBattaglia = () => page.evaluate(() => window.__trinacria.scene.isActive('Battaglia'));
const battaglie = [];
// Bot di battaglia: cura con Isabella o con gli oggetti quando serve, usa l'aiutante quando è pronto,
// poi le abilità d'attacco finché ci sono PE, altrimenti attacca.
async function combatti() {
  const t0 = Date.now();
  let primo = true;
  for (let k = 0; k < 4000; k++) {
    const r = await page.evaluate(() => {
      const g = window.__trinacria; const s = g.scene.getScene('Battaglia');
      if (!g.scene.isActive('Battaglia')) return 'fine';
      const L = s.lista; if (!L) return 'attesa';
      const v = L.voci.map((x) => x.testo), dis = L.voci.map((x) => !!x.disabilitata);
      const msg = s.righeMsg.map((r) => r.text).join(' ');
      const E = s.motore.eroi, B = (window.__bot ??= { sconfitte: 0 });
      const pct = (e) => e.pv / e.max.pv;
      const basso = E.filter((e) => e.pv > 0 && pct(e) < 0.45).sort((a, b) => pct(a) - pct(b));
      const ko = E.filter((e) => e.pv <= 0);
      const usabile = (n) => v.includes(n) && !dis[v.indexOf(n)];
      let i = 0;
      if (v.includes('Riprova la battaglia')) { i = v.indexOf('Riprova la battaglia'); B.sconfitte++; }
      else if (v[0] === 'Attacca') {
        const chi = (msg.match(/Tocca a (\S+)!/) || [])[1];
        if (B.chi !== chi || B.turno !== s.motore.turno) B.saltaCura = false; // nuovo turno: si può riprovare a curare
        B.chi = chi; B.turno = s.motore.turno;
        if (chi === 'Isabella' && (ko.length || basso.length) && !B.saltaCura) { B.piano = 'cura'; i = 1; }
        else if (!dis[4]) { B.piano = 'aiuto'; i = 4; }
        else if (basso.length && !dis[2] && chi !== 'Isabella') { B.piano = 'oggetto'; i = 2; }
        else if (chi !== 'Isabella' && s.motore.attivo?.pe >= 4) { B.piano = 'abilita'; i = 1; }
        else { B.piano = 'attacco'; i = 0; }
      } else if (B.piano === 'abilita' && v.includes('< Indietro') && !v.includes(E[0].nome)) {
        const pref = ['Pioggia di lapilli', 'Fiammata', 'Tiro a giro', 'Colpo furtivo'].find((n) => usabile(n));
        if (pref) { i = v.indexOf(pref); B.piano = 'bersaglio'; } else { B.piano = 'attacco'; i = v.length - 1; }
      } else if (B.piano === 'cura' && v.includes('Corno curativo')) {
        B.cura = ko.length && usabile('Soffio vitale') ? 'Soffio vitale' : basso.length >= 2 && usabile('Arcobaleno') ? 'Arcobaleno' : 'Corno curativo';
        i = v.indexOf(B.cura);
        if (dis[i]) { B.piano = 'attacco'; B.saltaCura = true; i = v.length - 1; }
      } else if (B.piano === 'oggetto' && v.some((x) => /Arancino|Cannolo/.test(x))) {
        i = v.findIndex((x) => /Cannolo|Arancino/.test(x));
      } else if (B.piano === 'cura' || B.piano === 'oggetto') {
        const t = B.piano === 'cura' && B.cura === 'Soffio vitale' ? ko[0] : basso[0];
        i = Math.max(0, t ? v.indexOf(t.nome) : 0);
      }
      L.seleziona(i); L.conferma();
      return 'scelta';
    });
    if (r === 'fine') break;
    if (primo && r === 'scelta') { primo = false; await page.screenshot({ path: `${OUT}/batt-${battaglie.length + 1}.png` }); }
    if (r === 'attesa') { await page.keyboard.press('Space'); await page.waitForTimeout(100); } else await page.waitForTimeout(60);
  }
  const sconfitte = await page.evaluate(() => window.__bot?.sconfitte ?? 0);
  battaglie.push({ secondi: Math.round((Date.now() - t0) / 1000), sconfitte });
  console.log(`  battaglia ${battaglie.length}: ${JSON.stringify(battaglie.at(-1))}`);
  await page.waitForTimeout(400);
}
// Gestisce dialoghi e battaglie che partono da soli (nemici che inseguono, dialoghi all'arrivo...)
async function gestisci() {
  for (let k = 0; k < 20; k++) {
    if ((await dial()).attivo) { await dialogo(); continue; }
    if (await inBattaglia()) { await combatti(); continue; }
    // dopo un dialogo la battaglia parte con un lampo: aspettiamo un po' prima di dire "finito"
    await page.waitForTimeout(900);
    if (!(await dial()).attivo && !(await inBattaglia())) return;
  }
}
async function tapTile(tx, ty) { const p = await page.evaluate(([tx, ty]) => { const s = window.__trinacria.scene.getScene('Mappa'); const c = s.cameras.main; return { x: tx * 16 + 8 - c.worldView.x, y: ty * 16 + 8 - c.worldView.y }; }, [tx, ty]); await tap(p.x, p.y); }
// va verso un tile lontano a pezzi (il tocco funziona solo su ciò che si vede)
async function vai(tx, ty, vicino = 0) {
  for (let i = 0; i < 20; i++) {
    await fermo();
    const p = await m(); if (Math.abs(p.x - tx) + Math.abs(p.y - ty) <= vicino) { await page.waitForTimeout(300); return; }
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
    await tapTile(cx, cy); await page.waitForTimeout(150); await fermo(); await gestisci();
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
const salv = () => page.evaluate(() => JSON.parse(localStorage.getItem('trinacria-auto')));
ok((await salv()).flag.sotterranei_aperti, 'U Liotru apre la scala');
await page.screenshot({ path: `${OUT}/23-scala.png` });
// ---- Sotterranei
const faccia = async (tasto) => { await page.keyboard.down(tasto); await page.waitForTimeout(40); await page.keyboard.up(tasto); await page.waitForTimeout(250); };
const premi = async () => { await page.keyboard.press('Space'); await page.waitForTimeout(400); await gestisci(); };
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
ok(errori.length === 0, `errori: ${JSON.stringify(errori)}`);
await b.close();
process.exit(esiti.includes(false) ? 1 : 0);
