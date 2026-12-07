// Il capofila guidato dal giocatore: si muove sulla griglia un tile alla volta
// e trascina dietro di sé i compagni del gruppo, come un serpentone.
import Phaser from 'phaser';
import type { Direzione } from '../tipi';
import { Figura, SPOSTAMENTO } from './Figura';

export class Eroe extends Figura {
  /** I compagni che seguono, in ordine. */
  seguaci: Figura[] = [];

  /**
   * @param libero funzione che dice se un tile è percorribile
   * @param prossimaDirezione chiamata a fine passo: se restituisce una direzione, l'eroe continua senza fermarsi
   * @param arrivato chiamata quando l'eroe arriva su un nuovo tile
   */
  constructor(
    scena: Phaser.Scene,
    id: string,
    tx: number,
    ty: number,
    private readonly libero: (x: number, y: number) => boolean,
    private readonly prossimaDirezione: () => Direzione | null,
    private readonly arrivato: () => boolean,
  ) {
    super(scena, id, tx, ty);
  }

  /** Aggiunge un compagno in coda al gruppo, sullo stesso tile dell'ultimo. */
  aggiungiSeguace(id: string): Figura {
    const ultimo = this.seguaci[this.seguaci.length - 1] ?? this;
    const f = new Figura(this.scena, id, ultimo.tx, ultimo.ty);
    f.gira(ultimo.direzione);
    this.seguaci.push(f);
    return f;
  }

  /** Prova a fare un passo. Restituisce false se il passo è bloccato. */
  passo(dir: Direzione): boolean {
    if (this.inMovimento) return false;
    this.gira(dir);
    const [dx, dy] = SPOSTAMENTO[dir];
    const nx = this.tx + dx;
    const ny = this.ty + dy;
    if (!this.libero(nx, ny)) return false;

    // Ogni compagno va dove si trovava quello davanti a lui.
    let precedente: [number, number] = [this.tx, this.ty];
    for (const s of this.seguaci) {
      const attuale: [number, number] = [s.tx, s.ty];
      if (s.tx !== precedente[0] || s.ty !== precedente[1]) s.vaiA(precedente[0], precedente[1]);
      precedente = attuale;
    }

    this.vaiA(nx, ny, () => {
      // arrivato() restituisce false se l'arrivo ha avviato qualcosa (cambio mappa, dialogo): allora ci si ferma.
      if (!this.arrivato()) {
        this.gira(this.direzione);
        return;
      }
      const prossima = this.prossimaDirezione();
      if (!prossima || !this.passo(prossima)) this.gira(this.direzione);
    });
    return true;
  }

  /** Tile occupati dal gruppo (servono agli NPC per non sovrapporsi). */
  occupa(x: number, y: number): boolean {
    return (this.tx === x && this.ty === y) || this.seguaci.some((s) => s.tx === x && s.ty === y);
  }

  distruggi(): void {
    for (const s of this.seguaci) s.distruggi();
    super.distruggi();
  }
}
