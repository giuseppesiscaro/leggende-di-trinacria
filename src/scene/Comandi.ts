// Comandi touch sovrapposti al gioco: croce direzionale (in basso a sinistra)
// e pulsante A (in basso a destra). Funzionano con più dita contemporaneamente.
import Phaser from 'phaser';
import { hexDi } from '../grafica/palette';
import { testo } from '../grafica/font';
import { stato } from '../sistemi/stato';
import type { Direzione } from '../tipi';

const RAGGIO_CROCE = 26; // pixel di gioco (circa 52-60 pixel reali sul telefono)
const RAGGIO_A = 15;
const RAGGIO_MENU = 11;
const ZONA_MORTA = 4;

export class Comandi extends Phaser.Scene {
  private direzione: Direzione | null = null;
  private puntatoreCroce: number | null = null;
  private croce!: Phaser.GameObjects.Image;
  private evidenzia!: Phaser.GameObjects.Image;
  private pulsanteA!: Phaser.GameObjects.Image;
  private letteraA!: Phaser.GameObjects.BitmapText;
  private pulsanteMenu!: Phaser.GameObjects.Image;
  /** false durante dialoghi e menu: i comandi spariscono e non reagiscono. */
  private attivo = true;

  constructor() {
    super('Comandi');
  }

  /** Direzione premuta in questo momento (croce o tastiera). */
  direzioneCorrente(): Direzione | null {
    if (!this.attivo) return null;
    // Sicurezza: se il "dito sollevato" è andato perso (es. arrivato mentre era aperto un dialogo
    // o una battaglia), la croce resterebbe premuta per sempre. Controlliamo che il dito ci sia ancora.
    if (this.direzione || this.puntatoreCroce !== null) {
      const dito = this.input.manager.pointers.find((p) => p.id === this.puntatoreCroce);
      if (!dito || !dito.isDown) {
        this.puntatoreCroce = null;
        this.direzione = null;
        this.evidenzia.setVisible(false);
      }
    }
    if (this.direzione) return this.direzione;
    const k = this.input.keyboard;
    if (!k) return null;
    const tasti = this.tasti;
    if (tasti.su.isDown) return 'su';
    if (tasti.giu.isDown) return 'giu';
    if (tasti.sinistra.isDown) return 'sinistra';
    if (tasti.destra.isDown) return 'destra';
    return null;
  }

  private tasti!: Record<'su' | 'giu' | 'sinistra' | 'destra', Phaser.Input.Keyboard.Key>;

  /** true se il punto (in pixel di gioco) è sopra un comando: lì il tocco non muove l'eroe. */
  inZonaComandi(x: number, y: number): boolean {
    if (!this.attivo) return false;
    if (Phaser.Math.Distance.Between(x, y, this.pulsanteMenu.x, this.pulsanteMenu.y) <= RAGGIO_MENU + 6) return true;
    const dc = Phaser.Math.Distance.Between(x, y, this.croce.x, this.croce.y);
    const da = Phaser.Math.Distance.Between(x, y, this.pulsanteA.x, this.pulsanteA.y);
    return dc <= RAGGIO_CROCE + 8 || da <= RAGGIO_A + 8;
  }

  create(): void {
    this.input.addPointer(2);
    this.creaTexture();
    this.croce = this.add.image(0, 0, 'ui-croce').setAlpha(0.85);
    this.evidenzia = this.add.image(0, 0, 'ui-croce-su').setVisible(false);
    this.pulsanteA = this.add.image(0, 0, 'ui-tasto').setAlpha(0.85);
    this.letteraA = testo(this, 0, 0, 'A', 'font-chiaro');
    this.pulsanteMenu = this.add.image(0, 0, 'ui-menu').setAlpha(0.85);
    this.posiziona();
    this.scale.on('resize', this.posiziona, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.posiziona, this));

