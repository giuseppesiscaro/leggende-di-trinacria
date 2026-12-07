// Strumenti per l'interfaccia: finestre in stile pixel art e testo che va a capo.
import Phaser from 'phaser';
import { FONT } from '../dati';

export const COLORE_FONDO = 0x23367a; // blu_scuro
export const COLORE_BORDO = 0xfbf7ef; // bianco
export const COLORE_OMBRA = 0x1b1622; // contorno
export const COLORE_EVIDENZIA = 0x3a62c4; // blu

/** Disegna una finestra: bordo scuro esterno, bordo chiaro, fondo blu. */
export function disegnaFinestra(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  fondo = COLORE_FONDO,
): Phaser.GameObjects.Graphics {
  g.fillStyle(COLORE_OMBRA, 1).fillRect(x, y, w, h);
  g.fillStyle(COLORE_BORDO, 1).fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle(fondo, 0.97).fillRect(x + 2, y + 2, w - 4, h - 4);
  return g;
}

export function finestra(scena: Phaser.Scene, x: number, y: number, w: number, h: number, fondo?: number) {
  return disegnaFinestra(scena.add.graphics(), x, y, w, h, fondo);
}

/** Larghezza in pixel di un testo scritto con il font del gioco. */
export function larghezzaTesto(testo: string): number {
  let w = 0;
  for (const c of testo) {
    if (c === ' ') w += FONT.spazio;
    else {
      const base = FONT.glifi[c] ?? FONT.glifi[FONT.maiuscoleAccentate[c]?.base ?? ''] ?? FONT.glifi['?'];
      w += base[0].length + FONT.spaziatura;
    }
  }
  return w;
}

/** Divide un testo in righe che stanno nella larghezza indicata (a capo tra le parole). */
export function avvolgiTesto(testo: string, larghezza: number): string[] {
  const righe: string[] = [];
  for (const paragrafo of testo.split('\n')) {
    let riga = '';
    for (const parola of paragrafo.split(' ')) {
      const prova = riga ? `${riga} ${parola}` : parola;
      if (larghezzaTesto(prova) <= larghezza || !riga) riga = prova;
      else {
        righe.push(riga);
        riga = parola;
      }
    }
    righe.push(riga);
  }
  return righe;
}
