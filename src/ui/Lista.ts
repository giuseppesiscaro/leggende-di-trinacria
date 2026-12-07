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
  /** Ultima riga toccata (per il "tocca due volte"). */
  private ultimaToccata = -1;
  /** Se true, toccando una riga la si seleziona soltanto (si legge la descrizione);
   *  la si conferma toccandola una seconda volta. Tastiera e pulsante A confermano subito. */
  toccoDoppio = false;
  onScelta: (indice: number) => void = () => {};
  onEvidenzia: (indice: number) => void = () => {};

  constructor(
    scena: Phaser.Scene,
    x: number,
    y: number,
    private readonly larghezza: number,
    private readonly voci: VoceLista[],
    conFinestra = true,
    /** Numero di colonne (es. 2 per i comandi di battaglia). */
    private readonly colonne = 1,
  ) {
    super(scena, x, y);
    const h = Math.ceil(voci.length / colonne) * ALTEZZA_RIGA + 6;
    const wCella = Math.floor((larghezza - 6) / colonne);
    if (conFinestra) this.add(disegnaFinestra(scena.add.graphics(), 0, 0, larghezza, h));
    this.evidenzia = scena.add.rectangle(3, 3, wCella, ALTEZZA_RIGA, COLORE_EVIDENZIA).setOrigin(0);
    this.add(this.evidenzia);
    voci.forEach((v, i) => {
      const yRiga = 3 + Math.floor(i / colonne) * ALTEZZA_RIGA;
      const xCella = 3 + (i % colonne) * wCella;
      let xTesto = xCella + 6;
      if (v.icona) {
        const img = scena.add.image(xCella + 3, yRiga + ALTEZZA_RIGA / 2, v.icona.chiave, v.icona.frame).setOrigin(0, 0.5);
        img.setScale(v.icona.scala ?? 1);
        this.add(img);
        xTesto = xCella + 5 + img.displayWidth + 3;
      }
      const font: NomeFont = v.disabilitata ? 'font-grigio' : 'font-chiaro';
      this.add(testo(scena, xTesto, yRiga + 5, v.testo, font));
      if (v.destra) {
        const t = testo(scena, 0, yRiga + 5, v.destra, v.disabilitata ? 'font-grigio' : 'font-oro');
        t.setX(xCella + wCella - 5 - t.width);
        this.add(t);
      }
      // Zona toccabile della riga
      const zona = scena.add.zone(xCella, yRiga, wCella, ALTEZZA_RIGA).setOrigin(0).setInteractive();
      zona.on('pointerdown', () => {
        this.premuta = i;
        this.seleziona(i);
      });
      zona.on('pointerup', () => {
        if (this.premuta === i) {
          if (!this.toccoDoppio || this.ultimaToccata === i) this.conferma();
          this.ultimaToccata = i;
        }
        this.premuta = -1;
      });
      this.add(zona);
    });
    this.seleziona(0);
    scena.add.existing(this);
  }

  get altezza(): number {
    return Math.ceil(this.voci.length / this.colonne) * ALTEZZA_RIGA + 6;
  }

  get indice(): number {
    return this.selezionata;
  }

  seleziona(i: number): void {
    if (this.voci.length === 0) return;
    this.selezionata = Phaser.Math.Wrap(i, 0, this.voci.length);
    const wCella = Math.floor((this.larghezza - 6) / this.colonne);
    this.evidenzia.setPosition(3 + (this.selezionata % this.colonne) * wCella, 3 + Math.floor(this.selezionata / this.colonne) * ALTEZZA_RIGA);
    this.onEvidenzia(this.selezionata);
  }

  su(): void {
    this.seleziona(this.selezionata - this.colonne);
  }

  giu(): void {
    this.seleziona(this.selezionata + this.colonne);
  }

  sinistra(): void {
    if (this.colonne > 1) this.seleziona(this.selezionata - 1);
  }

  destra(): void {
    if (this.colonne > 1) this.seleziona(this.selezionata + 1);
  }

  conferma(): void {
    const v = this.voci[this.selezionata];
    if (v && !v.disabilitata) this.onScelta(this.selezionata);
  }
}
