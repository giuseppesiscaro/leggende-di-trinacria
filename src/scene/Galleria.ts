// Galleria di controllo (apri il gioco con "?galleria" nell'indirizzo):
// mostra tutti i personaggi generati, per verificare proporzioni e colori.
import Phaser from 'phaser';
import { AIUTANTI, PROTAGONISTI } from '../dati';
import { testo } from '../grafica/font';
import { chiavePg, fotogramma } from '../grafica/personaggio';
import { hexDi } from '../grafica/palette';

export class Galleria extends Phaser.Scene {
  constructor() {
    super('Galleria');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(hexDi('w')!);
    const tutti = [...PROTAGONISTI, ...AIUTANTI];
    testo(this, 4, 3, 'Galleria personaggi', 'font-scuro');
    // Riga 1: tutti di fronte, affiancati, per confrontare le altezze.
    tutti.forEach((pg, i) => {
      this.add.image(6 + i * 20, 46, chiavePg(pg.id), fotogramma('giu', 0)).setOrigin(0, 1);
    });
    // Sotto: per ognuno le 9 pose (giù, su, lato x fermo/passo1/passo2).
    tutti.forEach((pg, i) => {
      const col = i % 2;
      const riga = Math.floor(i / 2);
      const x0 = 4 + col * 90;
      const y0 = 52 + riga * 72;
      testo(this, x0, y0, pg.nome, 'font-scuro');
      for (let f = 0; f < 9; f++) {
        const x = x0 + (f % 5) * 17;
        const y = y0 + 11 + Math.floor(f / 5) * 30;
        this.add.image(x, y, chiavePg(pg.id), f).setOrigin(0);
      }
    });
  }
}
