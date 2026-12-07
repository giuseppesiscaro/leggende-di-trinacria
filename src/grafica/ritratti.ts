// Ritratti per i dialoghi: il viso del personaggio ingrandito 2 volte (32x32 pixel).
import Phaser from 'phaser';
import { trovaPersonaggio, trovaSpeciale } from '../dati';
import { hexDi } from './palette';
import { disegnaFotogramma } from './personaggio';

const LATO = 32;
export const chiaveRitratto = (id: string) => `rit-${id}`;

/** Crea (se serve) e restituisce la chiave della texture del ritratto; null se non c'è ritratto. */
export function ritratto(scena: Phaser.Scene, id: string): string | null {
  const chiave = chiaveRitratto(id);
  if (scena.textures.exists(chiave)) return chiave;

  const pg = trovaPersonaggio(id);
  if (pg) {
    const g = disegnaFotogramma(pg.aspetto, 'giu', 0);
    const h = Math.min(28, Math.max(16, pg.aspetto.altezza));
    const y0 = 28 - h;
    // Ritaglio: colonne 2..13, dalla cima dei capelli fino alle spalle.
    const tela = scena.textures.createCanvas(chiave, LATO, LATO)!;
    const ctx = tela.getContext();
    const righe = 15;
    for (let j = 0; j < righe; j++) {
      const y = y0 - 2 + j;
      if (y < 0 || y >= g.length) continue;
      for (let i = 0; i < 16; i++) {
        const hex = hexDi(g[y][i]);
        if (!hex) continue;
        ctx.fillStyle = hex;
        ctx.fillRect(i * 2, 2 + j * 2, 2, 2);
      }
    }
    tela.refresh();
    return chiave;
  }

  const sp = trovaSpeciale(id);
  if (sp?.ritratto && scena.textures.exists(sp.ritratto.sprite)) {
    const r = sp.ritratto;
    const sorgente = scena.textures.get(r.sprite).getSourceImage() as CanvasImageSource;
    const tela = scena.textures.createCanvas(chiave, LATO, LATO)!;
    const ctx = tela.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sorgente, r.x, r.y, r.w, r.h, 0, 0, Math.min(LATO, r.w * 2), Math.min(LATO, r.h * 2));
    tela.refresh();
    return chiave;
  }
  return null;
}
