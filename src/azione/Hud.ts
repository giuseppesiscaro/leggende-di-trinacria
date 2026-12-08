// Interfaccia del prototipo azione: informazioni in alto, joystick e tasti in basso, pannelli (pausa, fine).
// Legge lo stato dalla scena "Stanza" e le passa i comandi (campo "ingresso").
import Phaser from 'phaser';
import { testo, type NomeFont } from '../grafica/font';
import { larghezzaTesto } from '../ui/finestra';
import { ABILITA, EROI, NOMI, RICARICA_AIUTO, ScenaStanza, type IdEroe } from './ScenaStanza';
import { num } from './sprite';

const ALTA = ScenaStanza.FASCIA_ALTA;
const BASSA = ScenaStanza.FASCIA_BASSA;
const ICONA_ATTACCO: Record<IdEroe, string> = { aurora: 'fuoco', carla: 'sasso', antonio: 'pallone', isabella: 'scintilla' };
const ICONA_ABILITA: Record<IdEroe, string> = { aurora: 'lapillo', carla: 'fionda', antonio: 'pallone', isabella: 'scintilla' };

interface Tasto {
  x: number;
  y: number;
  r: number;
}

export class Hud extends Phaser.Scene {
  private stanza!: ScenaStanza;
  private g!: Phaser.GameObjects.Graphics;
  private testi: Record<string, Phaser.GameObjects.BitmapText> = {};
  private icone: Record<string, Phaser.GameObjects.Image> = {};
  private ritratti: Phaser.GameObjects.Image[] = [];
  private joy: { id: number; ox: number; oy: number; x: number; y: number } | null = null;
  private attaccoId: number | null = null;
  private pannello: Phaser.GameObjects.Container | null = null;
  private tasti!: Record<'attacco' | 'abilita' | 'aiuto', Tasto>;
  private tastiera!: Record<string, Phaser.Input.Keyboard.Key>;

  constructor() {
    super('Hud');
  }

  create(): void {
    this.stanza = this.scene.get('Stanza') as ScenaStanza;
    this.joy = null;
    this.attaccoId = null;
    this.pannello = null;
    this.g = this.add.graphics();
    this.ritratti = EROI.map((id) => this.add.image(0, 0, `testa_${id}`).setOrigin(0));
    for (const k of ['pv', 'scudo', 'energia', 'tari', 'luogo', 'ondata', 'aiuto', 'boss', 'costo'])
      this.testi[k] = testo(this, 0, 0, '', k === 'tari' || k === 'aiuto' ? 'font-oro' : k === 'ondata' ? 'font-grigio' : 'font-chiaro');
    this.icone.attacco = this.add.image(0, 0, 'fuoco').setScale(2);
    this.icone.abilita = this.add.image(0, 0, 'lapillo').setScale(2);
    this.icone.aiuto = this.add.image(0, 0, 'testa_zio_peppe');
    this.icone.tari = this.add.image(0, 0, 'moneta').setScale(1);
    this.posiziona();
    this.scale.on('resize', this.posiziona, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.posiziona, this));

