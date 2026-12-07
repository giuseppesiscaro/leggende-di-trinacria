// Generatore di personaggi in pixel art.
// A partire dall'"aspetto" scritto in dati/personaggi.json (altezza, capelli, occhiali, colori...)
// disegna 9 fotogrammi da 16x28: 3 direzioni (giù, su, lato) x 3 pose (fermo, passo 1, passo 2).
// Il lato sinistro si ottiene specchiando il lato destro.
import Phaser from 'phaser';
import { PG_ALTEZZA as AH, PG_LARGHEZZA as AW } from '../config';
import type { AspettoPersonaggio, DefinizionePersonaggio } from '../tipi';
import { carDi, disegnaMatrice, ombra } from './palette';
import { CAV_ALTEZZA, CAV_LARGHEZZA, disegnaCavalcatura } from './cavalcatura';

export type Griglia = string[][];
export type Vista = 'giu' | 'su' | 'lato';

/** Indice del fotogramma: direzione (0 giù, 1 su, 2 lato) * 3 + posa (0 fermo, 1-2 passi). */
export const fotogramma = (vista: Vista, posa: number) => ({ giu: 0, su: 1, lato: 2 })[vista] * 3 + posa;

function nuovaGriglia(): Griglia {
  return Array.from({ length: AH }, () => Array<string>(AW).fill('.'));
}

/** Colori dell'aspetto tradotti in caratteri della palette. */
function colori(a: AspettoPersonaggio) {
  const cap = carDi(a.coloreCapelli);
  const pel = carDi(a.pelle);
  const ves = carDi(a.coloreVestito);
  const pan = carDi(a.pantaloni);
  return {
    cap,
    capO: ombra(cap),
    pel,
    pelO: ombra(pel),
    ves,
    vesO: ombra(ves),
    det: carDi(a.dettaglio),
    pan,
    panO: ombra(pan),
    scarpe: carDi(a.scarpe),
    occhiali: a.occhiali ? carDi(a.occhiali) : null,
  };
}

