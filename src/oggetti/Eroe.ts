// Il personaggio guidato dal giocatore: si muove sulla griglia un tile alla volta.
import Phaser from 'phaser';
import { MS_PER_TILE, TILE } from '../config';
import { chiavePg, fotogramma } from '../grafica/personaggio';
import type { Direzione } from '../tipi';

const SPOSTAMENTO: Record<Direzione, [number, number]> = {
  giu: [0, 1],
  su: [0, -1],
  sinistra: [-1, 0],
  destra: [1, 0],
};

export class Eroe {
  readonly sprite: Phaser.GameObjects.Sprite;
  tx: number;
  ty: number;
  direzione: Direzione = 'giu';
  inMovimento = false;
  private readonly chiave: string;

  /**
   * @param libero funzione che dice se un tile è percorribile
   * @param prossimaDirezione chiamata a fine passo: se restituisce una direzione, l'eroe continua senza fermarsi
   */
  constructor(
    private readonly scena: Phaser.Scene,
    idPersonaggio: string,
    tx: number,
    ty: number,
    private readonly libero: (x: number, y: number) => boolean,
    private readonly prossimaDirezione: () => Direzione | null,
  ) {
    this.chiave = chiavePg(idPersonaggio);
    this.tx = tx;
    this.ty = ty;
    this.sprite = scena.add.sprite(0, 0, this.chiave, fotogramma('giu', 0));
    this.sprite.setOrigin(0.5, 1);
    this.posiziona();
  }

  /** Posizione in pixel dei piedi al centro del tile. */
  private static pixel(tx: number, ty: number): [number, number] {
    return [tx * TILE + TILE / 2, (ty + 1) * TILE - 2];
  }

  private posiziona(): void {
    const [x, y] = Eroe.pixel(this.tx, this.ty);
    this.sprite.setPosition(x, y);
    this.sprite.setDepth(y);
  }

  /** Gira il personaggio verso una direzione (senza muoverlo). */
  gira(dir: Direzione): void {
    this.direzione = dir;
    const vista = dir === 'sinistra' || dir === 'destra' ? 'lato' : dir;
    this.sprite.setFlipX(dir === 'sinistra');
    if (!this.inMovimento) {
      this.sprite.anims.stop();
      this.sprite.setFrame(fotogramma(vista, 0));
    }
  }

  /** Prova a fare un passo. Restituisce false se il passo è bloccato. */
  passo(dir: Direzione): boolean {
    if (this.inMovimento) return false;
    this.gira(dir);
    const [dx, dy] = SPOSTAMENTO[dir];
    const nx = this.tx + dx;
    const ny = this.ty + dy;
    if (!this.libero(nx, ny)) return false;
    this.tx = nx;
    this.ty = ny;
    this.inMovimento = true;
    const vista = dir === 'sinistra' || dir === 'destra' ? 'lato' : dir;
    const anim = `${this.chiave}-cammina-${vista}`;
    if (this.sprite.anims.currentAnim?.key !== anim || !this.sprite.anims.isPlaying) this.sprite.play(anim);
    const [x, y] = Eroe.pixel(nx, ny);
    this.scena.tweens.add({
      targets: this.sprite,
      x,
      y,
      duration: MS_PER_TILE,
      onUpdate: () => this.sprite.setDepth(this.sprite.y),
      onComplete: () => {
        this.inMovimento = false;
        const prossima = this.prossimaDirezione();
        if (!prossima || !this.passo(prossima)) this.gira(this.direzione);
      },
    });
    return true;
  }
}
