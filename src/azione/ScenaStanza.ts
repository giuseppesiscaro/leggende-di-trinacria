// Prototipo "azione" (prova 2): Fiumicino e il Porto di Traiano, in tempo reale.
// Ogni area (aree.ts) è una stanza: nelle stanze del porto le porte si chiudono finché ci sono nemici.
// Si sceglie un cugino all'inizio; col tasto Aiuto si chiama per qualche secondo un altro cugino,
// guidato dal computer. I dialoghi sono quelli del capitolo 4 del gioco a turni (scena "Dialogo").
// L'interfaccia (HUD e comandi) è nella scena "Hud".
import Phaser from 'phaser';
import dialoghiAzione from '../../dati/azione/dialoghi.json';
import { DIALOGHI, NOMI_EXTRA } from '../dati';
import type { PassoDialogo } from '../tipi';
import { testo, type NomeFont } from '../grafica/font';
import { larghezzaTesto } from '../ui/finestra';
import type { Dialogo } from '../scene/Dialogo';
import { audio, type Effetto } from '../sistemi/audio';
import { stato } from '../sistemi/stato';
import { AREE, BOSS, ondatePer, OPPOSTA, type DefArea, type Porta, type TipoNemico } from './aree';
import { creaPartita, type Partita } from './partita';
import { cellaDi, dipingiArea, OGGETTI, SOLIDI, T } from './stanza';
import { creaSprite } from './sprite';

// Dialoghi del prototipo: le versioni brevi del capitolo 4 sostituiscono quelle lunghe (solo qui), più lo Stretto.
Object.assign(DIALOGHI, dialoghiAzione.dialoghi as unknown as Record<string, PassoDialogo[]>);
Object.assign(NOMI_EXTRA, dialoghiAzione.nomi);

// ---------------------------------------------------------------- regole (tutte qui, per bilanciare facilmente)

export type IdEroe = 'aurora' | 'carla' | 'antonio' | 'isabella';
export const EROI: IdEroe[] = ['aurora', 'carla', 'antonio', 'isabella'];
export type Difficolta = 'facile' | 'normale' | 'difficile';

export const NOMI: Record<IdEroe, string> = { aurora: 'Aurora', carla: 'Carla', antonio: 'Antonio', isabella: 'Isabella' };
/** Chi si può chiamare col tasto Aiuto: i cugini che si sono uniti e i cani trovati (Sole, Ciro). */
export type IdAiuto = IdEroe | 'sole' | 'ciro';
export const NOMI_AIUTI: Record<IdAiuto, string> = { ...NOMI, sole: 'Sole', ciro: 'Ciro' };
const CANI: IdAiuto[] = ['sole', 'ciro'];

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

const DEF_NEMICI: Record<TipoNemico, { pv: number; vel: number; raggio: number; cadenza: number; monete: [number, number] }> = {
  pantegana: { pv: 10, vel: 58, raggio: 6, cadenza: 0, monete: [1, 2] },
  anfora: { pv: 18, vel: 24, raggio: 7, cadenza: 2600, monete: [1, 3] },
  legionario: { pv: 24, vel: 32, raggio: 7, cadenza: 2300, monete: [2, 3] },
  centurione: { pv: 140, vel: 30, raggio: 13, cadenza: 2000, monete: [8, 10] },
  // Stretto di Messina
  granchio: { pv: 12, vel: 46, raggio: 6, cadenza: 1700, monete: [1, 2] },
  gabbiano: { pv: 8, vel: 62, raggio: 6, cadenza: 2600, monete: [1, 2] },
  medusa: { pv: 16, vel: 14, raggio: 7, cadenza: 2900, monete: [1, 3] },
  cariddi: { pv: 170, vel: 0, raggio: 16, cadenza: 2300, monete: [10, 12] },
  // Capitolo 1: Catania
  lapillo: { pv: 8, vel: 46, raggio: 6, cadenza: 0, monete: [1, 2] },
  vampata: { pv: 14, vel: 30, raggio: 6, cadenza: 2500, monete: [1, 3] },
  scarrafuni: { pv: 14, vel: 66, raggio: 6, cadenza: 0, monete: [1, 2] },
  pupo_stregato: { pv: 24, vel: 34, raggio: 7, cadenza: 1900, monete: [2, 3] },
  turbine: { pv: 150, vel: 40, raggio: 14, cadenza: 2100, monete: [8, 10] },
};
/** Animazione di ogni nemico (se ne ha una). */
const ANIM_NEMICO: Partial<Record<TipoNemico, string>> = {
  anfora: 'anfora_salta',
  pantegana: 'pantegana_corre',
  gabbiano: 'gabbiano_vola',
  medusa: 'medusa_pulsa',
  cariddi: 'cariddi_bocca',
  lapillo: 'lapillo_salta',
  vampata: 'vampata_arde',
  scarrafuni: 'scarrafuni_corre',
  pupo_stregato: 'pupo_marcia',
  turbine: 'turbine_gira',
};

const DIFFICOLTA: Record<Difficolta, { pv: number; pvNemici: number; velNemici: number; cadenzaNemici: number }> = {
  facile: { pv: 10, pvNemici: 0.8, velNemici: 0.8, cadenzaNemici: 1.3 },
  normale: { pv: 7, pvNemici: 1, velNemici: 1, cadenzaNemici: 1 },
  difficile: { pv: 5, pvNemici: 1.5, velNemici: 1.2, cadenzaNemici: 0.75 },
};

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
  aiuto: IdAiuto | null; // cugino (o cane) chiamato in aiuto
}

export type Fase = 'esplora' | 'inizio' | 'gioco' | 'ripulita' | 'vittoria' | 'sconfitta';

/** Fermano i proiettili (l'acqua no). */
const SOLIDI_PROIETTILI = '#fgcrbxvRhBTlnFNkPYLEQK';
/** Nascondono i nemici alla vista. */
const COPRONO = '#fgcrbRhBTFkPLEQ';
/** Nemici che volano (passano sopra muri, scogli e acqua). */
const VOLANTI: TipoNemico[] = ['gabbiano', 'medusa'];
const NOME_BOSS: Partial<Record<TipoNemico, string>> = { centurione: 'IL CENTURIONE!', cariddi: 'CARIDDI!', turbine: 'IL TURBINE!' };

/** Cosa si può fare vicino a un personaggio o a un oggetto (il tasto d'attacco diventa "Parla"/"Guarda"...). */
export interface Punto {
  x: number;
  y: number;
  w: number;
  h: number;
  dialogo: string;
  etichetta: string;
  se?: string;
  npc?: Phaser.GameObjects.Sprite;
  /** Condizione del personaggio: quando non vale più (es. il cugino si è unito), sparisce. */
  npcSe?: string;
  extra?: Phaser.GameObjects.GameObject[];
  cella?: [number, number];
}

interface PortaStanza {
  porta: Porta;
  /** Rettangolo del varco in pixel. */
  x: number;
  y: number;
  w: number;
  h: number;
  celle: [number, number][];
  aperta: boolean;
  img: Phaser.GameObjects.Image;
  corpi: Phaser.GameObjects.Zone[];
}

// ---------------------------------------------------------------- la scena

export class ScenaStanza extends Phaser.Scene {
  difficolta: Difficolta = 'normale';
  /** La partita in corso (passa da una stanza all'altra). */
  static partita: Partita | null = null;
  area!: DefArea;
  idArea = 'fiumicino';
  portaIngresso: Porta | null = null;
  private riprova = false;
  colonne = 0;
  righe = 0;
  larghezza = 0;
  altezza = 0;
  /** C'è da combattere in questa stanza. */
  combattimento = false;
  private ondateLista: TipoNemico[][] = [];
  /** Personaggio o oggetto vicino con cui si può parlare. */
  vicino: Punto | null = null;
  private punti: Punto[] = [];
  private porte: PortaStanza[] = [];
  inDialogo = false;
  transizione = false;
  private attaccoPrima = false;
  private avvisoPorta = 0;
  /** Pilota automatico: ultimo colpo andato a segno e meta provvisoria quando resta bloccato. */
  private autoColpo = 0;
  private autoVaga: { x: number; y: number; fino: number } | null = null;
  /** Pilota automatico: per quanto continua a scivolare di lato dopo aver sbattuto (così non oscilla davanti a uno scoglio). */
  private autoScivola: { vx: number; vy: number; fino: number } | null = null;
  private mosaicoImg: Phaser.GameObjects.Image | null = null;
  private gorgo: Phaser.GameObjects.Image | null = null;
  eroi = {} as Record<IdEroe, Eroe>;
  controllato: IdEroe = 'aurora';
  eroeScelto: IdEroe = 'aurora';
  /** Cugino chiamato in aiuto (null se non c'è). */
  compagno: IdEroe | null = null;
  /** Il cane chiamato in aiuto (Sole: colpo di coda che stordisce; Ciro: abbaio che respinge). */
  cane: { id: 'sole' | 'ciro'; spr: Phaser.Physics.Arcade.Sprite; ombra: Phaser.GameObjects.Image; prossimo: number } | null = null;
  /** Chi sta aiutando adesso (cugino o cane). */
  get aiutoAttivo(): IdAiuto | null {
    return this.compagno ?? this.cane?.id ?? null;
  }
  /** Chi si può chiamare: i cugini del gruppo (tranne quello che guidi) e i cani trovati. */
  aiutiDisponibili(): IdAiuto[] {
    if (!stato.dati) return [];
    const cugini = EROI.filter((id) => id !== this.controllato && stato.d.gruppo.includes(id));
    return [...cugini, ...CANI.filter((c) => stato.condizione(`aiutante:${c}`))];
  }
  supportoFino = 0;
  energia = 100;
  energiaMax = 100;
  ondata = 0;
  ondateTotali = 0;
  fase: Fase = 'inizio';
  aiutoPronto = 0;
  nemici: Nemico[] = [];
  boss: Nemico | null = null;
  ingresso: Ingresso = { dx: 0, dy: 0, attacco: false, abilita: false, aiuto: null };
  /** Per i test: il cugino guidato da te si muove e combatte da solo. */
  autopilota = false;
  bersaglio: Nemico | null = null;

  get partita(): Partita {
    return ScenaStanza.partita!;
  }
  /** Statistiche della partita (per il pannello finale e i test). */
  get statistiche(): Partita {
    return this.partita;
  }
  /** I tarì stanno nello stato condiviso con i dialoghi (es. il regalo di Sora Nina). */
  get tari(): number {
    return stato.dati?.tari ?? 0;
  }

