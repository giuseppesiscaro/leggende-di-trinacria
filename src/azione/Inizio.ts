// Schermata iniziale del prototipo azione: titolo, cugini, come si gioca, scelta della difficoltà.
import Phaser from 'phaser';
import { creaFont, testo } from '../grafica/font';
import { larghezzaTesto } from '../ui/finestra';
import type { Difficolta } from './ScenaStanza';
import { creaSprite, num } from './sprite';

export class InizioAzione extends Phaser.Scene {
  constructor() {
    super('InizioAzione');
  }

  create(): void {
    if (!this.cache.bitmapFont.exists('font-chiaro')) creaFont(this);
    creaSprite(this);
    this.disegna();
    this.scale.on('resize', this.disegna, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.disegna, this));
    this.input.keyboard!.on('keydown-ENTER', () => this.parti('normale'));
  }

  private disegna(): void {
    this.children.removeAll(true);
    this.tweens.killAll();
    const { width: W, height: H } = this.scale;
    const centro = (y: number, t: string, f: Parameters<typeof testo>[4] = 'font-chiaro') => testo(this, Math.round(W / 2 - larghezzaTesto(t) / 2), y, t, f);
    this.add.rectangle(0, 0, W, H, num('contorno')).setOrigin(0);
    centro(18, 'Le Leggende di Trinacria', 'font-oro');
    centro(31, 'Prototipo azione - fase 0', 'font-grigio');

    // i quattro cugini, ingranditi x3
    const ids = ['aurora', 'carla', 'antonio', 'isabella'];
    ids.forEach((id, i) => {
      const x = Math.round(W / 2 + (i - 1.5) * 50);
      const y = id === 'isabella' ? 98 : 104;
      this.add.image(x, y + 30, 'ombra').setScale(3);
      const s = this.add.sprite(x, y, `eroe_${id}`, 0).setScale(3);
      if (id !== 'isabella') s.play(`eroe_${id}_cammina`);
      else this.tweens.add({ targets: s, y: y - 2, duration: 300, yoyo: true, repeat: -1, ease: 'Stepped' });
    });

    const righe = [
      'Porto di Traiano: ripulite la',
      'stanza da tre ondate di nemici.',
      '',
      'Pollice sinistro: muoviti.',
      'Pollice destro: attacca',
      '(la mira è automatica).',
      'Tasto arancio: abilità.',
      'AIUTO: arriva zio Peppe!',
      'Tocca un cugino in alto per',
      'guidarlo: l\'altro lo guida',
      'il computer.',
    ];
    righe.forEach((r, i) => testo(this, 14, 150 + i * 11, r, r.startsWith('Porto') || r.startsWith('stanza') ? 'font-oro' : 'font-chiaro'));

    const scelte: [Difficolta, string][] = [
      ['facile', 'Facile'],
      ['normale', 'Normale'],
      ['difficile', 'Difficile'],
    ];
    const y0 = Math.max(150 + righe.length * 11 + 10, H - 3 * 26 - 10);
    scelte.forEach(([d, nome], i) => {
      const y = y0 + i * 26;
      const r = this.add.rectangle(20, y, W - 40, 21, num(d === 'normale' ? 'blu' : 'blu_scuro')).setOrigin(0).setStrokeStyle(1, num('bianco'));
      r.setInteractive().on('pointerup', () => this.parti(d));
      centro(y + 7, nome);
    });
  }

  private parti(difficolta: Difficolta): void {
    this.scene.start('Stanza', { difficolta, autopilota: new URLSearchParams(location.search).has('autopilota') });
  }
}
