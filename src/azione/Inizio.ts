// Schermata iniziale del prototipo azione: scelta del cugino (con statistiche, arma e abilità),
// scelta della difficoltà e "Gioca!".
import Phaser from 'phaser';
import { creaFont, testo, type NomeFont } from '../grafica/font';
import { avvolgiTesto, larghezzaTesto } from '../ui/finestra';
import { EROI, NOMI, SCHEDE, type Difficolta, type IdEroe } from './ScenaStanza';
import { creaSprite, num } from './sprite';

/** Versione del prototipo azione: da aggiornare a ogni prova nuova (la versione del gioco a turni è in package.json). */
export const VERSIONE_AZIONE = 'Prova 4';

type Partenza = 'catania' | 'fiumicino' | 'torre_faro';
const PARTENZE: [Partenza, string][] = [
  ['catania', 'Capitolo 1'],
  ['fiumicino', 'Fiumicino'],
  ['torre_faro', 'Stretto'],
];
const DIFFICOLTA: [Difficolta, string][] = [
  ['facile', 'Facile'],
  ['normale', 'Normale'],
  ['difficile', 'Difficile'],
];

export class InizioAzione extends Phaser.Scene {
  private eroe: IdEroe = 'aurora';
  private difficolta: Difficolta = 'normale';
  /** Da dove si parte: dall'inizio della storia (Catania), da Fiumicino o direttamente dallo Stretto. */
  private partenza: Partenza = 'catania';
  private avviso = '';

  constructor() {
    super('InizioAzione');
  }

