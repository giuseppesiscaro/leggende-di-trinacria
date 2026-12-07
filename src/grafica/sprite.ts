// Crea le texture degli sprite fissi (decorazioni come U Liotru) dai disegni in JSON.
import Phaser from 'phaser';
import { SPRITE } from '../dati';
import { disegnaMatrice } from './palette';

export const chiavePngSprite = (nome: string) => `png-sprite-${nome}`;

/** Matrice di uno sprite, risolvendo "da" (copia con colori sostituiti). */
function matriceSprite(nome: string): { righe: string[]; sostituisci?: Record<string, string> } {
  const def = SPRITE[nome];
  if (!def) throw new Error(`Sprite sconosciuto: ${nome}`);
  if (def.da) {
    const base = matriceSprite(def.da);
    return { righe: base.righe, sostituisci: { ...(base.sostituisci ?? {}), ...(def.sostituisci ?? {}) } };
  }
  return { righe: def.disegno ?? [] };
}

export function creaSprite(scena: Phaser.Scene): void {
  for (const [nome, def] of Object.entries(SPRITE)) {
    if (def.png && scena.textures.exists(chiavePngSprite(nome))) {
      // Se c'è un PNG lo usiamo con il nome dello sprite.
      const img = scena.textures.get(chiavePngSprite(nome)).getSourceImage() as HTMLImageElement;
      scena.textures.addImage(nome, img);
      continue;
    }
    const tela = scena.textures.createCanvas(nome, def.larghezza, def.altezza);
    if (!tela) continue;
    const m = matriceSprite(nome);
    disegnaMatrice(tela.getContext(), m.righe, 0, 0, m.sostituisci);
    tela.refresh();
  }
}
