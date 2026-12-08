// Prototipo "azione" (fase 0): una stanza del Porto di Traiano da ripulire in tempo reale.
// Si sceglie un cugino all'inizio; col tasto Aiuto si chiama per qualche secondo un altro cugino,
// guidato dal computer. Tre ondate di nemici, poi il forziere e il cancello che si apre. L'interfaccia (HUD e comandi) è nella scena "Hud".
import Phaser from 'phaser';
import { testo, type NomeFont } from '../grafica/font';
import { audio, type Effetto } from '../sistemi/audio';
import { ALTEZZA_STANZA, cella, COLONNE, LARGHEZZA_STANZA, PIANTA, RIGHE, T, dipingiStanza } from './stanza';
import { creaSprite } from './sprite';

// ---------------------------------------------------------------- regole (tutte qui, per bilanciare facilmente)

export type IdEroe = 'aurora' | 'carla' | 'antonio' | 'isabella';
export const EROI: IdEroe[] = ['aurora', 'carla', 'antonio', 'isabella'];
export type Difficolta = 'facile' | 'normale' | 'difficile';

export const NOMI: Record<IdEroe, string> = { aurora: 'Aurora', carla: 'Carla', antonio: 'Antonio', isabella: 'Isabella' };

interface DefArma {
  tex: string;
  cadenza: number; // ms tra un colpo e l'altro
  velocita: number; // pixel al secondo
  danno: number;
  vita: number; // ms prima che il colpo sparisca
  rimbalzi?: number; // il pallone di Antonio rimbalza sui muri
  perfora?: boolean; // la scintilla di Isabella attraversa i nemici
  esplode?: number; // raggio dell'esplosione della palla di fuoco
  impugnata?: string; // arma disegnata in mano (si gira verso il bersaglio)
  mischia?: number; // attacco corpo a corpo: raggio del fendente (niente proiettile)
}
const ARMI: Record<IdEroe, DefArma> = {
  aurora: { tex: 'fuoco', cadenza: 430, velocita: 150, danno: 4, vita: 1100, esplode: 13, impugnata: 'bastone' },
  carla: { tex: '', cadenza: 270, velocita: 0, danno: 4, vita: 0, impugnata: 'pugnale', mischia: 22 },
  antonio: { tex: 'pallone', cadenza: 490, velocita: 155, danno: 4, vita: 1700, rimbalzi: 3 },
  isabella: { tex: 'scintilla', cadenza: 470, velocita: 170, danno: 5, vita: 470, perfora: true },
};
export const ABILITA: Record<IdEroe, { nome: string; costo: number; ricarica: number }> = {
  aurora: { nome: 'Pioggia di lapilli', costo: 40, ricarica: 5000 },
  carla: { nome: 'Scatto furtivo', costo: 20, ricarica: 2500 },
  antonio: { nome: 'Windmill', costo: 35, ricarica: 5000 },
  isabella: { nome: 'Corno curativo', costo: 50, ricarica: 8000 },
};
const VELOCITA_EROE: Record<IdEroe, number> = { aurora: 70, carla: 84, antonio: 72, isabella: 80 };
/** Vita in più o in meno rispetto a quella della difficoltà. */
const PV_EROE: Record<IdEroe, number> = { aurora: -1, carla: 0, antonio: 0, isabella: 1 };
/** Ogni quanto si può chiamare un cugino in aiuto, e per quanto resta. */
export const RICARICA_AIUTO = 20000;
export const DURATA_AIUTO = 10000;

/** Scheda di ogni cugino per la schermata di scelta (statistiche da 1 a 5). */
export const SCHEDE: Record<IdEroe, { ruolo: string; arma: string; abilita: string; vita: number; attacco: number; velocita: number; portata: number }> = {
  aurora: {
    ruolo: 'Maga del fuoco',
    arma: 'Palla di fuoco: esplode e brucia chi sta vicino.',
    abilita: 'Pioggia di lapilli: sassi di fuoco cadono sui nemici.',
    vita: 2,
    attacco: 4,
    velocita: 2,
    portata: 5,
  },
  carla: {
    ruolo: 'Lama silenziosa',
    arma: 'Pugnale: colpi rapidi da vicino, para i pilum.',
    abilita: 'Scatto furtivo: balza sul nemico, poi 4 colpi critici.',
    vita: 3,
    attacco: 5,
    velocita: 5,
    portata: 1,
  },
  antonio: {
    ruolo: 'Campione del pallone',
    arma: 'Pallone: rimbalza sui muri e sui nemici.',
    abilita: 'Windmill: gira su se stesso e respinge i colpi.',
    vita: 3,
    attacco: 3,
    velocita: 3,
    portata: 4,
  },
  isabella: {
    ruolo: 'In groppa a Cassatella',
    arma: 'Scintille: corte, ma attraversano i nemici.',
    abilita: 'Corno curativo: cura e stordisce chi è vicino.',
    vita: 4,
    attacco: 3,
    velocita: 4,
    portata: 2,
  },
};

type TipoNemico = 'pantegana' | 'anfora' | 'legionario' | 'centurione';
const DEF_NEMICI: Record<TipoNemico, { pv: number; vel: number; raggio: number; cadenza: number; monete: [number, number] }> = {
  pantegana: { pv: 10, vel: 58, raggio: 6, cadenza: 0, monete: [1, 2] },
  anfora: { pv: 18, vel: 24, raggio: 7, cadenza: 2600, monete: [1, 3] },
  legionario: { pv: 24, vel: 32, raggio: 7, cadenza: 2300, monete: [2, 3] },
  centurione: { pv: 140, vel: 30, raggio: 13, cadenza: 2000, monete: [8, 10] },
};

const DIFFICOLTA: Record<Difficolta, { pv: number; pvNemici: number; velNemici: number; cadenzaNemici: number; ondate: TipoNemico[][] }> = {
  facile: {
    pv: 10,
    pvNemici: 0.8,
    velNemici: 0.8,
    cadenzaNemici: 1.3,
    ondate: [
      ['pantegana', 'pantegana', 'anfora'],
      ['legionario', 'legionario', 'pantegana'],
      ['centurione', 'legionario'],
    ],
  },
  normale: {
    pv: 7,
    pvNemici: 1,
    velNemici: 1,
    cadenzaNemici: 1,
    ondate: [
      ['pantegana', 'pantegana', 'pantegana', 'anfora', 'anfora'],
      ['legionario', 'legionario', 'legionario', 'pantegana', 'pantegana'],
      ['centurione', 'legionario', 'legionario', 'anfora'],
    ],
  },
  difficile: {
    pv: 5,
    pvNemici: 1.5,
    velNemici: 1.2,
    cadenzaNemici: 0.75,
    ondate: [
      ['pantegana', 'pantegana', 'pantegana', 'pantegana', 'anfora', 'anfora'],
      ['legionario', 'legionario', 'legionario', 'legionario', 'pantegana', 'pantegana'],
      ['centurione', 'legionario', 'legionario', 'anfora', 'anfora'],
    ],
  },
};
/** Caselle dove possono comparire i nemici. */
const COMPARSA: [number, number][] = [
  [3, 4], [10, 4], [6, 7], [2, 8], [11, 11], [4, 12], [9, 13], [6, 15], [2, 17], [11, 18], [7, 9], [3, 22], [10, 22],
];

// ---------------------------------------------------------------- tipi interni

interface Eroe {
  id: IdEroe;
  spr: Phaser.Physics.Arcade.Sprite;
  lampo: Phaser.GameObjects.Sprite;
  ombra: Phaser.GameObjects.Image;
  arma: Phaser.GameObjects.Image | null;
  pv: number;
  pvMax: number;
  scudo: number;
  scudoMax: number;
  ultimoDanno: number;
  ultimoScudo: number;
  invulnFino: number;
  lampoFino: number;
  prossimoColpo: number;
  abilitaPronta: number;
  inCampo: boolean;
  ko: boolean;
  critici: number;
  scattoFino: number;
  scattoDir: Phaser.Math.Vector2;
  mulinoFino: number;
  mulinoColpo: number;
  mira: Phaser.Math.Vector2;
  lontanoDa: number; // da quanto il compagno è rimasto lontano (per riportarlo vicino)
  fendenteInizio: number; // per far oscillare il pugnale
  colpitiScatto: Set<Nemico>;
}

interface Nemico {
  tipo: TipoNemico;
  spr: Phaser.Physics.Arcade.Sprite;
  lampo: Phaser.GameObjects.Sprite;
  ombra: Phaser.GameObjects.Image;
  stelle: Phaser.GameObjects.Image;
  pv: number;
  pvMax: number;
  raggio: number;
  vel: number;
  prossimoAttacco: number;
  preparaFino: number;
  storditoFino: number;
  spintaFino: number;
  spinta: Phaser.Math.Vector2;
  caricaFino: number;
  caricaDir: Phaser.Math.Vector2;
  lampoFino: number;
  attacchi: number;
  lato: number; // per girare intorno al bersaglio
}

interface Proiettile {
  img: Phaser.GameObjects.Image;
  alone: Phaser.GameObjects.Image | null;
  vx: number;
  vy: number;
  danno: number;
  amico: boolean;
  vita: number;
  rimbalzi: number;
  perfora: boolean;
  esplode: number;
  critico: boolean;
  colpiti: Set<Nemico>;
  scia: string | null;
  ruota: number;
}

