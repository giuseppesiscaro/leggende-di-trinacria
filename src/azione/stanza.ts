// Pittura delle aree del prototipo azione (vista dall'alto in 3/4).
// La pianta di ogni area (vedi aree.ts) è una griglia di caratteri; pavimento, acqua e muri
// vengono dipinti una volta sola su una texture "area_<id>". Gli oggetti (colonne, alberi...) sono sprite a parte.
import Phaser from 'phaser';
import type { DefArea } from './aree';
import { hx, mescola } from './sprite';

export const T = 16; // lato di una casella in pixel

/** Generatore pseudo-casuale con seme (stessa stanza a ogni partita). */
export function casuale(seme: number): () => number {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Caselle che bloccano il passo. Gli oggetti (colonne, casse, alberi...) hanno un corpo più piccolo, a parte. */
export const SOLIDI = '#fgRhBawFmQK';
/** Caselle con un oggetto sopra (pavimento sotto). */
export const OGGETTI = 'crbxvTlnFkPYLEX';

export function cellaDi(pianta: string[], cx: number, cy: number): string {
  if (cy < 0 || cy >= pianta.length || cx < 0 || cx >= pianta[0].length) return '#';
  return pianta[cy][cx];
}

/** Dipinge l'area sulla texture "area_<id>" (se non c'è già) e ne restituisce la chiave. */
export function dipingiArea(scena: Phaser.Scene, area: DefArea): string {
  const chiave = `area_${area.id}`;
  if (scena.textures.exists(chiave)) return chiave;
  const P = area.pianta;
  const C = P[0].length;
  const R = P.length;
  const tela = scena.textures.createCanvas(chiave, C * T, R * T)!;
  const ctx = tela.getContext();
  const px = (x: number, y: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
  };
  const cella = (cx: number, cy: number) => cellaDi(P, cx, cy);
  const rnd = casuale(area.id.length * 7 + 3);
  const porto = area.tema === 'porto';
  const terme = area.tema === 'terme';
  const catania = area.tema === 'catania';
  const interno = area.tema === 'interno';
  const mare = area.tema === 'faro' || area.tema === 'costa';

  // ---------------------------------------------------------------- pavimento
  for (let cy = 0; cy < R; cy++)
    for (let cx = 0; cx < C; cx++) {
      const ch = cella(cx, cy);
      if (porto) travertino(cx, cy);
      else if (terme) {
        cocciopesto(cx, cy);
        if (ch === 's') sabbiaRossa(cx, cy);
      } else if (interno) tavole(cx, cy);
      else if (catania && 'eT'.includes(ch)) prato(cx, cy);
      else if (catania) basolato(cx, cy, ch === ',');
      else if (mare) {
        if (area.tema === 'faro' && 'eT'.includes(ch)) prato(cx, cy);
        else if (area.tema === 'faro' && '.lnRhB'.includes(ch)) lastre(cx, cy);
        else sabbia(cx, cy);
        if (ch === 'u') reti(cx, cy);
      } else if ('eT'.includes(ch)) prato(cx, cy);
      else if (ch === 'G') sterrato(cx, cy);
      else sampietrini(cx, cy);
    }

  function basolato(cx: number, cy: number, bianco: boolean): void {
    // lastre di pietra lavica (scura) e fasce di pietra bianca, come in piazza del Duomo
    const off = cy % 2 ? 8 : 0;
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) {
        const gx = cx * T + x;
        const gy = cy * T + y;
        const lx = (gx + off) % 16;
        const ly = gy % 8;
        const k = (Math.floor((gx + off) / 16) * 5 + Math.floor(gy / 8) * 3) % 4;
        let c = bianco ? [hx('calcare'), mescola('calcare', 'calcare_ombra', 0.4), hx('calcare'), mescola('calcare', 'bianco', 0.4)][k] : [hx('basalto'), mescola('basalto', 'basalto_scuro', 0.4), mescola('basalto', 'grigio_pietra', 0.25), hx('basalto')][k];
        if (lx === 15 || ly === 7) c = bianco ? hx('calcare_ombra') : hx('basalto_scuro');
        else if (lx === 0 || ly === 0) c = mescola(c, 'bianco', 0.15);
        if (!bianco && (gx * 7 + gy * 11) % 37 === 0) c = hx('basalto_scuro'); // i buchini della lava
        px(gx, gy, c);
      }
  }

  function cocciopesto(cx: number, cy: number): void {
    // pavimento delle terme romane: coccio rosso con le tessere chiare sparse
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) {
        const gx = cx * T + x;
        const gy = cy * T + y;
        const r = rnd();
        let c = mescola('terracotta', 'terracotta_scura', 0.35);
        if (r < 0.06) c = hx('calcare_ombra');
        else if (r < 0.14) c = hx('terracotta_scura');
        else if (r < 0.2) c = mescola('terracotta', 'arancio', 0.3);
        if (x === 0 && cx % 3 === 0) c = mescola(c, 'contorno', 0.2);
        px(gx, gy, c);
      }
  }

  function sabbiaRossa(cx: number, cy: number): void {
    // sabbia smossa (lì sotto Sole sente qualcosa)
    for (let y = 1; y < T - 1; y++)
      for (let x = 1; x < T - 1; x++) {
        const gx = cx * T + x;
        const gy = cy * T + y;
        const bordo = Math.min(x, y, T - 1 - x, T - 1 - y);
        if (bordo < 2 && rnd() < 0.5) continue;
        px(gx, gy, rnd() < 0.15 ? hx('ocra_scura') : (gx + gy) % 5 === 0 ? mescola('ocra', 'arancio', 0.4) : hx('ocra'));
      }
  }

  function tavole(cx: number, cy: number): void {
    // pavimento di legno delle botteghe
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) {
        const gx = cx * T + x;
        const gy = cy * T + y;
        const asse = Math.floor(gy / 5);
        const fine = (gx + asse * 11) % 24 === 0;
        let c = asse % 2 ? hx('legno') : mescola('legno', 'legno_scuro', 0.3);
        if (gy % 5 === 4 || fine) c = hx('legno_scuro');
        else if ((gx * 3 + gy * 7) % 19 === 0) c = mescola(c, 'legno_scuro', 0.4);
        px(gx, gy, c);
      }
  }

  function sabbia(cx: number, cy: number): void {
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) {
        const gx = cx * T + x;
        const gy = cy * T + y;
        const r = rnd();
        // increspature lasciate dal vento e qualche conchiglia
        let c = (gy + Math.round(Math.sin(gx / 5) * 1.5)) % 7 === 0 ? mescola('ocra', 'ocra_scura', 0.35) : mescola('ocra', 'calcare', 0.45);
        if (r < 0.03) c = hx('calcare');
        else if (r < 0.05) c = hx('ocra_scura');
        px(gx, gy, c);
      }
  }

  function lastre(cx: number, cy: number): void {
    // lungomare: lastre di pietra chiara
    const base = (cx * 3 + cy) % 4 === 0 ? mescola('calcare', 'grigio_pietra', 0.35) : mescola('calcare', 'calcare_ombra', 0.25);
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) {
        const gx = cx * T + x;
        const gy = cy * T + y;
        const off = cy % 2 ? 8 : 0;
        px(gx, gy, y === T - 1 || (x + off) % T === T - 1 ? hx('calcare_ombra') : y === 0 ? hx('bianco') : base);
      }
  }

  function reti(cx: number, cy: number): void {
    // reti da pesca stese ad asciugare
    for (let y = 1; y < T - 1; y++)
      for (let x = 1; x < T - 1; x++) {
        const gx = cx * T + x;
        const gy = cy * T + y;
        if ((gx + gy) % 4 === 0 || (gx - gy + 400) % 4 === 0) px(gx, gy, (gx + gy) % 8 === 0 ? hx('rosso_scuro') : hx('legno_scuro'));
      }
  }

  function travertino(cx: number, cy: number): void {
    const L1 = hx('calcare');
    const L2 = mescola('calcare', 'calcare_ombra', 0.45);
    const base = (cx + cy) % 2 === 0 ? L1 : L2;
    const FUGA = hx('calcare_ombra');
    ctx.fillStyle = base;
    ctx.fillRect(cx * T, cy * T, T, T);
    ctx.fillStyle = FUGA;
    ctx.fillRect(cx * T + 15, cy * T, 1, T);
    ctx.fillRect(cx * T, cy * T + 15, T, 1);
    ctx.fillStyle = base === L1 ? hx('bianco') : mescola('bianco', base, 0.5);
    ctx.fillRect(cx * T, cy * T, 15, 1);
    ctx.fillRect(cx * T, cy * T, 1, 15);
    if (rnd() < 0.18) {
      let x = cx * T + 3 + Math.floor(rnd() * 9);
      let y = cy * T + 3 + Math.floor(rnd() * 9);
      const n = 3 + Math.floor(rnd() * 3);
      for (let k = 0; k < n; k++) {
        px(x, y, FUGA);
        x += rnd() < 0.5 ? 0 : 1;
        y += 1;
      }
    }
  }

  function sampietrini(cx: number, cy: number): void {
    // cubetti di basalto a file sfalsate, come nelle strade di Roma
    const fuga = hx('basalto_scuro');
    const chiari = [hx('basalto'), mescola('basalto', 'grigio_pietra', 0.35), mescola('basalto', 'basalto_scuro', 0.3)];
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) {
        const gx = cx * T + x;
        const gy = cy * T + y;
        const off = Math.floor(gy / 4) % 2 ? 2 : 0;
        if (gy % 4 === 3 || (gx + off) % 4 === 3) px(gx, gy, fuga);
        else {
          const k = (Math.floor((gx + off) / 4) * 7 + Math.floor(gy / 4) * 13) % 3;
          px(gx, gy, (gy % 4 === 0 && (gx + off) % 4 === 0) ? mescola(chiari[k], 'bianco', 0.25) : chiari[k]);
        }
      }
  }

  function prato(cx: number, cy: number): void {
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) {
        const r = rnd();
        px(cx * T + x, cy * T + y, r < 0.08 ? hx('verde_scuro') : r < 0.16 ? mescola('verde', 'bianco', 0.25) : hx('verde'));
      }
    // bordo di terra verso la strada
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as [number, number][]) {
      if ('eT#'.includes(cella(cx + dx, cy + dy))) continue;
      for (let k = 0; k < T; k++) {
        const x = dx === 0 ? cx * T + k : dx < 0 ? cx * T : cx * T + T - 1;
        const y = dy === 0 ? cy * T + k : dy < 0 ? cy * T : cy * T + T - 1;
        px(x, y, hx('verde_scuro'));
      }
    }
  }

  function sterrato(cx: number, cy: number): void {
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) px(cx * T + x, cy * T + y, rnd() < 0.12 ? hx('ocra_scura') : mescola('ocra', 'terracotta', 0.25));
  }

  // ---------------------------------------------------------------- mosaico in bianco e nero
  if (area.mosaico) {
    const M = area.mosaico;
    const MX = M.x * T;
    const MY = M.y * T;
    const MW = M.w * T;
    const MH = M.h * T;
    const NERO = hx('basalto_scuro');
    const BIANCO = hx('calcare');
    const onda = [1, 2, 3, 4, 4, 3, 2, 1];
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        const bordo = Math.min(x, y, MW - 1 - x, MH - 1 - y);
        let c: string;
        if (bordo < 2) c = NERO;
        else if (bordo < 8) c = bordo - 2 < onda[(Math.min(y, MH - 1 - y) < 8 ? x : y) % 8] ? NERO : BIANCO;
        else if (bordo < 9) c = NERO;
        else c = x % 6 === 3 && y % 6 === 3 ? hx('calcare_ombra') : BIANCO;
        px(MX + x, MY + y, c);
      }
    const cx0 = MX + MW / 2;
    const cy0 = MY + MH / 2;
    const raggio = Math.min(MW, MH) / 2 - 10;
    for (let r = 0; r < raggio; r++)
      for (const [ang, col] of [
        [0, 'terracotta'],
        [Math.PI / 2, 'basalto_scuro'],
        [Math.PI, 'basalto_scuro'],
        [(3 * Math.PI) / 2, 'basalto_scuro'],
      ] as [number, string][]) {
        const larg = Math.max(0, Math.floor((raggio - r) / 8));
        for (let w = -larg; w <= larg; w++)
          px(Math.round(cx0 + Math.cos(ang) * r - Math.sin(ang) * w), Math.round(cy0 + Math.sin(ang) * r * 0.7 + Math.cos(ang) * w * 0.7), hx(col));
      }
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (dx * dx + dy * dy <= 4) px(cx0 + dx, cy0 + dy, hx('oro'));
  }

  // ---------------------------------------------------------------- sabbia rossa portata dallo Scirocco
  for (const [i, [x0, y0, rx, ry]] of (area.dune ?? []).entries()) {
    const g = casuale(i + 1);
    const o = [g() * 6, g() * 6, g() * 6];
    const chiara = mescola('ocra', 'arancio', 0.45);
    const media = mescola('arancio', 'terracotta', 0.3);
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++) {
        const a = Math.atan2(y, x);
        const d = (x / rx) ** 2 + (y / ry) ** 2 - (Math.sin(a * 3 + o[0]) * 0.12 + Math.sin(a * 5 + o[1]) * 0.08);
        let c: string | null = null;
        if (d < 0.55) c = chiara;
        else if (d < 0.85) c = media;
        else if (d < 1 && (x + y) % 2 === 0) c = media;
        if (!c) continue;
        if (d < 0.5 && (y + Math.round(Math.sin(x / 4 + o[2]) * 1.5)) % 5 === 0) c = media;
        px(x0 + x, y0 + y, c);
      }
  }

  // ---------------------------------------------------------------- acqua (lago esagonale, canale)
  const acqua = (ch: string) => 'wapm'.includes(ch) || (ch === 'Y' && area.tema === 'faro');
  for (let cy = 0; cy < R; cy++)
    for (let cx = 0; cx < C; cx++) {
      const ch = cella(cx, cy);
      if (!acqua(ch)) continue;
      for (let y = 0; y < T; y++)
        for (let x = 0; x < T; x++) {
          const gx = cx * T + x;
          const gy = cy * T + y;
          let c = (gx * 3 + gy * 5) % 23 === 0 || ((gy + Math.floor(gx / 6)) % 9 === 0 && gx % 6 < 3) ? hx('azzurro_chiaro') : hx('azzurro');
          if (ch === 'a') c = mescola(c, 'verde_scuro', 0.25); // il canale è più verde
          if (ch === 'm' || ch === 'Y' || (ch === 'p' && mare)) c = (gx * 7 + gy * 3) % 29 === 0 || ((gy + Math.floor(gx / 7)) % 11 === 0 && gx % 7 < 4) ? hx('azzurro') : mescola('azzurro', 'blu_scuro', 0.45);
          // bordo di pietra dove l'acqua confina con la terra
          const su = !acqua(cella(cx, cy - 1));
          const giu = !acqua(cella(cx, cy + 1));
          const sx = !acqua(cella(cx - 1, cy));
          const dx = !acqua(cella(cx + 1, cy));
          if (ch === 'm') {
            // il mare arriva sulla sabbia: schiuma bianca
            if ((giu && y > T - 4) || (sx && x < 3) || (dx && x > T - 4)) c = (gx + gy) % 3 ? hx('bianco') : hx('azzurro_chiaro');
          } else {
            const sponda = mare || terme ? 'basalto' : 'calcare_ombra';
            if ((su && y < 3) || (sx && x < 2) || (dx && x > T - 3)) c = y === 0 || x === 0 || x === T - 1 ? hx('contorno') : hx(sponda);
            else if (su && y < 6) c = mescola(c, 'contorno', 0.35); // ombra della sponda
            if (giu && y > T - 3) c = y === T - 1 ? hx('contorno') : hx(sponda);
          }
          px(gx, gy, c);
        }
      if (ch === 'p') {
        // ponte di legno sopra il canale
        for (let y = 0; y < T; y++)
          for (let x = 0; x < T; x++) {
            const gx = cx * T + x;
            const gy = cy * T + y;
            const bordoSx = cella(cx - 1, cy) !== 'p' && x < 2;
            const bordoDx = cella(cx + 1, cy) !== 'p' && x > T - 3;
            let c = gy % 4 === 3 ? hx('legno_scuro') : hx('legno');
            if (bordoSx || bordoDx) c = x === 0 || x === T - 1 ? hx('contorno') : hx('legno_scuro');
            px(gx, gy, c);
          }
      }
    }

  // ---------------------------------------------------------------- Fiumicino: tetti, case, bar, aeroporto
  for (let cy = 0; cy < R; cy++)
    for (let cx = 0; cx < C; cx++) {
      const ch = cella(cx, cy);
      for (let y = 0; y < T; y++)
        for (let x = 0; x < T; x++) {
          const gx = cx * T + x;
          const gy = cy * T + y;
          let c: string | null = null;
          if (ch === 'R') {
            // tetto di coppi
            const off = Math.floor(gy / 4) % 2 ? 2 : 0;
            c = gy % 4 === 3 ? hx('terracotta_scura') : (gx + off) % 4 === 0 ? mescola('terracotta', 'arancio', 0.4) : hx('terracotta');
            if (cella(cx, cy - 1) !== 'R' && y === 0) c = hx('contorno');
          } else if (ch === 'h' || ch === 'B') {
            // facciata gialla romana con finestre (o il bar con la tenda a strisce)
            c = y === T - 1 ? hx('contorno') : hx('ocra');
            if (x === 0 && cella(cx - 1, cy) !== 'h' && cella(cx - 1, cy) !== 'B') c = hx('ocra_scura');
            if (ch === 'h' && x >= 5 && x <= 10 && y >= 4 && y <= 11) c = x === 5 || x === 10 || y === 4 || y === 11 ? hx('legno_scuro') : y < 8 ? hx('azzurro_chiaro') : hx('azzurro');
            if (ch === 'B') {
              // tenda a strisce: rossa al bar di Fiumicino, azzurra al chiosco delle granite
              const tenda = mare ? 'azzurro' : 'rosso';
              if (y < 6) c = Math.floor(x / 3) % 2 ? hx('bianco') : hx(tenda);
              if (y === 6) c = hx(mare ? 'blu' : 'rosso_scuro');
              if (y >= 8 && x >= 3 && x <= 12) c = y === 8 ? hx('legno_scuro') : hx('contorno');
            }
          } else if (ch === 'f' && catania) {
            // facciata barocca del Duomo di Sant'Agata: pietra bianca, colonne, il portone al centro
            const yy = gy - T;
            const colonna = [2, 4, 6, 8].some((k) => Math.abs(gx - k * T) < 3);
            c = colonna ? (Math.abs(gx - Math.round(gx / T) * T) < 1 ? hx('bianco') : hx('calcare_ombra')) : (yy % 8 === 7 ? hx('calcare_ombra') : hx('calcare'));
            if (yy < 3) c = yy === 0 ? hx('contorno') : hx('ocra');
            if (gx >= 4 * T + 4 && gx < 6 * T + 12 && yy >= 10) c = yy === 10 ? hx('ocra_scura') : (gx - 4 * T) % 6 === 0 ? hx('legno') : hx('legno_scuro');
            if (yy >= 2 * T - 2) c = mescola(c, 'contorno', 0.4);
          } else if (ch === 'g' && catania) {
            // l'inizio di via Etnea, tra i palazzi
            const yy = gy - T;
            c = mescola('basalto', 'contorno', 0.55 - yy / 80);
            if (x === 0 || x === T - 1) c = hx('basalto_scuro');
          } else if (ch === '#' && catania) {
            // palazzi di pietra lavica con la cornice bianca
            const r = (gx * 5 + gy * 3) % 13;
            c = r < 2 ? hx('basalto') : hx('basalto_scuro');
            if ((gx + gy * 2) % 16 === 0) c = hx('calcare_ombra');
            const sotto = cella(cx, cy + 1);
            if (y >= T - 3 && sotto !== '#' && sotto !== 'f') c = y === T - 1 ? hx('contorno') : hx('calcare');
          } else if (interno && (ch === '#' || ch === 'G')) {
            c = ch === 'G' ? mescola('legno_scuro', 'contorno', 0.5) : (gx + gy) % 9 === 0 ? hx('basalto') : hx('basalto_scuro');
          } else if (interno && ch === 'f') {
            const yy = gy - T;
            if (area.id === 'bottega_pupi') {
              // il sipario rosso del teatro dei pupi
              const piega = (gx % 6) / 6;
              c = piega < 0.2 ? hx('rosso_scuro') : piega > 0.75 ? mescola('rosso', 'arancio', 0.25) : hx('rosso');
              if (yy < 4) c = yy === 3 ? hx('oro') : hx('rosso_scuro');
            } else {
              // muro di pietra con le armi appese
              c = yy % 8 === 7 || (gx + (Math.floor(yy / 8) % 2) * 6) % 12 === 0 ? hx('basalto') : hx('grigio_pietra');
              const k = gx % 24;
              if (yy > 4 && yy < 26 && (k === 6 || k === 7)) c = yy < 8 ? hx('oro') : hx('bianco'); // spade
              if (yy > 8 && yy < 20 && k >= 15 && k <= 20 && (k - 15) ** 2 / 9 + (yy - 14) ** 2 / 36 < 1) c = (yy + k) % 3 ? hx('rosso') : hx('oro'); // scudi
            }
            if (yy >= 2 * T - 2) c = mescola(c, 'contorno', 0.45);
          } else if (ch === 'Q') {
            // il palco dei pupi
            c = y > T - 5 ? (x % 4 === 0 ? hx('oro') : hx('rosso_scuro')) : gy % 4 === 3 ? hx('legno_scuro') : hx('legno');
            if (y === T - 1) c = hx('contorno');
          } else if (ch === 'K') {
            // il bancone di Mastro Nino
            c = y < 5 ? (y === 0 ? hx('contorno') : hx('legno')) : y === T - 1 ? hx('contorno') : x % 8 === 0 ? hx('contorno') : hx('legno_scuro');
          } else if (ch === 'f' && area.tema === 'fiumicino') {
            // vetrate dell'aeroporto
            const yy = gy - T;
            c = x % 8 === 0 || yy % 10 === 0 ? hx('grigio_pietra') : yy < 4 ? hx('azzurro_chiaro') : mescola('azzurro', 'blu_scuro', 0.3 + ((x % 8) / 20));
            if (yy >= 2 * T - 2) c = hx('basalto_scuro');
          } else if (ch === '#' && mare) {
            // costa: roccia vista dall'alto; Torre Faro: muretto bianco
            const r = (gx * 7 + gy * 13) % 11;
            if (area.tema === 'costa') c = r < 2 ? hx('basalto_chiaro') : r < 5 ? hx('basalto_scuro') : hx('basalto');
            else c = r < 3 ? hx('calcare_ombra') : hx('calcare');
            const sotto = cella(cx, cy + 1);
            if (y === T - 1 && sotto !== '#' && sotto !== 'f' && sotto !== 'g') c = hx('contorno');
          } else if ((ch === 'f' || ch === 'g') && area.tema === 'costa') {
            // parete di scogliera a strati
            const yy = gy - T;
            const strato = Math.floor((yy + Math.round(Math.sin(gx / 6) * 2)) / 5);
            c = [hx('ocra_scura'), mescola('ocra_scura', 'basalto', 0.5), hx('basalto_chiaro'), mescola('ocra', 'ocra_scura', 0.5)][strato % 4];
            if ((gx * 5 + gy * 3) % 17 === 0) c = hx('basalto_scuro');
            if (yy >= 2 * T - 3) c = mescola(c, 'contorno', 0.4);
          } else if (ch === '#' && !porto) {
            // siepe intorno al paese
            const r = (gx * 7 + gy * 13) % 11;
            c = r < 2 ? hx('verde') : r < 4 ? '#1f4a28' : hx('verde_scuro');
            if (y === T - 1 && !'#'.includes(cella(cx, cy + 1))) c = hx('contorno');
          }
          if (c) px(gx, gy, c);
        }
    }

  // ---------------------------------------------------------------- muri del porto: cima chiara + facciata di mattoni
  if (porto || terme) {
    // al porto mattoni e travertino; nelle terme sotto Catania blocchi di pietra lavica
    const MATT = terme ? 'basalto' : 'terracotta';
    const MATT_SCURO = terme ? 'basalto_scuro' : 'terracotta_scura';
    const CIMA = terme ? 'basalto_scuro' : 'calcare_ombra';
    const BORDO = terme ? 'basalto' : 'ocra_scura';
    const MALTA = hx(terme ? 'contorno' : 'calcare_ombra');
    const solido = (x: number, y: number) => cella(x, y) === '#';
    for (let cy = 0; cy < R; cy++)
      for (let cx = 0; cx < C; cx++) {
        const ch = cella(cx, cy);
        if (ch === '#') {
          for (let y = 0; y < T; y++)
            for (let x = 0; x < T; x++) {
              const gx = cx * T + x;
              const gy = cy * T + y;
              let c = hx(CIMA);
              if (((gx >> 3) + (gy >> 2)) % 5 === 0) c = mescola(CIMA, BORDO, 0.4);
              if (y === 0 && !solido(cx, cy - 1) && cy > 0) c = hx('contorno');
              else if (y === T - 1 && !solido(cx, cy + 1) && cy < R - 1) c = hx('contorno');
              else if (x === 0 && !solido(cx - 1, cy) && cx > 0) c = hx('contorno');
              else if (x === T - 1 && !solido(cx + 1, cy) && cx < C - 1) c = hx('contorno');
              else if (y === T - 2 && !solido(cx, cy + 1) && cy < R - 1) c = hx(BORDO);
              px(gx, gy, c);
            }
        } else if (ch === 'f' || ch === 'g') {
          for (let y = 0; y < T; y++)
            for (let x = 0; x < T; x++) {
              const gx = cx * T + x;
              const gy = cy * T + y;
              const yy = gy - T;
              const off = Math.floor(yy / 4) % 2 ? 4 : 0;
              let c: string;
              if (yy % 4 === 3 || (gx + off) % 8 === 7) c = MALTA;
              else {
                c = Math.floor((gx + off) / 8) % 3 ? hx(MATT) : mescola(MATT, MATT_SCURO, 0.35);
                if (yy % 4 === 0) c = mescola(c, terme ? 'basalto_chiaro' : 'arancio', 0.3);
              }
              if (yy >= 2 * T - 3) c = mescola(c, 'contorno', 0.35 + 0.15 * (yy - (2 * T - 3)));
              px(gx, gy, c);
            }
        } else if (ch === 'G') {
          // varco nel muro: soglia scura (il passaggio verso la stanza accanto)
          for (let y = 0; y < T; y++)
            for (let x = 0; x < T; x++) px(cx * T + x, cy * T + y, mescola(CIMA, 'contorno', 0.45));
        }
      }
    // archi dei passaggi a nord (dietro il cancello)
    for (let cx = 0; cx < C - 1; cx++) {
      if (cella(cx, 1) !== 'g' || cella(cx - 1, 1) === 'g') continue;
      const ax = cx * T;
      for (let y = T + 2; y < 3 * T; y++)
        for (let x = ax; x < ax + 2 * T; x++) {
          if (y < T + 14 && (x - ax - 15.5) ** 2 / 256 + (y - T - 14) ** 2 / 144 > 1) continue;
          px(x, y, y > T + 3 ? hx('contorno') : hx(BORDO));
        }
      for (let y = T + 2; y < 3 * T; y++) {
        px(ax - 2, y, hx(CIMA));
        px(ax - 1, y, hx(BORDO));
        px(ax + 2 * T, y, hx(BORDO));
        px(ax + 2 * T + 1, y, hx(CIMA));
      }
    }
    // ombre dei muri sul pavimento
    ctx.fillStyle = 'rgba(27,22,34,0.28)';
    ctx.fillRect(T, 3 * T, C * T - 2 * T, 5);
    ctx.fillRect(T, 3 * T, 4, R * T - 4 * T);
  } else if (area.tema === 'costa') {
    // grotte nella scogliera (passaggi a nord)
    for (let cx = 0; cx < C - 1; cx++) {
      if (cella(cx, 1) !== 'g' || cella(cx - 1, 1) === 'g') continue;
      const ax = cx * T;
      for (let y = T + 2; y < 3 * T; y++)
        for (let x = ax; x < ax + 2 * T; x++) {
          if (y < T + 14 && (x - ax - 15.5) ** 2 / 256 + (y - T - 14) ** 2 / 144 > 1) continue;
          px(x, y, y > T + 4 ? hx('contorno') : hx('basalto_scuro'));
        }
    }
    ctx.fillStyle = 'rgba(27,22,34,0.28)';
    ctx.fillRect(T, 3 * T, C * T - 2 * T, 5);
    ctx.fillRect(T, 3 * T, 4, R * T - 4 * T);
  } else {
    // ombra della facciata dell'aeroporto sulla piazza
    ctx.fillStyle = 'rgba(27,22,34,0.3)';
    ctx.fillRect(T, 3 * T, C * T - 2 * T, 4);
  }
  tela.refresh();
  return chiave;
}
