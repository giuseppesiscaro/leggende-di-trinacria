// Lista di voci toccabili (menu, scelte nei dialoghi).
// Ogni riga è alta almeno 20 pixel di gioco: sul telefono diventano circa 45-60 pixel reali.
import Phaser from 'phaser';
import { testo, type NomeFont } from '../grafica/font';
import { COLORE_EVIDENZIA, disegnaFinestra } from './finestra';

export interface VoceLista {
  testo: string;
  /** Testo a destra (es. quantità). */
  destra?: string;
  disabilitata?: boolean;
  /** Immagine a sinistra (chiave texture + fotogramma). */
  icona?: { chiave: string; frame?: number | string; scala?: number };
}

export const ALTEZZA_RIGA = 20;

export class Lista extends Phaser.GameObjects.Container {
  private selezionata = 0;
  private evidenzia: Phaser.GameObjects.Rectangle;
  private premuta = -1;
  onScelta: (indice: number) => void = () => {};
  onEvidenzia: (indice: number) => void = () => {};

  constructor(
    scena: Phaser.Scene,
    x: number,
    y: number,
    private readonly larghezza: number,
    private readonly voci: VoceLista[],
    conFinestra = true,
  ) {
    super(scena, x, y);
    const h = voci.length * ALTEZZA_RIGA + 6;
    if (conFinestra) this.add(disegnaFinestra(scena.add.graphics(), 0, 0, larghezza, h));
    this.evidenzia = scena.add.rectangle(3, 3, larghezza - 6, ALTEZZA_RIGA, COLORE_EVIDENZIA).setOrigin(0);
    this.add(this.evidenzia);
    voci.forEach((v, i) => {
      const yRiga = 3 + i * ALTEZZA_RIGA;
      let xTesto = 9;
      if (v.icona) {
        const img = scena.add.image(6, yRiga + ALTEZZA_RIGA / 2, v.icona.chiave, v.icona.frame).setOrigin(0, 0.5);
        img.setScale(v.icona.scala ?? 1);
        this.add(img);
        xTesto = 8 + img.displayWidth + 3;
      }
      const font: NomeFont = v.disabilitata ? 'font-grigio' : 'font-chiaro';
      this.add(testo(scena, xTesto, yRiga + 5, v.testo, font));
      if (v.destra) {
        const t = testo(scena, 0, yRiga + 5, v.destra, v.disabilitata ? 'font-grigio' : 'font-oro');
        t.setX(larghezza - 8 - t.width);
        this.add(t);
      }
      // Zona toccabile della riga
      const zona = scena.add.zone(3, yRiga, larghezza - 6, ALTEZZA_RIGA).setOrigin(0).setInteractive();
      zona.on('pointerdown', () => {
        this.premuta = i;
        this.seleziona(i);
      });
      zona.on('pointerup', () => {
        if (this.premuta === i) this.conferma();
        this.premuta = -1;
      });
      this.add(zona);
    });
    this.seleziona(0);
    scena.add.existing(this);
  }

  get altezza(): number {
    return this.voci.length * ALTEZZA_RIGA + 6;
  }

  seleziona(i: number): void {
    if (this.voci.length === 0) return;
    this.selezionata = Phaser.Math.Wrap(i, 0, this.voci.length);
    this.evidenzia.setY(3 + this.selezionata * ALTEZZA_RIGA);
    this.onEvidenzia(this.selezionata);
  }

  su(): void {
    this.seleziona(this.selezionata - 1);
  }

  giu(): void {
    this.seleziona(this.selezionata + 1);
  }

  conferma(): void {
    const v = this.voci[this.selezionata];
    if (v && !v.disabilitata) this.onScelta(this.selezionata);
  }
}
