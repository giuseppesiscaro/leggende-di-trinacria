// Scena di esplorazione: disegna la mappa a tile, l'eroe, le decorazioni e gestisce il movimento.
import Phaser from 'phaser';
import { TILE } from '../config';
import { MAPPE } from '../dati';
import { indiceTile, tileSolidi } from '../grafica/tile';
import { testo } from '../grafica/font';
import { hexDi } from '../grafica/palette';
import { Eroe } from '../oggetti/Eroe';
import { trovaPercorso, type Punto } from '../sistemi/percorso';
import type { DefinizioneMappa, Direzione } from '../tipi';
import type { Comandi } from './Comandi';

export class Mappa extends Phaser.Scene {
  private mappa!: DefinizioneMappa;
  private solidi: boolean[][] = [];
  private larghezza = 0;
  private altezza = 0;
  private eroe!: Eroe;
  private comandi!: Comandi;
  private percorso: Punto[] = [];
  private segnaposto!: Phaser.GameObjects.Rectangle;
  private avviso?: Phaser.GameObjects.Container;

  constructor() {
    super('Mappa');
  }

  init(dati: { mappa?: string }): void {
    this.mappa = MAPPE[dati.mappa ?? 'catania'];
  }

  create(): void {
    const m = this.mappa;
    this.altezza = m.righe.length;
    this.larghezza = m.righe[0].length;

    // ---- Tilemap: ogni carattere della mappa diventa l'indice del tile corrispondente
    const indici = m.righe.map((riga, y) =>
      [...riga].map((car, x) => {
        const nome = m.legenda[car];
        const i = nome !== undefined ? indiceTile.get(nome) : undefined;
        if (i === undefined) throw new Error(`Mappa ${m.id}: carattere "${car}" sconosciuto in (${x},${y})`);
        return i;
      }),
    );
    this.solidi = indici.map((riga) => riga.map((i) => tileSolidi.has(i)));
    const tilemap = this.make.tilemap({ data: indici, tileWidth: TILE, tileHeight: TILE });
    const tileset = tilemap.addTilesetImage('tileset', 'tileset', TILE, TILE, 0, 0)!;
    tilemap.createLayer(0, tileset, 0, 0)!.setDepth(-1000);

    // ---- Decorazioni (es. U Liotru): ordinate in profondità con la loro base
    for (const d of m.decorazioni) {
      const img = this.add.image(d.x * TILE, (d.y + 1) * TILE, d.sprite).setOrigin(0, 1);
      img.setDepth(img.y - 4);
    }

    // ---- Eroe
    this.comandi = this.scene.get('Comandi') as Comandi;
    this.eroe = new Eroe(this, 'aurora', m.inizio.x, m.inizio.y, (x, y) => this.libero(x, y), () =>
      this.prossimaDirezione(),
    );
    this.eroe.gira(m.inizio.direzione as Direzione);

    // ---- Telecamera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.larghezza * TILE, this.altezza * TILE);
    cam.startFollow(this.eroe.sprite, true, 1, 1, 0, 20);
    cam.setBackgroundColor(hexDi('k')!);

    // ---- Segnaposto per il "tocca per andare"
    this.segnaposto = this.add
      .rectangle(0, 0, TILE - 2, TILE - 2)
      .setStrokeStyle(1, 0xffd84a)
      .setOrigin(0)
      .setVisible(false)
      .setDepth(-500);

    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.toccoMappa(p));
    this.comandi.events.on('azione', this.azione, this);
    this.events.once('shutdown', () => this.comandi.events.off('azione', this.azione, this));

