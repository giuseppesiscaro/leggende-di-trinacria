// Scena della battaglia a turni.
// In alto l'ordine dei turni, poi i nemici, i messaggi, il gruppo visto di spalle,
// i PV/PE di ognuno e i comandi (Attacca, Abilità, Oggetti, Difendi, Aiuto, Fuga).
// Le regole stanno in src/battaglia/motore.ts: questa scena le "mette in scena".
import Phaser from 'phaser';
import { AIUTANTI_BATTAGLIA, CARICA_AIUTO, DATI_BATTAGLIA, NEMICI, OGGETTI, nomeOggetto } from '../dati';
import {
  Battaglia as Motore,
  type Azione,
  type Combattente,
  type Evento,
  type IdStato,
  type Regia,
} from '../battaglia/motore';
import { daiEsperienza, eroeInBattaglia, livelloAiutante } from '../battaglia/progressione';
import { chiavePg, fotogramma } from '../grafica/personaggio';
import { ritratto } from '../grafica/ritratti';
import { testo, type NomeFont } from '../grafica/font';
import { hexDi } from '../grafica/palette';
import { audio } from '../sistemi/audio';
import { tornaAlTitolo } from '../sistemi/flusso';
import { stato, type DatiSalvataggio } from '../sistemi/stato';
import { avvolgiTesto, disegnaFinestra, larghezzaTesto } from '../ui/finestra';
import { ALTEZZA_RIGA, Lista, type VoceLista } from '../ui/Lista';
import type { Mappa } from './Mappa';

export interface DatiAvvioBattaglia {
  nemici: string[];
  boss?: boolean;
  sfondo?: 'sotterranei' | 'piazza' | 'mare' | 'rovine';
  /** Copia dello stato prima della battaglia (per "Riprova"). */
  istantanea: string;
}

const RIGA_STATO = 12;
const RIGHE_MSG = 3;

/** In battaglia lo spazio è poco: prima l'effetto dell'oggetto, poi il resto della descrizione. */
function descrizioneInBattaglia(id: string): string {
  const o = OGGETTI[id];
  const effetto = o.tipo === 'cura' ? `Ridà ${o.valore} PV.` : o.tipo === 'energia' ? `Ridà ${o.valore} PE.` : '';
  const resto = o.descrizione.replace(/\s*Ridà \d+ P[VE][^.]*\./, '').trim();
  return `${effetto} Tocca ancora per usarlo. ${resto}`.trim();
}
const SIGLE_STATI: Record<IdStato, { sigla: string; font: NomeFont }> = {
  stordito: { sigla: 'STO', font: 'font-rosso' },
  accecato: { sigla: 'CIE', font: 'font-rosso' },
  scottato: { sigla: 'BRU', font: 'font-rosso' },
  difesa_su: { sigla: 'DIF', font: 'font-azzurro' },
  attacco_su: { sigla: 'ATT', font: 'font-azzurro' },
  invisibile: { sigla: 'INV', font: 'font-azzurro' },
  provoca: { sigla: 'GUA', font: 'font-azzurro' },
};

interface Figura {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  /** Barra dei PV (solo nemici). */
  barra?: Phaser.GameObjects.Graphics;
}

interface VoceMenu<T> extends VoceLista {
  valore: T;
  descrizione?: string;
}

export class ScenaBattaglia extends Phaser.Scene implements Regia {
  private dati!: DatiAvvioBattaglia;
  private motore!: Motore;
  private figure = new Map<string, Figura>();
  private righeStato: {
    nome: Phaser.GameObjects.BitmapText;
    pv: Phaser.GameObjects.BitmapText;
    pe: Phaser.GameObjects.BitmapText;
    stati: Phaser.GameObjects.BitmapText;
    barre: Phaser.GameObjects.Graphics;
  }[] = [];
  private righeMsg: Phaser.GameObjects.BitmapText[] = [];
  private ordine!: Phaser.GameObjects.Container;
  private lista: Lista | null = null;
  private cursore!: Phaser.GameObjects.BitmapText;
  private yComandi = 0;
  private yStato = 0;
  private yEroi = 0;
  private yMsg = 0;
  private yNemici = 0;
  /** Il giocatore ha toccato lo schermo: le animazioni vanno più veloci. */
  private fretta = false;
  /** Risolve l'attesa di un tocco (per i messaggi finali). */
  private attesaTocco: (() => void) | null = null;
  /** Bersaglio scelto toccando uno sprite. */
  private sceltaBersaglio: ((uid: string) => void) | null = null;
  private bersagliValidi: string[] = [];

  constructor() {
    super('Battaglia');
  }

  init(dati: DatiAvvioBattaglia): void {
    this.dati = dati;
    this.figure = new Map();
    this.righeStato = [];
    this.righeMsg = [];
    this.lista = null;
    this.fretta = false;
    this.attesaTocco = null;
    this.sceltaBersaglio = null;
  }

