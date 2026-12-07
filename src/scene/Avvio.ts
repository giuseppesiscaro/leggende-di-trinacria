// Prima scena: carica eventuali immagini PNG sostitutive e genera tutta la grafica in codice.
import Phaser from 'phaser';
import { SPRITE, TILE, TUTTI_I_PERSONAGGI } from '../dati';
import { creaFont } from '../grafica/font';
import { chiavePngPg, creaPersonaggio } from '../grafica/personaggio';
import { chiavePngSprite, creaSprite } from '../grafica/sprite';
import { chiavePngTile, creaTileset } from '../grafica/tile';
import { avviaGioco } from '../sistemi/flusso';
import { stato } from '../sistemi/stato';
import { nuovoStatoEroe } from '../battaglia/progressione';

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
    } else if (parametri.has('battaglia')) {
      // Prova di una battaglia: ?battaglia=lapillo,vampata (aggiungi &boss per un boss, &livello=5)
      stato.nuovaPartita('normale');
      stato.d.gruppo = ['aurora', 'carla', 'antonio', 'isabella'];
      stato.imposta('aiutante:sole');
      const liv = Number(parametri.get('livello')) || 1;
      for (const id of stato.d.gruppo) stato.d.eroi[id] = nuovoStatoEroe(id, liv);
      stato.d.inventario = { arancino: 3, cannolo: 1, granita: 2 };
      stato.d.aiuto.carica = Number(parametri.get('aiuto')) || 0;
      const nemici = (parametri.get('battaglia') || 'lapillo,vampata').split(',');
      avviaGioco(this, false, { nemici, boss: parametri.has('boss') });
    } else this.scene.start('Titolo');
  }
}