/** Disegna un fotogramma. passo: 0 = fermo, 1/2 = gambe alternate. */
export function disegnaFotogramma(a: AspettoPersonaggio, vista: Vista, passo: number): Griglia {
  const g = nuovaGriglia();
  const c = colori(a);
  const px = (x: number, y: number, car: string) => {
    if (y >= 0 && y < AH && x >= 0 && x < AW) g[y][x] = car;
  };
  const rett = (x: number, y: number, w: number, h: number, car: string) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, car);
  };

  const h = Math.min(AH, Math.max(16, a.altezza));
  const y0 = AH - h; // cima della testa
  const robusta = a.corporatura === 'robusta';
  const tunica = a.vestito === 'tunica';
  const lungGambe = Math.round(h * 0.3);
  const yT = y0 + 9; // inizio del busto
  const yL = AH - lungGambe; // inizio delle gambe
  const tx0 = vista === 'lato' ? (robusta ? 5 : 6) : robusta ? 4 : 5;
  const tx1 = vista === 'lato' ? (robusta ? 10 : 9) : robusta ? 11 : 10;
  const capelliLunghi = a.capelli === 'lisci_lunghi' || a.capelli === 'ricci_lunghi';
  const ricci = a.capelli === 'ricci' || a.capelli === 'ricci_lunghi';
  const fineCapelliLunghi = y0 + (capelliLunghi ? 13 : ricci ? 10 : 0);
  const corti = a.capelli === 'spazzola' || a.capelli === 'corti' || a.capelli === 'calvo';
  const calvo = a.capelli === 'calvo';

  // ---------- GAMBE ----------
  if (!tunica) {
    if (vista === 'lato') {
      // Le gambe si aprono a forbice durante il passo.
      const apertura = passo === 0 ? 0 : 2;
      for (let i = 0; i < lungGambe; i++) {
        const off = Math.round((apertura * i) / Math.max(1, lungGambe - 1));
        const y = yL + i;
        const ultima = i === lungGambe - 1;
        const dietro = passo === 2 ? 8 + off - 1 : 7 - off;
        const avanti = passo === 2 ? 7 - off : 7 + off;
        rett(dietro, y, 2, 1, ultima ? c.scarpe : c.panO);
        rett(avanti, y, 2, 1, ultima ? c.scarpe : c.pan);
        if (ultima) px(avanti + 2, y, c.scarpe);
      }
    } else {
      const gs = robusta ? 5 : 6; // gamba sinistra (colonne gs..gs+1 o +2)
      const lg = robusta ? 3 : 2;
      const gd = robusta ? 8 : 8;
      const altSx = passo === 1 ? 1 : 0; // gamba sollevata
      const altDx = passo === 2 ? 1 : 0;
      for (let i = 0; i < lungGambe; i++) {
        const y = yL + i;
        const ultimaSx = i === lungGambe - 1 - altSx;
        const ultimaDx = i === lungGambe - 1 - altDx;
        if (i < lungGambe - altSx) rett(gs, y, lg, 1, ultimaSx ? c.scarpe : c.pan);
        if (i < lungGambe - altDx) rett(gd, y, lg, 1, ultimaDx ? c.scarpe : c.panO);
      }
    }
  } else {
    // Tunica lunga: si vedono solo le punte dei piedi.
    const yFine = AH - 2;
    for (let y = yL; y < yFine; y++) {
      const allarga = Math.floor((y - yL) / 3);
      const x0 = tx0 - allarga;
      const x1 = tx1 + allarga;
      rett(x0, y, x1 - x0 + 1, 1, c.ves);
      px(x1, y, c.vesO);
    }
    const ultimaRigaTunica = yFine - 1;
    const allargaFine = Math.floor((ultimaRigaTunica - yL) / 3);
    rett(tx0 - allargaFine, ultimaRigaTunica, tx1 - tx0 + 1 + allargaFine * 2, 1, c.det);
    if (vista === 'lato') {
      const sp = passo === 0 ? 0 : 1;
      rett(7 - sp, AH - 2, 2, 2, c.scarpe);
      rett(9 + sp, AH - 2, 2, 2, c.scarpe);
    } else {
      rett(6, AH - 2 + (passo === 1 ? -1 : 0), 2, 2, c.scarpe);
      rett(8, AH - 2 + (passo === 2 ? -1 : 0), 2, 2, c.scarpe);
    }
  }

  // ---------- CAPELLI LUNGHI DIETRO LA SCHIENA (vista da dietro e di lato) ----------
  if ((capelliLunghi || ricci) && vista !== 'giu') {
    const xs = vista === 'su' ? 4 : 4;
    const xe = vista === 'su' ? 11 : 6;
    for (let y = y0 + 8; y <= fineCapelliLunghi; y++) {
      rett(xs, y, xe - xs + 1, 1, c.cap);
      if (ricci && (y % 2 === 0)) px(xs - 1, y, c.cap);
    }
  }

  // ---------- BUSTO ----------
  for (let y = yT; y < yL; y++) {
    rett(tx0, y, tx1 - tx0 + 1, 1, c.ves);
    px(tx1, y, c.vesO);
  }
  if (a.righe && vista !== 'lato') {
    for (let y = yT; y < yL; y++) for (let x = tx0 + 1; x < tx1; x += 2) px(x, y, c.det);
  }
  if (a.righe && vista === 'lato') {
    for (let y = yT; y < yL; y++) px(tx0 + 1, y, c.det);
  }
  if (a.vestito === 'armatura') {
    for (let y = yT; y < yL; y++) px(tx0, y, 'l');
    rett(tx0 - 1, yT, tx1 - tx0 + 3, 1, c.ves); // spallacci
    if (vista === 'giu') rett(7, yT + 2, 2, 2, c.det); // stemma
  }
  if (!tunica && !a.righe && a.vestito === 'maglia') rett(tx0, yL - 1, tx1 - tx0 + 1, 1, c.det); // cintura
  if (tunica) {
    // Sciarpa del colore di dettaglio
    rett(tx0, yT, tx1 - tx0 + 1, 1, c.det);
    if (vista === 'giu') px(tx0 + 1, yT + 1, c.det);
    if (vista === 'lato') px(tx0, yT + 1, c.det);
  }
  if (vista === 'giu' && a.vestito !== 'armatura' && !tunica) {
    px(7, yT, c.pel); // scollo
    px(8, yT, c.pel);
  }

  // ---------- BRACCIA ----------
  const lungBraccio = Math.max(3, yL - yT);
  if (vista === 'lato') {
    const dx = passo === 1 ? 1 : passo === 2 ? -1 : 0;
    for (let i = 1; i < lungBraccio; i++) {
      const x = 7 + (i > lungBraccio / 2 ? dx : 0);
      rett(x, yT + i, 2, 1, i === lungBraccio - 1 ? c.pel : c.vesO);
    }
  } else {
    const sx = tx0 - 1;
    const dxx = tx1 + 1;
    const suSx = passo === 2 ? 1 : 0;
    const suDx = passo === 1 ? 1 : 0;
    for (let i = 1; i < lungBraccio; i++) {
      if (i < lungBraccio - suSx) px(sx, yT + i, i === lungBraccio - 1 - suSx ? c.pel : c.ves);
      if (i < lungBraccio - suDx) px(dxx, yT + i, i === lungBraccio - 1 - suDx ? c.pel : c.vesO);
    }
  }

  // ---------- TESTA ----------
  if (vista === 'lato') {
    rett(6, y0 + 2, 6, 6, c.pel); // viso
    rett(7, y0 + 8, 4, 1, c.pel); // mento
    px(12, y0 + 5, c.pel); // naso
    px(11, y0 + 7, c.pelO);
  } else {
    rett(4, y0 + 2, 8, 6, c.pel);
    rett(5, y0 + 8, 6, 1, c.pel);
    for (let y = y0 + 2; y <= y0 + 7; y++) px(11, y, c.pelO);
    px(10, y0 + 8, c.pelO);
  }

  // ---------- CAPELLI ----------
  if (vista === 'su') {
    rett(4, y0 + 1, 8, 7, calvo ? c.pel : c.cap);
    rett(5, y0, 6, 1, calvo ? c.pel : c.cap);
    if (calvo) rett(4, y0 + 4, 8, 3, c.cap); // corona di capelli sulla nuca
    if (corti) {
      rett(5, y0 + 6, 6, 3, c.pel);
      px(4, y0 + 6, c.pelO);
      px(11, y0 + 6, c.pelO);
    } else {
      rett(4, y0 + 8, 8, 1, c.cap);
    }
    if (!calvo) for (let x = 5; x <= 10; x += 2) px(x, y0 + 1, c.capO);
  } else if (vista === 'giu') {
    rett(5, y0, 6, 1, calvo ? c.pel : c.cap);
    rett(4, y0 + 1, 8, 2, calvo ? c.pel : c.cap);
    if (corti) {
      if (a.capelli === 'spazzola') for (let x = 5; x <= 10; x += 2) px(x, y0, c.capO);
      if (calvo) px(9, y0 + 1, 'l'); // riflesso sulla testa pelata
      rett(6, y0 + 2, 4, 1, c.pel); // fronte
      px(4, y0 + 3, c.cap);
      px(11, y0 + 3, c.cap);
      if (calvo) {
        px(4, y0 + 4, c.cap);
        px(11, y0 + 4, c.cap);
      }
    } else {
      // frangia e lati che scendono
      const fine = capelliLunghi ? y0 + 12 : y0 + (ricci ? 9 : 6);
      for (let y = y0 + 1; y <= fine; y++) {
        px(3, y, c.cap);
        px(4, y, c.cap);
        px(11, y, c.cap);
        px(12, y, c.capO);
      }
      if (ricci) {
        for (let y = y0 + 2; y <= fine; y += 2) {
          px(2, y, c.cap);
          px(13, y, c.capO);
        }
        for (const x of [4, 6, 8, 10]) px(x, y0 - 1, c.cap);
        px(6, y0 + 3, c.cap);
        px(9, y0 + 3, c.cap);
        for (let x = 4; x <= 11; x += 3) px(x, y0 + 1, c.capO);
      } else {
        px(7, y0 + 2, c.capO); // riga dei capelli
      }
    }
  } else {
    // lato (verso destra): capelli sulla nuca a sinistra
    rett(5, y0, 6, 1, calvo ? c.pel : c.cap);
    rett(4, y0 + 1, 8, 2, calvo ? c.pel : c.cap);
    if (corti) {
      rett(4, y0 + (calvo ? 4 : 3), 3, calvo ? 3 : 3, c.cap);
      px(6, y0 + 5, c.pelO); // orecchio
      if (a.capelli === 'spazzola') for (let x = 5; x <= 10; x += 2) px(x, y0, c.capO);
    } else {
      const fine = capelliLunghi ? y0 + 12 : y0 + (ricci ? 9 : 7);
      for (let y = y0 + 1; y <= fine; y++) rett(4, y, 3, 1, c.cap);
      rett(7, y0 + 3, 1, 3, c.cap);
      if (ricci) {
        for (let y = y0 + 1; y <= fine; y += 2) px(3, y, c.cap);
        for (const x of [5, 7, 9]) px(x, y0 - 1, c.cap);
        px(11, y0 + 3, c.cap);
      }
      for (let y = y0 + 2; y <= fine; y += 2) px(4, y, c.capO);
    }
  }

  // ---------- OCCHI, OCCHIALI, BOCCA, BARBA ----------
  const yo = y0 + 5;
  if (vista === 'giu') {
    if (c.occhiali) {
      // Due lenti separate da un ponticello: montatura sopra, occhio al centro di ogni lente.
      rett(4, yo - 1, 8, 1, c.occhiali);
      px(4, yo, c.occhiali);
      px(5, yo, 'k');
      px(6, yo, c.occhiali);
      px(9, yo, c.occhiali);
      px(10, yo, 'k');
      px(11, yo, c.occhiali);
    } else {
      px(6, yo, 'k');
      px(9, yo, 'k');
    }
    px(7, y0 + 7, c.pelO);
    px(8, y0 + 7, c.pelO);
    if (a.barba) {
      px(4, y0 + 6, c.cap);
      px(11, y0 + 6, c.cap);
      rett(4, y0 + 7, 3, 1, c.cap);
      rett(9, y0 + 7, 3, 1, c.cap);
      rett(5, y0 + 8, 6, 1, c.cap);
      rett(6, y0 + 9, 4, 1, c.capO);
    }
  } else if (vista === 'lato') {
    if (c.occhiali) {
      px(8, yo, c.occhiali);
      px(9, yo, c.occhiali);
      px(10, yo, 'k');
      px(11, yo, c.occhiali);
      px(11, yo - 1, c.occhiali);
    } else {
      px(10, yo, 'k');
    }
    if (a.barba) {
      rett(8, y0 + 6, 2, 1, c.cap);
      rett(8, y0 + 7, 3, 1, c.cap);
      rett(7, y0 + 8, 5, 1, c.cap);
      rett(8, y0 + 9, 3, 1, c.capO);
      px(11, y0 + 7, c.pelO);
    }
  }

  contorna(g);
  return g;
}

