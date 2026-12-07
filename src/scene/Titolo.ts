// Schermata del titolo.
import Phaser from 'phaser';
import { testo } from '../grafica/font';
import { hexDi } from '../grafica/palette';

export class Titolo extends Phaser.Scene {
  constructor() {
    super('Titolo');
  }

  create(): void {
    const disegna = () => {
      this.children.removeAll(true);
      const { width: w, height: h } = this.scale;
      this.cameras.main.setBackgroundColor(hexDi('B')!);
      // Stelle
      const casuale = new Phaser.Math.RandomDataGenerator(['trinacria']);
      for (let i = 0; i < 40; i++) {
        this.add.rectangle(casuale.between(0, w), casuale.between(0, h * 0.6), 1, 1, 0xfbf7ef, casuale.realInRange(0.3, 1)).setOrigin(0);
      }
      // L'Etna (sprite 48x32 ingrandito 3 volte: sempre numeri interi per restare nitidi)
      const etna = this.add.image(Math.round(w / 2), h, 'etna').setOrigin(0.5, 1).setScale(3);
      this.tweens.add({ targets: etna, y: h + 1, yoyo: true, repeat: -1, duration: 160, hold: 2200, repeatDelay: 2200 });

      const centra = (t: Phaser.GameObjects.BitmapText, y: number) => t.setPosition(Math.round((w - t.width) / 2), y);
      centra(testo(this, 0, 0, 'LE LEGGENDE', 'font-oro'), 34);
      centra(testo(this, 0, 0, 'DI TRINACRIA', 'font-oro'), 48);
      const tocca = centra(testo(this, 0, 0, 'Tocca per iniziare', 'font-chiaro'), Math.round(h * 0.42));
      this.tweens.add({ targets: tocca, alpha: 0, yoyo: true, repeat: -1, duration: 600, hold: 400 });
      centra(testo(this, 0, 0, `v${__VERSIONE__}`, 'font-grigio'), 4);
    };
    disegna();
    this.scale.on('resize', disegna);
    this.events.once('shutdown', () => this.scale.off('resize', disegna));

    const avvia = () => {
      this.scene.start('Mappa');
      this.scene.launch('Comandi');
      this.scene.bringToTop('Comandi');
    };
    this.input.once('pointerup', avvia);
    this.input.keyboard?.once('keydown', avvia);
  }
}
