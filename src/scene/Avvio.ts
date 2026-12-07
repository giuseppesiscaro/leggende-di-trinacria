// Prima scena: carica eventuali immagini PNG sostitutive e genera tutta la grafica in codice.
import Phaser from 'phaser';
import { AIUTANTI, PROTAGONISTI, SPRITE, TILE } from '../dati';
import { creaFont } from '../grafica/font';
import { chiavePngPg, creaPersonaggio } from '../grafica/personaggio';
import { chiavePngSprite, creaSprite } from '../grafica/sprite';
import { chiavePngTile, creaTileset } from '../grafica/tile';

export class Avvio extends Phaser.Scene {
  constructor() {
    super('Avvio');
  }

  preload(): void {
    // Le immagini PNG (facoltative) stanno nella cartella public/ e sono indicate nei JSON con "png".
    for (const [nome, def] of Object.entries(TILE)) if (def.png) this.load.image(chiavePngTile(nome), def.png);
    for (const [nome, def] of Object.entries(SPRITE)) if (def.png) this.load.image(chiavePngSprite(nome), def.png);
    for (const pg of [...PROTAGONISTI, ...AIUTANTI]) if (pg.png) this.load.image(chiavePngPg(pg.id), pg.png);
    this.load.on('loaderror', (file: Phaser.Loader.File) => console.warn('Immagine PNG non trovata:', file.src));
  }

  create(): void {
    creaFont(this);
    creaTileset(this);
    creaSprite(this);
    for (const pg of [...PROTAGONISTI, ...AIUTANTI]) creaPersonaggio(this, pg);

    const parametri = new URLSearchParams(location.search);
    if (parametri.has('galleria')) this.scene.start('Galleria');
    else if (parametri.has('salta')) {
      this.scene.start('Mappa');
      this.scene.launch('Comandi');
      this.scene.bringToTop('Comandi');
    } else this.scene.start('Titolo');
  }
}
