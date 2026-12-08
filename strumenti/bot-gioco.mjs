// Comandi condivisi dai test automatici dei capitoli (sviluppo, richiede Playwright):
// tocchi, dialoghi, spostamenti sulla mappa e un piccolo "bot" che combatte.
export function creaBot(page, ok, OUT) {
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
    const nemici = await page.evaluate(() => window.__trinacria.scene.getScene('Battaglia').motore?.nemici.map((n) => n.id).join('+') ?? '?');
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
          if (B.chi !== chi || B.turno !== s.motore.turno) { B.saltaCura = false; B.saltaAbilita = false; } // nuovo turno: si può riprovare a curare
          B.chi = chi; B.turno = s.motore.turno;
          if (chi === 'Isabella' && (ko.length || basso.length) && !B.saltaCura) { B.piano = 'cura'; i = 1; }
          else if (!dis[4]) { B.piano = 'aiuto'; i = 4; }
          else if (basso.length && !dis[2] && chi !== 'Isabella') { B.piano = 'oggetto'; i = 2; }
          else if (chi !== 'Isabella' && s.motore.attivo?.pe >= 4 && !B.saltaAbilita) { B.piano = 'abilita'; i = 1; }
          else { B.piano = 'attacco'; i = 0; }
        } else if (B.piano === 'abilita' && v.includes('< Indietro') && !v.includes(E[0].nome)) {
          const pref = ['Pioggia di lapilli', 'Fiammata', 'Tiro a giro', 'Colpo furtivo'].find((n) => usabile(n));
          if (pref) { i = v.indexOf(pref); B.piano = 'bersaglio'; } else { B.piano = 'attacco'; B.saltaAbilita = true; i = v.length - 1; }
        } else if (B.piano === 'cura' && v.includes('Corno curativo')) {
          B.cura = ko.length && usabile('Soffio vitale') ? 'Soffio vitale' : basso.length >= 2 && usabile('Arcobaleno') ? 'Arcobaleno' : 'Corno curativo';
          i = v.indexOf(B.cura);
          if (dis[i]) { B.piano = 'attacco'; B.saltaCura = true; i = v.length - 1; }
        } else if (B.piano === 'oggetto' && v.some((x) => /Arancino|Cannolo|Supplì/.test(x))) {
          i = v.findIndex((x) => /Cannolo|Supplì|Arancino/.test(x));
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
    battaglie.push({ nemici, secondi: Math.round((Date.now() - t0) / 1000), sconfitte });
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
  const salv = () => page.evaluate(() => JSON.parse(localStorage.getItem('trinacria-auto')));
  const faccia = async (tasto) => { await page.keyboard.down(tasto); await page.waitForTimeout(40); await page.keyboard.up(tasto); await page.waitForTimeout(250); };
  const premi = async () => { await page.keyboard.press('Space'); await page.waitForTimeout(400); await gestisci(); };
  return { schermo, tap, tapRiga, dial, dialogo, m, fermo, inBattaglia, battaglie, combatti, gestisci, tapTile, vai, parla, tieni, gruppo, salv, faccia, premi };
}