  private griglia: string[][] = [];
  private muri!: Phaser.Physics.Arcade.StaticGroup;
  private gruppoEroi!: Phaser.Physics.Arcade.Group;
  private gruppoNemici!: Phaser.Physics.Arcade.Group;
  private proiettili: Proiettile[] = [];
  private raccoglibili: Raccoglibile[] = [];
  private ostacoli = new Map<string, Ostacolo>();
  private forziere: Phaser.GameObjects.Sprite | null = null;
  private forziereAperto = false;
  private daComparire = 0;
  private particelle: Record<string, Phaser.GameObjects.Particles.ParticleEmitter> = {};
  /** Il buio dei sotterranei (un velo nero con un cerchio di luce intorno al cugino). */
  private buio: Phaser.GameObjects.Image | null = null;
  private mirino!: Phaser.GameObjects.Graphics;
  private ultimoSuono: Record<string, number> = {};
  private cambioPronto = 0;
  private scritteRecenti: { x: number; y: number; w: number; t: number }[] = [];

  constructor() {
    super('Stanza');
  }

  init(dati: { difficolta?: Difficolta; eroe?: IdEroe; autopilota?: boolean; area?: string; porta?: Porta | null; nuova?: boolean; riprova?: boolean }): void {
    this.difficolta = dati.difficolta ?? this.difficolta;
    this.eroeScelto = dati.eroe ?? this.eroeScelto;
    if (dati.autopilota !== undefined) this.autopilota = dati.autopilota;
    this.idArea = dati.area ?? 'fiumicino';
    this.portaIngresso = dati.porta ?? null;
    this.riprova = !!dati.riprova;
    if (dati.nuova || !ScenaStanza.partita) {
      stato.nuovaPartita(this.difficolta);
      // partendo dopo il capitolo 1 i cugini sono già tutti insieme, e c'è anche Sole
      if (this.idArea !== 'catania') {
        for (const id of EROI) stato.unisci(id);
        stato.imposta('aiutante:sole');
      }
      ScenaStanza.partita = creaPartita(this.eroeScelto, this.difficolta, DIFFICOLTA[this.difficolta].pv + PV_EROE[this.eroeScelto], this.idArea);
    }
  }

  create(): void {
    creaSprite(this);
    const p = this.partita;
    this.area = AREE[this.idArea];
    const a = this.area;
    this.colonne = a.pianta[0].length;
    this.righe = a.pianta.length;
    this.larghezza = this.colonne * T;
    this.altezza = this.righe * T;
    const fondo = dipingiArea(this, a);
    this.griglia = a.pianta.map((r) => r.split(''));
    this.nemici = [];
    this.proiettili = [];
    this.raccoglibili = [];
    this.ostacoli.clear();
    this.porte = [];
    this.punti = [];
    this.vicino = null;
    this.inDialogo = false;
    this.transizione = false;
    this.attaccoPrima = true;
    this.mosaicoImg = null;
    this.gorgo = null;
    this.autoColpo = this.time.now;
    this.autoVaga = null;
    this.forziere = null;
    this.forziereAperto = false;
    this.boss = null;
    this.bersaglio = null;
    this.ondata = 0;
    this.daComparire = 0;
    this.controllato = this.eroeScelto;
    this.compagno = null;
    this.cane = null;
    this.supportoFino = 0;
    this.ingresso = { dx: 0, dy: 0, attacco: false, abilita: false, aiuto: null };

    // se il cugino era caduto, riprova la stanza con almeno metà della vita
    if (this.riprova && p.entrata) {
      p.pv = Math.max(p.entrata.pv, Math.ceil(p.pvMax / 2));
      p.scudo = p.entrata.scudo;
      p.energia = p.entrata.energia;
    }
    p.entrata = { area: a.id, porta: this.portaIngresso, pv: p.pv, scudo: p.scudo, energia: p.energia };
    p.visitate.add(a.id);
    this.combattimento = !!a.ondate?.length && !p.ripulite.has(a.id);
    this.ondateLista = this.combattimento ? ondatePer(a, this.difficolta) : [];
    this.ondateTotali = this.ondateLista.length;
    this.fase = this.combattimento ? 'inizio' : 'esplora';
    this.energia = p.energia;
    this.aiutoPronto = this.time.now + p.aiutoAttesa;

    this.physics.world.setBounds(0, 0, this.larghezza, this.altezza);
    this.add.image(0, 0, fondo).setOrigin(0).setDepth(-1000);
    this.muri = this.physics.add.staticGroup();
    this.gruppoEroi = this.physics.add.group();
    this.gruppoNemici = this.physics.add.group();
    this.creaParticelle();
    this.creaArredi();
    this.creaPorte();
    this.creaPersonaggi();
    if (!this.combattimento) this.creaForziere(false);
    this.mirino = this.add.graphics().setDepth(5000);
    this.buio = null;
    if (a.buio && stato.condizione(a.buio)) this.buio = this.add.image(0, 0, this.texturaBuio()).setScale(2).setDepth(4700);

    for (const id of EROI) this.eroi[id] = this.creaEroe(id);
    const capo = this.eroi[this.controllato];
    capo.pvMax = p.pvMax;
    capo.pv = p.pv;
    capo.scudoMax = p.scudoMax;
    capo.scudo = Math.min(p.scudo, p.scudoMax);
    const [x0, y0] = this.puntoDiIngresso();
    this.entraInCampo(this.controllato, x0, y0);

    this.physics.add.collider(this.gruppoEroi, this.muri);
    this.physics.add.collider(this.gruppoNemici, this.muri);
    this.physics.add.collider(this.gruppoNemici, this.gruppoNemici);

    this.adattaCamera();
    this.scale.on('resize', this.adattaCamera, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.adattaCamera, this));
    this.cameras.main.startFollow(capo.spr, true, 0.15, 0.15);
    this.cameras.main.fadeIn(250, 27, 22, 34);