    this.mostraAvviso(m.nome, 2500);
    this.time.delayedCall(3000, () => this.mostraAvviso('Usa la croce o tocca la mappa', 2500));
  }

  update(): void {
    if (!this.eroe.inMovimento) {
      const dir = this.prossimaDirezione();
      if (dir && !this.eroe.passo(dir)) {
        this.percorso = [];
        this.controllaUscita(dir);
      }
    }
  }

  private ultimoAvvisoUscita = -Infinity;

  /** Se l'eroe prova a uscire dal bordo della mappa, spiega dove porta quell'uscita. */
  private controllaUscita(dir: Direzione): void {
    const [dx, dy] = { giu: [0, 1], su: [0, -1], sinistra: [-1, 0], destra: [1, 0] }[dir];
    const nx = this.eroe.tx + dx;
    const ny = this.eroe.ty + dy;
    const fuori = nx < 0 || ny < 0 || nx >= this.larghezza || ny >= this.altezza;
    if (!fuori || this.time.now - this.ultimoAvvisoUscita < 2500) return;
    this.ultimoAvvisoUscita = this.time.now;
    const { tx, ty } = this.eroe;
    const u = this.mappa.uscite?.find((u) => tx >= u.x1 && tx <= u.x2 && ty >= u.y1 && ty <= u.y2);
    this.mostraAvviso(u ? u.messaggio : 'Da qui non si passa.', 2000);
  }

  /** Decide la prossima direzione: la croce ha la precedenza sul percorso toccato. */
  private prossimaDirezione(): Direzione | null {
    const dir = this.comandi.direzioneCorrente();
    if (dir) {
      this.percorso = [];
      this.segnaposto.setVisible(false);
      return dir;
    }
    const prossimo = this.percorso.shift();
    if (!prossimo) {
      this.segnaposto.setVisible(false);
      return null;
    }
    const dx = prossimo.x - this.eroe.tx;
    const dy = prossimo.y - this.eroe.ty;
    return dx > 0 ? 'destra' : dx < 0 ? 'sinistra' : dy > 0 ? 'giu' : 'su';
  }

  private libero(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.larghezza || y >= this.altezza) return false;
    return !this.solidi[y][x];
  }

  /** Tocco sulla mappa: calcola il percorso fino al tile toccato. */
  private toccoMappa(p: Phaser.Input.Pointer): void {
    if (this.comandi.inZonaComandi(p.downX, p.downY)) return;
    if (p.getDistance() > 10) return; // era un trascinamento, non un tocco
    const mondo = this.cameras.main.getWorldPoint(p.x, p.y);
    const tx = Math.floor(mondo.x / TILE);
    const ty = Math.floor(mondo.y / TILE);
    const percorso = trovaPercorso({ x: this.eroe.tx, y: this.eroe.ty }, { x: tx, y: ty }, this.larghezza, this.altezza, (x, y) =>
      this.libero(x, y),
    );
    if (!percorso || percorso.length === 0) {
      // Tile non raggiungibile: l'eroe si gira solo verso quel punto.
      const dx = tx - this.eroe.tx;
      const dy = ty - this.eroe.ty;
      if (!this.eroe.inMovimento && (dx || dy))
        this.eroe.gira(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'destra' : 'sinistra') : dy > 0 ? 'giu' : 'su');
      return;
    }
    this.percorso = percorso;
    this.segnaposto.setPosition(tx * TILE + 1, ty * TILE + 1).setVisible(true);
  }

  /** Pulsante A: per ora dice dove ti trovi (i dialoghi arrivano nella Fase 2). */
  private azione(): void {
    const vicino = this.mappa.luoghi
      .map((l) => ({ l, d: Math.abs(l.x - this.eroe.tx) + Math.abs(l.y - this.eroe.ty) }))
      .sort((a, b) => a.d - b.d)[0];
    if (vicino && vicino.d <= 3) this.mostraAvviso(vicino.l.nome, 1800);
    else this.mostraAvviso('Qui non c\'è niente di speciale.', 1500);
  }

  /** Riquadro di testo in alto, che scompare da solo. */
  private mostraAvviso(messaggio: string, durata: number): void {
    this.avviso?.destroy();
    const t = testo(this, 0, 0, messaggio, 'font-chiaro');
    const w = Math.min(this.scale.width - 8, t.width + 10);
    const sfondo = this.add.rectangle(0, 0, w, 15, 0x1b1622, 0.9).setOrigin(0).setStrokeStyle(1, 0xffd84a);
    t.setPosition(Math.round((w - t.width) / 2), 3);
    const x = Math.round((this.scale.width - w) / 2);
    const c = this.add.container(x, 6, [sfondo, t]).setScrollFactor(0).setDepth(10000);
    this.avviso = c;
    this.tweens.add({ targets: c, alpha: 0, delay: durata, duration: 400, onComplete: () => c.destroy() });
  }
}
