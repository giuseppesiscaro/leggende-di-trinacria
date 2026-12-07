// Una figura sulla mappa (eroe, compagni del gruppo, NPC): sa girarsi e camminare da un tile all'altro.
import Phaser from 'phaser';
import { MS_PER_TILE, TILE } from '../config';
import { chiavePg, fotogramma } from '../grafica/personaggio';
import type { Direzione } from '../tipi';

export const SPOSTAMENTO: Record<Direzione, [number, number]> = {
  giu: [0, 1],
  su: [0, -1],
  sinistra: [-1, 0],
  destra: [1, 0],
};

export const vistaDi = (d: Direzione) => (d === 'sinistra' || d === 'destra' ? 'lato' : d);

export function direzioneVerso(dx: number, dy: number): Direzione {
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'destra' : 'sinistra') : dy > 0 ? 'giu' : 'su';
}

export class Figura {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly id: string;
  tx: number;
  ty: number;
  direzione: Direzione = 'giu';
  inMovimento = false;
  protected readonly chiave: string;

  constructor(
    protected readonly scena: Phaser.Scene,
    id: string,
    tx: number,
    ty: number,
  ) {
    this.id = id;
    this.chiave = chiavePg(id);
    this.tx = tx;
    this.ty = ty;
    this.sprite = scena.add.sprite(0, 0, this.chiave, fotogramma('giu', 0));
    this.sprite.setOrigin(0.5, 1);
    this.posiziona(tx, ty);
  }

  /** Posizione in pixel dei piedi al centro del tile. */
  static pixel(tx: number, ty: number): [number, number] {
    return [tx * TILE + TILE / 2, (ty + 1) * TILE - 2];
  }

  posiziona(tx: number, ty: number): void {
    this.tx = tx;
    this.ty = ty;
    const [x, y] = Figura.pixel(tx, ty);
    this.sprite.setPosition(x, y);
    this.sprite.setDepth(y);
  }

  /** Gira la figura verso una direzione (senza muoverla). */
  gira(dir: Direzione): void {
    this.direzione = dir;
    this.sprite.setFlipX(dir === 'sinistra');
    if (!this.inMovimento) {
      this.sprite.anims.stop();
      this.sprite.setFrame(fotogramma(vistaDi(dir), 0));
    }
  }

  /** Cammina fino a un tile vicino. Al termine chiama "fatto". */
  vaiA(nx: number, ny: number, fatto?: () => void): void {
    const dx = nx - this.tx;
    const dy = ny - this.ty;
    if (dx === 0 && dy === 0) {
      fatto?.();
      return;
    }
    // Se stava ancora finendo il passo precedente, lo completa subito.
    if (this.inMovimento) {
      this.scena.tweens.killTweensOf(this.sprite);
      const [px, py] = Figura.pixel(this.tx, this.ty);
      this.sprite.setPosition(px, py);
    }
    const dir = direzioneVerso(dx, dy);
    this.direzione = dir;
    this.sprite.setFlipX(dir === 'sinistra');
    this.tx = nx;
    this.ty = ny;
    this.inMovimento = true;
    const anim = `${this.chiave}-cammina-${vistaDi(dir)}`;
    if (this.sprite.anims.currentAnim?.key !== anim || !this.sprite.anims.isPlaying) this.sprite.play(anim);
    const [x, y] = Figura.pixel(nx, ny);
    this.scena.tweens.add({
      targets: this.sprite,
      x,
      y,
      duration: MS_PER_TILE,
      onUpdate: () => this.sprite.setDepth(this.sprite.y),
      onComplete: () => {
        this.inMovimento = false;
        if (fatto) fatto();
        // Senza callback (compagni, NPC): si ferma solo se non riparte subito, così l'animazione non scatta.
        else this.scena.time.delayedCall(60, () => !this.inMovimento && this.gira(this.direzione));
      },
    });
  }

  distruggi(): void {
    this.sprite.destroy();
  }
}