    this.scene.launch('Hud');
    if (!this.scene.isActive('Dialogo')) this.scene.launch('Dialogo');
    this.scene.bringToTop('Hud');
    audio.musica(a.musica);
    this.time.delayedCall(350, () => void this.avviaStanza());
  }

  private texturaBuio(): string {
    const k = 'buio';
    if (this.textures.exists(k)) return k;
    const t = this.textures.createCanvas(k, 512, 512)!;
    const ctx = t.getContext();
    // a gradini, come la luce dei bracieri
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 512; x++) {
        const d = Math.hypot(x - 256, y - 256);
        const a = d < 22 ? 0 : d < 30 ? 0.45 : d < 38 ? 0.75 : 0.94;
        if (!a) continue;
        ctx.fillStyle = `rgba(14,10,20,${a})`;
        ctx.fillRect(x, y, 1, 1);
      }
    t.refresh();
    return k;
  }

  /** Dialoghi d'ingresso, poi (se c'è da combattere) la prima ondata. */
  private async avviaStanza(): Promise<void> {
    const a = this.area;
    const p = this.partita;
    if (a.dialogoEntrata && (!a.dialogoEntrata.se || stato.condizione(a.dialogoEntrata.se))) await this.parla(a.dialogoEntrata.id);
    // tornati a Fiumicino col mosaico svelato: la festa al bar e la fine della prova
    if (a.id === 'fiumicino' && stato.condizione('mosaico_svelato') && !stato.condizione('capitolo4_fine')) {
      await this.parla('fiumicino_festa');
      this.annuncia('Si parte per lo Stretto!', 'font-oro');
      this.time.delayedCall(1500, () => this.viaggia('torre_faro', null));
      return;
    }
    if (!this.combattimento) {
      if (a.id === 'porto_mosaico' && !stato.condizione('mosaico_svelato')) this.annuncia('Guardate il mosaico!', 'font-oro');
      return;
    }
    if (a.dialogoPrimaOndata && !p.dialoghiVisti.has(a.dialogoPrimaOndata)) await this.parla(a.dialogoPrimaOndata);
    this.time.delayedCall(400, () => this.prossimaOndata());
  }

  private annuncia(t: string, f?: NomeFont): void {
    (this.scene.get('Hud') as { annuncia?: (t: string, f?: NomeFont) => void }).annuncia?.(t, f);
  }

  /** La stanza si vede tra la fascia alta (informazioni) e quella bassa (comandi). */
  static readonly FASCIA_ALTA = 66;
  static readonly FASCIA_BASSA = 78;
  private adattaCamera(): void {
    const { width: W, height: H } = this.scale;
    const vh = H - ScenaStanza.FASCIA_ALTA - ScenaStanza.FASCIA_BASSA;
    this.cameras.main.setViewport(0, ScenaStanza.FASCIA_ALTA, W, vh);
    // se la stanza è più piccola dello schermo resta al centro
    const bx = Math.min(0, (this.larghezza - W) / 2);
    const by = Math.min(0, (this.altezza - vh) / 2);
    this.cameras.main.setBounds(bx, by, Math.max(this.larghezza, W), Math.max(this.altezza, vh));
  }

  // ---------------------------------------------------------------- costruzione

  private creaArredi(): void {
    const cella = (cx: number, cy: number) => cellaDi(this.area.pianta, cx, cy);
    for (let cy = 0; cy < this.righe; cy++)
      for (let cx = 0; cx < this.colonne; cx++) {
        const ch = cella(cx, cy);
        const x = cx * T + T / 2;
        const y = cy * T + T / 2;
        const base = cy * T + T;
        if (SOLIDI.includes(ch) && ch !== 'g' && ch !== 'F') {
          // un solo corpo per ogni tratto orizzontale di muro (meno oggetti da controllare)
          if (cx > 0 && cella(cx - 1, cy) === ch) continue;
          let n = 1;
          while (cx + n < this.colonne && cella(cx + n, cy) === ch) n++;
          this.muri.add(this.add.zone(cx * T + (n * T) / 2, y, n * T, T));
        } else if (ch === 'c' || ch === 'r') {
          this.add.image(x, base + 1, 'ombra').setScale(1, 1.2).setDepth(base - 2);
          this.add.image(x, base, ch === 'c' ? 'colonna' : 'colonna_rotta').setOrigin(0.5, 1).setDepth(base);
          this.muri.add(this.add.zone(x, y + 3, 12, 10));
        } else if (ch === 'b') {
          this.add.image(x, base, 'ombra').setScale(0.7, 1).setDepth(base - 2);
          this.add.sprite(x, base - 1, 'braciere').setOrigin(0.5, 1).setDepth(base).play('braciere_fiamma');
          const luce = this.add.image(x, cy * T + 4, 'alone_fuoco').setBlendMode(Phaser.BlendModes.ADD).setDepth(4000).setAlpha(0.6);
          this.tweens.add({ targets: luce, alpha: 0.4, duration: 300, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [3] });
          this.muri.add(this.add.zone(x, y + 3, 10, 10));
        } else if (ch === 'x' || ch === 'v') {
          const img = this.add.image(x, base - 1, ch === 'v' ? 'vaso' : this.area.tema === 'costa' ? 'nassa' : 'cassa').setOrigin(0.5, 1).setDepth(base);
          const corpo = this.add.zone(x, y + 2, 12, 12);
          this.muri.add(corpo);
          this.ostacoli.set(`${cx},${cy}`, { img, corpo, pv: ch === 'x' ? 8 : 4 });
        } else if (ch === 'F' && cella(cx - 1, cy) !== 'F' && cella(cx, cy - 1) !== 'F' && this.area.tema === 'costa') {
          // sorgente d'acqua dolce tra le rocce (2x2 caselle)
          this.add.image(cx * T + T, cy * T + 2 * T, 'sorgente').setOrigin(0.5, 1).setDepth(cy * T + 2 * T);
          this.muri.add(this.add.zone(cx * T + T, cy * T + T + 4, 30, 20));
        } else if (ch === 'k') {
          this.add.image(x, base + 1, 'ombra').setScale(1.2, 1).setDepth(base - 2);
          this.add.image(x, base, 'scoglio').setOrigin(0.5, 1).setDepth(base);
          this.muri.add(this.add.zone(x, y + 3, 13, 9));
        } else if (ch === 'P') {
          this.add.image(x, base + 1, 'ombra').setScale(1.6, 1.2).setDepth(base - 2);
          this.add.image(x, base, 'pilone').setOrigin(0.5, 1).setDepth(base);
          this.muri.add(this.add.zone(x, y + 4, 12, 8));
        } else if (ch === 'Y' && cella(cx - 1, cy) !== 'Y') {
          if (this.area.tema === 'costa') {
            // barca rovesciata sulla sabbia (2 caselle)
            this.add.image(cx * T + T, base + 1, 'ombra').setScale(2.2, 1.4).setDepth(base - 2);
            this.add.image(cx * T + T, base, 'barca').setOrigin(0.5, 1).setDepth(base);
            this.muri.add(this.add.zone(cx * T + T, y + 3, 30, 10));
          } else {
            // la passerella per il pesce spada, ormeggiata al pontile
            this.add.image(x, base + 2, 'feluca').setOrigin(0.5, 1).setDepth(base);
            this.muri.add(this.add.zone(x, y, T, T));
          }
        } else if (ch === 'L' && cella(cx - 1, cy) !== 'L' && cella(cx, cy - 1) !== 'L') {
          // il faro di Capo Peloro (2x2 caselle)
          this.add.image(cx * T + T, cy * T + 2 * T + 1, 'ombra').setScale(2.4, 1.6).setDepth(cy * T + 2 * T - 2);
          this.add.image(cx * T + T, cy * T + 2 * T, 'faro').setOrigin(0.5, 1).setDepth(cy * T + 2 * T);
          this.muri.add(this.add.zone(cx * T + T, cy * T + T + 8, 26, 14));
        } else if (ch === 'F' && cella(cx - 1, cy) !== 'F' && cella(cx, cy - 1) !== 'F') {
          // fontana romana (occupa 2x2 caselle)
          this.add.image(cx * T + T, cy * T + 2 * T, 'ombra').setScale(4, 2).setDepth(cy * T + 2 * T - 3);
          this.add.image(cx * T + T, cy * T + 2 * T + 2, 'fontana').setOrigin(0.5, 1).setScale(2).setDepth(cy * T + 2 * T);
          this.muri.add(this.add.zone(cx * T + T, cy * T + T + 6, 38, 20));
          const goccia = this.add.particles(cx * T + T, cy * T + 6, 'px_azzurro_chiaro', {
            speedY: { min: -40, max: -25 },
            speedX: { min: -14, max: 14 },
            gravityY: 90,
            lifespan: 500,
            frequency: 90,
          });
          goccia.setDepth(cy * T + 2 * T + 1);
        } else if (ch === 'E' && cella(cx - 1, cy) !== 'E' && cella(cx, cy - 1) !== 'E') {
          // U Liotru, l'elefante di pietra lavica sulla fontana (2x2 caselle)
          const bx = cx * T + T;
          const by = cy * T + 2 * T;
          this.add.image(bx, by + 1, 'ombra').setScale(3, 1.6).setDepth(by - 3);
          this.add.image(bx, by, 'vecchio_liotru').setOrigin(0.5, 1).setDepth(by);
          this.muri.add(this.add.zone(bx, cy * T + T + 6, 30, 18));
        } else if (ch === 'X') {
          this.add.image(x, base, 'bancarella').setOrigin(0.5, 1).setDepth(base);
          if (cella(cx - 1, cy) !== 'X') {
            let n = 1;
            while (cella(cx + n, cy) === 'X') n++;
            this.muri.add(this.add.zone(cx * T + (n * T) / 2, y + 2, n * T, 12));
          }
        } else if (ch === 'T') {
          this.add.image(x, base + 1, 'ombra').setScale(1.6, 1.2).setDepth(base - 2);
          this.add.image(x, base + 1, 'albero').setOrigin(0.5, 1).setDepth(base);
          this.muri.add(this.add.zone(x, y + 4, 8, 8));
        } else if (ch === 'l') {
          this.add.image(x, base, 'ombra').setScale(0.5, 0.8).setDepth(base - 2);
          this.add.image(x, base, 'lampione').setOrigin(0.5, 1).setDepth(base);
          this.muri.add(this.add.zone(x, y + 4, 6, 6));
        } else if (ch === 'n') {
          this.add.image(x, base - 2, 'panchina').setOrigin(0.5, 1).setDepth(base - 2);
          this.muri.add(this.add.zone(x, y + 2, 14, 8));
        }
      }
    // cose da guardare (es. la colonna crepata che regge la Sicilia, mezza sott'acqua)
    for (const d of this.area.decorazioni ?? []) {
      const img = this.add.image(d.x, d.y, d.tex).setOrigin(0.5, 1).setScale(d.scala ?? 1).setDepth(d.acqua ? -500 : d.y);
      if (d.acqua) this.add.rectangle(d.x, d.y - img.displayHeight * 0.2, img.displayWidth + 4, img.displayHeight * 0.4, 0x4aa3d8, 0.5).setDepth(-499);
      this.tweens.add({ targets: img, y: d.y + 1, duration: 900, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [2] });
    }
    // il gorgo di Cariddi: acqua bassa che gira
    const gg = this.area.gorgo;
    if (gg) {
      this.gorgo = this.add.image(gg.x * T, gg.y * T, this.creaGorgo(gg.r)).setDepth(-800);
      if (!this.partita.ripulite.has(this.area.id)) this.tweens.add({ targets: this.gorgo, angle: 360, duration: 4000, repeat: -1 });
    }
    // mosaico di Tifeo (coperto di sabbia finché non lo si guarda)
    const m = this.area.mosaicoTifeo;
    if (m) {
      const svelato = stato.condizione('mosaico_svelato');
      this.mosaicoImg = this.add.image(m.x * T, m.y * T, svelato ? 'vecchio_mosaico_tifeo' : 'vecchio_mosaico_coperto').setOrigin(0).setScale(2).setDepth(-900);
    }
  }

  /** Texture del gorgo: anelli d'acqua a spirale (a pixel). */
  private creaGorgo(r: number): string {
    const k = `gorgo_${r}`;
    if (this.textures.exists(k)) return k;
    const t = this.textures.createCanvas(k, r * 2, r * 2)!;
    const ctx = t.getContext();
    const colori = ['#2b5f9e', '#3a7cc0', '#4aa3d8', '#a7d8f0'];
    for (let y = 0; y < r * 2; y++)
      for (let x = 0; x < r * 2; x++) {
        const dx = x - r + 0.5;
        const dy = y - r + 0.5;
        const d = Math.hypot(dx, dy);
        if (d > r) continue;
        const a = Math.atan2(dy, dx);
        // spirale: la fase dipende dall'angolo e dalla distanza
        const fase = (a / (Math.PI * 2)) * 3 + d / 9;
        const banda = Math.floor(((fase % 1) + 1) % 1 * 4);
        let c = colori[(banda + (d < r * 0.35 ? 0 : 1)) % 4];
        if (d > r - 2) c = '#a7d8f0';
        if (d < 6) c = '#1b2a4a';
        ctx.fillStyle = c;
        ctx.globalAlpha = d > r - 6 ? 0.55 : 0.85;
        ctx.fillRect(x, y, 1, 1);
      }
    t.refresh();
    return k;
  }

  /** Porte della stanza: chiuse finché ci sono nemici (o finché manca un permesso). */
  private creaPorte(): void {
    const P = this.area.pianta;
    const C = this.colonne;
    const R = this.righe;
    for (const porta of Object.keys(this.area.porte) as Porta[]) {
      const celle: [number, number][] = [];
      for (let cy = 0; cy < R; cy++)
        for (let cx = 0; cx < C; cx++) {
          const ch = P[cy][cx];
          if (porta === 'N' && ch === 'g') celle.push([cx, cy]);
          if (porta === 'S' && ch === 'G' && cy === R - 1) celle.push([cx, cy]);
          if (porta === 'O' && ch === 'G' && cx === 0) celle.push([cx, cy]);
          if (porta === 'E' && ch === 'G' && cx === C - 1) celle.push([cx, cy]);
        }
      if (!celle.length) continue;
      const xs = celle.map(([cx]) => cx);
      const ys = celle.map(([, cy]) => cy);
      const x = Math.min(...xs) * T;
      const y = Math.min(...ys) * T;
      const w = (Math.max(...xs) + 1) * T - x;
      const h = (Math.max(...ys) + 1) * T - y;
      let img: Phaser.GameObjects.Image;
      const legno = this.area.tema === 'costa' || this.area.tema === 'faro' ? '_legno' : '';
      if (porta === 'N') img = this.add.image(x + w / 2, y + h, `cancello${legno}`).setOrigin(0.5, 1).setDepth(y + h);
      else if (porta === 'S') img = this.add.image(x + w / 2, y + h / 2, `grata${legno}`).setDepth(y + h + 20);
      else img = this.add.image(x + w / 2, y + h / 2, `grata${legno}`).setAngle(90).setDepth(y + h);
      const insegna = this.area.insegne?.[porta];
      if (insegna) {
        // cartello sopra la porta (in orizzontale anche per quelle di lato)
        const tx = porta === 'O' ? x + T + 2 : porta === 'E' ? x - 2 - larghezzaTesto(insegna) : x + w / 2 - larghezzaTesto(insegna) / 2;
        const ty = porta === 'N' ? 3 * T + 2 : y - 10;
        // dentro la stanza, anche se la porta è vicina al bordo
        const larga = this.area.pianta[0].length * T;
        const txOk = Math.max(T + 2, Math.min(tx, larga - T - 2 - larghezzaTesto(insegna)));
        this.add.rectangle(Math.round(txOk) - 2, ty - 2, larghezzaTesto(insegna) + 4, 11, 0x1b1622, 0.75).setOrigin(0).setDepth(4600);
        testo(this, Math.round(txOk), ty, insegna, 'font-oro').setDepth(4601);
      }
      const d: PortaStanza = { porta, x, y, w, h, celle, aperta: true, img, corpi: [] };
      this.porte.push(d);
      if (this.portaBloccata(d)) this.chiudiPorta(d);
      else this.apriPorta(d, false);
    }
  }

  private portaBloccata(d: PortaStanza): boolean {
    if (this.combattimento && this.fase !== 'ripulita') return true;
    const c = this.area.portaChiusa;
    return !!c && c.porta === d.porta && stato.condizione(c.se);
  }

  private chiudiPorta(d: PortaStanza): void {
    d.aperta = false;
    d.img.setVisible(true).setAlpha(1);
    for (const [cx, cy] of d.celle) {
      this.griglia[cy][cx] = 'g';
      const z = this.add.zone(cx * T + T / 2, cy * T + T / 2, T, T);
      this.muri.add(z);
      d.corpi.push(z);
    }
  }

  private apriPorta(d: PortaStanza, animata: boolean): void {
    d.aperta = true;
    for (const z of d.corpi) z.destroy();
    d.corpi = [];
    for (const [cx, cy] of d.celle) this.griglia[cy][cx] = '.';
    if (!animata) {
      d.img.setVisible(false);
      return;
    }
    this.tweens.add({ targets: d.img, y: d.porta === 'N' ? d.img.y - 30 : d.img.y, alpha: 0, duration: 900, onComplete: () => d.img.setVisible(false) });
  }

  /** Dopo un dialogo (es. il permesso di Sor Settimio) o a stanza ripulita: si aprono le porte. */
  private aggiornaPorte(): void {
    for (const d of this.porte)
      if (!d.aperta && !this.portaBloccata(d)) {
        this.apriPorta(d, true);
        this.cameras.main.shake(300, 0.003);
      }
  }

  /** Personaggi da cui andare a parlare e cose da guardare. */
  private creaPersonaggi(): void {
    for (const n of this.area.npc ?? []) {
      if (n.se && !stato.condizione(n.se)) continue;
      const x = n.x * T + T / 2;
      const y = n.y * T + T / 2;
      const ombra = this.add.image(x, y + 9, 'ombra').setDepth(y + 8);
      const spr = this.add.sprite(x, y, `eroe_${n.id}`, 0).setDepth(y + 9);
      if (n.id === 'sole' || n.id === 'ciro') spr.play(`${n.id}_corre`);
      const zona = this.add.zone(x, y + 5, 10, 8);
      this.muri.add(zona);
      this.griglia[n.y][n.x] = 'N';
      const fumetto = this.add.image(x + 6, y - 14, 'parla').setDepth(4800);
      this.tweens.add({ targets: fumetto, y: y - 16, duration: 500, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [2] });
      this.punti.push({ x: x - 10, y: y - 10, w: 20, h: 28, dialogo: n.dialogo, etichetta: 'Parla', npc: spr, npcSe: n.se, extra: [ombra, zona, fumetto], cella: [n.x, n.y] });
    }
    for (const i of this.area.interazioni ?? []) this.punti.push({ x: i.x * T, y: i.y * T, w: i.w * T, h: i.h * T, dialogo: i.dialogo, etichetta: i.etichetta, se: i.se });
  }

  /** Il forziere della stanza (se non è già stato aperto). */
  private creaForziere(animato: boolean): void {
    const f = this.area.forziere;
    if (!f || this.partita.forzieri.has(this.area.id)) return;
    const x = f.x * T + T / 2;
    const y = f.y * T + T / 2;
    if (animato) this.particelle.oro.explode(24, x, y);
    this.forziere = this.add.sprite(x, y, 'forziere', 0).setDepth(y + 5);
    this.add.image(x, y + 5, 'ombra').setDepth(y + 4);
    if (animato) {
      this.forziere.setScale(0);
      this.tweens.add({ targets: this.forziere, scale: 1, duration: 300, ease: 'Back.easeOut' });
    }
  }

  /** Dove compare il cugino: davanti alla porta da cui entra (o alla partenza). */
  private puntoDiIngresso(): [number, number] {
    const d = this.porte.find((q) => q.porta === this.portaIngresso);
    if (d) {
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      if (d.porta === 'N') return [cx, 3 * T + 10];
      if (d.porta === 'S') return [cx, d.y - 12];
      if (d.porta === 'O') return [d.x + T + 12, cy];
      return [d.x - 12, cy];
    }
    const [px, py] = this.area.partenza ?? [Math.floor(this.colonne / 2), this.righe - 3];
    return [px * T + T / 2, py * T + T / 2];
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
    if (this.buio) {
      const c = this.eroi[this.controllato].spr;
      this.buio.setPosition(c.x, c.y - 4);
    }
    if (this.inDialogo || this.transizione) {
      // durante i dialoghi e i cambi di stanza tutto resta fermo
      for (const id of this.inCampo()) this.eroi[id].spr.setVelocity(0, 0);
      for (const id of this.inCampo()) this.aggiornaAspettoEroe(this.eroi[id], time);
      for (const n of this.nemici) n.spr.setVelocity(0, 0);
      this.cane?.spr.setVelocity(0, 0);
      this.ingresso.abilita = false;
      this.ingresso.aiuto = null;
      return;
    }
    this.aggiornaVicino();
    // il cugino chiamato in aiuto se ne va dopo qualche secondo
    if (this.compagno && time > this.supportoFino) this.congedaSupporto();
    if (this.cane) {
      if (time > this.supportoFino || this.fase !== 'gioco') this.congedaCane();
      else this.aggiornaCane(time);
    }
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
    this.controllaForziere();
    this.controllaPorte();
    this.disegnaMirino();
    this.attaccoPrima = this.ingresso.attacco;
    this.ingresso.abilita = false;
    this.ingresso.aiuto = null;
  }

  // ---------------------------------------------------------------- dialoghi e porte

  /** Il personaggio (o la cosa) vicino con cui si può parlare, solo se non ci sono nemici in giro. */
  private aggiornaVicino(): void {
    const e = this.eroi[this.controllato];
    this.vicino = null;
    if (e.ko || this.nemici.length || this.daComparire || this.fase === 'gioco' || this.fase === 'vittoria') return;
    const x = e.spr.x;
    const y = e.spr.y + 4;
    for (const p of this.punti) {
      if (p.se && !stato.condizione(p.se)) continue;
      if (x > p.x - 8 && x < p.x + p.w + 8 && y > p.y - 8 && y < p.y + p.h + 8) {
        this.vicino = p;
        break;
      }
    }
    // i personaggi si girano verso il cugino
    for (const p of this.punti) if (p.npc) p.npc.setFlipX(x < p.npc.x);
  }

  /** Esegue un dialogo (scena "Dialogo"); intanto la stanza resta ferma. */
  async parla(id: string): Promise<void> {
    if (this.inDialogo || !DIALOGHI[id]) return;
    this.inDialogo = true;
    this.partita.dialoghiVisti.add(id);
    const dlg = this.scene.get('Dialogo') as Dialogo;
    dlg.automatico = this.autopilota;
    dlg.alias = { eroe: this.controllato };
    // il pilota automatico sceglie l'ultima opzione, ma non "Non ancora" o "Restiamo qui"
    dlg.sceltaAuto = (op) => {
      const no = (t: string) => /non ancora|restiamo|aspett/i.test(t);
      return no(op[op.length - 1]) ? op.findIndex((t) => !no(t)) : op.length - 1;
    };
    let avviso = '';
    const zaino = { ...(stato.dati?.inventario ?? {}) };
    try {
      await dlg.avvia(id, {
        evento: async (nome) => {
          if (nome === 'cura') this.ristora();
          else if (nome === 'terremoto') {
            this.cameras.main.shake(450, 0.008);
            this.suona('ko');
          } else if (nome === 'abbaio') audio.effetto('abbaio');
          else if (nome === 'fuoco') this.accendiTorce();
          else if (nome === 'negozio:armeria') await (this.scene.get('Hud') as unknown as { apriNegozio: () => Promise<void> }).apriNegozio();
          else if (nome.startsWith('negozio:')) avviso = 'Il bar apre nella prossima prova!';
          else if (nome.startsWith('viaggio:aci_trezza')) avviso = 'Aci Trezza? Nel prossimo capitolo!';
          else if (nome.startsWith('viaggio:')) avviso = 'Catania? Nella prossima prova!';
        },
        unisci: () => {},
      });
    } finally {
      this.inDialogo = false;
    }
    if (!this.scene.isActive()) return;
    const e = this.eroi[this.controllato];
    if (avviso) this.scritta(e.spr.x, e.spr.y - 18, avviso, 'font-oro', 1800);
    this.mangia(zaino);
    // chi si è unito al gruppo (o Sole, trovato) lascia il suo posto
    for (const q of [...this.punti]) {
      if (!q.npc || !q.npcSe || stato.condizione(q.npcSe)) continue;
      this.particelle.oro.explode(16, q.npc.x, q.npc.y);
      q.npc.destroy();
      for (const o of q.extra ?? []) o.destroy();
      if (q.cella) this.griglia[q.cella[1]][q.cella[0]] = '.';
      this.punti = this.punti.filter((z) => z !== q);
      const chi = this.area.npc?.find((n) => n.dialogo === q.dialogo)?.id ?? '';
      if (chi in NOMI_AIUTI) this.scritta(q.npc.x, q.npc.y - 18, 'Ora si può chiamare con AIUTO!', 'font-verde', 2200);
    }
    // capitolo 1 finito (U Liotru dopo il Turbine)
    if (stato.condizione('capitolo1_fine') && this.area.livello === 'catania' && this.fase !== 'vittoria') {
      this.time.delayedCall(400, () => this.vittoria());
      return;
    }
    this.aggiornaPorte();
    // il mosaico si svela
    if (this.mosaicoImg && stato.condizione('mosaico_svelato') && this.mosaicoImg.texture.key !== 'vecchio_mosaico_tifeo') {
      this.mosaicoImg.setTexture('vecchio_mosaico_tifeo');
      const m = this.mosaicoImg;
      for (let k = 0; k < 6; k++) this.particelle.terracotta.explode(10, m.x + 16 + k * 14, m.y + 32);
      this.suona('livello');
      this.time.delayedCall(600, () => this.annuncia('Tornate a Fiumicino!', 'font-oro'));
    }
    // Colapesce: fine dello Stretto
    if (id === 'st_colapesce' && stato.condizione('stretto_fine') && this.fase !== 'vittoria') this.time.delayedCall(400, () => this.vittoria());
  }

  /** Il cibo ricevuto nei dialoghi (granite, cannoli, arancini) si mangia subito: cura; se la vita è già piena, diventa tarì. */
  private mangia(prima: Record<string, number>): void {
    if (!stato.dati) return;
    const CIBO: Record<string, number> = { granita: 1, brioche: 1, cannolo: 2, arancino: 2 };
    const e = this.eroi[this.controllato];
    let cura = 0;
    for (const [k, v] of Object.entries(CIBO)) {
      const n = (stato.d.inventario[k] ?? 0) - (prima[k] ?? 0);
      if (n <= 0) continue;
      stato.togli(k, n);
      cura += v * n;
    }
    if (!cura) return;
    const manca = e.pvMax - e.pv;
    const vita = Math.min(manca, cura);
    e.pv += vita;
    this.partita.pv = e.pv;
    const monete = (cura - vita) * 2;
    stato.d.tari += monete;
    this.scritta(e.spr.x, e.spr.y - 20, vita ? `Gnam! +${vita} vita` : `Gnam! +${monete} tarì`, vita ? 'font-verde' : 'font-oro', 1500);
    this.particelle.verde.explode(10, e.spr.x, e.spr.y);
    this.suona('cura');
  }

  /** Aurora accende le torce dei sotterranei: il buio sparisce. */
  private accendiTorce(): void {
    stato.imposta('torce_accese');
    this.suona('fuoco');
    const b = this.buio;
    this.buio = null;
    if (b) this.tweens.add({ targets: b, alpha: 0, duration: 900, onComplete: () => b.destroy() });
    const e = this.eroi[this.controllato];
    this.particelle.arancio.explode(30, e.spr.x, e.spr.y - 6);
  }

  /** Armeria di Mastro Nino: compra una cosa (se bastano i tarì). */
  compra(cosa: 'arancino' | 'cuore' | 'scudo', prezzo: number): boolean {
    if (!stato.dati || stato.d.tari < prezzo) return false;
    const e = this.eroi[this.controllato];
    if (cosa === 'arancino' && e.pv >= e.pvMax) return false;
    stato.d.tari -= prezzo;
    if (cosa === 'arancino') e.pv = Math.min(e.pvMax, e.pv + 3);
    if (cosa === 'cuore') {
      this.partita.pvMax++;
      e.pvMax++;
      e.pv++;
    }
    if (cosa === 'scudo') {
      this.partita.scudoMax++;
      e.scudoMax++;
      e.scudo = e.scudoMax;
    }
    this.partita.pv = e.pv;
    this.partita.scudo = e.scudo;
    this.suona('forziere');
    return true;
  }

  /** La fontana: vita, scudo ed energia al massimo. */
  private ristora(): void {
    const e = this.eroi[this.controllato];
    e.pv = e.pvMax;
    e.scudo = e.scudoMax;
    this.energia = this.energiaMax;
    this.particelle.azzurro_chiaro.explode(20, e.spr.x, e.spr.y);
    this.suona('cura');
  }

  private controllaPorte(): void {
    const e = this.eroi[this.controllato];
    if (e.ko || this.fase === 'vittoria') return;
    const x = e.spr.x;
    const y = e.spr.y + 6; // i piedi
    for (const d of this.porte) {
      const davanti = x > d.x - 4 && x < d.x + d.w + 4 && y > d.y - 14 && y < d.y + d.h + 14;
      if (!davanti) continue;
      if (!d.aperta) {
        const c = this.area.portaChiusa;
        if (c && c.porta === d.porta && this.time.now > this.avvisoPorta) {
          this.avvisoPorta = this.time.now + 2500;
          this.scritta(x, e.spr.y - 18, c.avviso, 'font-oro', 1600);
        }
        continue;
      }
      const fuori =
        (d.porta === 'N' && y < 3 * T - 2) ||
        (d.porta === 'S' && y > d.y + 4) ||
        (d.porta === 'O' && x < d.x + T - 3) ||
        (d.porta === 'E' && x > d.x + 3);
      if (fuori) return this.esci(d.porta);
    }
  }

  /** Si passa alla stanza dietro la porta. */
  private esci(porta: Porta): void {
    const dest = this.area.porte[porta];
    if (dest) this.viaggia(dest, OPPOSTA[porta]);
  }

  /** Va in un'altra area (entrando dalla porta indicata, o dalla partenza se null). */
  private viaggia(dest: string, porta: Porta | null): void {
    if (this.transizione) return;
    this.transizione = true;
    const p = this.partita;
    const e = this.eroi[this.controllato];
    p.pv = e.pv;
    p.scudo = e.scudo;
    p.energia = this.energia;
    p.aiutoAttesa = Math.max(0, this.aiutoPronto - this.time.now);
    this.cameras.main.fadeOut(220, 27, 22, 34);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ area: dest, porta }));
  }

  /** Dopo una caduta: si riprova la stanza dalla porta da cui si era entrati. */
  riprovaStanza(): void {
    this.scene.restart({ area: this.area.id, porta: this.portaIngresso, riprova: true });
  }

  /** Nuova partita con lo stesso cugino. */
  ricominciaPartita(): void {
    this.scene.restart({ area: ScenaStanza.partita?.partenza ?? 'fiumicino', porta: null, nuova: true, eroe: this.eroeScelto, difficolta: this.difficolta });
  }

  private vittoria(): void {
    this.fase = 'vittoria';
    this.partita.fine = Date.now();
    audio.musica('vittoria');
    (this.scene.get('Hud') as { mostraFine?: () => void }).mostraFine?.();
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
    if (this.vicino) {
      // vicino a un personaggio il tasto d'attacco serve per parlare
      if (this.ingresso.attacco && !this.attaccoPrima) void this.parla(this.vicino.dialogo);
      return;
    }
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
      // pilota automatico (test): va verso i nemici, poi verso il forziere e la meta della storia
      let meta: { x: number; y: number } | null = null;
      // se da 5 secondi non colpisce niente (es. spara contro una colonna), cambia posto per un po'
      if (nemico && time - this.autoColpo > 5000 && !this.autoVaga) {
        const liberi: [number, number][] = [];
        for (let cy = 4; cy < this.righe - 2; cy++) for (let cx = 1; cx < this.colonne - 1; cx++) if (this.griglia[cy][cx] === '.') liberi.push([cx, cy]);
        const [cx, cy] = Phaser.Utils.Array.GetRandom(liberi);
        this.autoVaga = { x: cx * T + 8, y: cy * T + 2, fino: time + 1500 };
        this.autoColpo = time;
      }
      if (this.autoVaga && time > this.autoVaga.fino) this.autoVaga = null;
      if (this.autoVaga) meta = this.prossimoPasso(e.spr, this.autoVaga);
      else if (nemico) {
        const d = Phaser.Math.Distance.Between(e.spr.x, e.spr.y, nemico.spr.x, nemico.spr.y);
        const visto = this.inVista(e.spr.x, e.spr.y, nemico.spr.x, nemico.spr.y);
        if (d > (mischia ? Math.max(12, nemico.raggio + 6) : 75) || !visto) meta = this.prossimoPasso(e.spr, nemico.spr);
        else if (!mischia && d < 40) meta = { x: e.spr.x * 2 - nemico.spr.x, y: e.spr.y * 2 - nemico.spr.y };
      } else if (this.forziere && !this.forziereAperto) meta = this.prossimoPasso(e.spr, this.forziere);
      else if (this.raccoglibili.length && this.fase === 'gioco') meta = this.raccoglibili[0].img;
      else if (this.fase !== 'inizio' && this.fase !== 'gioco') {
        const m = this.metaAutopilota();
        if (m && 'dialogo' in m) {
          if (this.vicino?.dialogo === m.dialogo) {
            void this.parla(m.dialogo);
            return;
          }
          meta = this.prossimoPasso(e.spr, m);
        } else if (m) meta = this.prossimoPasso(e.spr, m);
      }
      if (meta) {
        const v = new Phaser.Math.Vector2(meta.x - e.spr.x, meta.y - e.spr.y);
        if (v.length() > 4) {
          v.normalize();
          vx = v.x;
          vy = v.y;
        }
      }
      // se resta incastrato dietro una colonna o uno scoglio, scivola di lato per un po'
      const corpo = e.spr.body as Phaser.Physics.Arcade.Body;
      if (this.autoScivola && time < this.autoScivola.fino) {
        if (this.autoScivola.vx) vx = this.autoScivola.vx;
        if (this.autoScivola.vy) vy = this.autoScivola.vy;
      } else if (corpo.blocked.up || corpo.blocked.down) {
        vx = vx > 0.1 ? 1 : vx < -0.1 ? -1 : Math.random() < 0.5 ? 1 : -1;
        this.autoScivola = { vx, vy: 0, fino: time + 350 };
      } else if (corpo.blocked.left || corpo.blocked.right) {
        vy = vy > 0.1 ? 1 : vy < -0.1 ? -1 : Math.random() < 0.5 ? 1 : -1;
        this.autoScivola = { vx: 0, vy, fino: time + 350 };
      }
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
      const altri = this.aiutiDisponibili();
      if (altri.length) this.chiamaAiuto(time, altri[Math.floor(Math.random() * altri.length)]);
    }
  }

  /** Pilota automatico: dove andare dopo aver ripulito (la storia del porto, in ordine). */
  private metaAutopilota(): { x: number; y: number } | { x: number; y: number; dialogo: string } | null {
    const svelato = stato.condizione('mosaico_svelato');
    const p = this.partita;
    const porta = (q: Porta) => {
      const d = this.porte.find((z) => z.porta === q);
      if (!d) return null;
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      return q === 'N' ? { x: cx, y: T + 4 } : q === 'S' ? { x: cx, y: this.altezza - 2 } : q === 'O' ? { x: 2, y: cy - 6 } : { x: this.larghezza - 2, y: cy - 6 };
    };
    const punto = (dialogo: string) => {
      const q = this.punti.find((z) => z.dialogo === dialogo);
      return q ? { x: q.x + q.w / 2, y: q.y + q.h - 6, dialogo } : null;
    };
    const pres = (id: string) => p.forzieri.has(id);
    const c = (f: string) => stato.condizione(f);
    const visto = (d: string) => p.dialoghiVisti.has(d);
    const tornando = c('turbine_sconfitto');
    switch (this.area.id) {
      // capitolo 1: prima i cugini, poi U Liotru, la bottega e l'armeria, poi giù nei sotterranei e di nuovo da U Liotru
      case 'catania':
        if (!c('gruppo:antonio')) return punto('antonio');
        if (!c('gruppo:carla')) return punto('carla');
        if (!c('gruppo:isabella')) return porta('N');
        if (!c('sotterranei_aperti')) return punto('liotru');
        if (!visto('mastro_turi')) return porta('O');
        if (!c('nino_conosciuto')) return porta('E');
        return tornando ? punto('liotru') : porta('S');
      case 'via_etnea':
        if (!visto('don_saro')) return punto('don_saro');
        return c('gruppo:isabella') ? porta('S') : punto('isabella');
      case 'bottega_pupi':
        return visto('mastro_turi') ? porta('E') : punto('mastro_turi');
      case 'armeria':
        return c('nino_conosciuto') ? porta('O') : punto('mastro_nino');
      case 'sott_scala':
      case 'sott_pupi':
        return tornando ? porta('N') : porta('S');
      case 'sott_fiume':
        return tornando ? porta('N') : !c('aiutante:sole') ? porta('O') : porta('E');
      case 'sott_sole':
        if (!c('aiutante:sole')) return punto('sole');
        if (!c('scavato_1')) return punto('scava_1');
        if (!c('scavato_2')) return punto('scava_2');
        return porta('E');
      case 'sott_colonne':
        return porta('S');
      case 'sott_sorgente':
        return visto('sorgente') ? porta('O') : punto('sorgente');
      case 'sott_turbine':
        return porta('N');
      case 'torre_faro':
        return stato.condizione('giubbotto') ? porta('S') : punto('st_capitano_ninu');
      case 'stretto_reti':
        return pres('stretto_barca') ? porta('S') : porta('E');
      case 'stretto_barca':
        return p.dialoghiVisti.has('st_sorgente') ? porta('O') : punto('st_sorgente');
      case 'stretto_faro':
      case 'stretto_cariddi':
        return porta('E');
      case 'stretto_grotta':
        return punto('st_colapesce');
      case 'stretto_spiaggia':
      case 'stretto_scogli':
        return porta('S');
      case 'fiumicino':
        return stato.condizione('permesso_custode') ? porta('S') : punto('sor_settimio');
      case 'porto_lago':
        return svelato ? porta('S') : !p.forzieri.has('porto_fontana') ? porta('O') : porta('E');
      case 'porto_fontana':
        return p.dialoghiVisti.has('fontana_porto') ? porta('E') : punto('fontana_porto');
      case 'porto_legione':
        return svelato ? porta('O') : porta('N');
      case 'porto_mosaico':
        return svelato ? porta('S') : punto('mosaico');
      default:
        return svelato ? porta('S') : porta('N');
    }
  }

  /** Percorso più breve sulla griglia (per il pilota automatico): restituisce il prossimo punto verso cui andare. */
  private prossimoPasso(da: { x: number; y: number }, a: { x: number; y: number }): { x: number; y: number } {
    const C = this.colonne;
    const R = this.righe;
    const sx = Phaser.Math.Clamp(Math.floor(da.x / T), 0, C - 1);
    const sy = Phaser.Math.Clamp(Math.floor((da.y + 6) / T), 0, R - 1);
    const tx = Phaser.Math.Clamp(Math.floor(a.x / T), 0, C - 1);
    const ty = Phaser.Math.Clamp(Math.floor((a.y + 6) / T), 0, R - 1);
    if (sx === tx && sy === ty) return a;
    const libera = (cx: number, cy: number) => (cx === tx && cy === ty) || !(SOLIDI + OGGETTI + 'N').includes(this.griglia[cy][cx]);
    const da0 = new Int32Array(C * R).fill(-1);
    const coda = [ty * C + tx];
    da0[ty * C + tx] = ty * C + tx;
    while (coda.length) {
      const i = coda.shift()!;
      if (i === sy * C + sx) break;
      const cx = i % C;
      const cy = Math.floor(i / C);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= C || ny >= R) continue;
        const j = ny * C + nx;
        if (da0[j] !== -1 || (!libera(nx, ny) && j !== sy * C + sx)) continue;
        da0[j] = i;
        coda.push(j);
      }
    }
    const prossima = da0[sy * C + sx];
    if (prossima === -1) return a;
    if (prossima === ty * C + tx) return a;
    return { x: (prossima % C) * T + T / 2, y: Math.floor(prossima / C) * T + T / 2 - 6 };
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
  private chiamaAiuto(time: number, chi: IdAiuto): void {
    if (time < this.aiutoPronto || this.fase !== 'gioco' || this.aiutoAttivo || chi === this.controllato || !this.aiutiDisponibili().includes(chi)) return;
    if (chi === 'sole' || chi === 'ciro') return this.chiamaCane(time, chi);
    const id = chi;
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
    const x = Phaser.Math.Clamp(capo.x + (capo.x > this.larghezza / 2 ? -18 : 18), T + 8, this.larghezza - T - 8);
    this.entraInCampo(id, x, capo.y + 2);
    this.scritta(x, capo.y - 20, `${NOMI[id]} arriva!`, 'font-verde', 1200);
    this.suona('magia');
    // appena arriva usa la sua abilità (gratis)
    this.time.delayedCall(250, () => {
      if (this.compagno === id) this.usaAbilita(e, this.time.now, false);
    });
  }

  /** Arriva il cane: corre verso i nemici; Sole li stordisce col colpo di coda, Ciro abbaia e li respinge. */
  private chiamaCane(time: number, id: 'sole' | 'ciro'): void {
    this.aiutoPronto = time + RICARICA_AIUTO;
    this.supportoFino = time + DURATA_AIUTO;
    const capo = this.eroi[this.controllato].spr;
    const x = Phaser.Math.Clamp(capo.x + (capo.x > this.larghezza / 2 ? -16 : 16), T + 8, this.larghezza - T - 8);
    const spr = this.physics.add.sprite(x, capo.y + 2, `eroe_${id}`, 0);
    (spr.body as Phaser.Physics.Arcade.Body).setSize(10, 6).setOffset(3, 9);
    spr.play(`${id}_corre`);
    this.physics.add.collider(spr, this.muri);
    const ombra = this.add.image(x, capo.y + 9, 'ombra');
    this.cane = { id, spr, ombra, prossimo: time + 300 };
    this.particelle.oro.explode(14, x, capo.y);
    this.scritta(x, capo.y - 20, `${NOMI_AIUTI[id]} arriva!`, 'font-verde', 1200);
    audio.effetto('abbaio');
  }

  private aggiornaCane(time: number): void {
    const c = this.cane!;
    const s = c.spr;
    s.setDepth(s.y + 8);
    c.ombra.setPosition(s.x, s.y + 8).setDepth(s.y + 7);
    const n = this.nemicoVicino(s.x, s.y, 400, false);
    const capo = this.eroi[this.controllato].spr;
    const meta = n ? n.spr : capo;
    const dx = meta.x - s.x;
    const dy = meta.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    const vicino = n ? d < 16 + n.raggio : d < 24;
    if (vicino) s.setVelocity(0, 0);
    else {
      const passo = this.prossimoPasso(s, meta);
      const v = new Phaser.Math.Vector2(passo.x - s.x, passo.y - s.y).normalize().scale(95);
      s.setVelocity(v.x, v.y);
    }
    if (Math.abs(dx) > 2) s.setFlipX(dx < 0);
    if (!n || time < c.prossimo || d > (c.id === 'ciro' ? 44 : 26)) return;
    c.prossimo = time + (c.id === 'ciro' ? 1600 : 1100);
    if (c.id === 'sole') {
      // colpo di coda: danno e stordimento a chi è vicino
      this.tweens.add({ targets: s, angle: 360, duration: 260, onComplete: () => s.setAngle(0) });
      this.particelle.oro.explode(10, s.x, s.y);
      for (const m of [...this.nemici])
        if (Phaser.Math.Distance.Between(m.spr.x, m.spr.y, s.x, s.y) < 28) {
          if (!BOSS.includes(m.tipo)) m.storditoFino = Math.max(m.storditoFino, time + 1500);
          this.colpisciNemico(m, 5, false, s.x, s.y, 120);
        }
    } else {
      // abbaio tonante: respinge tutti quelli intorno, i più piccoli scappano storditi
      audio.effetto('abbaio');
      const anello = this.add.circle(s.x, s.y, 8).setStrokeStyle(2, 0xfbf7ef).setDepth(4400);
      this.tweens.add({ targets: anello, radius: 52, alpha: 0, duration: 320, onComplete: () => anello.destroy() });
      for (const m of [...this.nemici])
        if (Phaser.Math.Distance.Between(m.spr.x, m.spr.y, s.x, s.y) < 52) {
          if (!BOSS.includes(m.tipo)) m.storditoFino = Math.max(m.storditoFino, time + 1000);
          this.colpisciNemico(m, 3, false, s.x, s.y, 220);
        }
    }
  }

  private congedaCane(): void {
    const c = this.cane;
    if (!c) return;
    this.cane = null;
    this.particelle.bianco.explode(14, c.spr.x, c.spr.y);
    c.spr.destroy();
    c.ombra.destroy();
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
    const lista = this.ondateLista[this.ondata - 1];
    this.annuncia(`Ondata ${this.ondata}/${this.ondateTotali}`);
    const capo = this.eroi[this.controllato].spr;
    // caselle libere lontane dal cugino (e non troppo vicine ai muri)
    const posti: [number, number][] = [];
    for (let cy = 4; cy < this.righe - 2; cy++)
      for (let cx = 2; cx < this.colonne - 2; cx++)
        if (this.griglia[cy][cx] === '.' && Phaser.Math.Distance.Between(cx * T + 8, cy * T + 8, capo.x, capo.y) > 80) posti.push([cx, cy]);
    Phaser.Utils.Array.Shuffle(posti);
    this.daComparire = lista.length;
    lista.forEach((tipo, i) => {
      const g = this.area.gorgo;
      const [px, py] =
        tipo === 'cariddi' && g ? [g.x * T, g.y * T] : tipo === 'centurione' || tipo === 'turbine' ? [Math.floor(this.colonne / 2) * T + T / 2, 6 * T + T / 2] : [posti[i % posti.length][0] * T + T / 2, posti[i % posti.length][1] * T + T / 2];
      this.time.delayedCall(400 + i * 220, () => this.comparsa(tipo, px, py));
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
    const scala = tipo === 'centurione' ? 2 : tipo === 'turbine' ? 1.5 : 1;
    spr.setScale(scala);
    const w = spr.width;
    const h = spr.height;
    const corpo = spr.body as Phaser.Physics.Arcade.Body;
    if (tipo === 'cariddi') {
      corpo.setSize(30, 22).setOffset((w - 30) / 2, (h - 22) / 2);
      corpo.immovable = true;
    } else if (tipo === 'turbine') {
      corpo.setSize(18, 10).setOffset((w - 18) / 2, h - 12);
    } else {
      const bw = Math.min(10, w - 2);
      corpo.setSize(bw, 6).setOffset((w - bw) / 2, h - 7);
    }
    corpo.pushable = !BOSS.includes(tipo);
    // gabbiani e meduse volano: passano sopra muri, scogli e acqua
    if (VOLANTI.includes(tipo)) corpo.checkCollision.none = true;
    const anim = ANIM_NEMICO[tipo];
    if (anim && this.anims.exists(anim)) spr.play(anim);
    const pv = Math.round(def.pv * diff.pvNemici);
    const n: Nemico = {
      tipo,
      spr,
      lampo: this.add.sprite(x, y, `${tex}_lampo`, 0).setScale(scala).setVisible(false),
      ombra: this.add.image(x, y, 'ombra').setScale(tipo === 'cariddi' ? 0.01 : scala * (tipo === 'pantegana' ? 0.8 : 1), scala),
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
    if (BOSS.includes(tipo)) {
      this.boss = n;
      this.scritta(x, y - 34, NOME_BOSS[tipo] ?? '', 'font-rosso', 1500);
      this.cameras.main.shake(250, 0.008);
    }
  }

  /** Altezza del "centro" di un nemico rispetto ai piedi (per mirare al corpo e non alle scarpe). */
  private centroY(n: Nemico): number {
    return n.tipo === 'pantegana' || n.tipo === 'granchio' || n.tipo === 'cariddi' || n.tipo === 'turbine' ? 0 : n.tipo === 'centurione' ? 6 : n.tipo === 'pupo_stregato' ? 5 : 2;
  }

  private aggiornaNemico(n: Nemico, time: number): void {
    const s = n.spr;
    const diff = DIFFICOLTA[this.difficolta];
    const e = this.eroeVicino(s.x, s.y);
    s.setDepth(s.y + s.displayHeight / 2);
    n.ombra.setPosition(s.x, s.y + s.displayHeight / 2 - 1).setDepth(s.depth - 1);
    n.lampo.setVisible(time < n.lampoFino).setPosition(s.x, s.y).setFrame(s.frame.name).setFlipX(s.flipX).setRotation(s.rotation).setDepth(s.depth + 0.2);
    const stordito = time < n.storditoFino;
    if (VOLANTI.includes(n.tipo)) {
      // chi vola resta dentro la stanza; l'ombra è più in basso (è in aria)
      s.x = Phaser.Math.Clamp(s.x, T + 4, this.larghezza - T - 4);
      s.y = Phaser.Math.Clamp(s.y, 3 * T + 4, this.altezza - T - 6);
      n.ombra.setPosition(s.x, s.y + s.displayHeight / 2 + (n.tipo === 'gabbiano' && time >= n.caricaFino ? 8 : 3));
    }
    n.stelle.setVisible(stordito).setPosition(s.x, s.y - s.displayHeight / 2 - 3).setDepth(s.depth + 1);
    if (time < n.spintaFino) {
      s.setVelocity(n.spinta.x, n.spinta.y);
      return;
    }
    if (stordito || !e || this.fase !== 'gioco') {
      s.setVelocity(0, 0);
      if (s.anims.isPlaying && ['legionario', 'centurione', 'granchio'].includes(n.tipo)) s.anims.stop();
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
      case 'granchio': {
        // cammina di lato: veloce in orizzontale, lento in verticale; da vicino, scatto con le chele
        if (time < n.caricaFino) {
          s.setVelocity(n.caricaDir.x * 150, n.caricaDir.y * 150);
          break;
        }
        if (preparando) {
          s.setVelocity(0, 0);
          break;
        }
        s.setVelocity((Math.abs(dx) > 4 ? Math.sign(dx) : 0) * n.vel, (Math.abs(dy) > 4 ? Math.sign(dy) * 0.45 : 0) * n.vel);
        s.anims.play('granchio_corre', true);
        if (time >= n.prossimoAttacco && d < 46) {
          n.preparaFino = time + 350;
          n.prossimoAttacco = time + DEF_NEMICI.granchio.cadenza * diff.cadenzaNemici;
          this.time.delayedCall(350, () => {
            if (!s.active || this.time.now < n.storditoFino) return;
            n.caricaDir.set(e.spr.x - s.x, e.spr.y - s.y).normalize();
            n.caricaFino = this.time.now + 260;
          });
        }
        break;
      }
      case 'gabbiano': {
        // gira intorno al cugino, poi si butta in picchiata
        if (time < n.caricaFino) {
          s.setVelocity(n.caricaDir.x * 175, n.caricaDir.y * 175);
          break;
        }
        if (preparando) {
          s.setVelocity(0, 0);
          break;
        }
        const v = new Phaser.Math.Vector2((-dy / d) * n.lato + (dx / d) * ((d - 58) / 30), (dx / d) * n.lato + (dy / d) * ((d - 58) / 30)).normalize();
        s.setVelocity(v.x * n.vel, v.y * n.vel);
        if (time >= n.prossimoAttacco && d < 120) {
          n.preparaFino = time + 450;
          n.prossimoAttacco = time + (DEF_NEMICI.gabbiano.cadenza + Math.random() * 800) * diff.cadenzaNemici;
          this.time.delayedCall(450, () => {
            if (!s.active || this.time.now < n.storditoFino) return;
            const b = this.eroeVicino(s.x, s.y);
            if (!b) return;
            n.caricaDir.set(b.spr.x - s.x, b.spr.y - s.y).normalize();
            n.caricaFino = this.time.now + 550;
            this.suona('mancato', 200);
          });
        }
        break;
      }
      case 'medusa': {
        // galleggia piano verso il cugino; ogni tanto una scossa tutto intorno
        if (preparando) s.setVelocity(0, 0);
        else s.setVelocity((dx / d) * n.vel + Math.sin(time / 400 + n.lato) * 8, (dy / d) * n.vel);
        if (time >= n.prossimoAttacco && d < 75) {
          n.preparaFino = time + 650;
          n.prossimoAttacco = time + DEF_NEMICI.medusa.cadenza * diff.cadenzaNemici;
          this.time.delayedCall(650, () => {
            if (!s.active || this.time.now < n.storditoFino) return;
            const anello = this.add.circle(s.x, s.y, 6).setStrokeStyle(2, 0xa7d8f0).setDepth(4400);
            this.tweens.add({ targets: anello, radius: 34, alpha: 0, duration: 300, onComplete: () => anello.destroy() });
            this.particelle.azzurro_chiaro.explode(10, s.x, s.y);
            for (const id of this.inCampo()) {
              const h = this.eroi[id];
              if (!h.ko && h.inCampo && Phaser.Math.Distance.Between(h.spr.x, h.spr.y, s.x, s.y) < 34) this.ferisciEroe(h, 1, s.x, s.y);
            }
          });
        }
        break;
      }
      case 'cariddi': {
        // non si muove: beve (risucchia verso il centro), spruzza gocce tutto intorno, chiama le meduse
        s.setVelocity(0, 0);
        s.rotation += time < n.caricaFino ? 0.1 : 0.02;
        if (time < n.caricaFino) {
          for (const id of this.inCampo()) {
            const h = this.eroi[id];
            if (h.ko || !h.inCampo) continue;
            const v = new Phaser.Math.Vector2(s.x - h.spr.x, s.y - h.spr.y);
            if (v.length() < 6) continue;
            v.normalize().scale(this.difficolta === 'facile' ? 42 : 58);
            const b = h.spr.body as Phaser.Physics.Arcade.Body;
            b.velocity.x += v.x;
            b.velocity.y += v.y;
          }
          if (Math.random() < 0.5) {
            const a = Math.random() * Math.PI * 2;
            this.particelle.azzurro_chiaro.emitParticleAt(s.x + Math.cos(a) * 50, s.y + Math.sin(a) * 50, 1);
          }
        }
        if (time >= n.prossimoAttacco) {
          n.attacchi++;
          n.preparaFino = time + 600;
          n.prossimoAttacco = time + DEF_NEMICI.cariddi.cadenza * diff.cadenzaNemici;
          const k = n.attacchi % 3;
          this.time.delayedCall(600, () => {
            if (!s.active || this.time.now < n.storditoFino || this.fase !== 'gioco') return;
            if (k === 1) {
              n.caricaFino = this.time.now + 1800;
              this.scritta(s.x, s.y - 30, 'GLU GLU GLU!', 'font-azzurro', 900);
            } else if (k === 2) {
              const q = this.difficolta === 'difficile' ? 14 : this.difficolta === 'facile' ? 8 : 10;
              const off = Math.random() * Math.PI;
              for (let j = 0; j < q; j++) {
                const a = off + (j / q) * Math.PI * 2;
                this.proiettileNemico(s.x, s.y, Math.cos(a), Math.sin(a), 85, 'goccia');
              }
            } else {
              const b = this.eroeVicino(s.x, s.y);
              if (b) {
                const base = Math.atan2(b.spr.y - s.y, b.spr.x - s.x);
                for (let j = -1; j <= 1; j++) this.proiettileNemico(s.x, s.y, Math.cos(base + j * 0.25), Math.sin(base + j * 0.25), 110, 'goccia');
              }
              if (this.nemici.length < 4) {
                this.daComparire++;
                this.comparsa('medusa', s.x + (Math.random() < 0.5 ? -40 : 40), s.y + 30);
              }
            }
          });
        }
        break;
      }
      case 'lapillo': {
        // sasso di fuoco: saltella verso il cugino a balzi
        const balzo = (time + n.lato * 300) % 700 < 380;
        s.setVelocity(balzo ? (dx / d) * n.vel * 1.5 : 0, balzo ? (dy / d) * n.vel * 1.5 : 0);
        break;
      }
      case 'scarrafuni': {
        // scarafaggio gigante: corre a zig-zag, ogni tanto si ferma un attimo
        const fermo = (time + n.lato * 500) % 1600 < 280;
        const zig = Math.sin(time / 90 + n.lato) * 0.7;
        s.setVelocity(fermo ? 0 : ((dx / d) - (dy / d) * zig) * n.vel, fermo ? 0 : ((dy / d) + (dx / d) * zig) * n.vel);
        break;
      }
      case 'vampata': {
        // fiamma che fluttua a distanza e lancia fiammelle a ventaglio
        let vx = 0;
        let vy = 0;
        if (!preparando) {
          const verso = d > 95 ? 1 : d < 55 ? -1 : 0;
          vx = (dx / d) * verso + (-dy / d) * n.lato * 0.5 + Math.sin(time / 300) * 0.2;
          vy = (dy / d) * verso + (dx / d) * n.lato * 0.5;
          const corpo = s.body as Phaser.Physics.Arcade.Body;
          if (corpo.blocked.left || corpo.blocked.right || corpo.blocked.up || corpo.blocked.down) n.lato = -n.lato;
        }
        s.setVelocity(vx * n.vel, vy * n.vel);
        if (time >= n.prossimoAttacco && d < 150 && this.inVista(s.x, s.y, e.spr.x, e.spr.y)) {
          n.preparaFino = time + 500;
          n.prossimoAttacco = time + (DEF_NEMICI.vampata.cadenza + Math.random() * 500) * diff.cadenzaNemici;
          this.time.delayedCall(500, () => {
            if (!s.active || this.time.now < n.storditoFino) return;
            const b = this.eroeVicino(s.x, s.y);
            if (!b) return;
            const base = Math.atan2(b.spr.y + 3 - s.y, b.spr.x - s.x);
            for (const k of [-1, 0, 1]) this.proiettileNemico(s.x, s.y, Math.cos(base + k * 0.32), Math.sin(base + k * 0.32), 90, 'fiammella');
            this.suona('fuoco', 150);
          });
        }
        break;
      }
      case 'pupo_stregato': {
        // pupo di Mastro Turi stregato: avanza con la spada e tira un fendente quando è vicino
        if (preparando) s.setVelocity(0, 0);
        else if (d > 16) s.setVelocity((dx / d) * n.vel, (dy / d) * n.vel);
        else s.setVelocity(0, 0);
        if (time >= n.prossimoAttacco && d < 30) {
          n.preparaFino = time + 420;
          n.prossimoAttacco = time + DEF_NEMICI.pupo_stregato.cadenza * diff.cadenzaNemici;
          this.time.delayedCall(420, () => {
            if (!s.active || this.time.now < n.storditoFino) return;
            const g = this.add.graphics().setDepth(4300);
            const a = Math.atan2(e.spr.y - s.y, e.spr.x - s.x);
            g.lineStyle(3, 0xfbf7ef, 0.9).beginPath().arc(s.x, s.y + 3, 18, a - 1, a + 1).strokePath();
            this.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() });
            this.suona('mancato', 100);
            for (const id of this.inCampo()) {
              const h = this.eroi[id];
              if (!h.ko && h.inCampo && Phaser.Math.Distance.Between(h.spr.x, h.spr.y, s.x, s.y + 3) < 26) this.ferisciEroe(h, 1, s.x, s.y);
            }
          });
        }
        break;
      }
      case 'turbine': {
        // vortice di sabbia rovente: vaga per la sala rimbalzando, spara anelli di sabbia e si lancia sul cugino
        if (time < n.caricaFino) {
          s.setVelocity(n.caricaDir.x * 150, n.caricaDir.y * 150);
          const corpo = s.body as Phaser.Physics.Arcade.Body;
          if (corpo.blocked.left || corpo.blocked.right || corpo.blocked.up || corpo.blocked.down) {
            n.caricaFino = 0;
            n.storditoFino = time + 800;
            this.cameras.main.shake(150, 0.006);
            this.particelle.terracotta.explode(14, s.x, s.y);
          }
          break;
        }
        if (Math.random() < 0.3) this.particelle.terracotta.emitParticleAt(s.x + (Math.random() - 0.5) * 30, s.y + 8, 1);
        if (preparando) s.setVelocity(0, 0);
        else {
          if (!n.caricaDir.lengthSq() || Math.random() < 0.01) n.caricaDir.set(Math.random() - 0.5, Math.random() - 0.5).normalize();
          const corpo = s.body as Phaser.Physics.Arcade.Body;
          if (corpo.blocked.left || corpo.blocked.right) n.caricaDir.x = -n.caricaDir.x;
          if (corpo.blocked.up || corpo.blocked.down) n.caricaDir.y = -n.caricaDir.y;
          s.setVelocity(n.caricaDir.x * n.vel + (dx / d) * 10, n.caricaDir.y * n.vel + (dy / d) * 10);
        }
        if (time >= n.prossimoAttacco) {
          n.attacchi++;
          n.preparaFino = time + 600;
          n.prossimoAttacco = time + DEF_NEMICI.turbine.cadenza * diff.cadenzaNemici;
          const k = n.attacchi % 3;
          this.time.delayedCall(600, () => {
            if (!s.active || this.time.now < n.storditoFino || this.fase !== 'gioco') return;
            if (k === 1) {
              // anello di sabbia
              const q = this.difficolta === 'difficile' ? 14 : this.difficolta === 'facile' ? 8 : 10;
              const off = Math.random() * Math.PI;
              for (let j = 0; j < q; j++) {
                const a = off + (j / q) * Math.PI * 2;
                this.proiettileNemico(s.x, s.y, Math.cos(a), Math.sin(a), 80, 'granello');
              }
              this.scritta(s.x, s.y - 26, 'SSSSS!', 'font-oro', 700);
            } else if (k === 2) {
              // spirale: tre raffiche ruotate
              for (let r = 0; r < 3; r++)
                this.time.delayedCall(r * 220, () => {
                  if (!s.active) return;
                  for (let j = 0; j < 4; j++) {
                    const a = (j / 4) * Math.PI * 2 + r * 0.4;
                    this.proiettileNemico(s.x, s.y, Math.cos(a), Math.sin(a), 95, 'granello');
                  }
                });
            } else {
              // si lancia sul cugino
              const b = this.eroeVicino(s.x, s.y);
              if (!b) return;
              n.caricaDir.set(b.spr.x - s.x, b.spr.y - s.y).normalize();
              n.caricaFino = this.time.now + 650;
            }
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
      // Cariddi fa male solo mentre risucchia: nelle pause chi combatte corpo a corpo può colpirla da vicino
      const tocca = ['pantegana', 'centurione', 'granchio', 'medusa', 'lapillo', 'scarrafuni', 'turbine'].includes(n.tipo) || ((n.tipo === 'gabbiano' || n.tipo === 'cariddi') && time < n.caricaFino);
      if (dist < n.raggio + 5 && tocca) this.ferisciEroe(h, 1, s.x, s.y);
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
    this.autoColpo = this.time.now;
    n.pv -= danno;
    n.lampoFino = this.time.now + 70;
    this.scritta(n.spr.x + (Math.random() * 8 - 4), n.spr.y - n.spr.displayHeight / 2 - 4, `${danno}`, critico ? 'font-rosso' : 'font-chiaro');
    if (critico) this.scritta(n.spr.x, n.spr.y - n.spr.displayHeight / 2 - 13, 'CRITICO!', 'font-oro');
    if (forzaSpinta && !BOSS.includes(n.tipo)) {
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
    const COLORE: Partial<Record<TipoNemico, string>> = { anfora: 'terracotta', pantegana: 'grigio_pietra', gabbiano: 'bianco', medusa: 'rosa', cariddi: 'azzurro_chiaro', lapillo: 'arancio', vampata: 'arancio', scarrafuni: 'grigio_pietra', pupo_stregato: 'oro', turbine: 'terracotta' };
    const colore = COLORE[n.tipo] ?? 'rosso';
    this.particelle[colore].explode(BOSS.includes(n.tipo) ? 40 : 16, s.x, s.y);
    this.particelle.bianco.explode(6, s.x, s.y);
    const [a, b] = DEF_NEMICI[n.tipo].monete;
    const monete = a + Math.floor(Math.random() * (b - a + 1));
    for (let k = 0; k < monete; k++) this.lascia('moneta', s.x, s.y);
    if (Math.random() < (BOSS.includes(n.tipo) ? 1 : 0.35)) this.lascia('energia', s.x, s.y);
    // Cariddi sconfitta: il gorgo si ferma
    if (n.tipo === 'cariddi' && this.gorgo) this.tweens.killTweensOf(this.gorgo);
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
    this.partita.ripulite.add(this.area.id);
    this.annuncia('Stanza ripulita!', 'font-oro');
    this.suona('livello');
    this.creaForziere(true);
    this.time.delayedCall(700, () => {
      this.aggiornaPorte();
      if (this.area.dialogoDopo && !this.partita.dialoghiVisti.has(this.area.dialogoDopo)) this.time.delayedCall(500, () => void this.parla(this.area.dialogoDopo!));
    });
  }

  private controllaForziere(): void {
    const e = this.eroi[this.controllato];
    if (e.ko || !this.forziere || this.forziereAperto) return;
    if (Phaser.Math.Distance.Between(e.spr.x, e.spr.y, this.forziere.x, this.forziere.y) >= 14) return;
    const f = this.forziere;
    this.forziereAperto = true;
    this.partita.forzieri.add(this.area.id);
    f.setFrame(1);
    this.suona('forziere');
    if (this.area.forziere?.premio === 'vita') {
      // un cuore in più per tutta la partita (l'elmo di bronzo, il corallo portafortuna)
      this.partita.pvMax++;
      e.pvMax++;
      e.pv = Math.min(e.pvMax, e.pv + 1);
      const c = this.add.image(f.x, f.y - 8, 'cuore').setScale(2).setDepth(4800);
      this.tweens.add({ targets: c, y: f.y - 30, alpha: 0, duration: 1400, onComplete: () => c.destroy() });
      this.scritta(f.x, f.y - 22, `${this.area.forziere.nome ?? 'Tesoro'}: vita +1!`, 'font-oro', 1800);
      for (let k = 0; k < 4; k++) this.lascia('moneta', f.x, f.y - 4);
    } else {
      for (let k = 0; k < 12; k++) this.lascia('moneta', f.x, f.y - 4);
      this.lascia('energia', f.x, f.y - 4);
      this.scritta(f.x, f.y - 16, 'Un forziere pieno!', 'font-oro', 1400);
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
    if (cy < 0 || cy >= this.righe || cx < 0 || cx >= this.colonne) return true;
    const ch = this.griglia[cy][cx];
    if (!SOLIDI_PROIETTILI.includes(ch)) return false;
    // colonne, bracieri, casse e vasi occupano solo la parte bassa della casella
    if ('crbxvTlnN'.includes(ch)) return y - cy * T > 3;
    return true;
  }

  private inVista(x0: number, y0: number, x1: number, y1: number): boolean {
    const d = Math.hypot(x1 - x0, y1 - y0);
    const passi = Math.ceil(d / 6);
    for (let i = 1; i < passi; i++) {
      const t = i / passi;
      const ch = this.griglia[Math.floor((y0 + (y1 - y0) * t) / T)]?.[Math.floor((x0 + (x1 - x0) * t) / T)];
      if (ch === undefined || COPRONO.includes(ch)) return false;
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
            if (stato.dati) stato.dati.tari++;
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
    const sx = Math.round(Phaser.Math.Clamp(x - s.width / 2, 2, this.larghezza - s.width - 2));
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
