// Crea le texture degli sprite fissi (decorazioni come U Liotru) dai disegni in JSON.
import Phaser from 'phaser';
import { SPRITE } from '../dati';
import { disegnaMatrice } from './palette';

export const chiavePngSprite = (nome: string) => `png-sprite-${nome}`;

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
    disegnaMatrice(tela.getContext(), def.disegno, 0, 0);
    tela.refresh();
  }
}