/** Aggiunge il contorno scuro attorno alla figura (rende gli sprite leggibili su ogni sfondo). */
function contorna(g: Griglia): void {
  const copia = g.map((r) => r.slice());
  for (let y = 0; y < AH; y++) {
    for (let x = 0; x < AW; x++) {
      if (copia[y][x] !== '.') continue;
      const vicino =
        (x > 0 && copia[y][x - 1] !== '.') ||
        (x < AW - 1 && copia[y][x + 1] !== '.') ||
        (y > 0 && copia[y - 1][x] !== '.') ||
        (y < AH - 1 && copia[y + 1][x] !== '.');
      if (vicino) g[y][x] = 'k';
    }
  }
}

export const chiavePg = (id: string) => `pg-${id}`;
/** Versione "a piedi" (usata per i ritratti dei personaggi a cavallo). */
export const chiavePgAPiedi = (id: string) => `pg-${id}-a-piedi`;
export const chiavePngPg = (id: string) => `png-pg-${id}`;

const VISTE: Vista[] = ['giu', 'su', 'lato'];

/** Disegna 9 fotogrammi su una nuova texture. */
function creaFoglio(
  scena: Phaser.Scene,
  chiave: string,
  larghezza: number,
  altezza: number,
  disegna: (vista: Vista, posa: number) => Griglia,
): void {
  const tela = scena.textures.createCanvas(chiave, larghezza * 9, altezza);
  if (!tela) return;
  const ctx = tela.getContext();
  VISTE.forEach((vista) => {
    for (let posa = 0; posa < 3; posa++) {
      const g = disegna(vista, posa);
      const i = fotogramma(vista, posa);
      disegnaMatrice(ctx, g.map((r) => r.join('')), i * larghezza, 0);
      tela.add(i, 0, i * larghezza, 0, larghezza, altezza);
    }
  });
  tela.refresh();
}

