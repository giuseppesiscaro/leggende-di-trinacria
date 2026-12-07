// Calcolo della scala "a numero intero": ogni pixel del gioco diventa un quadrato
// di N x N pixel reali dello schermo, così la pixel art resta nitida (niente sfocature).
import { ALTEZZA_MAX, ALTEZZA_MIN, LARGHEZZA } from '../config';

export interface Dimensioni {
  /** Altezza interna del gioco in pixel (tra ALTEZZA_MIN e ALTEZZA_MAX). */
  altezza: number;
  /** Zoom CSS da applicare (pixel reali per pixel di gioco, diviso il devicePixelRatio). */
  zoom: number;
  /** Pixel reali dello schermo per ogni pixel di gioco (numero intero). */
  fattore: number;
}

export function calcolaDimensioni(contenitore: HTMLElement): Dimensioni {
  const dpr = window.devicePixelRatio || 1;
  const w = contenitore.clientWidth * dpr;
  const h = contenitore.clientHeight * dpr;
  // Fattore intero più grande che fa stare 180 x 320 nello schermo.
  const fattore = Math.max(1, Math.floor(Math.min(w / LARGHEZZA, h / ALTEZZA_MIN)));
  // Con quel fattore, usiamo tutta l'altezza disponibile (fino al massimo).
  const altezza = Math.max(ALTEZZA_MIN, Math.min(ALTEZZA_MAX, Math.floor(h / fattore)));
  return { altezza, zoom: fattore / dpr, fattore };
}