    const kb = this.input.keyboard!;
    this.tasti = {
      su: kb.addKey('UP'),
      giu: kb.addKey('DOWN'),
      sinistra: kb.addKey('LEFT'),
      destra: kb.addKey('RIGHT'),
    };
    kb.on('keydown-SPACE', () => this.premiA());
    kb.on('keydown-ENTER', () => this.premiA());
    kb.on('keydown-ESC', () => this.premiMenu());
    kb.on('keydown-M', () => this.premiMenu());
    kb.addCapture('UP,DOWN,LEFT,RIGHT,SPACE');

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.attivo) return;
      if (Phaser.Math.Distance.Between(p.x, p.y, this.pulsanteMenu.x, this.pulsanteMenu.y) <= RAGGIO_MENU + 6) {
        this.premiMenu();
        return;
      }
      if (Phaser.Math.Distance.Between(p.x, p.y, this.croce.x, this.croce.y) <= RAGGIO_CROCE + 8) {
        this.puntatoreCroce = p.id;
        this.aggiornaCroce(p);
      } else if (Phaser.Math.Distance.Between(p.x, p.y, this.pulsanteA.x, this.pulsanteA.y) <= RAGGIO_A + 8) {
        this.pulsanteA.setTint(0xffd84a);
        this.premiA();
      }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id === this.puntatoreCroce) this.aggiornaCroce(p);
    });
    const rilascia = (p: Phaser.Input.Pointer) => {
      if (p.id === this.puntatoreCroce) {
        this.puntatoreCroce = null;
        this.direzione = null;
        this.evidenzia.setVisible(false);
      }
      this.pulsanteA.clearTint();
    };
    this.input.on('pointerup', rilascia);
    this.input.on('pointerupoutside', rilascia);
  }

  private premiA(): void {
    if (this.attivo) this.events.emit('azione');
  }

  private premiMenu(): void {
    if (this.attivo) this.events.emit('menu');
  }

  /** Mostra/nasconde e attiva/disattiva tutti i comandi. */
  setAttivo(attivo: boolean): void {
    this.attivo = attivo;
    this.direzione = null;
    this.puntatoreCroce = null;
    this.evidenzia.setVisible(false);
    for (const o of [this.croce, this.pulsanteA, this.letteraA, this.pulsanteMenu]) o.setVisible(attivo);
    if (attivo) this.posiziona();
  }

  private aggiornaCroce(p: Phaser.Input.Pointer): void {
    const dx = p.x - this.croce.x;
    const dy = p.y - this.croce.y;
    if (Math.hypot(dx, dy) < ZONA_MORTA) {
      this.direzione = null;
      this.evidenzia.setVisible(false);
      return;
    }
    // Il dito può scivolare anche fuori dalla croce: conta solo l'angolo.
    this.direzione = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'destra' : 'sinistra') : dy > 0 ? 'giu' : 'su';
    this.evidenzia.setTexture(`ui-croce-${this.direzione}`).setVisible(true);
  }

  posiziona(): void {
    const { width, height } = this.scale;
    const margine = 8;
    // Per i mancini (opzione nel menu) croce e pulsanti si scambiano di lato.
    const specchia = (x: number) => (stato.opzioni.comandiInvertiti ? width - x : x);
    this.croce.setPosition(specchia(margine + RAGGIO_CROCE), height - margine - RAGGIO_CROCE);
    this.evidenzia.setPosition(this.croce.x, this.croce.y);
    this.pulsanteA.setPosition(specchia(width - margine - RAGGIO_A - 4), height - margine - RAGGIO_CROCE);
    this.letteraA.setPosition(this.pulsanteA.x - 2, this.pulsanteA.y - 5);
    this.pulsanteMenu.setPosition(specchia(width - margine - RAGGIO_MENU - 2), height - margine - RAGGIO_CROCE * 2 - RAGGIO_MENU - 6);
  }

  /** Disegna in codice le immagini dei comandi (pixel art). */
  private creaTexture(): void {
    if (this.textures.exists('ui-croce')) return;
    const scuro = hexDi('k')!;
    const medio = hexDi('g')!;
    const chiaro = hexDi('a')!;
    const lato = RAGGIO_CROCE * 2;
    const braccio = 16;
    const c = (lato - braccio) / 2;

    const disegnaCroce = (chiave: string, evidenziato: Direzione | null) => {
      const t = this.textures.createCanvas(chiave, lato, lato)!;
      const ctx = t.getContext();
      if (!evidenziato) {
        ctx.fillStyle = scuro;
        ctx.fillRect(c - 1, 0, braccio + 2, lato);
        ctx.fillRect(0, c - 1, lato, braccio + 2);
        ctx.fillStyle = medio;
        ctx.fillRect(c, 1, braccio, lato - 2);
        ctx.fillRect(1, c, lato - 2, braccio);
        ctx.fillStyle = chiaro;
        // frecce
        const m = lato / 2;
        for (let i = 0; i < 4; i++) {
          ctx.fillRect(m - 1 - i, 5 + i, 2 + i * 2, 1); // su
          ctx.fillRect(m - 1 - i, lato - 6 - i, 2 + i * 2, 1); // giù
          ctx.fillRect(5 + i, m - 1 - i, 1, 2 + i * 2); // sinistra
          ctx.fillRect(lato - 6 - i, m - 1 - i, 1, 2 + i * 2); // destra
        }
      } else {
        ctx.fillStyle = hexDi('e')!;
        ctx.globalAlpha = 0.55;
        if (evidenziato === 'su') ctx.fillRect(c, 1, braccio, c);
        if (evidenziato === 'giu') ctx.fillRect(c, lato - 1 - c, braccio, c);
        if (evidenziato === 'sinistra') ctx.fillRect(1, c, c, braccio);
        if (evidenziato === 'destra') ctx.fillRect(lato - 1 - c, c, c, braccio);
      }
      t.refresh();
    };
    disegnaCroce('ui-croce', null);
    for (const d of ['su', 'giu', 'sinistra', 'destra'] as Direzione[]) disegnaCroce(`ui-croce-${d}`, d);

    // Pulsante rotondo
    const d = RAGGIO_A * 2 + 1;
    const t = this.textures.createCanvas('ui-tasto', d, d)!;
    const ctx = t.getContext();
    for (let y = 0; y < d; y++) {
      for (let x = 0; x < d; x++) {
        const dist = Math.hypot(x - RAGGIO_A, y - RAGGIO_A);
        if (dist <= RAGGIO_A) {
          ctx.fillStyle = dist > RAGGIO_A - 1 ? scuro : y < RAGGIO_A - 4 && dist < RAGGIO_A - 3 ? hexDi('r')! : hexDi('R')!;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    t.refresh();

    // Pulsante menu: cerchio più piccolo con tre righe
    const dm = RAGGIO_MENU * 2 + 1;
    const tm = this.textures.createCanvas('ui-menu', dm, dm)!;
    const cm = tm.getContext();
    for (let y = 0; y < dm; y++) {
      for (let x = 0; x < dm; x++) {
        const dist = Math.hypot(x - RAGGIO_MENU, y - RAGGIO_MENU);
        if (dist <= RAGGIO_MENU) {
          cm.fillStyle = dist > RAGGIO_MENU - 1 ? scuro : medio;
          cm.fillRect(x, y, 1, 1);
        }
      }
    }
    cm.fillStyle = hexDi('l')!;
    for (const dy of [-4, 0, 4]) cm.fillRect(RAGGIO_MENU - 5, RAGGIO_MENU + dy - 1, 11, 2);
    tm.refresh();
  }
}
