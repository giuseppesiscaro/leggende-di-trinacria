// Crea un font pixel (BitmapFont di Phaser) dai glifi in dati/grafica/font.json.
// Il font viene generato in più colori, perché il "tint" non funziona su tutti i telefoni.
import Phaser from 'phaser';
import { FONT } from '../dati';
import { hexDi } from './palette';

const ALTEZZA_CELLA = 10; // riga 0 = accenti delle maiuscole, righe 1-7 = lettere, 8-9 = code

/** Colori disponibili per il testo: nome del font -> carattere della palette. */
export const FONT_COLORI = {
  'font-chiaro': 'l',
  'font-scuro': 'k',
  'font-oro': 'e',
  'font-grigio': 'a',
  'font-verde': 'v',
  'font-rosso': 'r',
  'font-azzurro': 'C',
} as const;
export type NomeFont = keyof typeof FONT_COLORI;

/** Glifi finali, comprese le maiuscole accentate costruite a partire dalla lettera base. */
function tuttiIGlifi(): Map<string, { righe: string[]; accento?: 'grave' | 'acuto' }> {
  const m = new Map<string, { righe: string[]; accento?: 'grave' | 'acuto' }>();
  for (const [car, righe] of Object.entries(FONT.glifi)) m.set(car, { righe });
  for (const [car, info] of Object.entries(FONT.maiuscoleAccentate)) {
    const base = FONT.glifi[info.base];
    if (base) m.set(car, { righe: base, accento: info.accento });
  }
  return m;
}

export function creaFont(scena: Phaser.Scene): void {
  const glifi = tuttiIGlifi();
  const elenco = [...glifi.entries()];
  const larghezzaTot = elenco.reduce((s, [, g]) => s + g.righe[0].length + 1, 0) + 1;

  for (const [chiave, car] of Object.entries(FONT_COLORI)) {
    const colore = hexDi(car) ?? '#ffffff';
    const tela = scena.textures.createCanvas(chiave, larghezzaTot, ALTEZZA_CELLA);
    if (!tela) continue;
    const ctx = tela.getContext();
    ctx.fillStyle = colore;
    const dati = {
      retroFont: true,
      font: chiave,
      size: ALTEZZA_CELLA,
      lineHeight: FONT.altezzaRiga,
      chars: {} as Record<number, unknown>,
    };
    let x = 0;
    for (const [lettera, g] of elenco) {
      const w = g.righe[0].length;
      g.righe.forEach((riga, j) => {
        for (let i = 0; i < riga.length; i++) if (riga[i] === '#') ctx.fillRect(x + i, 1 + j, 1, 1);
      });
      if (g.accento) {
        const c = Math.floor(w / 2) + (g.accento === 'acuto' ? 1 : 0);
        ctx.fillRect(x + c, 0, 1, 1);
      }
      dati.chars[lettera.charCodeAt(0)] = {
        x,
        y: 0,
        width: w,
        height: ALTEZZA_CELLA,
        centerX: Math.floor(w / 2),
        centerY: Math.floor(ALTEZZA_CELLA / 2),
        xOffset: 0,
        yOffset: 0,
        xAdvance: w + FONT.spaziatura,
        data: {},
        kerning: {},
        u0: x / larghezzaTot,
        v0: 0,
        u1: (x + w) / larghezzaTot,
        v1: 1,
      };
      x += w + 1;
    }
    // Spazio: nessun pixel, solo avanzamento.
    dati.chars[32] = {
      x: larghezzaTot - 1, y: 0, width: 0, height: 0, centerX: 0, centerY: 0, xOffset: 0, yOffset: 0,
      xAdvance: FONT.spazio, data: {}, kerning: {}, u0: 0, v0: 0, u1: 0, v1: 0,
    };
    tela.refresh();
    scena.cache.bitmapFont.add(chiave, { data: dati, texture: chiave, frame: null });
  }
}

/** Scrive un testo con il font pixel. */
export function testo(
  scena: Phaser.Scene,
  x: number,
  y: number,
  contenuto: string,
  font: NomeFont = 'font-chiaro',
): Phaser.GameObjects.BitmapText {
  return scena.add.bitmapText(Math.round(x), Math.round(y), font, contenuto);
}