interface Raccoglibile {
  img: Phaser.GameObjects.Image;
  tipo: 'moneta' | 'energia';
  vx: number;
  vy: number;
  pronta: number;
}

interface Ostacolo {
  img: Phaser.GameObjects.Image;
  corpo: Phaser.GameObjects.Zone;
  pv: number;
}

export interface Ingresso {
  dx: number;
  dy: number;
  attacco: boolean;
  abilita: boolean;
  aiuto: IdEroe | null; // cugino chiamato in aiuto
}

export type Fase = 'inizio' | 'gioco' | 'ripulita' | 'vittoria' | 'sconfitta';

const SOLIDI_PROIETTILI = '#fgcrbxv';

// ---------------------------------------------------------------- la scena

export class ScenaStanza extends Phaser.Scene {
  difficolta: Difficolta = 'normale';
  eroi = {} as Record<IdEroe, Eroe>;
  controllato: IdEroe = 'aurora';
  eroeScelto: IdEroe = 'aurora';
  /** Cugino chiamato in aiuto (null se non c'è). */
  compagno: IdEroe | null = null;
  supportoFino = 0;
  energia = 100;
  energiaMax = 100;
  tari = 0;
  ondata = 0;
  ondateTotali = 3;
  fase: Fase = 'inizio';
  aiutoPronto = 0;
  nemici: Nemico[] = [];
  boss: Nemico | null = null;
  ingresso: Ingresso = { dx: 0, dy: 0, attacco: false, abilita: false, aiuto: null };
  /** Per i test: il cugino guidato da te si muove e combatte da solo. */
  autopilota = false;
  statistiche = { inizio: 0, fine: 0, colpiSubiti: 0, nemiciSconfitti: 0, cadute: 0 };
  bersaglio: Nemico | null = null;

  private griglia: string[][] = [];
  private muri!: Phaser.Physics.Arcade.StaticGroup;
  private gruppoEroi!: Phaser.Physics.Arcade.Group;
  private gruppoNemici!: Phaser.Physics.Arcade.Group;
  private proiettili: Proiettile[] = [];
  private raccoglibili: Raccoglibile[] = [];
  private ostacoli = new Map<string, Ostacolo>();
  private cancello!: Phaser.GameObjects.Image;
  private corpiCancello: Phaser.GameObjects.Zone[] = [];
  private forziere: Phaser.GameObjects.Sprite | null = null;
  private forziereAperto = false;
  private daComparire = 0;
  private particelle: Record<string, Phaser.GameObjects.Particles.ParticleEmitter> = {};
  private mirino!: Phaser.GameObjects.Graphics;
  private ultimoSuono: Record<string, number> = {};
  private cambioPronto = 0;
  private scritteRecenti: { x: number; y: number; w: number; t: number }[] = [];

  constructor() {
    super('Stanza');
  }

  init(dati: { difficolta?: Difficolta; eroe?: IdEroe; autopilota?: boolean }): void {
    this.difficolta = dati.difficolta ?? this.difficolta;
    this.eroeScelto = dati.eroe ?? this.eroeScelto;
    this.autopilota = dati.autopilota ?? false;
  }

  create(): void {
    creaSprite(this);
    dipingiStanza(this);
    this.griglia = PIANTA.map((r) => r.split(''));
    this.nemici = [];
    this.proiettili = [];
    this.raccoglibili = [];
    this.ostacoli.clear();
    this.corpiCancello = [];
    this.forziere = null;
    this.forziereAperto = false;
    this.boss = null;
    this.bersaglio = null;
    this.ondata = 0;
    this.daComparire = 0;
    this.tari = 0;
    this.energia = this.energiaMax;
    this.aiutoPronto = 0;
    this.fase = 'inizio';
    this.controllato = this.eroeScelto;
    this.compagno = null;
    this.supportoFino = 0;
    this.ingresso = { dx: 0, dy: 0, attacco: false, abilita: false, aiuto: null };
    this.statistiche = { inizio: this.time.now, fine: 0, colpiSubiti: 0, nemiciSconfitti: 0, cadute: 0 };
    this.ondateTotali = DIFFICOLTA[this.difficolta].ondate.length;

    this.physics.world.setBounds(0, 0, LARGHEZZA_STANZA, ALTEZZA_STANZA);
    this.add.image(0, 0, 'stanza').setOrigin(0).setDepth(-1000);
    this.muri = this.physics.add.staticGroup();
    this.gruppoEroi = this.physics.add.group();
    this.gruppoNemici = this.physics.add.group();
    this.creaParticelle();
    this.creaArredi();
    this.mirino = this.add.graphics().setDepth(5000);

    for (const id of EROI) this.eroi[id] = this.creaEroe(id);
    this.entraInCampo(this.controllato, 7 * T + 8, 24 * T + 8);

    this.physics.add.collider(this.gruppoEroi, this.muri);
    this.physics.add.collider(this.gruppoNemici, this.muri);
    this.physics.add.collider(this.gruppoNemici, this.gruppoNemici);

    this.adattaCamera();
    this.scale.on('resize', this.adattaCamera, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.adattaCamera, this));
    this.cameras.main.startFollow(this.eroi[this.controllato].spr, true, 0.15, 0.15);
    this.cameras.main.setBounds(0, 0, LARGHEZZA_STANZA, ALTEZZA_STANZA);