  create(): void {
    if (!this.cache.bitmapFont.exists('font-chiaro')) creaFont(this);
    creaSprite(this);
    // si ricorda l'ultima scelta (anche dopo "Cambia cugino")
    this.eroe = (this.registry.get('eroe') as IdEroe) ?? 'aurora';
    this.difficolta = (this.registry.get('difficolta') as Difficolta) ?? 'normale';
    const daIndirizzo = new URLSearchParams(location.search).get('partenza');
    this.partenza = (this.registry.get('partenza') as Partenza) ?? (daIndirizzo === 'stretto' ? 'torre_faro' : daIndirizzo === 'fiumicino' ? 'fiumicino' : 'catania');
    if (this.partenza === 'catania') this.eroe = 'aurora';
    this.disegna();
    this.scale.on('resize', this.disegna, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.disegna, this));
    const kb = this.input.keyboard!;
    kb.on('keydown-ENTER', () => this.parti());
    kb.on('keydown-LEFT', () => this.scegli(EROI[(EROI.indexOf(this.eroe) + 3) % 4]));
    kb.on('keydown-RIGHT', () => this.scegli(EROI[(EROI.indexOf(this.eroe) + 1) % 4]));
  }

  private scegli(id: IdEroe): void {
    // nel capitolo 1 si gioca con Aurora: gli altri cugini si trovano in piazza
    if (this.partenza === 'catania' && id !== 'aurora') this.avviso = 'Nel capitolo 1 si gioca con Aurora!';
    else this.eroe = id;
    this.disegna();
  }

  private disegna(): void {
    this.children.removeAll(true);
    this.tweens.killAll();
    const { width: W, height: H } = this.scale;
    const centro = (y: number, t: string, f: NomeFont = 'font-chiaro') => testo(this, Math.round(W / 2 - larghezzaTesto(t) / 2), y, t, f);
    this.add.rectangle(0, 0, W, H, num('contorno')).setOrigin(0);
    centro(8, 'Le Leggende di Trinacria', 'font-oro');
    centro(19, 'Scegli il tuo cugino', 'font-grigio');

    // le quattro teste da toccare
    EROI.forEach((id, i) => {
      const x = Math.round(W / 2 + (i - 1.5) * 44);
      const scelto = id === this.eroe;
      const r = this.add.rectangle(x, 46, 36, 30, num(scelto ? 'blu' : 'basalto_scuro')).setStrokeStyle(scelto ? 2 : 1, num(scelto ? 'oro' : 'basalto'));
      r.setInteractive().on('pointerup', () => this.scegli(id));
      this.add.image(x, 44, `testa_${id}`).setScale(2);
    });

    // il cugino scelto, grande, che cammina
    const s = SCHEDE[this.eroe];
    const yp = 108;
    this.add.image(W / 2, yp + 28, 'ombra').setScale(3);
    const spr = this.add.sprite(W / 2, yp, `eroe_${this.eroe}`, 0).setScale(3);
    spr.play(`eroe_${this.eroe}_cammina`);
    centro(146, NOMI[this.eroe], 'font-oro');
    centro(157, s.ruolo, 'font-grigio');

    // statistiche a tacche (1-5)
    const stat: [string, number][] = [
      ['Vita', s.vita],
      ['Attacco', s.attacco],
      ['Velocità', s.velocita],
      ['Distanza', s.portata],
    ];
    const g = this.add.graphics();
    stat.forEach(([nome, v], i) => {
      const y = 172 + i * 11;
      testo(this, 22, y, nome);
      for (let k = 0; k < 5; k++) {
        g.fillStyle(num(k < v ? 'oro' : 'basalto_scuro')).fillRect(86 + k * 22, y + 1, 18, 6);
        g.lineStyle(1, num('contorno')).strokeRect(86.5 + k * 22, y + 1.5, 17, 5);
      }
    });
    let y = 172 + 4 * 11 + 4;
    for (const [titolo, t] of [
      ['Arma', s.arma],
      ['Abilità', s.abilita],
    ]) {
      const righe = avvolgiTesto(`${titolo}: ${t}`, W - 40);
      righe.forEach((r, i) => testo(this, 20, y + i * 10, r, i === 0 ? 'font-chiaro' : 'font-chiaro'));
      testo(this, 20, y, `${titolo}:`, 'font-oro');
      y += righe.length * 10 + 3;
    }

    // difficoltà e "Gioca!" in fondo
    const yb = Math.max(y + 44, H - 70);
    const lw = Math.floor((W - 40 - 8) / 3);
    // da dove si parte
    const ys = yb - 22;
    testo(this, 20, ys - 11, this.avviso || 'Si parte da:', this.avviso ? 'font-oro' : 'font-grigio');
    this.avviso = '';
    PARTENZE.forEach(([d, nome], i) => {
      const x = 20 + i * (lw + 4);
      const scelta = d === this.partenza;
      const r = this.add.rectangle(x, ys, lw, 18, num(scelta ? 'blu' : 'blu_scuro')).setOrigin(0).setStrokeStyle(1, num(scelta ? 'oro' : 'basalto'));
      r.setInteractive().on('pointerup', () => {
        this.partenza = d;
        if (d === 'catania') this.eroe = 'aurora';
        this.disegna();
      });
      testo(this, Math.round(x + lw / 2 - larghezzaTesto(nome) / 2), ys + 5, nome, scelta ? 'font-oro' : 'font-chiaro');
    });
    DIFFICOLTA.forEach(([d, nome], i) => {
      const x = 20 + i * (lw + 4);
      const scelta = d === this.difficolta;
      const r = this.add.rectangle(x, yb, lw, 18, num(scelta ? 'blu' : 'blu_scuro')).setOrigin(0).setStrokeStyle(1, num(scelta ? 'oro' : 'basalto'));
      r.setInteractive().on('pointerup', () => {
        this.difficolta = d;
        this.disegna();
      });
      testo(this, Math.round(x + lw / 2 - larghezzaTesto(nome) / 2), yb + 5, nome, scelta ? 'font-oro' : 'font-chiaro');
    });
    const gioca = this.add.rectangle(20, yb + 24, W - 40, 26, num('rosso')).setOrigin(0).setStrokeStyle(2, num('bianco'));
    gioca.setInteractive().on('pointerup', () => this.parti());
    centro(yb + 33, `Gioca con ${NOMI[this.eroe]}!`);
    // versione in fondo, piccola
    centro(yb + 55, `${VERSIONE_AZIONE} - aggiornata il ${__DATA_BUILD__}`, 'font-grigio');
  }

  private parti(): void {
    this.registry.set('eroe', this.eroe);
    this.registry.set('difficolta', this.difficolta);
    this.registry.set('partenza', this.partenza);
    this.scene.start('Stanza', { difficolta: this.difficolta, eroe: this.eroe, autopilota: new URLSearchParams(location.search).has('autopilota'), area: this.partenza, porta: null, nuova: true });
  }
}
