// Crea il "tileset": un'unica immagine con tutti i tile, usata dalle mappe.
import Phaser from 'phaser';
import { TILE } from '../dati';
import { TILE as LATO } from '../config';
import { disegnaMatrice } from './palette';

/** Nome del tile -> indice nel tileset. */
export const indiceTile = new Map<string, number>();
/** Indici dei tile su cui non si può camminare. */
export const tileSolidi = new Set<number>();

/** Restituisce la matrice di un tile, risolvendo "da" (copia con colori sostituiti). */
function matriceDi(nome: string): { righe: string[]; sostituisci?: Record<string, string> } {
  const def = TILE[nome];
  if (!def) throw new Error(`Tile sconosciuto: ${nome}`);
  if (def.da) {
    const base = matriceDi(def.da);
    return { righe: base.righe, sostituisci: { ...(base.sostituisci ?? {}), ...(def.sostituisci ?? {}) } };
  }
  if (!def.disegno) throw new Error(`Il tile ${nome} non ha né "disegno" né "da"`);
  return { righe: def.disegno };
}

/** Chiave della texture PNG che sostituisce un tile (caricata in Avvio). */
export const chiavePngTile = (nome: string) => `png-tile-${nome}`;

export function creaTileset(scena: Phaser.Scene): void {
  const nomi = Object.keys(TILE);
  const tela = scena.textures.createCanvas('tileset', nomi.length * LATO, LATO);
  if (!tela) throw new Error('Impossibile creare il tileset');
  const ctx = tela.getContext();
  nomi.forEach((nome, i) => {
    const def = TILE[nome];
    indiceTile.set(nome, i);
    if (def.solido) tileSolidi.add(i);
    const ox = i * LATO;
    if (def.png && scena.textures.exists(chiavePngTile(nome))) {
      const img = scena.textures.get(chiavePngTile(nome)).getSourceImage() as CanvasImageSource;
      ctx.drawImage(img, ox, 0, LATO, LATO);
      return;
    }
    if (def.base) {
      const b = matriceDi(def.base);
      disegnaMatrice(ctx, b.righe, ox, 0, b.sostituisci);
    }
    const m = matriceDi(nome);
    disegnaMatrice(ctx, m.righe, ox, 0, m.sostituisci);
  });
  tela.refresh();
}
