// Mappa della Sicilia (dal menu di pausa): luoghi visitati, dove sei, obiettivo e completamento.
import Phaser from 'phaser';
import { testo } from '../grafica/font';
import { hexDi } from '../grafica/palette';
import { completamento, LUOGHI, luogoAttuale, obiettivo, visitato, type Luogo } from '../sistemi/completamento';
import { stato } from '../sistemi/stato';
import { avvolgiTesto, disegnaFinestra } from '../ui/finestra';

const colore = (c: string) => Phaser.Display.Color.HexStringToColor(hexDi(c) ?? '#000000').color;

export class MappaMondo extends Phaser.Scene {
  private info: Phaser.GameObjects.BitmapText[] = [];
  private selezionato: Luogo | null = null;

  constructor() {
    super('MappaMondo');
  }

  create(): void {
    this.scene.bringToTop();
    this.disegna();
    this.scale.on('resize', this.disegna, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.disegna, this));
    const kb = this.input.keyboard!;
    for (const k of ['ESC', 'ENTER', 'SPACE']) kb.on(`keydown-${k}`, () => this.chiudi());
  }

  private chiudi(): void {
    this.scene.stop();
    this.scene.resume('MenuPausa');
  }

  private disegna(): void {
    this.children.removeAll(true);
    this.tweens.killAll();
    const { width: W, height: H } = this.scale;
    const d = stato.d;
    this.add.rectangle(0, 0, W, H, 0x1b1622).setOrigin(0).setInteractive();

    // Barra del titolo
    disegnaFinestra(this.add.graphics(), 2, 2, W - 4, 22);
    testo(this, 9, 8, 'Sicilia', 'font-oro');
    const indietro = testo(this, 0, 8, '< Indietro', 'font-chiaro');
    indietro.setX(W - 9 - indietro.width);
    this.add.zone(W - 64, 0, 64, 26).setOrigin(0).setInteractive().on('pointerup', () => this.chiudi());

    // Mare e isola
    const ox = Math.floor((W - 168) / 2);
    const oy = 28;
    this.add.rectangle(ox - 2, oy - 2, 172, 124, colore('B')).setOrigin(0);
    this.add.image(ox, oy, 'sicilia').setOrigin(0);

    // Luoghi
    const qui = luogoAttuale(d);
    for (const l of LUOGHI) {
      const x = ox + l.x;
      const y = oy + l.y;
      const visto = visitato(d, l);
      if (l === qui) {
        const m = this.add.rectangle(x, y, 5, 5, colore('r')).setStrokeStyle(1, colore('l'));
        this.tweens.add({ targets: m, alpha: 0.3, yoyo: true, repeat: -1, duration: 400 });
      } else if (visto) {
        this.add.rectangle(x, y, 4, 4, colore('e')).setStrokeStyle(1, colore('k'));
      } else {
        this.add.rectangle(x, y, 3, 3, colore('a')).setStrokeStyle(1, colore('K'));
      }
      if (l === qui) {
        // Nome del luogo attuale, a sinistra del segno (la costa est è vicina al bordo)
        const n = testo(this, 0, 0, l.nome, 'font-chiaro');
        const fondo = this.add.rectangle(0, 0, n.width + 4, 10, 0x1b1622, 0.8).setOrigin(0);
        // ...ma se a sinistra non c'è spazio (es. Fiumicino, in alto a sinistra) va a destra, per non coprire il segno
        const sinistra = Math.round(x - n.width - 7);
        const nx = sinistra >= ox ? sinistra : Math.round(x + 7);
        fondo.setPosition(nx - 2, Math.round(y - 5));
        n.setPosition(nx, Math.round(y - 4)).setDepth(1);
      }
      // Zona toccabile generosa
      this.add
        .zone(x - 8, y - 8, 16, 16)
        .setOrigin(0)
        .setInteractive()
        .on('pointerup', () => {
          this.selezionato = l;
          this.scriviInfo();
        });
    }

    // Riquadro informazioni
    const yInfo = oy + 126;
    const hInfo = H - yInfo - 2;
    disegnaFinestra(this.add.graphics(), 2, yInfo, W - 4, hInfo);
    this.info = Array.from({ length: Math.floor((hInfo - 8) / 11) }, (_, i) => testo(this, 8, yInfo + 5 + i * 11, '', 'font-chiaro'));
    // Barra del completamento
    const c = completamento(d);
    this.barra = { y: yInfo + 5 + 11 * 1 + 2, perc: c.totale };
    this.selezionato = null;
    this.scriviInfo();
  }

  private barra = { y: 0, perc: 0 };
  private grafBarra: Phaser.GameObjects.Graphics | null = null;

  private scriviInfo(): void {
    const d = stato.d;
    const W = this.scale.width;
    const c = completamento(d);
    const qui = luogoAttuale(d);
    const righe: { t: string; f?: 'font-oro' | 'font-chiaro' | 'font-grigio' }[] = [];
    righe.push({ t: `Completamento: ${c.totale}%`, f: 'font-oro' });
    righe.push({ t: '' }); // spazio per la barra
    righe.push({ t: `Capitoli ${c.capitoli}/8  Forzieri ${c.forzieri[0]}/${c.forzieri[1]}`, f: 'font-grigio' });
    righe.push({ t: `Parole ${c.parole[0]}/${c.parole[1]}  Aiutanti ${c.aiutanti[0]}/${c.aiutanti[1]}`, f: 'font-grigio' });
    if (this.selezionato) {
      const l = this.selezionato;
      const visto = visitato(d, l);
      righe.push({ t: visto ? l.nome : '???', f: 'font-oro' });
      for (const r of avvolgiTesto(visto ? (l === qui ? 'Sei qui!' : 'Già visitato.') : `Lo scoprirai nel capitolo ${l.capitolo}.`, W - 18)) righe.push({ t: r });
    } else {
      righe.push({ t: `Sei a: ${qui?.nome ?? '?'}`, f: 'font-oro' });
      righe.push({ t: 'Tocca un punto per sapere cos\'è.', f: 'font-grigio' });
    }
    righe.push({ t: 'Obiettivo:', f: 'font-oro' });
    for (const r of avvolgiTesto(obiettivo(d), W - 18)) righe.push({ t: r });
    this.info.forEach((t, i) => {
      const r = righe[i];
      t.setText(r?.t ?? '');
      t.setFont(r?.f ?? 'font-chiaro');
    });
    // Barra
    this.grafBarra?.destroy();
    const g = this.add.graphics();
    const w = W - 18;
    g.fillStyle(colore('k')).fillRect(8, this.barra.y, w, 6);
    g.fillStyle(colore('e')).fillRect(9, this.barra.y + 1, Math.round(((w - 2) * c.totale) / 100), 4);
    this.grafBarra = g;
  }
}
