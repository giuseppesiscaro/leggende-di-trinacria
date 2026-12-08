// Interfaccia del prototipo azione: informazioni in alto, joystick e tasti in basso, pannelli (pausa, fine).
// Legge lo stato dalla scena "Stanza" e le passa i comandi (campo "ingresso").
import Phaser from 'phaser';
import { testo, type NomeFont } from '../grafica/font';
import { larghezzaTesto } from '../ui/finestra';
import { AREE } from './aree';
import { stato } from '../sistemi/stato';
import { ABILITA, DURATA_AIUTO, NOMI, NOMI_AIUTI, RICARICA_AIUTO, SCHEDE, ScenaStanza, type IdAiuto, type IdEroe } from './ScenaStanza';
import { num } from './sprite';

const ALTA = ScenaStanza.FASCIA_ALTA;
const BASSA = ScenaStanza.FASCIA_BASSA;
const ICONA_ATTACCO: Record<IdEroe, string> = { aurora: 'fuoco', carla: 'pugnale', antonio: 'pallone', isabella: 'scintilla' };
const ICONA_ABILITA: Record<IdEroe, string> = { aurora: 'lapillo', carla: 'pugnale', antonio: 'pallone', isabella: 'scintilla' };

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
  private ritratto!: Phaser.GameObjects.Image;
  /** Scelta del cugino da chiamare in aiuto: le tre bolle compaiono sopra il tasto. */
  private sceltaAiuto: { fino: number; bolle: { id: IdAiuto; x: number; y: number; img: Phaser.GameObjects.Image; nome: Phaser.GameObjects.BitmapText }[] } | null = null;
  private ultimoAiuto: IdAiuto | null = null;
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
    this.sceltaAiuto = null;
    this.ritratto = this.add.image(0, 0, `testa_${this.stanza.controllato}`).setOrigin(0);
    for (const k of ['pv', 'scudo', 'energia', 'tari', 'luogo', 'ondata', 'aiuto', 'boss', 'costo', 'nome', 'ruolo', 'azione'])
      this.testi[k] = testo(this, 0, 0, '', k === 'tari' || k === 'aiuto' || k === 'nome' ? 'font-oro' : k === 'ondata' || k === 'ruolo' ? 'font-grigio' : 'font-chiaro');
    this.testi.nome.setText(NOMI[this.stanza.controllato]);
    this.testi.ruolo.setText(SCHEDE[this.stanza.controllato].ruolo);
    this.icone.attacco = this.add.image(0, 0, 'fuoco').setScale(2);
    this.icone.abilita = this.add.image(0, 0, 'lapillo').setScale(2);
    this.ultimoAiuto = this.stanza.aiutiDisponibili()[0] ?? null;
    this.icone.aiuto = this.add.image(0, 0, `testa_${this.ultimoAiuto ?? this.stanza.controllato}`);
    this.icone.tari = this.add.image(0, 0, 'moneta').setScale(1);
    this.icone.parla = this.add.image(0, 0, 'parla').setScale(2).setVisible(false);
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
    kb.on('keydown-L', () => (this.sceltaAiuto ? this.chiudiSceltaAiuto() : this.apriSceltaAiuto()));
    kb.on('keydown-ESC', () => this.pausa());
    // con la scelta aperta, 1-2-3 chiamano il cugino corrispondente
    ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((k, i) =>
      kb.on(`keydown-${k}`, () => {
        const b = this.sceltaAiuto?.bolle[i];
        if (b) this.chiamaCugino(b.id);
      }),
    );
  }

  private posiziona(): void {
    const { width: W, height: H } = this.scale;
    this.tasti = {
      attacco: { x: W - 36, y: H - 40, r: 22 },
      abilita: { x: W - 86, y: H - 22, r: 14 },
      aiuto: { x: W - 82, y: H - 60, r: 12 },
    };
    const luogo = this.stanza.area?.nome ?? '';
    this.testi.luogo.setText(luogo).setPosition(W - 4 - larghezzaTesto(luogo), 46);
    this.testi.tari.setPosition(119, 6);
    this.icone.tari.setPosition(113, 9);

    this.ritratto.setPosition(7, 48);
    this.testi.nome.setPosition(30, 46);
    this.testi.ruolo.setPosition(30, 55);
    this.icone.attacco.setPosition(this.tasti.attacco.x, this.tasti.attacco.y);
    this.icone.parla.setPosition(this.tasti.attacco.x, this.tasti.attacco.y - 1);
    this.icone.abilita.setPosition(this.tasti.abilita.x, this.tasti.abilita.y);
    this.icone.aiuto.setPosition(this.tasti.aiuto.x, this.tasti.aiuto.y - 1);
    this.testi.aiuto.setText('AIUTO').setPosition(Math.round(this.tasti.aiuto.x - larghezzaTesto('AIUTO') / 2), this.tasti.aiuto.y + this.tasti.aiuto.r + 2);
    this.chiudiSceltaAiuto();
  }

  // ---------------------------------------------------------------- tocchi

  private dentro(p: Phaser.Input.Pointer, t: Tasto, margine = 6): boolean {
    return Phaser.Math.Distance.Between(p.x, p.y, t.x, t.y) <= t.r + margine;
  }

  /** Durante i dialoghi e i cambi di stanza i comandi non rispondono. */
  private get fermo(): boolean {
    return this.stanza.inDialogo || this.stanza.transizione;
  }

  private giu(p: Phaser.Input.Pointer): void {
    if (this.pannello || this.fermo) return;
    const W = this.scale.width;
    if (this.sceltaAiuto) {
      const b = this.sceltaAiuto.bolle.find((b) => Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= 24);
      if (b) return this.chiamaCugino(b.id);
      this.chiudiSceltaAiuto();
      if (this.dentro(p, this.tasti.aiuto, 4)) return;
    }
    if (p.y < ALTA) {
      if (p.x > W - 24 && p.y < 22) return this.pausa();
      return;
    }
    if (this.dentro(p, this.tasti.abilita, 4)) {
      this.stanza.ingresso.abilita = true;
      return;
    }
    if (this.dentro(p, this.tasti.aiuto, 4)) {
      this.apriSceltaAiuto();
      return;
    }
    if (p.x < W * 0.5) {
      if (!this.joy) this.joy = { id: p.id, ox: p.x, oy: Math.max(p.y, ALTA + 30), x: p.x, y: p.y };
    } else this.attaccoId = p.id;
  }

  /** Tocco su AIUTO: compaiono i tre cugini da chiamare (se l'aiuto è pronto). */
  private apriSceltaAiuto(): void {
    const st = this.stanza;
    if (st.time.now < st.aiutoPronto || st.aiutoAttivo || st.fase !== 'gioco') return;
    const altri = st.aiutiDisponibili();
    if (!altri.length) {
      this.annuncia('Ancora nessuno da chiamare!', 'font-grigio');
      return;
    }
    // bolle grandi in fila, sopra la fascia dei comandi e lontane dai tasti
    const { width: W, height: H } = this.scale;
    const y = H - BASSA - 30;
    const passo = altri.length > 3 ? 50 : 60;
    this.sceltaAiuto = {
      fino: this.time.now + 4500,
      bolle: altri.map((id, i) => {
        const x = Math.round(W / 2 + (i - (altri.length - 1) / 2) * passo);
        return {
          id,
          x,
          y,
          img: this.add.image(x, y - 2, `testa_${id}`).setScale(id === 'sole' || id === 'ciro' ? 1.6 : 2).setDepth(10),
          nome: testo(this, Math.round(x - larghezzaTesto(NOMI_AIUTI[id]) / 2), y + 22, NOMI_AIUTI[id], 'font-oro').setDepth(10),
        };
      }),
    };
  }

  private chiudiSceltaAiuto(): void {
    for (const b of this.sceltaAiuto?.bolle ?? []) {
      b.img.destroy();
      b.nome.destroy();
    }
    this.sceltaAiuto = null;
  }

  private chiamaCugino(id: IdAiuto): void {
    this.stanza.ingresso.aiuto = id;
    this.ultimoAiuto = id;
    this.chiudiSceltaAiuto();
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
    if (this.fermo) {
      this.joy = null;
      this.attaccoId = null;
      this.chiudiSceltaAiuto();
    }
    if (this.pannello || this.fermo) dx = dy = 0;
    st.ingresso.dx = dx;
    st.ingresso.dy = dy;
    st.ingresso.attacco = !this.pannello && !this.fermo && (this.attaccoId !== null || k.J.isDown || k.SPACE.isDown);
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

    // ritratto del cugino che guidi
    g.fillStyle(num('basalto_scuro')).fillRect(4, 45, 22, 19);
    g.lineStyle(1, num('oro')).strokeRect(4.5, 45.5, 21, 18);
    if (this.sceltaAiuto && this.time.now > this.sceltaAiuto.fino) this.chiudiSceltaAiuto();

    // tarì, luogo, ondata, pausa
    this.testi.tari.setText(`${st.tari}`);
    const ond = !st.ondateTotali ? '' : st.fase === 'ripulita' || st.fase === 'vittoria' ? 'Ripulita!' : `Ondata ${Math.max(1, st.ondata)}/${st.ondateTotali}`;
    this.testi.ondata.setText(ond).setPosition(W - 4 - larghezzaTesto(ond), 55);
    g.fillStyle(num('basalto_scuro')).fillRect(W - 16, 3, 13, 13);
    g.lineStyle(1, num('basalto')).strokeRect(W - 15.5, 3.5, 12, 12);
    g.fillStyle(num('bianco')).fillRect(W - 12, 6, 2, 7).fillRect(W - 8, 6, 2, 7);
    this.minimappa(g, W - 52, 3);

    // barra del centurione
    const b = st.boss;
    if (b && b.spr.active) {
      this.testi.boss.setVisible(true).setText(b.tipo === 'cariddi' ? 'Cariddi' : b.tipo === 'turbine' ? 'Turbine di Sabbia' : 'Centurione').setPosition(10, ALTA + 4);
      g.fillStyle(num('contorno'), 0.8).fillRect(6, ALTA + 2, W - 12, 20);
      g.fillStyle(num('basalto_scuro')).fillRect(10, ALTA + 14, W - 20, 5);
      g.fillStyle(num('rosso')).fillRect(10, ALTA + 14, Math.round(((W - 20) * Math.max(0, b.pv)) / b.pvMax), 5);
    } else this.testi.boss.setVisible(false);

    // durante i dialoghi i comandi spariscono (la finestra del dialogo sta in basso)
    const nascosti = st.inDialogo;
    for (const k of ['attacco', 'abilita', 'aiuto', 'parla']) this.icone[k].setVisible(!nascosti && (k !== 'parla' || !!st.vicino) && (k !== 'attacco' || !st.vicino));
    for (const k of ['aiuto', 'costo', 'azione']) this.testi[k].setVisible(!nascosti && (k !== 'azione' || !!st.vicino));
    if (nascosti) return;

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
    // vicino a un personaggio il tasto diventa "Parla" (o "Guarda", "Bevi"...)
    const v = st.vicino;
    this.icone.attacco.setVisible(!v);
    this.icone.parla.setVisible(!!v);
    if (v) {
      g.lineStyle(2, num('oro'), 0.6 + 0.4 * Math.abs(Math.sin(time / 250))).strokeCircle(ta.x, ta.y, ta.r + 3);
      this.testi.azione.setVisible(true).setText(v.etichetta).setPosition(Math.round(ta.x - larghezzaTesto(v.etichetta) / 2), ta.y + ta.r + 4);
    } else this.testi.azione.setVisible(false);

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

    // tasto aiuto: chiama un cugino. Mentre è in campo, l'anello verde mostra quanto resta.
    const tc = this.tasti.aiuto;
    const attesa = Math.max(0, st.aiutoPronto - ora);
    g.fillStyle(num('basalto_scuro'), 0.95).fillCircle(tc.x, tc.y, tc.r);
    const attivo = st.aiutoAttivo;
    const nessuno = !st.aiutiDisponibili().length;
    if (attivo) {
      const resta = Math.max(0, st.supportoFino - ora);
      g.lineStyle(2, num('verde')).beginPath().arc(tc.x, tc.y, tc.r + 2, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * resta) / DURATA_AIUTO, false).strokePath();
      this.icone.aiuto.setTexture(`testa_${attivo}`).setAlpha(1);
    } else {
      if (attesa > 0) g.fillStyle(num('contorno'), 0.7).slice(tc.x, tc.y, tc.r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * attesa) / RICARICA_AIUTO, false).fillPath();
      if (!this.ultimoAiuto || !st.aiutiDisponibili().includes(this.ultimoAiuto)) this.ultimoAiuto = st.aiutiDisponibili()[0] ?? null;
      this.icone.aiuto.setTexture(`testa_${this.ultimoAiuto ?? st.controllato}`).setAlpha(attesa || nessuno ? 0.4 : 1);
    }
    g.lineStyle(1, num((attesa || nessuno) && !attivo ? 'basalto' : 'oro')).strokeCircle(tc.x, tc.y, tc.r);
    this.testi.aiuto.setFont(attesa || nessuno ? 'font-grigio' : 'font-oro');
    // bolle per scegliere il cugino
    if (this.sceltaAiuto) {
      g.fillStyle(num('contorno'), 0.55).fillRect(0, this.sceltaAiuto.bolle[0].y - 26, W, 60);
      for (const b of this.sceltaAiuto.bolle) {
        g.fillStyle(num('blu_scuro'), 0.95).fillCircle(b.x, b.y, 20);
        g.lineStyle(2, num('oro')).strokeCircle(b.x, b.y, 20);
      }
    }
  }

  /** Minimappa delle stanze del porto: visitate, quella dove sei, e quelle accanto ancora da scoprire. */
  private minimappa(g: Phaser.GameObjects.Graphics, x0: number, y0: number): void {
    const p = ScenaStanza.partita;
    if (!p) return;
    const CW = 9;
    const CH = 5;
    const pos = (id: string) => {
      const [c, r] = AREE[id].griglia!;
      return [x0 + c * (CW + 2), y0 + r * (CH + 2)] as const;
    };
    const conosciute = new Set<string>();
    for (const id of p.visitate) {
      conosciute.add(id);
      for (const dest of Object.values(AREE[id].porte)) conosciute.add(dest!);
    }
    // corridoi tra stanze visitate
    for (const id of p.visitate)
      for (const dest of Object.values(AREE[id].porte)) {
        if (!p.visitate.has(dest!) || AREE[id].livello !== this.stanza.area?.livello || AREE[dest!].livello !== AREE[id].livello) continue;
        const [ax, ay] = pos(id);
        const [bx, by] = pos(dest!);
        g.fillStyle(num('basalto')).fillRect(Math.min(ax, bx) + CW / 2 - 1, Math.min(ay, by) + CH / 2 - 1, Math.abs(ax - bx) + 2, Math.abs(ay - by) + 2);
      }
    const livello = this.stanza.area?.livello;
    for (const id of conosciute) {
      const a = AREE[id];
      if (!a.griglia || a.livello !== livello) continue;
      const [x, y] = pos(id);
      const qui = id === this.stanza.area?.id;
      const vista = p.visitate.has(id);
      const colore = qui ? 'oro' : !vista ? 'basalto_scuro' : id === 'fiumicino' ? 'verde' : p.ripulite.has(id) || !a.ondate ? 'grigio_pietra' : 'basalto';
      g.fillStyle(num(colore)).fillRect(x, y, CW, CH);
      if (!vista) g.lineStyle(1, num('basalto')).strokeRect(x + 0.5, y + 0.5, CW - 1, CH - 1);
      // segni: il centurione, la fontana, il mosaico
      const segno = a.segno === 'boss' ? 'rosso' : a.segno === 'fontana' ? 'azzurro' : a.segno === 'mosaico' ? 'rosa' : null;
      if (segno && (vista || a.segno === 'boss')) g.fillStyle(num(segno)).fillRect(x + 3, y + 1, 3, 3);
      if (a.forziere && vista && !p.forzieri.has(id) && !qui) g.fillStyle(num('arancio')).fillRect(x + CW - 3, y + 1, 2, 2);
    }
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
    if (this.pannello || this.fermo || this.stanza.fase === 'vittoria' || this.stanza.fase === 'sconfitta') return;
    this.scene.pause('Stanza');
    this.apriPannello('Pausa', ['Pollice sinistro: muoviti.', 'Pollice destro: attacca', 'e parla con le persone.', 'AIUTO: chiama un cugino', 'per 10 secondi.'], [
      { t: 'Riprendi', f: () => (this.chiudiPannello(), this.scene.resume('Stanza')) },
      { t: 'Ricomincia da capo', f: () => this.ricomincia() },
      { t: 'Cambia cugino', f: () => this.esci() },
    ]);
  }

  mostraFine(): void {
    const s = this.stanza.statistiche;
    const sec = Math.round((s.fine - s.inizio) / 1000);
    const tempo = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    const liv = this.stanza.area?.livello;
    const titolo = liv === 'stretto' ? 'Fine dello Stretto!' : liv === 'catania' || liv === 'sotterranei' ? 'Fine del capitolo 1!' : 'Fine della prova!';
    this.apriPannello(titolo, [
      `Tempo: ${tempo}`,
      `Tarì: ${this.stanza.tari}`,
      `Nemici sconfitti: ${s.nemiciSconfitti}`,
      `Colpi presi: ${s.colpiSubiti}`,
      `Cugino: ${NOMI[this.stanza.controllato]} (${this.stanza.difficolta})`,
      '',
      'Vi è piaciuto? Ditelo!',
    ], [
      { t: 'Gioca ancora', f: () => this.ricomincia() },
      { t: 'Cambia cugino', f: () => this.esci() },
    ]);
  }

  /** L'armeria di Mastro Nino: poche cose utili, pagate in tarì. Si chiude con "Esci". */
  apriNegozio(): Promise<void> {
    const VOCI: { id: 'arancino' | 'cuore' | 'scudo'; nome: string; prezzo: number }[] = [
      { id: 'arancino', nome: 'Arancino (+3 vita)', prezzo: 10 },
      { id: 'scudo', nome: 'Scudo in più', prezzo: 30 },
      { id: 'cuore', nome: 'Cuore in più', prezzo: 40 },
    ];
    this.scene.bringToTop();
    return new Promise((fatto) => {
      const chiudi = () => {
        this.chiudiPannello();
        this.scene.bringToTop('Dialogo');
        fatto();
      };
      const mostra = (msg = '') => {
        const tari = stato.dati?.tari ?? 0;
        this.apriPannello('Armeria di Mastro Nino', [`Hai ${tari} tarì.`, msg], [
          ...VOCI.map((v) => ({
            t: `${v.nome}: ${v.prezzo}`,
            f: () => (this.stanza.compra(v.id, v.prezzo) ? mostra(`Comprato: ${v.nome.split(' (')[0]}!`) : mostra(tari < v.prezzo ? 'Non bastano i tarì.' : 'Hai già la vita piena.')),
          })),
          { t: 'Esci', f: chiudi },
        ]);
      };
      mostra('Cosa compri?');
      // pilota automatico (test): compra quello che può, poi esce
      if (this.stanza.autopilota)
        this.time.delayedCall(500, () => {
          for (const v of [...VOCI].reverse()) this.stanza.compra(v.id, v.prezzo);
          chiudi();
        });
    });
  }

  mostraSconfitta(): void {
    this.apriPannello('Che fatica...', [`${NOMI[this.stanza.controllato]} è a terra.`, 'Riprova: si riparte', 'dall\'ingresso della stanza.'], [
      { t: 'Riprova', f: () => (this.chiudiPannello(), this.stanza.riprovaStanza()) },
      { t: 'Cambia cugino', f: () => this.esci() },
    ]);
  }

  private ricomincia(): void {
    this.chiudiPannello();
    this.stanza.ricominciaPartita();
  }

  private esci(): void {
    this.chiudiPannello();
    this.scene.stop('Stanza');
    this.scene.start('InizioAzione');
  }

  private apriPannello(titolo: string, righe: string[], bottoni: { t: string; f: () => void }[]): void {
    this.chiudiPannello();
    this.chiudiSceltaAiuto();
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