  create(): void {
    const d = stato.d;
    const eroi = d.gruppo.map((id) => eroeInBattaglia(id, d.eroi[id]));
    const livelloMedio = d.gruppo.reduce((s, id) => s + d.eroi[id].livello, 0) / d.gruppo.length;
    this.motore = new Motore(DATI_BATTAGLIA, eroi, this.dati.nemici, {
      difficolta: d.difficolta,
      fuga: !this.dati.boss,
      inventario: d.inventario,
      aiutanti: stato.aiutantiEquipaggiati(),
      caricaAiuto: d.aiuto.carica,
      caricaNecessaria: CARICA_AIUTO,
      livelloMedio,
    });

    this.calcolaLayout();
    this.disegnaSfondo();
    this.creaNemici();
    this.creaEroi();
    this.creaPannelloStato();
    this.creaMessaggi();
    this.ordine = this.add.container(0, 0).setDepth(50);
    this.cursore = testo(this, 0, 0, '>', 'font-oro').setDepth(60).setVisible(false).setOrigin(0.5, 1).setAngle(90);
    this.tweens.add({ targets: this.cursore, alpha: 0.3, yoyo: true, repeat: -1, duration: 250 });

    // Tocco: velocizza le animazioni o va avanti nei messaggi finali.
    this.input.on('pointerdown', () => {
      this.fretta = true;
      const a = this.attesaTocco;
      this.attesaTocco = null;
      a?.();
    });
    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.lista?.su());
    kb.on('keydown-DOWN', () => this.lista?.giu());
    kb.on('keydown-LEFT', () => this.lista?.sinistra());
    kb.on('keydown-RIGHT', () => this.lista?.destra());
    // Invio e Spazio: confermano nel menu, altrimenti vanno avanti come un tocco.
    const conferma = () => {
      if (this.lista) this.lista.conferma();
      else {
        this.fretta = true;
        const a = this.attesaTocco;
        this.attesaTocco = null;
        a?.();
      }
    };
    kb.on('keydown-ENTER', conferma);
    kb.on('keydown-SPACE', conferma);