    this.scene.launch('Hud');
    this.scene.bringToTop('Hud');
    audio.musica('sotterranei');
    this.time.delayedCall(900, () => this.prossimaOndata());
  }

  /** La stanza si vede tra la fascia alta (informazioni) e quella bassa (comandi). */
  static readonly FASCIA_ALTA = 66;
  static readonly FASCIA_BASSA = 78;
  private adattaCamera(): void {
    const { width: W, height: H } = this.scale;
    this.cameras.main.setViewport(0, ScenaStanza.FASCIA_ALTA, W, H - ScenaStanza.FASCIA_ALTA - ScenaStanza.FASCIA_BASSA);
  }

  // ---------------------------------------------------------------- costruzione

  private creaArredi(): void {
    for (let cy = 0; cy < RIGHE; cy++)
      for (let cx = 0; cx < COLONNE; cx++) {
        const ch = cella(cx, cy);
        const x = cx * T + T / 2;
        const y = cy * T + T / 2;
        if ('#f'.includes(ch)) {
          // un solo corpo per ogni tratto orizzontale di muro (meno oggetti da controllare)
          if (cx > 0 && cella(cx - 1, cy) === ch) continue;
          let n = 1;
          while (cx + n < COLONNE && cella(cx + n, cy) === ch) n++;
          const z = this.add.zone(cx * T + (n * T) / 2, y, n * T, T);
          this.muri.add(z);
        } else if (ch === 'g') {
          const z = this.add.zone(x, y, T, T);
          this.muri.add(z);
          this.corpiCancello.push(z);
        } else if (ch === 'c' || ch === 'r') {
          const tex = ch === 'c' ? 'colonna' : 'colonna_rotta';
          this.add.image(x, cy * T + T + 1, 'ombra').setScale(1, 1.2).setDepth(cy * T + T - 2);
          this.add.image(x, cy * T + T, tex).setOrigin(0.5, 1).setDepth(cy * T + T);
          this.muri.add(this.add.zone(x, y + 3, 12, 10));
        } else if (ch === 'b') {
          this.add.image(x, cy * T + T, 'ombra').setScale(0.7, 1).setDepth(cy * T + T - 2);
          this.add.sprite(x, cy * T + T - 1, 'braciere').setOrigin(0.5, 1).setDepth(cy * T + T).play('braciere_fiamma');
          const luce = this.add.image(x, cy * T + 4, 'alone_fuoco').setBlendMode(Phaser.BlendModes.ADD).setDepth(4000).setAlpha(0.6);
          this.tweens.add({ targets: luce, alpha: 0.4, duration: 300, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [3] });
          this.muri.add(this.add.zone(x, y + 3, 10, 10));
        } else if (ch === 'x' || ch === 'v') {
          const img = this.add.image(x, cy * T + T - 1, ch === 'x' ? 'cassa' : 'vaso').setOrigin(0.5, 1).setDepth(cy * T + T);
          const corpo = this.add.zone(x, y + 2, 12, 12);
          this.muri.add(corpo);
          this.ostacoli.set(`${cx},${cy}`, { img, corpo, pv: ch === 'x' ? 8 : 4 });
        }
      }
    this.cancello = this.add.image(7 * T, 3 * T, 'cancello').setOrigin(0.5, 1).setDepth(3 * T);
  }

  private creaParticelle(): void {
    // alone di luce a gradini (stile pixel art) per fuoco e bracieri
    if (!this.textures.exists('alone_fuoco')) {
      const g = this.make.graphics({}, false);
      for (const [r, a] of [
        [24, 0.12],
        [16, 0.12],
        [9, 0.14],
      ] as [number, number][])
        g.fillStyle(0xf08a2c, a).fillCircle(24, 24, r);
      g.generateTexture('alone_fuoco', 48, 48);
      g.destroy();
    }
    for (const c of ['arancio', 'rosso', 'oro', 'bianco', 'azzurro_chiaro', 'grigio_pietra', 'terracotta', 'rosa', 'calcare_ombra', 'verde']) {
      this.particelle[c] = this.add
        .particles(0, 0, `px_${c}`, {
          speed: { min: 20, max: 70 },
          lifespan: { min: 200, max: 450 },
          scale: { start: 1, end: 0.5 },
          alpha: { start: 1, end: 0 },
          emitting: false,
        })
        .setDepth(4500);
    }
  }

  private creaEroe(id: IdEroe): Eroe {
    const spr = this.physics.add.sprite(-100, -100, `eroe_${id}`, 0);
    this.gruppoEroi.add(spr);
    const alto = spr.height;
    spr.body!.setSize(10, 6).setOffset((spr.width - 10) / 2, alto - 7);
    spr.setCollideWorldBounds(true);
    const pvMax = DIFFICOLTA[this.difficolta].pv + PV_EROE[id];
    const e: Eroe = {
      id,
      spr,
      lampo: this.add.sprite(0, 0, `eroe_${id}_lampo`, 0).setVisible(false),
      ombra: this.add.image(0, 0, 'ombra').setScale(id === 'isabella' ? 1.3 : 1, 1),
      arma: ARMI[id].impugnata ? this.add.image(0, 0, ARMI[id].impugnata!).setOrigin(0.15, 0.5) : null,
      pv: pvMax,
      pvMax,
      scudo: 3,
      scudoMax: 3,
      ultimoDanno: 0,
      ultimoScudo: 0,
      invulnFino: 0,
      lampoFino: 0,
      prossimoColpo: 0,
      abilitaPronta: 0,
      inCampo: false,
      ko: false,
      critici: 0,
      scattoFino: 0,
      scattoDir: new Phaser.Math.Vector2(1, 0),
      mulinoFino: 0,
      mulinoColpo: 0,
      mira: new Phaser.Math.Vector2(0, -1),
      lontanoDa: 0,
      fendenteInizio: -1e9,
      colpitiScatto: new Set(),
    };
    this.esciDalCampo(e);
    return e;
  }

  private entraInCampo(id: IdEroe, x: number, y: number): void {
    const e = this.eroi[id];
    e.inCampo = true;
    e.spr.setPosition(x, y).setVisible(true).setAngle(0);
    e.spr.body!.enable = true;
    e.ombra.setVisible(true);
    e.arma?.setVisible(true);
    this.particelle.bianco.explode(14, x, y);
  }

  private esciDalCampo(e: Eroe): void {
    e.inCampo = false;
    e.spr.setVisible(false).setVelocity(0, 0);
    e.spr.body!.enable = false;
    e.ombra.setVisible(false);
    e.lampo.setVisible(false);
    e.arma?.setVisible(false);
  }

  // ---------------------------------------------------------------- ciclo principale

  update(time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    // il cugino chiamato in aiuto se ne va dopo qualche secondo
    if (this.compagno && time > this.supportoFino) this.congedaSupporto();
    for (const id of EROI) {
      const e = this.eroi[id];
      if (!e.inCampo) continue;
      if (!e.ko) {
        if (id === this.controllato && !this.autopilota) this.guidaGiocatore(e, time);
        else this.guidaComputer(e, time, id === this.controllato);
        this.aggiornaScudo(e, time);
        this.aggiornaMulino(e, time);
        this.aggiornaScatto(e, time);
      }
      this.aggiornaAspettoEroe(e, time);
    }
    for (const n of [...this.nemici]) this.aggiornaNemico(n, time);
    this.aggiornaProiettili(dt, time);
    this.aggiornaRaccoglibili(dt);
    this.controllaForziereEUscita();
    this.disegnaMirino();
    this.ingresso.abilita = false;
    this.ingresso.aiuto = null;
  }

  private guidaGiocatore(e: Eroe, time: number): void {
    const { dx, dy } = this.ingresso;
    const vel = VELOCITA_EROE[e.id];
    if (time < e.scattoFino) e.spr.setVelocity(e.scattoDir.x * 330, e.scattoDir.y * 330);
    else e.spr.setVelocity(dx * vel, dy * vel);
    // mira assistita: il nemico più vicino in vista, altrimenti dove ti muovi
    this.bersaglio = this.nemicoVicino(e.spr.x, e.spr.y, 170, true);
    if (this.bersaglio) e.mira.set(this.bersaglio.spr.x - e.spr.x, this.bersaglio.spr.y - this.centroY(this.bersaglio) - e.spr.y).normalize();
    else if (dx || dy) e.mira.set(dx, dy).normalize();
    if (this.ingresso.attacco && time >= e.prossimoColpo) this.spara(e, time, 1);
    if (this.ingresso.abilita) this.usaAbilita(e, time, true);
    if (this.ingresso.aiuto) this.chiamaAiuto(time, this.ingresso.aiuto);
  }

  /** Il computer guida il compagno (e, nei test, anche il cugino principale). */
  private guidaComputer(e: Eroe, time: number, principale: boolean): void {
    const capo = this.eroi[this.controllato]; // per il cugino d'aiuto: chi deve seguire
    const mischia = ARMI[e.id].mischia;
    const vel = VELOCITA_EROE[e.id] * (principale ? 1 : 0.95);
    const nemico = this.nemicoVicino(e.spr.x, e.spr.y, principale ? 400 : 140, !principale);
    if (principale) this.bersaglio = nemico;
    let vx = 0;
    let vy = 0;
    if (time < e.scattoFino) {
      e.spr.setVelocity(e.scattoDir.x * 330, e.scattoDir.y * 330);
      return;
    }
    if (principale) {
      // pilota automatico (test): va verso i nemici, poi verso il forziere e l'uscita
      let meta: { x: number; y: number } | null = null;
      if (nemico) {
        const d = Phaser.Math.Distance.Between(e.spr.x, e.spr.y, nemico.spr.x, nemico.spr.y);
        const visto = this.inVista(e.spr.x, e.spr.y, nemico.spr.x, nemico.spr.y);
        if (d > (mischia ? 12 : 75) || !visto) meta = nemico.spr;
        else if (!mischia && d < 40) meta = { x: e.spr.x * 2 - nemico.spr.x, y: e.spr.y * 2 - nemico.spr.y };
      } else if (this.forziere && !this.forziereAperto) meta = this.forziere;
      else if (this.fase === 'ripulita') meta = { x: 7 * T, y: 2 * T };
      else {
        const r = this.raccoglibili[0];
        if (r) meta = r.img;
      }
      if (meta) {
        const v = new Phaser.Math.Vector2(meta.x - e.spr.x, meta.y - e.spr.y);
        if (v.length() > 4) {
          v.normalize();
          vx = v.x;
          vy = v.y;
        }
      }
      // se resta incastrato dietro una colonna, scivola di lato
      if ((e.spr.body as Phaser.Physics.Arcade.Body).blocked.up || (e.spr.body as Phaser.Physics.Arcade.Body).blocked.down) vx = vx >= 0 ? 1 : -1;
      if ((e.spr.body as Phaser.Physics.Arcade.Body).blocked.left || (e.spr.body as Phaser.Physics.Arcade.Body).blocked.right) vy = vy >= 0 ? 1 : -1;
    } else {
      const d = Phaser.Math.Distance.Between(e.spr.x, e.spr.y, capo.spr.x, capo.spr.y);
      const dn = nemico ? Phaser.Math.Distance.Between(e.spr.x, e.spr.y, nemico.spr.x, nemico.spr.y) : Infinity;
      if (mischia && nemico && dn > 12 && d < 120) {
        // Carla va addosso al nemico
        const v = new Phaser.Math.Vector2(nemico.spr.x - e.spr.x, nemico.spr.y - e.spr.y).normalize();
        vx = v.x;
        vy = v.y;
      } else if (d > 34) {
        const v = new Phaser.Math.Vector2(capo.spr.x - e.spr.x, capo.spr.y - e.spr.y).normalize();
        vx = v.x;
        vy = v.y;
      } else if (!mischia && nemico && dn < 36) {
        const v = new Phaser.Math.Vector2(e.spr.x - nemico.spr.x, e.spr.y - nemico.spr.y).normalize();
        vx = v.x;
        vy = v.y;
      }
      // rimasto indietro (bloccato da una colonna): torna vicino al cugino
      if (d > 110) e.lontanoDa += this.game.loop.delta;
      else e.lontanoDa = 0;
      if (e.lontanoDa > 1500 && !capo.ko) {
        e.lontanoDa = 0;
        this.particelle.bianco.explode(10, e.spr.x, e.spr.y);
        e.spr.setPosition(capo.spr.x - 12, capo.spr.y + 6);
        this.particelle.bianco.explode(10, e.spr.x, e.spr.y);
      }
    }
    e.spr.setVelocity(vx * vel, vy * vel);
    if (nemico && this.inVista(e.spr.x, e.spr.y, nemico.spr.x, nemico.spr.y - this.centroY(nemico))) {
      e.mira.set(nemico.spr.x - e.spr.x, nemico.spr.y - this.centroY(nemico) - e.spr.y).normalize();
      const vicino = !mischia || Phaser.Math.Distance.Between(e.spr.x, e.spr.y, nemico.spr.x, nemico.spr.y) < mischia + nemico.raggio;
      if (time >= e.prossimoColpo && vicino) this.spara(e, time, principale ? 1 : 1.3);
      // il computer usa l'abilità quando serve, gratis ma con ricarica più lunga
      if (time >= e.abilitaPronta) {
        const vicini = this.nemici.filter((n) => Phaser.Math.Distance.Between(n.spr.x, n.spr.y, e.spr.x, e.spr.y) < 90).length;
        const serve =
          (e.id === 'aurora' && vicini >= 2) ||
          (e.id === 'antonio' && vicini >= 2 && Phaser.Math.Distance.Between(nemico.spr.x, nemico.spr.y, e.spr.x, e.spr.y) < 40) ||
          (e.id === 'carla' && vicini >= 1) ||
          (e.id === 'isabella' && (capo.pv <= capo.pvMax / 2 || e.pv <= e.pvMax / 2 || !principale));
        if (serve) this.usaAbilita(e, time, principale);
      }
    } else if (vx || vy) e.mira.set(vx, vy).normalize();
    if (principale && this.fase === 'gioco' && time >= this.aiutoPronto && this.nemici.length >= 3) {
      const altri = EROI.filter((id) => id !== this.controllato);
      this.chiamaAiuto(time, altri[Math.floor(Math.random() * altri.length)]);
    }
  }

  private aggiornaScudo(e: Eroe, time: number): void {
    if (e.scudo < e.scudoMax && time - e.ultimoDanno > 3000 && time - e.ultimoScudo > 1000) {
      e.scudo++;
      e.ultimoScudo = time;
    }
  }

  private aggiornaAspettoEroe(e: Eroe, time: number): void {
    const s = e.spr;
    s.setDepth(s.y + s.height / 2);
    e.ombra.setPosition(s.x, s.y + s.height / 2 - 1).setDepth(s.depth - 1);
    if (e.ko) {
      s.anims.stop();
      return;
    }
    const inMoto = (s.body as Phaser.Physics.Arcade.Body).speed > 5;
    if (inMoto) s.anims.play(`eroe_${e.id}_cammina`, true);
    else {
      s.anims.stop();
      s.setFrame(0);
    }
    if (Math.abs(e.mira.x) > 0.15) s.setFlipX(e.mira.x < 0);
    // lampeggio durante l'invulnerabilità
    s.setAlpha(time < e.invulnFino && time >= e.scattoFino && Math.floor(time / 80) % 2 === 0 ? 0.35 : 1);
    if (e.arma) {
      let a = Math.atan2(e.mira.y, e.mira.x);
      const t = (time - e.fendenteInizio) / 130;
      if (t >= 0 && t < 1) a += (e.mira.x < 0 ? 1 : -1) * (1.2 - 2.4 * t); // il pugnale taglia l'aria
      e.arma
        .setPosition(s.x + (s.flipX ? -3 : 3), s.y + 5)
        .setRotation(a)
        .setFlipY(e.mira.x < 0)
        .setDepth(s.depth + (e.mira.y < -0.3 ? -0.5 : 0.5));
    }
    e.lampo
      .setVisible(time < e.lampoFino)
      .setPosition(s.x, s.y)
      .setFrame(s.frame.name)
      .setFlipX(s.flipX)
      .setDepth(s.depth + 0.2);
  }

  // ---------------------------------------------------------------- attacchi degli eroi

  private spara(e: Eroe, time: number, lentezza: number): void {
    const a = ARMI[e.id];
    e.prossimoColpo = time + a.cadenza * lentezza;
    if (a.mischia) {
      this.fendente(e, time, a.mischia, a.danno);
      return;
    }
    const dir = e.mira.clone().normalize();
    const ox = e.spr.x + dir.x * 8;
    const oy = e.spr.y + 4 + dir.y * 8;
    const critico = e.critici > 0 || Math.random() < 0.08;
    if (e.critici > 0) e.critici--;
    const img = this.add.image(ox, oy, a.tex).setDepth(4000);
    if (a.tex === 'pilum') img.setRotation(Math.atan2(dir.y, dir.x));
    const alone = a.tex === 'fuoco' ? this.add.image(ox, oy, 'alone_fuoco').setBlendMode(Phaser.BlendModes.ADD).setScale(0.6).setDepth(3999) : null;
    this.proiettili.push({
      img,
      alone,
      vx: dir.x * a.velocita,
      vy: dir.y * a.velocita,
      danno: a.danno * (critico ? 2 : 1),
      amico: true,
      vita: a.vita,
      rimbalzi: a.rimbalzi ?? 0,
      perfora: a.perfora ?? false,
      esplode: a.esplode ?? 0,
      critico,
      colpiti: new Set(),
      scia: a.tex === 'fuoco' ? 'arancio' : a.tex === 'scintilla' ? 'rosa' : null,
      ruota: a.tex === 'pallone' ? 12 : 0,
    });
    if (e.arma) {
      // piccolo rinculo dell'arma
      this.tweens.add({ targets: e.arma, scaleX: 0.75, duration: 50, yoyo: true });
    }
    this.suona(e.id === 'aurora' ? 'fuoco' : 'tocco', e.id === 'aurora' ? 300 : 90);
  }

  private usaAbilita(e: Eroe, time: number, consumaEnergia: boolean): void {
    const ab = ABILITA[e.id];
    if (time < e.abilitaPronta) return;
    if (consumaEnergia && this.energia < ab.costo) {
      this.scritta(e.spr.x, e.spr.y - 14, 'Poca energia!', 'font-azzurro');
      return;
    }
    if (consumaEnergia) this.energia -= ab.costo;
    e.abilitaPronta = time + ab.ricarica * (consumaEnergia ? 1 : 2);
    this.scritta(e.spr.x, e.spr.y - 16, ab.nome, 'font-oro');
    if (e.id === 'aurora') this.pioggiaDiLapilli(e);
    else if (e.id === 'carla') {
      // balza verso il nemico più vicino (se non c'è, dove punta il joystick)
      const n = this.nemicoVicino(e.spr.x, e.spr.y, 110, true);
      const d = n
        ? new Phaser.Math.Vector2(n.spr.x - e.spr.x, n.spr.y - e.spr.y)
        : e.id === this.controllato && (this.ingresso.dx || this.ingresso.dy)
          ? new Phaser.Math.Vector2(this.ingresso.dx, this.ingresso.dy)
          : e.mira.clone();
      e.scattoDir.copy(d.normalize());
      e.scattoFino = time + (n ? Math.min(200, (Phaser.Math.Distance.Between(n.spr.x, n.spr.y, e.spr.x, e.spr.y) / 330) * 1000) : 180);
      e.colpitiScatto.clear();
      e.invulnFino = Math.max(e.invulnFino, time + 300);
      e.critici = 4;
      for (let k = 1; k <= 4; k++)
        this.time.delayedCall(k * 40, () => {
          const f = this.add.image(e.spr.x, e.spr.y, `eroe_${e.id}`, 0).setFlipX(e.spr.flipX).setAlpha(0.5).setDepth(e.spr.depth - 1);
          this.tweens.add({ targets: f, alpha: 0, duration: 250, onComplete: () => f.destroy() });
        });
      this.suona('mancato');
    } else if (e.id === 'antonio') {
      e.mulinoFino = time + 900;
      e.mulinoColpo = 0;
      this.suona('critico');
    } else {
      // Isabella: il corno di Cassatella cura i cugini in campo e stordisce chi è vicino
      for (const id of this.inCampo()) {
        const c = this.eroi[id];
        if (c.ko) continue;
        const prima = c.pv;
        c.pv = Math.min(c.pvMax, c.pv + 3);
        c.scudo = c.scudoMax;
        this.particelle.verde.explode(16, c.spr.x, c.spr.y);
        if (c.pv > prima) this.scritta(c.spr.x, c.spr.y - 8, `+${c.pv - prima}`, 'font-verde');
      }
      for (const n of this.nemici)
        if (Phaser.Math.Distance.Between(n.spr.x, n.spr.y, e.spr.x, e.spr.y) < 56) n.storditoFino = Math.max(n.storditoFino, time + 1300);
      const anello = this.add.circle(e.spr.x, e.spr.y, 4).setStrokeStyle(2, 0xf59a9a).setDepth(4400);
      this.tweens.add({ targets: anello, radius: 56, alpha: 0, duration: 400, onComplete: () => anello.destroy() });
      this.suona('cura');
    }
  }

  private pioggiaDiLapilli(e: Eroe): void {
    const n = this.nemicoVicino(e.spr.x, e.spr.y, 170, false);
    const cx = n ? n.spr.x : e.spr.x + e.mira.x * 60;
    const cy = n ? n.spr.y : e.spr.y + e.mira.y * 60;
    for (let k = 0; k < 7; k++) {
      this.time.delayedCall(k * 110, () => {
        const a = Math.random() * Math.PI * 2;
        const r = k === 0 ? 0 : 6 + Math.random() * 22;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        const segno = this.add.ellipse(x, y, 14, 6, 0x1b1622, 0.35).setDepth(y - 1);
        const sasso = this.add.image(x, y - 70, 'lapillo').setDepth(4300);
        this.tweens.add({
          targets: sasso,
          y,
          duration: 280,
          ease: 'Quad.easeIn',
          onComplete: () => {
            sasso.destroy();
            segno.destroy();
            this.esplosione(x, y, 14, 5, true);
          },
        });
      });
    }
    this.suona('fuoco');
  }

  private aggiornaMulino(e: Eroe, time: number): void {
    if (time >= e.mulinoFino) {
      if (e.id === 'antonio') e.spr.setAngle(0);
      return;
    }
    e.spr.setAngle((e.spr.angle + 30) % 360);
    if (time >= e.mulinoColpo) {
      e.mulinoColpo = time + 150;
      for (const n of [...this.nemici])
        if (Phaser.Math.Distance.Between(n.spr.x, n.spr.y, e.spr.x, e.spr.y) < 28 + n.raggio) this.colpisciNemico(n, 3, false, e.spr.x, e.spr.y, 160);
      for (const p of this.proiettili)
        if (!p.amico && Phaser.Math.Distance.Between(p.img.x, p.img.y, e.spr.x, e.spr.y) < 32) p.vita = 0;
      this.particelle.bianco.explode(4, e.spr.x, e.spr.y + 4);
    }
  }

  /** Chiama un cugino in aiuto: arriva, usa subito la sua abilità e combatte per qualche secondo. */
  private chiamaAiuto(time: number, id: IdEroe): void {
    if (time < this.aiutoPronto || this.fase !== 'gioco' || this.compagno || id === this.controllato) return;
    this.aiutoPronto = time + RICARICA_AIUTO;
    this.supportoFino = time + DURATA_AIUTO;
    this.compagno = id;
    const e = this.eroi[id];
    const capo = this.eroi[this.controllato].spr;
    e.pv = e.pvMax;
    e.scudo = e.scudoMax;
    e.ko = false;
    e.abilitaPronta = 0;
    e.prossimoColpo = 0;
    e.invulnFino = time + 800;
    const x = Phaser.Math.Clamp(capo.x + (capo.x > LARGHEZZA_STANZA / 2 ? -18 : 18), T + 8, LARGHEZZA_STANZA - T - 8);
    this.entraInCampo(id, x, capo.y + 2);
    this.scritta(x, capo.y - 20, `${NOMI[id]} arriva!`, 'font-verde', 1200);
    this.suona('magia');
    // appena arriva usa la sua abilità (gratis)
    this.time.delayedCall(250, () => {
      if (this.compagno === id) this.usaAbilita(e, this.time.now, false);
    });
  }

  /** Il cugino d'aiuto torna a casa (tempo finito o troppi colpi presi). */
  private congedaSupporto(): void {
    const id = this.compagno;
    if (!id) return;
    const e = this.eroi[id];
    this.compagno = null;
    this.particelle.bianco.explode(14, e.spr.x, e.spr.y);
    e.mulinoFino = 0;
    e.scattoFino = 0;
    e.ko = false;
    e.spr.setAngle(0).setAlpha(1);
    this.esciDalCampo(e);
  }

  private inCampo(): IdEroe[] {
    return this.compagno ? [this.controllato, this.compagno] : [this.controllato];
  }

  /** Fendente del pugnale di Carla: colpisce davanti a sé e respinge i proiettili. */
  private fendente(e: Eroe, time: number, portata: number, danno: number): void {
    const a = Math.atan2(e.mira.y, e.mira.x);
    const cx = e.spr.x;
    const cy = e.spr.y + 3;
    e.fendenteInizio = time;
    const g = this.add.graphics().setDepth(4200);
    g.lineStyle(3, 0xfbf7ef, 0.9).beginPath().arc(cx, cy, portata - 3, a - 1, a + 1).strokePath();
    g.lineStyle(1, 0xa7d8f0, 0.9).beginPath().arc(cx, cy, portata - 7, a - 0.8, a + 0.8).strokePath();
    this.tweens.add({ targets: g, alpha: 0, duration: 150, onComplete: () => g.destroy() });
    const critico = e.critici > 0 || Math.random() < 0.08;
    if (e.critici > 0) e.critici--;
    const davanti = (x: number, y: number, r: number) =>
      Phaser.Math.Distance.Between(cx, cy, x, y) < r && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(y - cy, x - cx) - a)) < 1.15;
    for (const n of [...this.nemici])
      if (davanti(n.spr.x, n.spr.y - this.centroY(n), portata + n.raggio)) this.colpisciNemico(n, danno * (critico ? 2 : 1), critico, cx, cy, 130);
    for (const p of this.proiettili)
      if (!p.amico && p.vita > 0 && davanti(p.img.x, p.img.y, portata + 4)) {
        p.vita = 0;
        this.particelle.oro.explode(5, p.img.x, p.img.y);
        this.scritta(p.img.x, p.img.y - 6, 'Parato!', 'font-azzurro', 450);
      }
    const ox = cx + Math.cos(a) * 14;
    const oy = cy + Math.sin(a) * 14;
    const o = this.ostacoli.get(`${Math.floor(ox / T)},${Math.floor(oy / T)}`);
    if (o) this.danneggiaOstacolo(Math.floor(ox / T), Math.floor(oy / T), o, danno);
    this.suona('mancato', 120);
  }

  /** Durante lo scatto Carla colpisce chi attraversa. */
  private aggiornaScatto(e: Eroe, time: number): void {
    if (time >= e.scattoFino) return;
    for (const n of [...this.nemici])
      if (!e.colpitiScatto.has(n) && Phaser.Math.Distance.Between(n.spr.x, n.spr.y, e.spr.x, e.spr.y) < n.raggio + 9) {
        e.colpitiScatto.add(n);
        this.colpisciNemico(n, 3, false, e.spr.x, e.spr.y, 120);
      }
  }

  // ---------------------------------------------------------------- nemici

  private prossimaOndata(): void {
    if (this.fase === 'sconfitta') return;
    this.ondata++;
    this.fase = 'gioco';
    const lista = DIFFICOLTA[this.difficolta].ondate[this.ondata - 1];
    (this.scene.get('Hud') as { annuncia?: (t: string, f?: NomeFont) => void }).annuncia?.(`Ondata ${this.ondata}/${this.ondateTotali}`);
    const capo = this.eroi[this.controllato].spr;
    const posti = Phaser.Utils.Array.Shuffle(COMPARSA.filter(([cx, cy]) => Phaser.Math.Distance.Between(cx * T, cy * T, capo.x, capo.y) > 80));
    this.daComparire = lista.length;
    lista.forEach((tipo, i) => {
      const [cx, cy] = tipo === 'centurione' ? [7, 7] : posti[i % posti.length];
      this.time.delayedCall(400 + i * 220, () => this.comparsa(tipo, cx * T + T / 2, cy * T + T / 2));
    });
  }

  private comparsa(tipo: TipoNemico, x: number, y: number): void {
    const anello = this.add.circle(x, y + 4, 14).setStrokeStyle(1, 0xfbf7ef).setDepth(y);
    this.tweens.add({ targets: anello, radius: 3, duration: 650, onComplete: () => anello.destroy() });
    this.particelle.calcare_ombra.explode(10, x, y + 4);
    this.time.delayedCall(650, () => {
      this.daComparire--;
      if (this.fase === 'sconfitta' || this.fase === 'vittoria') return;
      this.creaNemico(tipo, x, y);
    });
  }

  private creaNemico(tipo: TipoNemico, x: number, y: number): void {
    const def = DEF_NEMICI[tipo];
    const diff = DIFFICOLTA[this.difficolta];
    const tex = tipo;
    const spr = this.physics.add.sprite(x, y, tex, 0);
    this.gruppoNemici.add(spr);
    spr.setCollideWorldBounds(true);
    const scala = tipo === 'centurione' ? 2 : 1;
    spr.setScale(scala);
    const w = spr.width;
    const h = spr.height;
    const bw = Math.min(10, w - 2);
    spr.body!.setSize(bw, 6).setOffset((w - bw) / 2, h - 7);
    (spr.body as Phaser.Physics.Arcade.Body).pushable = tipo !== 'centurione';
    if (tipo === 'anfora') spr.play('anfora_salta');
    if (tipo === 'pantegana') spr.play('pantegana_corre');
    const pv = Math.round(def.pv * diff.pvNemici);
    const n: Nemico = {
      tipo,
      spr,
      lampo: this.add.sprite(x, y, `${tex}_lampo`, 0).setScale(scala).setVisible(false),
      ombra: this.add.image(x, y, 'ombra').setScale(scala * (tipo === 'pantegana' ? 0.8 : 1), scala),
      stelle: this.add.image(x, y, 'stordito').setVisible(false),
      pv,
      pvMax: pv,
      raggio: def.raggio,
      vel: def.vel * diff.velNemici,
      prossimoAttacco: this.time.now + 900 + Math.random() * 900,
      preparaFino: 0,
      storditoFino: 0,
      spintaFino: 0,
      spinta: new Phaser.Math.Vector2(),
      caricaFino: 0,
      caricaDir: new Phaser.Math.Vector2(),
      lampoFino: 0,
      attacchi: 0,
      lato: Math.random() < 0.5 ? -1 : 1,
    };
    this.nemici.push(n);
    if (tipo === 'centurione') {
      this.boss = n;
      this.scritta(x, y - 34, 'IL CENTURIONE!', 'font-rosso', 1500);
      this.cameras.main.shake(250, 0.008);
    }
  }

  /** Altezza del "centro" di un nemico rispetto ai piedi (per mirare al corpo e non alle scarpe). */
  private centroY(n: Nemico): number {
    return n.tipo === 'pantegana' ? 0 : n.tipo === 'centurione' ? 6 : 2;
  }

  private aggiornaNemico(n: Nemico, time: number): void {
    const s = n.spr;
    const diff = DIFFICOLTA[this.difficolta];
    const e = this.eroeVicino(s.x, s.y);
    s.setDepth(s.y + s.displayHeight / 2);
    n.ombra.setPosition(s.x, s.y + s.displayHeight / 2 - 1).setDepth(s.depth - 1);
    n.lampo.setVisible(time < n.lampoFino).setPosition(s.x, s.y).setFrame(s.frame.name).setFlipX(s.flipX).setDepth(s.depth + 0.2);
    const stordito = time < n.storditoFino;
    n.stelle.setVisible(stordito).setPosition(s.x, s.y - s.displayHeight / 2 - 3).setDepth(s.depth + 1);
    if (time < n.spintaFino) {
      s.setVelocity(n.spinta.x, n.spinta.y);
      return;
    }
    if (stordito || !e || this.fase !== 'gioco') {
      s.setVelocity(0, 0);
      if (s.anims.isPlaying && n.tipo !== 'anfora' && n.tipo !== 'pantegana') s.anims.stop();
      return;
    }
    const dx = e.spr.x - s.x;
    const dy = e.spr.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    s.setFlipX(dx < 0);
    const preparando = time < n.preparaFino;
    // tremolio mentre prepara un attacco: avviso per il giocatore
    if (preparando) n.lampoFino = Math.floor(time / 90) % 2 ? time + 40 : 0;

    switch (n.tipo) {
      case 'pantegana': {
        const ondeggia = Math.sin(time / 120 + n.lato) * 0.35;
        s.setVelocity(((dx / d) - (dy / d) * ondeggia) * n.vel, ((dy / d) + (dx / d) * ondeggia) * n.vel);
        break;
      }
      case 'anfora': {
        const passo = Math.floor(time / 600) % 2 === 0;
        if (preparando) s.setVelocity(0, 0);
        else s.setVelocity(passo ? (dx / d) * n.vel : 0, passo ? (dy / d) * n.vel : 0);
        if (time >= n.prossimoAttacco && d < 130) {
          n.preparaFino = time + 450;
          n.prossimoAttacco = time + DEF_NEMICI.anfora.cadenza * diff.cadenzaNemici;
          n.attacchi++;
          const croce = n.attacchi % 2 === 0;
          this.time.delayedCall(450, () => {
            if (!s.active) return;
            for (let k = 0; k < 4; k++) {
              const a = (k * Math.PI) / 2 + (croce ? 0 : Math.PI / 4);
              this.proiettileNemico(s.x, s.y + 2, Math.cos(a), Math.sin(a), 72, 'coccio');
            }
          });
        }
        break;
      }
      case 'legionario': {
        let vx = 0;
        let vy = 0;
        if (!preparando) {
          if (d > 105) {
            vx = dx / d;
            vy = dy / d;
          } else if (d < 60) {
            vx = -dx / d;
            vy = -dy / d;
          } else {
            vx = (-dy / d) * n.lato * 0.6;
            vy = (dx / d) * n.lato * 0.6;
          }
          const corpo = s.body as Phaser.Physics.Arcade.Body;
          if (corpo.blocked.left || corpo.blocked.right || corpo.blocked.up || corpo.blocked.down) n.lato = -n.lato;
        }
        s.setVelocity(vx * n.vel, vy * n.vel);
        if (vx || vy) s.anims.play('legionario_cammina', true);
        else s.anims.stop();
        if (time >= n.prossimoAttacco && d < 160 && this.inVista(s.x, s.y, e.spr.x, e.spr.y)) {
          n.preparaFino = time + 450;
          n.prossimoAttacco = time + (DEF_NEMICI.legionario.cadenza + Math.random() * 600) * diff.cadenzaNemici;
          this.time.delayedCall(450, () => {
            if (!s.active || this.time.now < n.storditoFino) return;
            const v = new Phaser.Math.Vector2(e.spr.x - s.x, e.spr.y + 3 - s.y).normalize();
            this.proiettileNemico(s.x, s.y, v.x, v.y, 118, 'pilum');
          });
        }
        break;
      }
      case 'centurione': {
        if (time < n.caricaFino) {
          s.setVelocity(n.caricaDir.x * 165, n.caricaDir.y * 165);
          const corpo = s.body as Phaser.Physics.Arcade.Body;
          if (corpo.blocked.left || corpo.blocked.right || corpo.blocked.up || corpo.blocked.down) {
            n.caricaFino = 0;
            n.storditoFino = time + 900; // sbatte contro il muro: resta stordito
            this.cameras.main.shake(150, 0.006);
            this.particelle.calcare_ombra.explode(12, s.x, s.y + 10);
          }
          break;
        }
        if (preparando) s.setVelocity(0, 0);
        else {
          const verso = d > 70 ? 1 : d < 45 ? -1 : 0;
          s.setVelocity((dx / d) * n.vel * verso + (-dy / d) * n.vel * 0.4 * n.lato, (dy / d) * n.vel * verso + (dx / d) * n.vel * 0.4 * n.lato);
        }
        s.anims.play('centurione_cammina', true);
        if (time >= n.prossimoAttacco) {
          n.attacchi++;
          n.preparaFino = time + 600;
          n.prossimoAttacco = time + DEF_NEMICI.centurione.cadenza * diff.cadenzaNemici;
          if (n.attacchi % 3 === 0) {
            // carica a testa bassa
            this.time.delayedCall(600, () => {
              if (!s.active || this.time.now < n.storditoFino) return;
              const bersaglio = this.eroeVicino(s.x, s.y);
              if (!bersaglio) return;
              n.caricaDir.set(bersaglio.spr.x - s.x, bersaglio.spr.y - s.y).normalize();
              n.caricaFino = this.time.now + 750;
            });
          } else {
            const quanti = this.difficolta === 'difficile' ? 5 : 3;
            this.time.delayedCall(600, () => {
              if (!s.active || this.time.now < n.storditoFino) return;
              const bersaglio = this.eroeVicino(s.x, s.y);
              if (!bersaglio) return;
              const base = Math.atan2(bersaglio.spr.y - s.y, bersaglio.spr.x - s.x);
              for (let k = 0; k < quanti; k++) {
                const a = base + (k - (quanti - 1) / 2) * 0.28;
                this.proiettileNemico(s.x, s.y, Math.cos(a), Math.sin(a), 110, 'pilum');
              }
            });
          }
        }
        break;
      }
    }
    // contatto: le pantegane mordono, il centurione travolge
    for (const id of this.inCampo()) {
      const h = this.eroi[id];
      if (h.ko || !h.inCampo) continue;
      const dist = Phaser.Math.Distance.Between(h.spr.x, h.spr.y + 4, s.x, s.y + (n.tipo === 'centurione' ? 8 : 0));
      if (dist < n.raggio + 5 && (n.tipo === 'pantegana' || n.tipo === 'centurione')) this.ferisciEroe(h, 1, s.x, s.y);
    }
  }

  private proiettileNemico(x: number, y: number, dx: number, dy: number, vel: number, tex: string): void {
    const img = this.add.image(x, y, tex).setDepth(4000).setRotation(tex === 'pilum' ? Math.atan2(dy, dx) : 0);
    this.proiettili.push({
      img,
      alone: null,
      vx: dx * vel,
      vy: dy * vel,
      danno: 1,
      amico: false,
      vita: 2500,
      rimbalzi: 0,
      perfora: false,
      esplode: 0,
      critico: false,
      colpiti: new Set(),
      scia: null,
      ruota: tex === 'coccio' ? 10 : 0,
    });
  }

  private colpisciNemico(n: Nemico, danno: number, critico: boolean, dax: number, day: number, forzaSpinta = 90): void {
    if (!this.nemici.includes(n)) return;
    n.pv -= danno;
    n.lampoFino = this.time.now + 70;
    this.scritta(n.spr.x + (Math.random() * 8 - 4), n.spr.y - n.spr.displayHeight / 2 - 4, `${danno}`, critico ? 'font-rosso' : 'font-chiaro');
    if (critico) this.scritta(n.spr.x, n.spr.y - n.spr.displayHeight / 2 - 13, 'CRITICO!', 'font-oro');
    if (forzaSpinta && n.tipo !== 'centurione') {
      n.spinta.set(n.spr.x - dax, n.spr.y - day).normalize().scale(forzaSpinta);
      n.spintaFino = this.time.now + 90;
    }
    this.suona(critico ? 'critico' : 'colpo', 70);
    if (n.pv <= 0) this.sconfiggiNemico(n);
  }

  private sconfiggiNemico(n: Nemico): void {
    const s = n.spr;
    this.nemici = this.nemici.filter((m) => m !== n);
    if (this.bersaglio === n) this.bersaglio = null;
    if (this.boss === n) {
      this.boss = null;
      this.cameras.main.shake(300, 0.01);
    }
    this.statistiche.nemiciSconfitti++;
    const colore = n.tipo === 'anfora' ? 'terracotta' : n.tipo === 'pantegana' ? 'grigio_pietra' : 'rosso';
    this.particelle[colore].explode(n.tipo === 'centurione' ? 40 : 16, s.x, s.y);
    this.particelle.bianco.explode(6, s.x, s.y);
    const [a, b] = DEF_NEMICI[n.tipo].monete;
    const monete = a + Math.floor(Math.random() * (b - a + 1));
    for (let k = 0; k < monete; k++) this.lascia('moneta', s.x, s.y);
    if (Math.random() < (n.tipo === 'centurione' ? 1 : 0.35)) this.lascia('energia', s.x, s.y);
    n.lampo.destroy();
    n.ombra.destroy();
    n.stelle.destroy();
    s.destroy();
    this.suona('ko', 60);
    this.controllaFineOndata();
  }

  private controllaFineOndata(): void {
    if (this.nemici.length > 0 || this.daComparire > 0 || this.fase !== 'gioco') return;
    // a fine ondata chi era a terra si rialza
    for (const id of this.inCampo()) {
      const e = this.eroi[id];
      if (e.ko) this.rialza(e);
    }
    if (this.ondata < this.ondateTotali) {
      this.fase = 'inizio';
      this.time.delayedCall(1400, () => this.prossimaOndata());
    } else this.stanzaRipulita();
  }

  private stanzaRipulita(): void {
    this.fase = 'ripulita';
    (this.scene.get('Hud') as { annuncia?: (t: string, f?: NomeFont) => void }).annuncia?.('Stanza ripulita!', 'font-oro');
    this.suona('livello');
    // compare il forziere al centro del mosaico
    const x = 7 * T;
    const y = 14 * T + 4;
    this.particelle.oro.explode(24, x, y);
    this.forziere = this.add.sprite(x, y, 'forziere', 0).setDepth(y + 5);
    this.add.image(x, y + 5, 'ombra').setDepth(y + 4);
    this.forziere.setScale(0);
    this.tweens.add({ targets: this.forziere, scale: 1, duration: 300, ease: 'Back.easeOut' });
    // si apre il cancello
    this.time.delayedCall(700, () => {
      for (const z of this.corpiCancello) z.destroy();
      this.corpiCancello = [];
      for (let c = 6; c <= 7; c++) for (let r = 1; r <= 2; r++) this.griglia[r][c] = '.';
      this.tweens.add({ targets: this.cancello, y: this.cancello.y - 30, alpha: 0, duration: 900 });
      this.cameras.main.shake(400, 0.003);
    });
  }

  private controllaForziereEUscita(): void {
    const e = this.eroi[this.controllato];
    if (e.ko) return;
    if (this.forziere && !this.forziereAperto && Phaser.Math.Distance.Between(e.spr.x, e.spr.y, this.forziere.x, this.forziere.y) < 14) {
      this.forziereAperto = true;
      this.forziere.setFrame(1);
      this.suona('forziere');
      for (let k = 0; k < 12; k++) this.lascia('moneta', this.forziere.x, this.forziere.y - 4);
      this.lascia('energia', this.forziere.x, this.forziere.y - 4);
      this.scritta(this.forziere.x, this.forziere.y - 16, 'Il cancello è aperto!', 'font-oro', 1600);
    }
    if (this.fase === 'ripulita' && e.spr.y < 3 * T + 6 && e.spr.x > 6 * T && e.spr.x < 8 * T) {
      this.fase = 'vittoria';
      this.statistiche.fine = this.time.now;
      e.spr.setVelocity(0, 0);
      if (this.compagno) this.eroi[this.compagno].spr.setVelocity(0, 0);
      audio.musica('vittoria');
      (this.scene.get('Hud') as { mostraFine?: () => void }).mostraFine?.();
    }
  }

  // ---------------------------------------------------------------- danni agli eroi

  private ferisciEroe(e: Eroe, danno: number, dax: number, day: number): void {
    const ora = this.time.now;
    if (ora < e.invulnFino || e.ko || this.fase === 'vittoria') return;
    e.ultimoDanno = ora;
    e.invulnFino = ora + 900;
    e.lampoFino = ora + 90;
    this.statistiche.colpiSubiti++;
    if (e.scudo > 0) {
      e.scudo = Math.max(0, e.scudo - danno);
      this.particelle.grigio_pietra.explode(6, e.spr.x, e.spr.y);
    } else {
      e.pv = Math.max(0, e.pv - danno);
      this.particelle.rosso.explode(8, e.spr.x, e.spr.y);
      this.scritta(e.spr.x, e.spr.y - 14, `-${danno}`, 'font-rosso');
    }
    if (e.id === this.controllato) this.cameras.main.shake(100, 0.005);
    const v = new Phaser.Math.Vector2(e.spr.x - dax, e.spr.y - day).normalize().scale(4);
    e.spr.x += v.x;
    e.spr.y += v.y;
    this.suona('colpo', 80);
    if (e.pv <= 0) this.atterra(e);
  }

  private atterra(e: Eroe): void {
    if (e.id !== this.controllato) {
      this.scritta(e.spr.x, e.spr.y - 14, `${NOMI[e.id]} torna a casa!`, 'font-grigio', 1200);
      this.congedaSupporto();
      return;
    }
    e.ko = true;
    e.mulinoFino = 0;
    this.statistiche.cadute++;
    e.spr.setVelocity(0, 0).setAngle(90).setAlpha(0.8);
    e.spr.body!.enable = false;
    e.arma?.setVisible(false);
    this.scritta(e.spr.x, e.spr.y - 14, `${NOMI[e.id]} è a terra!`, 'font-rosso', 1400);
    this.suona('sconfitta');
    this.fase = 'sconfitta';
    this.statistiche.fine = this.time.now;
    for (const n of this.nemici) n.spr.setVelocity(0, 0);
    this.time.delayedCall(900, () => (this.scene.get('Hud') as { mostraSconfitta?: () => void }).mostraSconfitta?.());
  }

  private rialza(e: Eroe): void {
    e.ko = false;
    e.pv = Math.ceil(e.pvMax / 2);
    e.scudo = e.scudoMax;
    e.spr.setAngle(0).setAlpha(1);
    e.spr.body!.enable = true;
    e.arma?.setVisible(true);
    e.invulnFino = this.time.now + 1500;
    this.particelle.verde.explode(16, e.spr.x, e.spr.y);
    this.scritta(e.spr.x, e.spr.y - 14, 'Di nuovo in piedi!', 'font-verde', 1200);
  }

  // ---------------------------------------------------------------- proiettili

  private bloccato(x: number, y: number): boolean {
    const cx = Math.floor(x / T);
    const cy = Math.floor(y / T);
    if (cy < 0 || cy >= RIGHE || cx < 0 || cx >= COLONNE) return true;
    const ch = this.griglia[cy][cx];
    if (!SOLIDI_PROIETTILI.includes(ch)) return false;
    // colonne, bracieri, casse e vasi occupano solo la parte bassa della casella
    if ('crbxv'.includes(ch)) return y - cy * T > 3;
    return true;
  }

  private inVista(x0: number, y0: number, x1: number, y1: number): boolean {
    const d = Math.hypot(x1 - x0, y1 - y0);
    const passi = Math.ceil(d / 6);
    for (let i = 1; i < passi; i++) {
      const t = i / passi;
      const ch = this.griglia[Math.floor((y0 + (y1 - y0) * t) / T)]?.[Math.floor((x0 + (x1 - x0) * t) / T)];
      if (ch === undefined || '#fgcrb'.includes(ch)) return false;
    }
    return true;
  }

  private aggiornaProiettili(dt: number, time: number): void {
    for (const p of this.proiettili) {
      p.vita -= dt * 1000;
      if (p.vita <= 0) continue;
      // due sotto-passi per non attraversare i muri
      for (let k = 0; k < 2 && p.vita > 0; k++) {
        const nx = p.img.x + (p.vx * dt) / 2;
        const ny = p.img.y + (p.vy * dt) / 2;
        const bx = this.bloccato(nx, p.img.y);
        const by = this.bloccato(p.img.x, ny);
        if (bx || by || this.bloccato(nx, ny)) {
          this.colpisciOstacolo(nx, ny, p);
          if (p.rimbalzi > 0) {
            p.rimbalzi--;
            if (bx) p.vx = -p.vx;
            if (by || !bx) p.vy = -p.vy;
            this.suona('tocco', 60);
          } else {
            this.finisciProiettile(p);
          }
          break;
        }
        p.img.setPosition(nx, ny);
      }
      if (p.vita <= 0) continue;
      p.alone?.setPosition(p.img.x, p.img.y);
      if (p.ruota) p.img.rotation += p.ruota * dt;
      if (p.scia && Math.random() < 0.7) this.particelle[p.scia].emitParticleAt(p.img.x - p.vx * 0.02, p.img.y - p.vy * 0.02, 1);
      if (p.amico) {
        for (const n of [...this.nemici]) {
          if (p.colpiti.has(n)) continue;
          const r = n.raggio + 3;
          if (Phaser.Math.Distance.Between(p.img.x, p.img.y, n.spr.x, n.spr.y - this.centroY(n)) < r) {
            p.colpiti.add(n);
            this.colpisciNemico(n, p.danno, p.critico, p.img.x - p.vx * 0.05, p.img.y - p.vy * 0.05);
            if (p.esplode) {
              this.esplosione(p.img.x, p.img.y, p.esplode, 2, false, n);
              p.vita = 0;
            } else if (p.rimbalzi > 0) {
              // il pallone rimbalza sul nemico e torna indietro
              p.rimbalzi--;
              p.vx = -p.vx + (Math.random() - 0.5) * 40;
              p.vy = -p.vy + (Math.random() - 0.5) * 40;
            } else if (!p.perfora) p.vita = 0;
            if (p.vita <= 0) break;
          }
        }
      } else {
        for (const id of this.inCampo()) {
          const e = this.eroi[id];
          if (e.ko || !e.inCampo) continue;
          if (Phaser.Math.Distance.Between(p.img.x, p.img.y, e.spr.x, e.spr.y + 3) < 7) {
            this.ferisciEroe(e, p.danno, p.img.x - p.vx, p.img.y - p.vy);
            p.vita = 0;
            break;
          }
        }
      }
      if (p.vita <= 0) this.finisciProiettile(p);
    }
    for (const p of this.proiettili) if (p.vita <= 0 && p.img.active) this.finisciProiettile(p);
    this.proiettili = this.proiettili.filter((p) => p.img.active);
    void time;
  }

  private finisciProiettile(p: Proiettile): void {
    if (!p.img.active) return;
    p.vita = 0;
    if (p.esplode) this.esplosione(p.img.x, p.img.y, p.esplode, 2, false);
    else this.particelle[p.amico ? 'bianco' : 'calcare_ombra'].explode(4, p.img.x, p.img.y);
    p.img.destroy();
    p.alone?.destroy();
  }

  private colpisciOstacolo(x: number, y: number, p: Proiettile): void {
    if (!p.amico) return;
    const cx = Math.floor(x / T);
    const cy = Math.floor(y / T);
    const o = this.ostacoli.get(`${cx},${cy}`);
    if (o) this.danneggiaOstacolo(cx, cy, o, p.danno);
  }

  private danneggiaOstacolo(cx: number, cy: number, o: Ostacolo, danno: number): void {
    o.pv -= danno;
    this.tweens.add({ targets: o.img, x: o.img.x + 1, duration: 40, yoyo: true });
    if (o.pv > 0) return;
    this.ostacoli.delete(`${cx},${cy}`);
    this.griglia[cy][cx] = '.';
    const colore = o.img.texture.key === 'cassa' ? 'grigio_pietra' : 'terracotta';
    this.particelle[colore].explode(14, o.img.x, o.img.y - 6);
    if (Math.random() < 0.6) this.lascia('moneta', o.img.x, o.img.y - 6);
    if (Math.random() < 0.3) this.lascia('energia', o.img.x, o.img.y - 6);
    o.img.destroy();
    o.corpo.destroy();
    this.suona('colpo');
  }

  private esplosione(x: number, y: number, raggio: number, danno: number, grande: boolean, escluso?: Nemico): void {
    this.particelle.arancio.explode(grande ? 16 : 8, x, y);
    this.particelle.oro.explode(grande ? 8 : 4, x, y);
    if (grande) {
      this.particelle.rosso.explode(6, x, y);
      this.cameras.main.shake(70, 0.003);
    }
    const luce = this.add.image(x, y, 'alone_fuoco').setBlendMode(Phaser.BlendModes.ADD).setDepth(4400).setScale(grande ? 1 : 0.7);
    this.tweens.add({ targets: luce, alpha: 0, duration: 250, onComplete: () => luce.destroy() });
    for (const n of [...this.nemici])
      if (n !== escluso && Phaser.Math.Distance.Between(x, y, n.spr.x, n.spr.y) < raggio + n.raggio) this.colpisciNemico(n, danno, false, x, y, 70);
    // anche casse e vasi vicini
    for (const [k, o] of [...this.ostacoli]) {
      const [cx, cy] = k.split(',').map(Number);
      if (Phaser.Math.Distance.Between(x, y, cx * T + 8, cy * T + 8) < raggio + 8) this.danneggiaOstacolo(cx, cy, o, danno);
    }
  }

  // ---------------------------------------------------------------- monete ed energia

  private lascia(tipo: 'moneta' | 'energia', x: number, y: number): void {
    const a = Math.random() * Math.PI * 2;
    const v = 30 + Math.random() * 50;
    const img = this.add.image(x, y, tipo).setDepth(y);
    if (tipo === 'energia') {
      this.tweens.add({ targets: img, scale: 1.3, duration: 300, yoyo: true, repeat: -1 });
    }
    this.raccoglibili.push({ img, tipo, vx: Math.cos(a) * v, vy: Math.sin(a) * v, pronta: this.time.now + 350 });
  }

  private aggiornaRaccoglibili(dt: number): void {
    const e = this.eroi[this.controllato];
    for (const r of this.raccoglibili) {
      // rallentano come se rotolassero, poi vengono attirate dal cugino vicino
      r.vx *= 0.9;
      r.vy *= 0.9;
      if (!e.ko && this.time.now > r.pronta) {
        const d = Phaser.Math.Distance.Between(r.img.x, r.img.y, e.spr.x, e.spr.y);
        if (d < 44 || this.fase === 'ripulita' || this.fase === 'vittoria') {
          const v = new Phaser.Math.Vector2(e.spr.x - r.img.x, e.spr.y - r.img.y).normalize().scale(this.fase === 'gioco' ? 150 : 220);
          r.vx = v.x;
          r.vy = v.y;
        }
        if (d < 7) {
          r.img.destroy();
          if (r.tipo === 'moneta') {
            this.tari++;
            this.suona('tocco', 50);
          } else {
            this.energia = Math.min(this.energiaMax, this.energia + 15);
            this.scritta(e.spr.x, e.spr.y - 14, '+15', 'font-azzurro');
            this.suona('magia', 100);
          }
          continue;
        }
      }
      const nx = r.img.x + r.vx * dt;
      const ny = r.img.y + r.vy * dt;
      if (!this.bloccato(nx, ny) || this.time.now > r.pronta) r.img.setPosition(nx, ny).setDepth(ny);
    }
    this.raccoglibili = this.raccoglibili.filter((r) => r.img.active);
  }

  // ---------------------------------------------------------------- utilità

  private nemicoVicino(x: number, y: number, max: number, vista: boolean): Nemico | null {
    let migliore: Nemico | null = null;
    let dm = max;
    for (const n of this.nemici) {
      const d = Phaser.Math.Distance.Between(x, y, n.spr.x, n.spr.y);
      if (d < dm && (!vista || this.inVista(x, y, n.spr.x, n.spr.y - this.centroY(n)))) {
        dm = d;
        migliore = n;
      }
    }
    return migliore;
  }

  private eroeVicino(x: number, y: number): Eroe | null {
    let migliore: Eroe | null = null;
    let dm = Infinity;
    for (const id of this.inCampo()) {
      const e = this.eroi[id];
      if (e.ko || !e.inCampo) continue;
      const d = Phaser.Math.Distance.Between(x, y, e.spr.x, e.spr.y);
      if (d < dm) {
        dm = d;
        migliore = e;
      }
    }
    return migliore;
  }

  private disegnaMirino(): void {
    const g = this.mirino;
    g.clear();
    const n = this.bersaglio;
    if (!n || !n.spr.active || this.autopilota) return;
    const w = n.spr.displayWidth / 2 + 3;
    const h = n.spr.displayHeight / 2 + 2;
    const x = Math.round(n.spr.x);
    const y = Math.round(n.spr.y);
    g.lineStyle(1, 0xfbf7ef, 0.9);
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const cx = x + sx * w;
      const cy = y + sy * h;
      g.lineBetween(cx, cy, cx - sx * 3, cy);
      g.lineBetween(cx, cy, cx, cy - sy * 3);
    }
  }

  /** Scritta che sale e svanisce (danni, avvisi). */
  scritta(x: number, y: number, t: string, font: NomeFont = 'font-chiaro', durata = 650): void {
    const ombra = testo(this, 0, 0, t, 'font-scuro').setDepth(4900);
    const s = testo(this, 0, 0, t, font).setDepth(4901);
    const sx = Math.round(Phaser.Math.Clamp(x - s.width / 2, 2, LARGHEZZA_STANZA - s.width - 2));
    // se lì vicino c'è già una scritta recente, questa va più in alto (così non si sovrappongono)
    const ora = this.time.now;
    this.scritteRecenti = this.scritteRecenti.filter((r) => ora - r.t < 450);
    let yy = y;
    while (this.scritteRecenti.some((r) => Math.abs(r.y - yy) < 9 && Math.abs(r.x - (sx + s.width / 2)) < (r.w + s.width) / 2)) yy -= 9;
    this.scritteRecenti.push({ x: sx + s.width / 2, y: yy, w: s.width, t: ora });
    const sy = Math.round(yy);
    s.setPosition(sx, sy);
    ombra.setPosition(sx + 1, sy + 1);
    this.tweens.add({
      targets: [s, ombra],
      y: '-=10',
      duration: durata,
      ease: 'Quad.easeOut',
      onComplete: () => {
        s.destroy();
        ombra.destroy();
      },
    });
    this.tweens.add({ targets: [s, ombra], alpha: 0, delay: durata * 0.6, duration: durata * 0.4 });
  }

  /** Effetto sonoro, non più spesso di "minimo" ms (con tanti colpi non diventa un frastuono). */
  private suona(nome: Effetto, minimo = 0): void {
    const ora = this.time.now;
    if (ora - (this.ultimoSuono[nome] ?? -1e9) < minimo) return;
    this.ultimoSuono[nome] = ora;
    audio.effetto(nome);
  }
}