    this.input.addPointer(2);
    this.input.on('pointerdown', this.giu, this);
    this.input.on('pointermove', this.muovi, this);
    this.input.on('pointerup', this.su, this);
    this.input.on('pointerupoutside', this.su, this);
    const kb = this.input.keyboard!;
    this.tastiera = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,J,SPACE,K,L,ESC,ONE,TWO,THREE,FOUR') as Record<string, Phaser.Input.Keyboard.Key>;
    kb.on('keydown-K', () => (this.stanza.ingresso.abilita = true));
    kb.on('keydown-L', () => (this.stanza.ingresso.aiuto = true));
    kb.on('keydown-ESC', () => this.pausa());
    ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((k, i) => kb.on(`keydown-${k}`, () => (this.stanza.ingresso.scegli = EROI[i])));
  }

  private posiziona(): void {
    const { width: W, height: H } = this.scale;
    this.tasti = {
      attacco: { x: W - 36, y: H - 40, r: 22 },
      abilita: { x: W - 86, y: H - 22, r: 14 },
      aiuto: { x: W - 82, y: H - 60, r: 12 },
    };
    this.testi.luogo.setPosition(110, 46).setText('Porto di Traiano');
    this.testi.tari.setPosition(119, 6);
    this.icone.tari.setPosition(113, 9);
    this.testi.ondata.setPosition(110, 55);
    this.ritratti.forEach((r, i) => r.setPosition(6 + i * 25, 48));
    this.icone.attacco.setPosition(this.tasti.attacco.x, this.tasti.attacco.y);
    this.icone.abilita.setPosition(this.tasti.abilita.x, this.tasti.abilita.y);
    this.icone.aiuto.setPosition(this.tasti.aiuto.x, this.tasti.aiuto.y - 1);
    this.testi.aiuto.setText('AIUTO').setPosition(this.tasti.aiuto.x - this.tasti.aiuto.r - 4 - larghezzaTesto('AIUTO'), this.tasti.aiuto.y - 4);
  }

  // ---------------------------------------------------------------- tocchi

  private dentro(p: Phaser.Input.Pointer, t: Tasto, margine = 6): boolean {
    return Phaser.Math.Distance.Between(p.x, p.y, t.x, t.y) <= t.r + margine;
  }

  private giu(p: Phaser.Input.Pointer): void {
    if (this.pannello) return;
    const W = this.scale.width;
    if (p.y < ALTA) {
      if (p.x > W - 24 && p.y < 22) return this.pausa();
      if (p.y >= 44) {
        const i = Math.floor((p.x - 4) / 25);
        if (i >= 0 && i < 4) this.stanza.ingresso.scegli = EROI[i];
      }
      return;
    }
    if (this.dentro(p, this.tasti.abilita, 4)) {
      this.stanza.ingresso.abilita = true;
      return;
    }
    if (this.dentro(p, this.tasti.aiuto, 4)) {
      this.stanza.ingresso.aiuto = true;
      return;
    }
    if (p.x < W * 0.5) {
      if (!this.joy) this.joy = { id: p.id, ox: p.x, oy: Math.max(p.y, ALTA + 30), x: p.x, y: p.y };
    } else this.attaccoId = p.id;
  }

  private muovi(p: Phaser.Input.Pointer): void {
    if (this.joy && p.id === this.joy.id) {
      this.joy.x = p.x;
      this.joy.y = p.y;
    }
  }

  private su(p: Phaser.Input.Pointer): void {
    if (this.joy && p.id === this.joy.id) this.joy = null;
    if (p.id === this.attaccoId) this.attaccoId = null;
  }

  // ---------------------------------------------------------------- ogni fotogramma

  update(time: number): void {
    const st = this.stanza;
    if (!st || !st.eroi[st.controllato]) return;
    // direzione: joystick o tastiera
    let dx = 0;
    let dy = 0;
    if (this.joy) {
      const v = new Phaser.Math.Vector2(this.joy.x - this.joy.ox, this.joy.y - this.joy.oy);
      const l = v.length();
      if (l > 4) {
        v.scale(1 / Math.max(l, 22));
        dx = v.x;
        dy = v.y;
      }
    }
    const k = this.tastiera;
    const kx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const ky = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    if (kx || ky) {
      const l = Math.hypot(kx, ky);
      dx = kx / l;
      dy = ky / l;
    }
    if (this.pannello) dx = dy = 0;
    st.ingresso.dx = dx;
    st.ingresso.dy = dy;
    st.ingresso.attacco = !this.pannello && (this.attaccoId !== null || k.J.isDown || k.SPACE.isDown);
    this.disegna(time);
  }

  private disegna(time: number): void {
    const st = this.stanza;
    const { width: W, height: H } = this.scale;
    const g = this.g.clear();
    const e = st.eroi[st.controllato];
    const ora = st.time.now;

    // fasce scure
    g.fillStyle(num('contorno')).fillRect(0, 0, W, ALTA).fillRect(0, H - BASSA, W, BASSA);

    // pannello con vita, scudo, energia
    this.cornice(g, 3, 3, 102, 39);
    this.barra(g, 7, e.pv, e.pvMax, 'rosso', 'cuore');
    this.barra(g, 19, e.scudo, e.scudoMax, 'grigio_pietra', 'scudo');
    this.barra(g, 31, Math.round(st.energia), st.energiaMax, 'azzurro', 'goccia');
    this.testi.pv.setText(`${e.pv}/${e.pvMax}`).setX(60 - larghezzaTesto(`${e.pv}/${e.pvMax}`) / 2).setY(7);
    this.testi.scudo.setText(`${e.scudo}/${e.scudoMax}`).setX(60 - larghezzaTesto(`${e.scudo}/${e.scudoMax}`) / 2).setY(19);
    const en = `${Math.round(st.energia)}/${st.energiaMax}`;
    this.testi.energia.setText(en).setX(60 - larghezzaTesto(en) / 2).setY(31);

    // ritratti dei cugini: oro = lo guidi tu, bianco = compagno
    EROI.forEach((id, i) => {
      const x = 4 + i * 25;
      const c = st.eroi[id];
      const bordo = id === st.controllato ? 'oro' : id === st.compagno ? 'bianco' : 'basalto';
      g.fillStyle(num('basalto_scuro')).fillRect(x, 45, 21, 19);
      g.lineStyle(1, num(bordo)).strokeRect(x + 0.5, 45.5, 20, 18);
      if (id === st.controllato) g.lineStyle(1, num('oro')).strokeRect(x - 0.5, 44.5, 22, 20);
      this.ritratti[i].setAlpha(c.inCampo ? 1 : 0.45);
      // piccola barra della vita
      g.fillStyle(num('contorno')).fillRect(x + 2, 60, 17, 3);
      g.fillStyle(num(c.pv > c.pvMax / 3 ? 'verde' : 'rosso')).fillRect(x + 2, 60, Math.round((17 * c.pv) / c.pvMax), 3);
      if (c.ko) {
        g.lineStyle(2, num('rosso'));
        g.lineBetween(x + 4, 48, x + 17, 59).lineBetween(x + 17, 48, x + 4, 59);
      }
    });

    // tarì, luogo, ondata, pausa
    this.testi.tari.setText(`${st.tari}`);
    this.testi.ondata.setText(st.fase === 'ripulita' || st.fase === 'vittoria' ? 'Stanza ripulita' : `Ondata ${Math.max(1, st.ondata)}/${st.ondateTotali}`);
    g.fillStyle(num('basalto_scuro')).fillRect(W - 16, 3, 13, 13);
    g.lineStyle(1, num('basalto')).strokeRect(W - 15.5, 3.5, 12, 12);
    g.fillStyle(num('bianco')).fillRect(W - 12, 6, 2, 7).fillRect(W - 8, 6, 2, 7);

    // barra del centurione
    const b = st.boss;
    if (b && b.spr.active) {
      this.testi.boss.setVisible(true).setText('Centurione').setPosition(10, ALTA + 4);
      g.fillStyle(num('contorno'), 0.8).fillRect(6, ALTA + 2, W - 12, 20);
      g.fillStyle(num('basalto_scuro')).fillRect(10, ALTA + 14, W - 20, 5);
      g.fillStyle(num('rosso')).fillRect(10, ALTA + 14, Math.round(((W - 20) * Math.max(0, b.pv)) / b.pvMax), 5);
    } else this.testi.boss.setVisible(false);

    // joystick
    const jx = this.joy ? this.joy.ox : 46;
    const jy = this.joy ? this.joy.oy : H - 40;
    g.fillStyle(num('contorno'), 0.35).fillCircle(jx, jy, 28);
    g.lineStyle(2, num('bianco'), this.joy ? 0.6 : 0.3).strokeCircle(jx, jy, 28);
    let kx = jx;
    let ky = jy;
    if (this.joy) {
      const v = new Phaser.Math.Vector2(this.joy.x - jx, this.joy.y - jy);
      if (v.length() > 20) v.setLength(20);
      kx += v.x;
      ky += v.y;
    }
    g.fillStyle(num('bianco'), this.joy ? 0.75 : 0.4).fillCircle(kx, ky, 11);
    g.lineStyle(1, num('contorno')).strokeCircle(kx, ky, 11);

    // tasto attacco
    const ta = this.tasti.attacco;
    const premuto = this.stanza.ingresso.attacco;
    g.fillStyle(num(premuto ? 'rosso_scuro' : 'rosso'), 0.9).fillCircle(ta.x, ta.y, ta.r);
    g.lineStyle(2, num('contorno')).strokeCircle(ta.x, ta.y, ta.r);
    g.lineStyle(1, num('bianco'), 0.5).beginPath().arc(ta.x, ta.y, ta.r - 4, Phaser.Math.DegToRad(200), Phaser.Math.DegToRad(290)).strokePath();
    this.icone.attacco.setTexture(ICONA_ATTACCO[st.controllato]);

    // tasto abilità con ricarica ed energia
    const tb = this.tasti.abilita;
    const ab = ABILITA[st.controllato];
    const pronta = Math.max(0, e.abilitaPronta - ora);
    const energiaOk = st.energia >= ab.costo;
    g.fillStyle(num(energiaOk ? 'arancio' : 'basalto'), 0.9).fillCircle(tb.x, tb.y, tb.r);
    if (pronta > 0) g.fillStyle(num('contorno'), 0.6).slice(tb.x, tb.y, tb.r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pronta) / ab.ricarica, false).fillPath();
    g.lineStyle(2, num('contorno')).strokeCircle(tb.x, tb.y, tb.r);
    this.icone.abilita.setTexture(ICONA_ABILITA[st.controllato]).setAlpha(energiaOk && !pronta ? 1 : 0.5);
    this.testi.costo.setText(`${ab.costo}`).setPosition(tb.x - 30, tb.y - 2).setFont(energiaOk ? 'font-azzurro' : 'font-grigio');

    // tasto aiuto (zio Peppe)
    const tc = this.tasti.aiuto;
    const attesa = Math.max(0, st.aiutoPronto - ora);
    g.fillStyle(num('basalto_scuro'), 0.95).fillCircle(tc.x, tc.y, tc.r);
    if (attesa > 0) g.fillStyle(num('contorno'), 0.7).slice(tc.x, tc.y, tc.r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * attesa) / RICARICA_AIUTO, false).fillPath();
    g.lineStyle(1, num(attesa ? 'basalto' : 'oro')).strokeCircle(tc.x, tc.y, tc.r);
    this.icone.aiuto.setAlpha(attesa ? 0.5 : 1);
    this.testi.aiuto.setFont(attesa ? 'font-grigio' : 'font-oro');
    void time;
  }

  private cornice(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number): void {
    g.fillStyle(num('basalto_scuro')).fillRect(x, y, w, h);
    g.lineStyle(1, num('basalto')).strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  private barra(g: Phaser.GameObjects.Graphics, y: number, val: number, max: number, colore: string, icona: 'cuore' | 'scudo' | 'goccia'): void {
    const c = num(colore);
    // icona disegnata a pixel
    if (icona === 'cuore') {
      g.fillStyle(c).fillRect(8, y + 1, 2, 2).fillRect(11, y + 1, 2, 2).fillRect(7, y + 2, 7, 2).fillRect(8, y + 4, 5, 1).fillRect(9, y + 5, 3, 1).fillRect(10, y + 6, 1, 1);
    } else if (icona === 'scudo') {
      g.fillStyle(c).fillRect(7, y + 1, 7, 4).fillRect(8, y + 5, 5, 1).fillRect(9, y + 6, 3, 1);
      g.fillStyle(num('bianco')).fillRect(9, y + 2, 1, 2);
    } else {
      g.fillStyle(c).fillRect(10, y, 1, 1).fillRect(9, y + 1, 3, 1).fillRect(8, y + 2, 5, 3).fillRect(9, y + 5, 3, 1);
      g.fillStyle(num('bianco')).fillRect(9, y + 3, 1, 1);
    }
    g.fillStyle(num('contorno')).fillRect(17, y, 84, 9);
    const w = Math.round((82 * Math.max(0, val)) / max);
    g.fillStyle(c).fillRect(18, y + 1, w, 7);
    g.fillStyle(0xffffff, 0.25).fillRect(18, y + 1, w, 2);
  }

  // ---------------------------------------------------------------- annunci e pannelli

  /** Scritta grande al centro della stanza (es. "Ondata 2/3"). */
  annuncia(t: string, font: NomeFont = 'font-chiaro'): void {
    const { width: W, height: H } = this.scale;
    const y = Math.round(ALTA + (H - ALTA - BASSA) / 2 - 20);
    const w = larghezzaTesto(t);
    const fondo = this.add.rectangle(W / 2, y + 4, w + 16, 15, num('contorno'), 0.75);
    const s = testo(this, Math.round(W / 2 - w / 2), y, t, font);
    this.tweens.add({ targets: [fondo, s], alpha: 0, delay: 1100, duration: 400, onComplete: () => (fondo.destroy(), s.destroy()) });
  }

  private pausa(): void {
    if (this.pannello || this.stanza.fase === 'vittoria' || this.stanza.fase === 'sconfitta') return;
    this.scene.pause('Stanza');
    this.apriPannello('Pausa', ['Pollice sinistro: muoviti.', 'Pollice destro: attacca.', 'Tocca un cugino in alto', 'per guidarlo tu.'], [
      { t: 'Riprendi', f: () => (this.chiudiPannello(), this.scene.resume('Stanza')) },
      { t: 'Ricomincia', f: () => this.ricomincia() },
      { t: 'Cambia difficoltà', f: () => this.esci() },
    ]);
  }

  mostraFine(): void {
    const s = this.stanza.statistiche;
    const sec = Math.round((s.fine - s.inizio) / 1000);
    const tempo = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    this.apriPannello('Ce l\'avete fatta!', [
      `Tempo: ${tempo}`,
      `Tarì raccolti: ${this.stanza.tari}`,
      `Nemici sconfitti: ${s.nemiciSconfitti}`,
      `Colpi presi: ${s.colpiSubiti}`,
      `Cugini a terra: ${s.cadute}`,
      '',
      'Vi è piaciuto? Ditelo!',
    ], [
      { t: 'Rigioca', f: () => this.ricomincia() },
      { t: 'Cambia difficoltà', f: () => this.esci() },
    ]);
  }

  mostraSconfitta(): void {
    this.apriPannello('Siete stanchi...', ['I due cugini sono a terra.', 'Riprovate: ripartite', 'dall\'inizio della stanza.'], [
      { t: 'Riprova', f: () => this.ricomincia() },
      { t: 'Cambia difficoltà', f: () => this.esci() },
    ]);
  }

  private ricomincia(): void {
    this.chiudiPannello();
    this.scene.get('Stanza').scene.restart({ difficolta: this.stanza.difficolta, autopilota: this.stanza.autopilota });
  }

  private esci(): void {
    this.chiudiPannello();
    this.scene.stop('Stanza');
    this.scene.start('InizioAzione');
  }

  private apriPannello(titolo: string, righe: string[], bottoni: { t: string; f: () => void }[]): void {
    this.chiudiPannello();
    this.joy = null;
    this.attaccoId = null;
    const { width: W, height: H } = this.scale;
    const w = W - 24;
    const h = 30 + righe.length * 11 + bottoni.length * 22 + 6;
    const x = 12;
    const y = Math.round((H - h) / 2);
    const c = this.add.container(0, 0).setDepth(100);
    c.add(this.add.rectangle(0, 0, W, H, num('contorno'), 0.6).setOrigin(0).setInteractive());
    const gr = this.add.graphics();
    gr.fillStyle(num('contorno')).fillRect(x, y, w, h);
    gr.fillStyle(num('bianco')).fillRect(x + 1, y + 1, w - 2, h - 2);
    gr.fillStyle(num('blu_scuro')).fillRect(x + 2, y + 2, w - 4, h - 4);
    c.add(gr);
    c.add(testo(this, x + w / 2 - larghezzaTesto(titolo) / 2, y + 8, titolo, 'font-oro'));
    righe.forEach((r, i) => c.add(testo(this, x + 10, y + 26 + i * 11, r)));
    bottoni.forEach((b, i) => {
      const by = y + 30 + righe.length * 11 + i * 22;
      const fondo = this.add.rectangle(x + 10, by, w - 20, 18, num('blu')).setOrigin(0).setStrokeStyle(1, num('bianco'));
      fondo.setInteractive().on('pointerup', () => b.f());
      c.add(fondo);
      c.add(testo(this, x + w / 2 - larghezzaTesto(b.t) / 2, by + 5, b.t));
    });
    this.pannello = c;
  }

  private chiudiPannello(): void {
    this.pannello?.destroy();
    this.pannello = null;
  }

  /** Per i test: nome del cugino che guidi. */
  get nomeControllato(): string {
    return NOMI[this.stanza.controllato];
  }
}