    audio.musica(this.dati.boss ? 'boss' : 'battaglia');
    this.cameras.main.flash(250, 255, 255, 255);
    void this.inizia();
  }

  private async inizia(): Promise<void> {
    const nomi = this.motore.nemici.map((n) => n.nome);
    await this.messaggio(this.dati.boss ? `Arriva ${nomi[0]}!` : `Attenzione: ${elenco(nomi)}!`, 900);
    const esito = await this.motore.combatti(this);
    if (esito === 'vittoria') await this.vittoria();
    else if (esito === 'fuga') this.fine('fuga');
    else await this.sconfitta();
  }

  // =====================================================================
  // Disposizione sullo schermo
  // =====================================================================

  private calcolaLayout(): void {
    const H = this.scale.height;
    this.yComandi = H - (3 * ALTEZZA_RIGA + 6) - 2;
    this.yStato = this.yComandi - (4 * RIGA_STATO + 6) - 1;
    this.yEroi = this.yStato - 2;
    this.yMsg = this.yEroi - 30 - (RIGHE_MSG * 11 + 8);
    this.yNemici = this.yMsg - 9;
  }

  private disegnaSfondo(): void {
    const W = this.scale.width;
    const g = this.add.graphics().setDepth(-10);
    const scuro = Phaser.Display.Color.HexStringToColor(hexDi('k')!).color;
    const muro = Phaser.Display.Color.HexStringToColor(hexDi('K')!).color;
    const chiaro = Phaser.Display.Color.HexStringToColor(hexDi('g')!).color;
    g.fillStyle(scuro, 1).fillRect(0, 0, W, this.scale.height);
    const col = (c: string) => Phaser.Display.Color.HexStringToColor(hexDi(c)!).color;
    if (this.dati.sfondo === 'piazza') {
      g.fillStyle(col('B'), 1).fillRect(0, 20, W, this.yMsg - 20);
    } else if (this.dati.sfondo === 'mare') {
      // Cielo, mare con le onde, faraglioni all'orizzonte e scoglio sotto i nemici
      const orizzonte = 20 + Math.floor((this.yMsg - 20) * 0.35);
      g.fillStyle(col('C'), 1).fillRect(0, 20, W, orizzonte - 20);
      g.fillStyle(col('c'), 1).fillRect(0, orizzonte, W, this.yMsg - orizzonte);
      g.fillStyle(col('K'), 1);
      g.fillTriangle(W - 58, orizzonte, W - 48, orizzonte - 22, W - 38, orizzonte);
      g.fillTriangle(W - 34, orizzonte, W - 27, orizzonte - 14, W - 20, orizzonte);
      g.fillTriangle(18, orizzonte, 24, orizzonte - 9, 30, orizzonte);
      g.fillStyle(col('C'), 1);
      for (let y = orizzonte + 6, r = 0; y < this.yMsg; y += 8, r++) {
        for (let x = (r % 2) * 14; x < W; x += 28) g.fillRect(x, y, 6, 1);
      }
      g.fillStyle(col('g'), 1).fillEllipse(W / 2, this.yNemici - 2, W - 10, 22);
      g.fillStyle(col('K'), 1).fillEllipse(W / 2, this.yNemici + 2, W - 30, 10);
    } else if (this.dati.sfondo === 'rovine') {
      // Rovine romane: cielo, prato, colonne spezzate, un pino a ombrello, terra battuta sotto i nemici
      const orizzonte = 20 + Math.floor((this.yMsg - 20) * 0.45);
      g.fillStyle(col('C'), 1).fillRect(0, 20, W, orizzonte - 20);
      g.fillStyle(col('v'), 1).fillRect(0, orizzonte, W, this.yMsg - orizzonte);
      g.fillStyle(col('V'), 1);
      for (let y = orizzonte + 4, r = 0; y < this.yMsg; y += 7, r++) for (let x = (r % 2) * 9; x < W; x += 18) g.fillRect(x, y, 2, 1);
      // muro di mattoni in lontananza
      g.fillStyle(col('t'), 1).fillRect(0, orizzonte - 8, 46, 8);
      g.fillStyle(col('T'), 1).fillRect(0, orizzonte - 5, 46, 1);
      // colonne (una spezzata)
      for (const [x, h] of [[W - 40, 30], [W - 24, 18], [52, 24]] as [number, number][]) {
        g.fillStyle(col('w'), 1).fillRect(x, orizzonte - h, 7, h);
        g.fillStyle(col('W'), 1).fillRect(x + 5, orizzonte - h, 2, h);
        g.fillStyle(col('l'), 1).fillRect(x - 1, orizzonte - h - 2, 9, 2);
      }
      // pino a ombrello
      g.fillStyle(col('h'), 1).fillRect(20, orizzonte - 22, 2, 22);
      g.fillStyle(col('V'), 1).fillEllipse(21, orizzonte - 24, 34, 9);
      g.fillStyle(col('v'), 1).fillEllipse(20, orizzonte - 25, 28, 6);
      g.fillStyle(col('y'), 1).fillEllipse(W / 2, this.yNemici - 2, W - 10, 22);
      g.fillStyle(col('Y'), 1).fillEllipse(W / 2, this.yNemici + 2, W - 30, 10);
    } else {
      // Muro di pietra lavica dei sotterranei
      g.fillStyle(muro, 1).fillRect(0, 20, W, this.yMsg - 20);
      g.fillStyle(scuro, 1);
      for (let y = 20, r = 0; y < this.yMsg; y += 9, r++) {
        g.fillRect(0, y, W, 1);
        for (let x = (r % 2) * 12; x < W; x += 24) g.fillRect(x, y, 1, 9);
      }
      // Pavimento più chiaro sotto i nemici
      g.fillStyle(chiaro, 1).fillEllipse(W / 2, this.yNemici - 2, W - 10, 22);
      g.fillStyle(muro, 1).fillEllipse(W / 2, this.yNemici - 1, W - 30, 12);
      // Torce
      for (const x of [10, W - 11]) {
        g.fillStyle(Phaser.Display.Color.HexStringToColor(hexDi('S')!).color, 1).fillRect(x, 34, 2, 7);
        const f = this.add.rectangle(x + 1, 32, 3, 4, 0xf08a2c).setDepth(-9);
        this.tweens.add({ targets: f, scaleY: 1.4, alpha: 0.7, yoyo: true, repeat: -1, duration: 180 + x });
      }
    }
    // Zona del gruppo
    g.fillStyle(muro, 1).fillRect(0, this.yMsg + RIGHE_MSG * 11 + 8, W, this.yStato - this.yMsg);
  }

  private creaNemici(): void {
    const W = this.scale.width;
    const n = this.motore.nemici.length;
    this.motore.nemici.forEach((c, i) => {
      const tex = this.textures.get(c.sprite).getSourceImage();
      const scala = tex.width >= 32 ? 2 : 2;
      const x = Math.round((W / n) * (i + 0.5));
      const y = this.yNemici;
      const img = this.add.image(x, y, c.sprite).setOrigin(0.5, 1).setScale(scala).setDepth(10);
      img.setInteractive();
      img.on('pointerup', () => this.toccaBersaglio(c.uid));
      // Leggero movimento "vivo"
      this.tweens.add({ targets: img, y: y - 2, yoyo: true, repeat: -1, duration: 500 + i * 70, ease: 'Sine.easeInOut' });
      const barra = this.add.graphics().setDepth(11);
      this.figure.set(c.uid, { img, x, y, barra });
      this.aggiornaBarraNemico(c);
    });
  }

  private creaEroi(): void {
    const W = this.scale.width;
    const n = this.motore.eroi.length;
    const passo = Math.min(45, (W - 20) / n);
    const x0 = Math.round(W / 2 - (passo * (n - 1)) / 2);
    this.motore.eroi.forEach((c, i) => {
      const x = Math.round(x0 + i * passo);
      const y = this.yEroi;
      const img = this.add.image(x, y, chiavePg(c.id), fotogramma('su', 0)).setOrigin(0.5, 1).setDepth(20);
      img.setInteractive();
      img.on('pointerup', () => this.toccaBersaglio(c.uid));
      if (c.pv <= 0) img.setAlpha(0.35);
      this.figure.set(c.uid, { img, x, y });
    });
  }

  private creaPannelloStato(): void {
    const W = this.scale.width;
    this.add.existing(disegnaFinestra(this.add.graphics(), 2, this.yStato, W - 4, 4 * RIGA_STATO + 6)).setDepth(30);
    this.motore.eroi.forEach((_, i) => {
      const y = this.yStato + 3 + i * RIGA_STATO;
      this.righeStato.push({
        nome: testo(this, 7, y + 1, '', 'font-chiaro').setDepth(31),
        pv: testo(this, 50, y + 1, '', 'font-chiaro').setDepth(31),
        pe: testo(this, 98, y + 1, '', 'font-chiaro').setDepth(31),
        stati: testo(this, 140, y + 1, '', 'font-rosso').setDepth(31),
        barre: this.add.graphics().setDepth(31),
      });
    });
    this.aggiornaPannello();
  }

  private creaMessaggi(): void {
    const W = this.scale.width;
    this.add.existing(disegnaFinestra(this.add.graphics(), 2, this.yMsg, W - 4, RIGHE_MSG * 11 + 8)).setDepth(40);
    for (let i = 0; i < RIGHE_MSG; i++) this.righeMsg.push(testo(this, 8, this.yMsg + 4 + i * 11, '', 'font-chiaro').setDepth(41));
  }

  // =====================================================================
  // Aggiornamenti grafici
  // =====================================================================

  private scriviMessaggio(t: string): void {
    const larghezza = this.scale.width - 16;
    const righe = avvolgiTesto(t, larghezza);
    if (righe.length > RIGHE_MSG) {
      // Il testo non ci sta: l'ultima riga finisce con "..." (così si capisce che continua)
      let ultima = righe[RIGHE_MSG - 1];
      while (ultima.includes(' ') && larghezzaTesto(`${ultima}...`) > larghezza) ultima = ultima.slice(0, ultima.lastIndexOf(' '));
      righe[RIGHE_MSG - 1] = `${ultima}...`;
    }
    this.righeMsg.forEach((r, i) => r.setText(righe[i] ?? ''));
  }

  /** Mostra un messaggio. Con l'opzione "A tocco" (predefinita) resta finché non si tocca lo schermo;
   *  con "Automatici" aspetta un po' (meno se il giocatore tocca). */
  private async messaggio(t: string, ms = 700): Promise<void> {
    if (stato.opzioni.messaggiBattaglia !== 'automatici') {
      this.scriviMessaggio(`${t} ~`);
      await this.aspettaTocco();
      return;
    }
    this.scriviMessaggio(t);
    await this.attesa(ms);
  }

  private attesa(ms: number): Promise<void> {
    const vel = stato.opzioni.velocitaTesto === 'veloce' ? 0.6 : stato.opzioni.velocitaTesto === 'lenta' ? 1.4 : 1;
    const durata = ms * vel * (this.fretta ? 0.4 : 1);
    return new Promise((r) => this.time.delayedCall(durata, r));
  }

  private aggiornaPannello(): void {
    const attivo = this.motore.attivo;
    this.motore.eroi.forEach((c, i) => {
      const r = this.righeStato[i];
      const y = this.yStato + 3 + i * RIGA_STATO;
      const ko = c.pv <= 0;
      r.nome.setFont(ko ? 'font-grigio' : attivo === c ? 'font-oro' : 'font-chiaro').setText(c.nome);
      r.pv.setFont(ko ? 'font-grigio' : c.pv < c.max.pv * 0.25 ? 'font-rosso' : 'font-chiaro').setText(`${c.pv}/${c.max.pv}`);
      r.pe.setText(`PE ${c.pe}`);
      const s = (Object.keys(c.stati) as IdStato[])[0];
      if (s) r.stati.setFont(SIGLE_STATI[s].font).setText(SIGLE_STATI[s].sigla);
      else r.stati.setText('');
      r.barre.clear();
      r.barre.fillStyle(0x1b1622, 1).fillRect(50, y + 9, 40, 2).fillRect(98, y + 9, 30, 2);
      const fPv = c.pv / c.max.pv;
      r.barre.fillStyle(fPv > 0.5 ? 0x4fa84a : fPv > 0.25 ? 0xe3b765 : 0xd63c3c, 1).fillRect(50, y + 9, Math.ceil(40 * fPv), 2);
      r.barre.fillStyle(0x5fb4e6, 1).fillRect(98, y + 9, Math.ceil((30 * c.pe) / Math.max(1, c.max.pe)), 2);
    });
  }

  private aggiornaBarraNemico(c: Combattente): void {
    const f = this.figure.get(c.uid);
    if (!f?.barra) return;
    f.barra.clear();
    if (c.pv <= 0) return;
    const w = 24;
    f.barra.fillStyle(0x1b1622, 1).fillRect(f.x - w / 2 - 1, f.y + 2, w + 2, 4);
    f.barra.fillStyle(0xd63c3c, 1).fillRect(f.x - w / 2, f.y + 3, Math.ceil((w * c.pv) / c.max.pv), 2);
  }

  /** Striscia in alto con l'ordine dei turni. */
  private disegnaOrdine(): void {
    this.ordine.removeAll(true);
    const W = this.scale.width;
    this.ordine.add(disegnaFinestra(this.add.graphics(), 0, 0, W, 21));
    const lista = this.motore.ordine.filter((c) => c.pv > 0);
    const attivo = this.motore.attivo;
    const passato = attivo ? lista.indexOf(attivo) : -1;
    lista.slice(0, 9).forEach((c, i) => {
      const x = 4 + i * 19;
      if (c === attivo) this.ordine.add(this.add.rectangle(x - 1, 2, 18, 17, 0xffd84a).setOrigin(0));
      let img: Phaser.GameObjects.Image;
      if (c.lato === 'eroi') {
        const chiave = ritratto(this, c.id);
        img = this.add.image(x, 3, chiave ?? chiavePg(c.id), chiave ? undefined : 0).setOrigin(0).setScale(0.5);
      } else {
        const src = this.textures.get(c.sprite).getSourceImage();
        img = this.add.image(x, 3, c.sprite).setOrigin(0);
        // Sprite grandi (Guardiani): metà grandezza, solo la parte alta (es. Polifemo è alto 40)
        if (src.width >= 32) img.setScale(0.5).setCrop(0, 0, src.width, 32);
        else img.setCrop(0, 0, 16, 16);
      }
      if (i < passato) img.setAlpha(0.4);
      this.ordine.add(img);
    });
  }

  // =====================================================================
  // Regia: scelte del giocatore
  // =====================================================================

  nuovoTurno(): void {
    this.disegnaOrdine();
  }

  tocca(c: Combattente): void {
    this.disegnaOrdine();
    this.aggiornaPannello();
    // L'eroe di turno fa un passo avanti
    for (const e of this.motore.eroi) {
      const f = this.figure.get(e.uid)!;
      f.img.y = e === c ? f.y - 4 : f.y;
    }
  }

  async scegli(c: Combattente): Promise<Azione> {
    this.fretta = false;
    for (;;) {
      this.scriviMessaggio(`Tocca a ${c.nome}! Cosa fa?`);
      const pronto = this.motore.aiutoPronto;
      const eq = this.motore.opzioni.aiutanti;
      const voci: VoceMenu<string>[] = [
        { testo: 'Attacca', valore: 'attacco' },
        { testo: 'Abilità', valore: 'abilita' },
        { testo: 'Oggetti', valore: 'oggetti', disabilitata: this.oggettiUsabili().length === 0 },
        { testo: 'Difendi', valore: 'difesa' },
        {
          testo: eq.length ? `Aiuto ${Math.min(this.motore.caricaAiuto, CARICA_AIUTO)}/${CARICA_AIUTO}` : 'Aiuto',
          valore: 'aiuto',
          disabilitata: !pronto,
        },
        { testo: 'Fuga', valore: 'fuga', disabilitata: !!this.dati.boss },
      ];
      const scelta = await this.menu(voci, { colonne: 2, ancoraggio: 'comandi', descrizioni: false });
      if (scelta === null) continue;
      if (scelta === 'attacco') {
        const t = await this.scegliBersaglio(c, 'nemico');
        if (t) return { tipo: 'attacco', bersaglio: t };
      } else if (scelta === 'abilita') {
        const a = await this.scegliAbilita(c);
        if (a) return a;
      } else if (scelta === 'oggetti') {
        const a = await this.scegliOggetto(c);
        if (a) return a;
      } else if (scelta === 'difesa') return { tipo: 'difesa' };
      else if (scelta === 'fuga') return { tipo: 'fuga' };
      else if (scelta === 'aiuto') {
        const a = await this.scegliAiutante(c);
        if (a) return a;
      }
    }
  }

  private async scegliAbilita(c: Combattente): Promise<Azione | null> {
    const voci: VoceMenu<string | null>[] = c.abilita.map((id) => {
      const a = DATI_BATTAGLIA.abilita[id];
      return {
        testo: a.nome,
        destra: `${a.pe} PE`,
        valore: id,
        disabilitata: !this.motore.puoUsare(c, id),
        descrizione: c.pe < a.pe ? `PE insufficienti! ${a.descrizione}` : `${a.descrizione} Tocca ancora per usarla.`,
      };
    });
    voci.push({ testo: '< Indietro', valore: null, descrizione: 'Torna ai comandi.' });
    const id = await this.menu(voci, { colonne: 1, ancoraggio: 'basso', descrizioni: true });
    if (!id) return null;
    const a = DATI_BATTAGLIA.abilita[id];
    if (a.bersaglio === 'nemico' || a.bersaglio === 'alleato' || a.bersaglio === 'alleato_ko') {
      const t = await this.scegliBersaglio(c, a.bersaglio);
      return t ? { tipo: 'abilita', id, bersaglio: t } : null;
    }
    return { tipo: 'abilita', id };
  }

  private oggettiUsabili(): string[] {
    return Object.entries(stato.d.inventario)
      .filter(([id, n]) => n > 0 && (OGGETTI[id]?.tipo === 'cura' || OGGETTI[id]?.tipo === 'energia'))
      .map(([id]) => id);
  }

  private async scegliOggetto(c: Combattente): Promise<Azione | null> {
    const voci: VoceMenu<string | null>[] = this.oggettiUsabili().map((id) => ({
      testo: OGGETTI[id].nome,
      destra: `x${stato.d.inventario[id]}`,
      valore: id,
      descrizione: descrizioneInBattaglia(id),
    }));
    voci.push({ testo: '< Indietro', valore: null, descrizione: 'Torna ai comandi.' });
    const id = await this.menu(voci, { colonne: 1, ancoraggio: 'basso', descrizioni: true });
    if (!id) return null;
    const t = await this.scegliBersaglio(c, 'alleato');
    return t ? { tipo: 'oggetto', id, bersaglio: t } : null;
  }

  private async scegliAiutante(c: Combattente): Promise<Azione | null> {
    const eq = this.motore.opzioni.aiutanti;
    let id: string | null = eq[0]?.id ?? null;
    if (eq.length > 1) {
      const voci: VoceMenu<string | null>[] = eq.map((a) => ({
        testo: AIUTANTI_BATTAGLIA[a.id].nome,
        destra: `Liv. ${a.livello}`,
        valore: a.id,
        descrizione: `${AIUTANTI_BATTAGLIA[a.id].mossa}: ${AIUTANTI_BATTAGLIA[a.id].descrizione}`,
      }));
      voci.push({ testo: '< Indietro', valore: null });
      id = await this.menu(voci, { colonne: 1, ancoraggio: 'basso', descrizioni: true });
    }
    if (!id) return null;
    const def = AIUTANTI_BATTAGLIA[id];
    if (def.bersaglio === 'nemico') {
      const t = await this.scegliBersaglio(c, 'nemico');
      return t ? { tipo: 'aiutante', id, bersaglio: t } : null;
    }
    return { tipo: 'aiutante', id };
  }

  /** Scelta del bersaglio: dalla lista oppure toccando direttamente lo sprite. */
  private async scegliBersaglio(c: Combattente, tipo: 'nemico' | 'alleato' | 'alleato_ko'): Promise<string | null> {
    const candidati =
      tipo === 'nemico'
        ? this.motore.vivi('nemici')
        : tipo === 'alleato'
          ? this.motore.vivi('eroi')
          : this.motore.eroi.filter((e) => e.pv <= 0);
    if (candidati.length === 0) return null;
    const voci: VoceMenu<string | null>[] = candidati.map((t) => ({
      testo: t.nome,
      destra: t.lato === 'eroi' ? `${t.pv}/${t.max.pv}` : undefined,
      valore: t.uid,
    }));
    voci.push({ testo: '< Indietro', valore: null });
    this.scriviMessaggio(tipo === 'nemico' ? 'Chi colpire? Tocca un nemico.' : 'Su chi? Tocca un compagno.');
    this.bersagliValidi = candidati.map((t) => t.uid);
    const ris = await this.menu(voci, {
      colonne: 1,
      ancoraggio: 'basso',
      descrizioni: false,
      evidenzia: (v) => this.puntaCursore(v),
      sprite: true,
    });
    this.bersagliValidi = [];
    this.cursore.setVisible(false);
    void c;
    return ris;
  }

  private puntaCursore(uid: string | null): void {
    const f = uid ? this.figure.get(uid) : undefined;
    if (!f) {
      this.cursore.setVisible(false);
      return;
    }
    const top = f.y - f.img.displayHeight - 1;
    this.cursore.setPosition(f.x + 3, Math.max(24, top)).setVisible(true);
  }

  private toccaBersaglio(uid: string): void {
    if (this.sceltaBersaglio && this.bersagliValidi.includes(uid)) {
      const f = this.sceltaBersaglio;
      this.sceltaBersaglio = null;
      f(uid);
    }
  }

  /**
   * Mostra un menu e aspetta la scelta.
   * ancoraggio: 'comandi' = nella zona dei comandi; 'basso' = lista più lunga che sale dal fondo.
   */
  private menu<T>(
    voci: VoceMenu<T>[],
    o: { colonne: number; ancoraggio: 'comandi' | 'basso'; descrizioni: boolean; evidenzia?: (v: T) => void; sprite?: boolean },
  ): Promise<T | null> {
    const W = this.scale.width;
    this.lista?.destroy();
    const lista = new Lista(this, 2, 0, W - 4, voci, true, o.colonne).setDepth(70);
    const y = o.ancoraggio === 'comandi' ? this.yComandi : this.scale.height - 2 - lista.altezza;
    lista.setY(y);
    this.lista = lista;
    return new Promise((risolvi) => {
      const chiudi = (v: T | null) => {
        this.sceltaBersaglio = null;
        this.time.delayedCall(0, () => {
          lista.destroy();
          if (this.lista === lista) this.lista = null;
          risolvi(v);
        });
      };
      // Con le descrizioni il primo tocco mostra cosa fa la voce, il secondo la sceglie.
      lista.toccoDoppio = o.descrizioni;
      lista.onEvidenzia = (i) => {
        if (o.descrizioni && voci[i]?.descrizione) this.scriviMessaggio(voci[i].descrizione!);
        o.evidenzia?.(voci[i]?.valore);
      };
      lista.onScelta = (i) => {
        audio.effetto(voci[i].valore === null ? 'annulla' : 'conferma');
        chiudi(voci[i].valore);
      };
      if (o.sprite) {
        this.sceltaBersaglio = (uid) => {
          audio.effetto('conferma');
          chiudi(uid as T);
        };
      }
      lista.seleziona(0);
      this.input.keyboard?.once('keydown-ESC', () => chiudi(null));
    });
  }

  // =====================================================================
  // Regia: mostrare gli eventi
  // =====================================================================

  async mostra(eventi: Evento[]): Promise<void> {
    for (const e of eventi) await this.mostraEvento(e);
    this.aggiornaPannello();
    for (const n of this.motore.nemici) this.aggiornaBarraNemico(n);
    await this.attesa(150);
  }

  private async mostraEvento(e: Evento): Promise<void> {
    switch (e.tipo) {
      case 'messaggio':
        await this.messaggio(e.testo, 650);
        break;
      case 'azione': {
        const f = this.figure.get(e.attore);
        const c = this.motore.trova(e.attore);
        if (!f || !c) break;
        const dy = c.lato === 'eroi' ? -8 : 8;
        if (e.magia) {
          audio.effetto(e.elemento === 'fuoco' ? 'fuoco' : 'magia');
          this.lampo(f.x, f.y - f.img.displayHeight / 2, e.elemento);
        }
        await this.tween({ targets: f.img, y: f.img.y + dy, duration: 90, yoyo: true });
        break;
      }
      case 'danno': {
        const f = this.figure.get(e.bersaglio);
        const c = this.motore.trova(e.bersaglio);
        if (!f || !c) break;
        audio.effetto(e.critico ? 'critico' : 'colpo');
        if (c.lato === 'eroi') this.cameras.main.shake(120, 0.006);
        f.img.setTintFill(0xffffff);
        this.time.delayedCall(80, () => f.img.clearTint());
        void this.tween({ targets: f.img, x: f.x + 3, duration: 40, yoyo: true, repeat: 1 });
        this.numero(f, `${e.valore}${e.critico ? '!' : ''}`, e.critico ? 'font-oro' : 'font-chiaro');
        if (e.efficacia) this.numero(f, e.efficacia === 'debole' ? 'Efficace!' : 'Poco efficace', e.efficacia === 'debole' ? 'font-oro' : 'font-grigio', 10);
        if (c.lato === 'eroi') this.aggiornaPannello();
        else this.aggiornaBarraNemico(c);
        await this.attesa(380);
        break;
      }
      case 'mancato': {
        const f = this.figure.get(e.bersaglio);
        audio.effetto('mancato');
        if (f) this.numero(f, 'Mancato!', 'font-grigio');
        await this.attesa(350);
        break;
      }
      case 'cura': {
        const f = this.figure.get(e.bersaglio);
        audio.effetto('cura');
        if (f) this.numero(f, `+${e.valore}${e.pe ? ' PE' : ''}`, e.pe ? 'font-azzurro' : 'font-verde');
        this.aggiornaPannello();
        await this.attesa(400);
        break;
      }
      case 'stato':
        this.aggiornaPannello();
        break;
      case 'ko': {
        const f = this.figure.get(e.bersaglio);
        const c = this.motore.trova(e.bersaglio);
        if (!f || !c) break;
        audio.effetto('ko');
        if (c.lato === 'nemici') {
          this.tweens.killTweensOf(f.img);
          f.barra?.clear();
          this.brillantini(f.x, f.y - f.img.displayHeight / 2);
          await this.tween({ targets: f.img, alpha: 0, y: f.y - 10, duration: 450 });
          f.img.setVisible(false);
        } else {
          f.img.setAlpha(0.35);
          this.aggiornaPannello();
        }
        break;
      }
      case 'rianima': {
        const f = this.figure.get(e.bersaglio);
        if (f) {
          f.img.setAlpha(1);
          this.brillantini(f.x, f.y - 14);
        }
        this.aggiornaPannello();
        break;
      }
      case 'aiutante':
        await this.entrataAiutante(e.id);
        break;
    }
  }

  private tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((r) => this.tweens.add({ ...cfg, onComplete: () => r() }));
  }

  /** Numero (o parola) che sale sopra un personaggio. */
  private numero(f: Figura, t: string, font: NomeFont, dy = 0): void {
    const y = Math.max(24, f.y - f.img.displayHeight - 4 + dy);
    const ombra = testo(this, 0, 0, t, 'font-scuro').setDepth(80);
    const txt = testo(this, 0, 0, t, font).setDepth(81);
    const x = Math.round(Phaser.Math.Clamp(f.x - txt.width / 2, 2, this.scale.width - txt.width - 2));
    txt.setPosition(x, y);
    ombra.setPosition(x + 1, y + 1);
    this.tweens.add({ targets: [txt, ombra], y: '-=10', alpha: 0, delay: 450, duration: 450, onComplete: () => (txt.destroy(), ombra.destroy()) });
  }

  private lampo(x: number, y: number, elemento?: string): void {
    const colore = elemento === 'fuoco' ? 0xf08a2c : elemento === 'pietra' ? 0xb07d3a : elemento === 'vento' ? 0xb5e6f7 : 0xffd84a;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = this.add.rectangle(x, y, 2, 2, colore).setDepth(75);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 14, alpha: 0, duration: 300, onComplete: () => p.destroy() });
    }
  }

  private brillantini(x: number, y: number): void {
    const colori = [0xffd84a, 0xf2a5c4, 0xb5e6f7, 0xfbf7ef];
    for (let i = 0; i < 12; i++) {
      const p = this.add.rectangle(x + Phaser.Math.Between(-10, 10), y + Phaser.Math.Between(-8, 8), 1, 1, colori[i % 4]).setDepth(75);
      this.tweens.add({ targets: p, y: p.y - Phaser.Math.Between(6, 16), alpha: 0, duration: 600, onComplete: () => p.destroy() });
    }
  }

  /** L'aiutante entra di corsa, fa la sua mossa ed esce. */
  private async entrataAiutante(id: string): Promise<void> {
    const def = AIUTANTI_BATTAGLIA[id];
    const W = this.scale.width;
    const y = this.yNemici + 2;
    let img: Phaser.GameObjects.Image;
    let corsa: Phaser.Time.TimerEvent;
    if (def.personaggio) {
      // Una persona (zio, zia): corre di lato con i fotogrammi del suo sprite
      img = this.add.image(-20, y, chiavePg(def.sprite), fotogramma('lato', 0)).setOrigin(0.5, 1).setScale(2).setDepth(65);
      let k = 0;
      corsa = this.time.addEvent({ delay: 110, loop: true, callback: () => img.setFrame(fotogramma('lato', ++k % 3)) });
    } else {
      img = this.add.image(-20, y, def.sprite).setOrigin(0.5, 1).setScale(2).setDepth(65);
      corsa = this.time.addEvent({
        delay: 90,
        loop: true,
        callback: () => img.setTexture(img.texture.key === def.sprite ? `${def.sprite}_2` : def.sprite),
      });
    }
    await this.tween({ targets: img, x: W / 2, duration: 450 });
    audio.effetto(def.personaggio ? (def.bersaglio === 'tutti_alleati' ? 'cura' : 'colpo') : 'abbaio');
    const fumetto = testo(this, W / 2 + 6, y - 44, def.verso ?? 'BAU!', 'font-oro').setDepth(66);
    await this.tween({ targets: img, y: y - 8, duration: 120, yoyo: true, repeat: 1 });
    fumetto.destroy();
    void this.tween({ targets: img, x: W + 30, duration: 450 }).then(() => {
      corsa.remove();
      img.destroy();
    });
    await this.attesa(150);
  }

  // =====================================================================
  // Fine della battaglia
  // =====================================================================

  /** Aspetta un tocco (o un tasto) per andare avanti. */
  private aspettaTocco(): Promise<void> {
    return new Promise((r) => {
      this.time.delayedCall(250, () => (this.attesaTocco = r));
    });
  }

  private async messaggioFinale(t: string): Promise<void> {
    this.scriviMessaggio(`${t} ~`);
    await this.aspettaTocco();
  }

  /** Salva PV/PE, indicatore Aiuto e chiamate degli aiutanti nello stato della partita. */
  private salvaRisultati(rialza: boolean): string[] {
    const d = stato.d;
    const msg: string[] = [];
    for (const c of this.motore.eroi) {
      const e = d.eroi[c.id];
      e.pv = rialza ? Math.max(1, c.pv) : c.pv;
      e.pe = c.pe;
    }
    d.aiuto.carica = this.motore.caricaAiuto;
    for (const [id, n] of Object.entries(this.motore.chiamate)) {
      const prima = livelloAiutante(d.aiuto.usi[id] ?? 0);
      d.aiuto.usi[id] = (d.aiuto.usi[id] ?? 0) + n;
      const dopo = livelloAiutante(d.aiuto.usi[id]);
      if (dopo > prima) msg.push(`${AIUTANTI_BATTAGLIA[id].nome} sale al livello ${dopo}!`);
    }
    return msg;
  }

  private async vittoria(): Promise<void> {
    audio.musica('vittoria');
    this.fretta = false;
    const msg = this.salvaRisultati(true);
    const esp = this.motore.esperienza;
    await this.messaggioFinale(`Vittoria! Ogni eroe guadagna ${esp} punti esperienza.`);
    for (const c of this.motore.eroi) {
      for (const m of daiEsperienza(c.id, stato.d.eroi[c.id], esp)) {
        audio.effetto('livello');
        await this.messaggioFinale(m);
      }
    }
    // Tarì lasciati dai nemici (un po' a caso)
    const tari = this.motore.nemici.reduce((t, n) => t + Math.round((NEMICI[n.id].tari ?? 0) * (0.8 + Math.random() * 0.4)), 0);
    if (tari > 0) {
      stato.dai('tari', tari);
      audio.effetto('forziere');
      await this.messaggioFinale(`Trovati ${tari} tarì! (In tasca: ${stato.d.tari})`);
    }
    // Oggetti lasciati dai nemici e rubati
    const trovati = [...this.motore.bottino];
    for (const n of this.motore.nemici) for (const o of NEMICI[n.id].oggetti ?? []) if (Math.random() < o.probabilita) trovati.push(o.id);
    for (const id of trovati) {
      stato.dai(id, 1);
      audio.effetto('forziere');
      await this.messaggioFinale(`Trovato: ${nomeOggetto(id)}!`);
    }
    for (const m of msg) await this.messaggioFinale(m);
    this.fine('vittoria');
  }

  private async sconfitta(): Promise<void> {
    audio.fermaMusica();
    audio.effetto('sconfitta');
    this.cameras.main.fadeOut(600, 27, 22, 34);
    await this.attesa(700);
    this.cameras.main.fadeIn(300, 27, 22, 34);
    const W = this.scale.width;
    const velo = this.add.rectangle(0, 0, W, this.scale.height, 0x1b1622, 0.85).setOrigin(0).setDepth(90);
    const t1 = testo(this, 0, 60, 'Il gruppo è esausto...', 'font-chiaro').setDepth(91);
    t1.setX(Math.round((W - t1.width) / 2));
    const t2 = testo(this, 0, 74, 'Ma i veri eroi ci riprovano!', 'font-oro').setDepth(91);
    t2.setX(Math.round((W - t2.width) / 2));
    const voci: VoceMenu<string>[] = [
      { testo: 'Riprova la battaglia', valore: 'riprova' },
      { testo: 'Torna al titolo', valore: 'titolo' },
    ];
    let scelta: string | null = null;
    while (!scelta) scelta = await this.menu(voci, { colonne: 1, ancoraggio: 'comandi', descrizioni: false });
    velo.destroy();
    // Si torna alla situazione di prima della battaglia (oggetti, PV, PE...), anche nel salvataggio automatico.
    stato.dati = JSON.parse(this.dati.istantanea) as DatiSalvataggio;
    stato.salvaAuto();
    if (scelta === 'riprova') this.scene.restart(this.dati);
    else {
      stato.primaDellaBattaglia = null;
      audio.fermaMusica();
      this.scene.stop();
      tornaAlTitolo(this.scene.get('Mappa'));
    }
  }

  private fine(esito: 'vittoria' | 'fuga'): void {
    if (esito === 'fuga') this.salvaRisultati(true);
    const mappa = this.scene.get('Mappa') as Mappa;
    this.cameras.main.fadeOut(250, 27, 22, 34);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop();
      mappa.fineBattaglia(esito);
    });
  }
}

function elenco(nomi: string[]): string {
  if (nomi.length <= 1) return nomi[0] ?? '';
  return `${nomi.slice(0, -1).join(', ')} e ${nomi[nomi.length - 1]}`;
}