/** Crea la texture con i 9 fotogrammi del personaggio e le sue animazioni di camminata. */
export function creaPersonaggio(scena: Phaser.Scene, def: DefinizionePersonaggio): void {
  const chiave = chiavePg(def.id);
  if (scena.textures.exists(chiave)) return;
  const cav = def.cavalcatura;

  // Versione a piedi: sempre disponibile (serve anche per il ritratto).
  const chiaveAPiedi = cav ? chiavePgAPiedi(def.id) : chiave;
  creaFoglio(scena, chiaveAPiedi, AW, AH, (v, p) => disegnaFotogramma(def.aspetto, v, p));

  if (def.png && scena.textures.exists(chiavePngPg(def.id))) {
    // PNG fornito: 9 fotogrammi affiancati, nello stesso ordine (16x28, oppure 24x28 se a cavallo).
    const img = scena.textures.get(chiavePngPg(def.id)).getSourceImage() as HTMLImageElement;
    if (scena.textures.exists(chiave)) scena.textures.remove(chiave);
    scena.textures.addSpriteSheet(chiave, img, { frameWidth: cav ? CAV_LARGHEZZA : AW, frameHeight: AH });
  } else if (cav) {
    creaFoglio(scena, chiave, CAV_LARGHEZZA, CAV_ALTEZZA, (v, p) => disegnaCavalcatura(cav, def.aspetto, v, p));
  }

  for (const vista of VISTE) {
    scena.anims.create({
      key: `${chiave}-cammina-${vista}`,
      frames: [1, 0, 2, 0].map((p) => ({ key: chiave, frame: fotogramma(vista, p) })),
      frameRate: 8,
      repeat: -1,
    });
  }
}
