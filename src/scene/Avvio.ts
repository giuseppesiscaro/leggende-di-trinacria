// Prima scena: carica eventuali immagini PNG sostitutive e genera tutta la grafica in codice.
import Phaser from 'phaser';
import { SPRITE, TILE, TUTTI_I_PERSONAGGI } from '../dati';
import { creaFont } from '../grafica/font';
import { chiavePngPg, creaPersonaggio } from '../grafica/personaggio';
import { chiavePngSprite, creaSprite } from '../grafica/sprite';
import { chiavePngTile, creaTileset } from '../grafica/tile';
import { avviaGioco } from '../sistemi/flusso';
import { stato } from '../sistemi/stato';

export class Avvio extends Phaser.Scene {
  constructor() {
    super('Avvio');
  }

  preload(): void {
    // Le immagini PNG (facoltative) stanno nella cartella public/ e sono indicate nei JSON con "png".
    for (const [nome, def] of Object.entries(TILE)) if (def.png) this.load.image(chiavePngTile(nome), def.png);
    for (const [nome, def] of Object.entries(SPRITE)) if (def.png) this.load.image(chiavePngSprite(nome), def.png);
    for (const pg of TUTTI_I_PERSONAGGI) if (pg.png) this.load.image(chiavePngPg(pg.id), pg.png);
    this.load.on('loaderror', (file: Phaser.Loader.File) => console.warn('Immagine PNG non trovata:', file.src));
  }

  create(): void {
    creaFont(this);
    creaTileset(this);
    creaSprite(this);
    for (const pg of TUTTI_I_PERSONAGGI) creaPersonaggio(this, pg);

    // La scena dei dialoghi resta sempre attiva (sopra le altre) e si mostra solo quando serve.
    this.scene.launch('Dialogo');

    const parametri = new URLSearchParams(location.search);
    if (parametri.has('galleria')) this.scene.start('Galleria');
    else if (parametri.has('salta')) {
      // Scorciatoia per le prove: partita nuova, senza titolo né introduzione.
      stato.nuovaPartita('normale');
      avviaGioco(this, false);
    } else this.scene.start('Titolo');
  }
}
