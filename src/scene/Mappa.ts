// Scena di esplorazione: mappa a tile, gruppo, NPC, forzieri, uscite verso altre mappe.
import Phaser from 'phaser';
import { TILE } from '../config';
import { MAPPE, OGGETTI, TILE as DEF_TILE, nomeOggetto } from '../dati';
import { indiceTile, tileSolidi } from '../grafica/tile';
import { testo } from '../grafica/font';
import { hexDi } from '../grafica/palette';
import { Eroe } from '../oggetti/Eroe';
import { direzioneVerso, Figura, SPOSTAMENTO } from '../oggetti/Figura';
import { trovaPercorso, type Punto } from '../sistemi/percorso';
import { stato } from '../sistemi/stato';
import { audio } from '../sistemi/audio';
import type { DefinizioneMappa, DefinizioneNemicoMappa, DefinizioneNpc, Direzione, Uscita } from '../tipi';
import type { DatiAvvioBattaglia } from './Battaglia';
import type { Comandi } from './Comandi';
import { toccoConsumato, type Dialogo } from './Dialogo';

interface Npc {
  def: DefinizioneNpc;
  figura: Figura;
}

/** Nemico visibile sulla mappa: toccandolo (o se ti raggiunge) inizia la battaglia. */
interface NemicoMappa {
  def: DefinizioneNemicoMappa;
  img: Phaser.GameObjects.Image;
  tx: number;
  ty: number;
  inMovimento: boolean;
}

interface Decorazione {
  def: DefinizioneMappa['decorazioni'][number];
  img: Phaser.GameObjects.Image;
}

interface Forziere {
  id: string;
  x: number;
  y: number;
  oggetto: string;
  quantita: number;
  img: Phaser.GameObjects.Image;
}

export class Mappa extends Phaser.Scene {
  private mappa!: DefinizioneMappa;
  private solidi: boolean[][] = [];
  private bancone: boolean[][] = [];
  private larghezza = 0;
  private altezza = 0;
  private eroe!: Eroe;
  private comandi!: Comandi;
  private dialogo!: Dialogo;
  private npc: Npc[] = [];
  private forzieri: Forziere[] = [];
  private percorso: Punto[] = [];
  private interazioneInAttesa: Punto | null = null;
  private segnaposto!: Phaser.GameObjects.Rectangle;
  private avviso?: Phaser.GameObjects.Container;
  /** true durante dialoghi, cambi di mappa e menu: l'eroe non si muove. */
  private occupato = false;
  private intro = false;
  private ultimoAvvisoUscita = -Infinity;
  private strato!: Phaser.Tilemaps.TilemapLayer;
  private decorazioni: Decorazione[] = [];
  private nemici: NemicoMappa[] = [];
  private nemicoInBattaglia: NemicoMappa | null = null;
  /** Dopo una fuga i nemici lasciano in pace il gruppo per qualche secondo. */
  private tregua = 0;
  private velo?: Phaser.GameObjects.Rectangle;
  /** Viaggio chiesto da un dialogo (evento "viaggio:..."): parte quando il dialogo finisce. */
  private viaggioInAttesa: Uscita | null = null;

  constructor() {
    super('Mappa');
  }

  private prova?: { nemici: string[]; boss: boolean };
  /** Dopo un cambio di zona si ignora la croce finché non viene lasciata
   *  (altrimenti chi tiene premuto finisce sull'uscita vicina e torna indietro). */
  private attendiRilascio = true;

  init(dati: { intro?: boolean; prova?: { nemici: string[]; boss: boolean } }): void {
    this.intro = !!dati.intro;
    this.prova = dati.prova;
    this.mappa = MAPPE[stato.d.mappa] ?? MAPPE.catania;
    this.npc = [];
    this.forzieri = [];
    this.decorazioni = [];
    this.nemici = [];
    this.nemicoInBattaglia = null;
    this.tregua = 0;
    this.percorso = [];
    this.interazioneInAttesa = null;
    this.occupato = false;
  }

  create(): void {
    this.attendiRilascio = true;
    const m = this.mappa;
    this.altezza = m.righe.length;
    this.larghezza = m.righe[0].length;
    this.comandi = this.scene.get('Comandi') as Comandi;
    this.dialogo = this.scene.get('Dialogo') as Dialogo;

    // ---- Tilemap: ogni carattere della mappa diventa l'indice del tile corrispondente
    const indici = m.righe.map((riga, y) => [...riga].map((_, x) => this.indiceIn(x, y)));
    this.solidi = indici.map((riga) => riga.map((i) => tileSolidi.has(i)));
    this.bancone = m.righe.map((riga) => [...riga].map((car) => !!DEF_TILE[m.legenda[car]]?.bancone));
    const tilemap = this.make.tilemap({ data: indici, tileWidth: TILE, tileHeight: TILE });
    const tileset = tilemap.addTilesetImage('tileset', 'tileset', TILE, TILE, 0, 0)!;
    this.strato = tilemap.createLayer(0, tileset, 0, 0)!.setDepth(-1000);

    // ---- Decorazioni (es. U Liotru, i pupi): ordinate in profondità con la loro base
    for (const d of m.decorazioni) {
      const img = this.add.image(d.x * TILE, (d.y + 1) * TILE, d.sprite).setOrigin(0, 1);
      img.setDepth(img.y - 4);
      if (d.animazione) {
        let k = 0;
        this.time.addEvent({ delay: 220, loop: true, callback: () => img.setTexture(d.animazione![++k % d.animazione!.length]) });
      }
      this.decorazioni.push({ def: d, img });
    }

    // ---- Forzieri
    for (const f of m.forzieri ?? []) {
      const aperto = stato.condizione(`forziere:${f.id}`);
      const img = this.add.image(f.x * TILE, f.y * TILE, aperto ? 'forziere_aperto' : 'forziere').setOrigin(0);
      img.setDepth((f.y + 1) * TILE - 3);
      this.forzieri.push({ ...f, img });
    }

    // ---- NPC (quelli con una condizione compaiono solo se è vera)
    for (const def of m.npc ?? []) {
      if (def.condizione && !stato.condizione(def.condizione)) continue;
      const figura = new Figura(this, def.id, def.x, def.y);
      figura.gira(def.direzione);
      this.npc.push({ def, figura });
    }
    this.time.addEvent({ delay: 1500, loop: true, callback: () => this.muoviNpc() });

    // ---- Nemici visibili (quelli già sconfitti non tornano)
    for (const def of m.nemici ?? []) this.creaNemico(def);
    this.time.addEvent({ delay: 450, loop: true, callback: () => this.muoviNemici() });

    // ---- Gruppo: il primo è il capofila, gli altri lo seguono
    const d = stato.d;
    this.eroe = new Eroe(
      this,
      d.gruppo[0],
      d.x,
      d.y,
      (x, y) => this.libero(x, y),
      () => this.prossimaDirezione(),
      () => this.arrivato(),
    );
    for (const id of d.gruppo.slice(1)) this.eroe.aggiungiSeguace(id);
    this.eroe.gira(d.direzione);
    for (const s of this.eroe.seguaci) s.gira(d.direzione);

    // ---- Telecamera (le mappe più piccole dello schermo, come gli interni, restano centrate)
    const cam = this.cameras.main;
    const mw = this.larghezza * TILE;
    const mh = this.altezza * TILE;
    const ox = Math.max(0, (this.scale.width - mw) / 2);
    const oy = Math.max(0, (this.scale.height - mh) / 2);
    cam.setBounds(-Math.round(ox), -Math.round(oy), Math.max(mw, this.scale.width), Math.max(mh, this.scale.height));
    cam.startFollow(this.eroe.sprite, true, 1, 1, 0, 20);
    cam.setBackgroundColor(hexDi('k')!);
    cam.fadeIn(250, 27, 22, 34);

    // ---- Segnaposto per il "tocca per andare"
    this.segnaposto = this.add
      .rectangle(0, 0, TILE - 2, TILE - 2)
      .setStrokeStyle(1, 0xffd84a)
      .setOrigin(0)
      .setVisible(false)
      .setDepth(-500);

    // ---- Comandi
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.toccoMappa(p));
    this.comandi.events.on('azione', this.azione, this);
    this.comandi.events.on('menu', this.apriMenu, this);
    this.events.once('shutdown', () => {
      this.comandi.events.off('azione', this.azione, this);
      this.comandi.events.off('menu', this.apriMenu, this);
    });
    this.comandi.setAttivo(true);

    // ---- Buio (es. sotterranei prima di accendere le torce)
    this.velo = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x1b1622, 0.82).setOrigin(0).setScrollFactor(0).setDepth(5000);
    this.aggiornaCondizioni();

    audio.musica(m.musica ?? null);
    stato.imposta(`visto:${m.id}`);
    stato.salvaAuto();
    const arrivo = m.allArrivo?.find((a) => stato.condizione(a.condizione));
    if (this.prova) {
      // Battaglia di prova (?battaglia=...)
      const p = this.prova;
      this.prova = undefined;
      const img = this.add.image(-50, -50, p.nemici[0]).setVisible(false);
      this.time.delayedCall(300, () =>
        void this.avviaBattaglia({ def: { id: 'prova', x: -9, y: -9, sprite: p.nemici[0], gruppo: p.nemici, boss: p.boss }, img, tx: -9, ty: -9, inMovimento: false }),
      );
    } else if (this.intro) {
      this.time.delayedCall(400, () => this.avviaDialogo('intro'));
    } else if (arrivo) {
      this.time.delayedCall(450, () => this.avviaDialogo(arrivo.dialogo));
    } else {
      this.mostraAvviso(m.nome, 2200);
    }
  }

  /** Indice del tile in (x, y), tenendo conto delle modifiche attive (scale che si aprono, torce accese...). */
  private indiceIn(x: number, y: number): number {
    const m = this.mappa;
    const car = m.righe[y][x];
    let nome = m.legenda[car];
    for (const s of m.sostituzioni ?? []) if (s.car === car && stato.condizione(s.condizione)) nome = s.tile;
    for (const mod of m.modifiche ?? []) if (mod.x === x && mod.y === y && stato.condizione(mod.condizione)) nome = mod.tile;
    const i = nome !== undefined ? indiceTile.get(nome) : undefined;
    if (i === undefined) throw new Error(`Mappa ${m.id}: carattere "${car}" sconosciuto in (${x},${y})`);
    return i;
  }

  /** Dopo un dialogo qualcosa può essere cambiato: aggiorna tile, decorazioni, persone, nemici e buio. */
  private aggiornaCondizioni(): void {
    const m = this.mappa;
    const celle = new Set<string>();
    for (const s of m.sostituzioni ?? []) m.righe.forEach((r, y) => [...r].forEach((c, x) => c === s.car && celle.add(`${x},${y}`)));
    for (const mod of m.modifiche ?? []) celle.add(`${mod.x},${mod.y}`);
    for (const c of celle) {
      const [x, y] = c.split(',').map(Number);
      const i = this.indiceIn(x, y);
      if (this.strato.getTileAt(x, y)?.index !== i) this.strato.putTileAt(i, x, y);
      this.solidi[y][x] = tileSolidi.has(i);
    }
    for (const d of this.decorazioni) d.img.setVisible(!d.def.condizione || stato.condizione(d.def.condizione));
    // Persone che compaiono o spariscono
    for (const def of m.npc ?? []) {
      const deve = !def.condizione || stato.condizione(def.condizione);
      const i = this.npc.findIndex((n) => n.def === def);
      if (deve && i < 0 && !stato.d.gruppo.includes(def.id)) {
        const figura = new Figura(this, def.id, def.x, def.y);
        figura.gira(def.direzione);
        this.npc.push({ def, figura });
      } else if (!deve && i >= 0) {
        this.npc[i].figura.distruggi();
        this.npc.splice(i, 1);
      }
    }
    for (const def of m.nemici ?? []) if (!this.nemici.some((n) => n.def === def)) this.creaNemico(def);
    this.velo?.setVisible(!!m.buio && stato.condizione(m.buio));
  }

  // =====================================================================
  // Nemici sulla mappa
  // =====================================================================

  private flagNemico(def: DefinizioneNemicoMappa): string {
    return `nemico:${this.mappa.id}:${def.id}`;
  }

  private creaNemico(def: DefinizioneNemicoMappa): void {
    if (stato.condizione(this.flagNemico(def))) return;
    if (def.condizione && !stato.condizione(def.condizione)) return;
    const img = this.add.image(def.x * TILE + TILE / 2, (def.y + 1) * TILE, def.sprite).setOrigin(0.5, 1);
    img.setDepth(img.y - 2);
    // Sulla mappa i nemici "respirano" saltellando un po'
    this.tweens.add({ targets: img, scaleY: 0.9, yoyo: true, repeat: -1, duration: 300 + Math.random() * 200 });
    this.nemici.push({ def, img, tx: def.x, ty: def.y, inMovimento: false });
  }

  private nemicoIn(x: number, y: number): NemicoMappa | undefined {
    return this.nemici.find((n) => n.tx === x && n.ty === y);
  }

  /** I nemici che inseguono si avvicinano quando il gruppo è a 4 passi o meno. */
  private muoviNemici(): void {
    if (this.occupato || this.time.now < this.tregua) return;
    for (const n of this.nemici) {
      if (n.inMovimento) continue;
      const dx = this.eroe.tx - n.tx;
      const dy = this.eroe.ty - n.ty;
      const dist = Math.abs(dx) + Math.abs(dy);
      if (dist === 1 && !this.eroe.inMovimento && n.def.movimento === 'insegue') {
        this.avviaBattaglia(n);
        return;
      }
      let passo: [number, number] | null = null;
      if (n.def.movimento === 'insegue' && dist <= 4) {
        const prima: [number, number] = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
        const seconda: [number, number] = Math.abs(dx) >= Math.abs(dy) ? [0, Math.sign(dy)] : [Math.sign(dx), 0];
        for (const p of [prima, seconda]) {
          if ((p[0] || p[1]) && this.nemicoPuoAndare(n, n.tx + p[0], n.ty + p[1])) {
            passo = p;
            break;
          }
        }
      } else if (n.def.movimento !== 'fermo' && Math.random() < 0.3) {
        const p = Phaser.Utils.Array.GetRandom(Object.values(SPOSTAMENTO)) as [number, number];
        if (Math.abs(n.tx + p[0] - n.def.x) <= 2 && Math.abs(n.ty + p[1] - n.def.y) <= 2 && this.nemicoPuoAndare(n, n.tx + p[0], n.ty + p[1])) passo = p;
      }
      if (passo) this.muoviNemico(n, n.tx + passo[0], n.ty + passo[1]);
    }
  }

  private nemicoPuoAndare(n: NemicoMappa, x: number, y: number): boolean {
    if (!this.libero(x, y) || this.eroe.occupa(x, y)) return false;
    if (this.uscitaIn(x, y, 'calpesta')) return false;
    return Math.abs(x - n.def.x) <= 6 && Math.abs(y - n.def.y) <= 6;
  }

  private muoviNemico(n: NemicoMappa, x: number, y: number): void {
    n.tx = x;
    n.ty = y;
    n.inMovimento = true;
    if (x !== n.img.x / TILE) n.img.setFlipX(x * TILE + TILE / 2 < n.img.x);
    this.tweens.add({
      targets: n.img,
      x: x * TILE + TILE / 2,
      y: (y + 1) * TILE,
      duration: 260,
      onUpdate: () => n.img.setDepth(n.img.y - 2),
      onComplete: () => (n.inMovimento = false),
    });
  }

  /** Inizia la battaglia contro un nemico della mappa (con il dialogo prima, se è un boss). */
  private async avviaBattaglia(n: NemicoMappa): Promise<void> {
    if (this.occupato || this.nemicoInBattaglia) return;
    // Nemico debole e Ciro nel gruppo: si può farlo scappare con un abbaio
    if (n.def.debole && stato.condizione('aiutante:ciro')) {
      await this.avviaDialogo('ciro_abbaia');
      if (stato.condizione('ciro_scaccia')) {
        stato.imposta('ciro_scaccia', false);
        this.scappa(n);
        return;
      }
      if (this.occupato) return;
    }
    if (n.def.dialogoPrima) {
      await this.avviaDialogo(n.def.dialogoPrima);
      // Una scelta nel dialogo può evitare lo scontro (es. Carla passa di nascosto)
      if (stato.condizione('evita_scontro')) {
        stato.imposta('evita_scontro', false);
        this.evitato(n);
        return;
      }
      if (this.occupato) return;
    }
    this.occupato = true;
    this.percorso = [];
    this.interazioneInAttesa = null;
    this.segnaposto.setVisible(false);
    this.avviso?.destroy();
    this.comandi.setAttivo(false);
    this.nemicoInBattaglia = n;
    stato.salvaAuto();
    const istantanea = JSON.stringify(stato.d);
    stato.primaDellaBattaglia = istantanea;
    const dati: DatiAvvioBattaglia = {
      nemici: n.def.gruppo,
      boss: !!n.def.boss,
      sfondo: this.mappa.sfondoBattaglia ?? 'piazza',
      istantanea,
    };
    // Transizione: il nemico lampeggia, poi si entra in battaglia
    this.tweens.add({ targets: n.img, alpha: 0.2, yoyo: true, repeat: 2, duration: 70 });
    this.cameras.main.flash(300, 255, 255, 255);
    this.time.delayedCall(350, () => {
      this.scene.pause();
      this.scene.launch('Battaglia', dati);
      this.scene.bringToTop('Battaglia');
    });
  }

  /** Il nemico scappa via (abbaio di Ciro): niente battaglia, niente esperienza. */
  private scappa(n: NemicoMappa): void {
    audio.effetto('abbaio');
    stato.imposta(this.flagNemico(n.def));
    this.nemici = this.nemici.filter((x) => x !== n);
    this.tweens.killTweensOf(n.img);
    const dx = Math.sign(n.tx - this.eroe.tx) || 1;
    const dy = Math.sign(n.ty - this.eroe.ty);
    this.tweens.add({
      targets: n.img,
      x: n.img.x + dx * TILE * 3,
      y: n.img.y + dy * TILE * 3,
      alpha: 0,
      duration: 500,
      onComplete: () => n.img.destroy(),
    });
    this.mostraAvviso('Scappato a gambe levate!', 1500);
    stato.salvaAuto();
  }

  /** Scontro evitato con una scelta nel dialogo: il nemico sparisce piano, senza esperienza.
   *  Il dialogo "dopo" parte lo stesso (la storia va avanti in tutti e due i casi). */
  private evitato(n: NemicoMappa): void {
    stato.imposta(this.flagNemico(n.def));
    this.nemici = this.nemici.filter((x) => x !== n);
    this.tweens.killTweensOf(n.img);
    this.tweens.add({ targets: n.img, alpha: 0, duration: 700, onComplete: () => n.img.destroy() });
    stato.salvaAuto();
    if (n.def.dialogoDopo) this.time.delayedCall(750, () => void this.avviaDialogo(n.def.dialogoDopo!));
  }

  /** Chiamata dalla scena Battaglia quando finisce (vittoria o fuga). */
  fineBattaglia(esito: 'vittoria' | 'fuga'): void {
    this.scene.resume();
    this.cameras.main.fadeIn(250, 27, 22, 34);
    audio.musica(this.mappa.musica ?? null);
    const n = this.nemicoInBattaglia;
    this.nemicoInBattaglia = null;
    stato.primaDellaBattaglia = null; // da qui il salvataggio automatico torna a salvare lo stato attuale
    this.occupato = false;
    this.comandi.setAttivo(true);
    if (esito === 'vittoria' && n) {
      stato.imposta(this.flagNemico(n.def));
      this.tweens.killTweensOf(n.img);
      n.img.destroy();
      this.nemici = this.nemici.filter((x) => x !== n);
      stato.salvaAuto();
      if (n.def.dialogoDopo) this.time.delayedCall(300, () => void this.avviaDialogo(n.def.dialogoDopo!));
    } else {
      this.tregua = this.time.now + 3000;
      stato.salvaAuto();
    }
  }

  update(_t: number, delta: number): void {
    stato.d.tempo += delta / 1000;
    if (this.occupato || this.eroe.inMovimento) return;
    const dir = this.prossimaDirezione();
    if (dir && !this.eroe.passo(dir)) {
      this.percorso = [];
      this.segnaposto.setVisible(false);
      // Si va addosso a un nemico: battaglia!
      const [dx, dy] = SPOSTAMENTO[dir];
      const n = this.nemicoIn(this.eroe.tx + dx, this.eroe.ty + dy);
      if (n && this.time.now >= this.tregua) {
        void this.avviaBattaglia(n);
        return;
      }
      this.provaUscitaDalBordo(dir);
    }
  }

  // =====================================================================
  // Movimento
  // =====================================================================

  /** Decide la prossima direzione: la croce ha la precedenza sul percorso toccato. */
  private prossimaDirezione(): Direzione | null {
    if (this.occupato) return null;
    const dir = this.comandi.direzioneCorrente();
    if (this.attendiRilascio) {
      if (dir) return null;
      this.attendiRilascio = false;
    }
    if (dir) {
      this.percorso = [];
      this.interazioneInAttesa = null;
      this.segnaposto.setVisible(false);
      return dir;
    }
    const prossimo = this.percorso.shift();
    if (!prossimo) {
      this.segnaposto.setVisible(false);
      // Percorso finito: se avevamo toccato qualcuno, ci parliamo.
      if (this.interazioneInAttesa) {
        const t = this.interazioneInAttesa;
        this.interazioneInAttesa = null;
        this.time.delayedCall(0, () => {
          this.eroe.gira(direzioneVerso(t.x - this.eroe.tx, t.y - this.eroe.ty));
          this.interagisci(t.x, t.y);
        });
      }
      return null;
    }
    return direzioneVerso(prossimo.x - this.eroe.tx, prossimo.y - this.eroe.ty);
  }

  private dentro(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.larghezza && y < this.altezza;
  }

  private npcIn(x: number, y: number): Npc | undefined {
    return this.npc.find((n) => n.figura.tx === x && n.figura.ty === y);
  }

  private forziereIn(x: number, y: number): Forziere | undefined {
    return this.forzieri.find((f) => f.x === x && f.y === y);
  }

  /** Un tile è libero se non è solido e non c'è un NPC, un nemico o un forziere. */
  private libero(x: number, y: number): boolean {
    if (!this.dentro(x, y) || this.solidi[y][x]) return false;
    return !this.npcIn(x, y) && !this.forziereIn(x, y) && !this.nemicoIn(x, y) && !this.decorazioneSolidaIn(x, y);
  }

  private decorazioneSolidaIn(x: number, y: number): boolean {
    // Una decorazione solida occupa tutta la sua larghezza sulla riga dove poggia (es. il carretto)
    return this.decorazioni.some(
      (d) => d.def.solida && d.img.visible && d.def.y === y && x >= d.def.x && x < d.def.x + Math.ceil(d.img.width / TILE),
    );
  }

  private uscitaIn(x: number, y: number, attivazione: Uscita['attivazione']): Uscita | undefined {
    return this.mappa.uscite?.find(
      (u) =>
        u.attivazione === attivazione &&
        x >= u.x1 &&
        x <= u.x2 &&
        y >= u.y1 &&
        y <= u.y2 &&
        (!u.condizione || stato.condizione(u.condizione)),
    );
  }

  /** Chiamata quando l'eroe arriva su un tile. Restituisce false se deve fermarsi. */
  private arrivato(): boolean {
    const d = stato.d;
    d.x = this.eroe.tx;
    d.y = this.eroe.ty;
    d.direzione = this.eroe.direzione;
    const u = this.uscitaIn(this.eroe.tx, this.eroe.ty, 'calpesta');
    if (u) {
      this.usaUscita(u);
      return false;
    }
    return !this.occupato;
  }

  /** L'eroe prova a uscire dal bordo della mappa. */
  private provaUscitaDalBordo(dir: Direzione): void {
    const [dx, dy] = SPOSTAMENTO[dir];
    if (this.dentro(this.eroe.tx + dx, this.eroe.ty + dy)) return;
    const u = this.uscitaIn(this.eroe.tx, this.eroe.ty, 'bordo');
    if (u?.verso) {
      this.usaUscita(u);
      return;
    }
    if (this.time.now - this.ultimoAvvisoUscita < 2500) return;
    this.ultimoAvvisoUscita = this.time.now;
    this.mostraAvviso(u?.messaggio ?? 'Da qui non si passa.', 2000);
  }

  private usaUscita(u: Uscita): void {
    if (!u.verso || !u.arrivo) {
      if (u.messaggio) this.mostraAvviso(u.messaggio, 2000);
      return;
    }
    this.occupato = true;
    this.percorso = [];
    const d = stato.d;
    d.mappa = u.verso;
    d.x = u.arrivo.x;
    d.y = u.arrivo.y;
    d.direzione = u.arrivo.direzione;
    this.cameras.main.fadeOut(200, 27, 22, 34);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({}));
  }

  /** Gli NPC che "vagano" fanno ogni tanto un passo a caso, senza allontanarsi troppo. */
  private muoviNpc(): void {
    if (this.occupato) return;
    for (const n of this.npc) {
      if (n.def.movimento !== 'vaga' || n.figura.inMovimento || Math.random() < 0.5) continue;
      const dirs: Direzione[] = ['su', 'giu', 'sinistra', 'destra'];
      const dir = dirs[Math.floor(Math.random() * 4)];
      const [dx, dy] = SPOSTAMENTO[dir];
      const nx = n.figura.tx + dx;
      const ny = n.figura.ty + dy;
      const vicino = Math.abs(nx - n.def.x) <= 2 && Math.abs(ny - n.def.y) <= 2;
      const vicinoEroe = Math.abs(nx - this.eroe.tx) + Math.abs(ny - this.eroe.ty) <= 1;
      if (vicino && !vicinoEroe && this.libero(nx, ny) && !this.eroe.occupa(nx, ny)) n.figura.vaiA(nx, ny);
      else n.figura.gira(dir);
    }
  }

  // =====================================================================
  // Interazioni
  // =====================================================================

  /** Pulsante A: interagisce con il tile davanti all'eroe. */
  private azione(): void {
    if (this.occupato || this.eroe.inMovimento) return;
    const [dx, dy] = SPOSTAMENTO[this.eroe.direzione];
    if (this.interagisci(this.eroe.tx + dx, this.eroe.ty + dy)) return;
    // Niente davanti: si guarda il tile sotto i piedi (es. la sabbia dove Sole può scavare)
    const sotto = this.mappa.interazioni?.find((i) => this.eroe.tx >= i.x1 && this.eroe.tx <= i.x2 && this.eroe.ty >= i.y1 && this.eroe.ty <= i.y2);
    if (sotto && !this.occupato) void this.avviaDialogo(sotto.dialogo);
  }

  /** Interagisce con quello che c'è nel tile (x, y): NPC, forziere, oggetto della mappa. */
  private interagisci(x: number, y: number): boolean {
    if (this.occupato) return false;
    const n = this.npcIn(x, y);
    if (n) {
      n.figura.gira(direzioneVerso(this.eroe.tx - x, this.eroe.ty - y));
      void this.avviaDialogo(n.def.dialogo);
      return true;
    }
    const f = this.forziereIn(x, y);
    if (f) {
      this.apriForziere(f);
      return true;
    }
    const nem = this.nemicoIn(x, y);
    if (nem) {
      void this.avviaBattaglia(nem);
      return true;
    }
    // Bancone: si parla con chi sta dall'altra parte
    if (this.dentro(x, y) && this.bancone[y][x]) {
      const n2 = this.npcIn(x + Math.sign(x - this.eroe.tx), y + Math.sign(y - this.eroe.ty));
      if (n2) {
        n2.figura.gira(direzioneVerso(this.eroe.tx - n2.figura.tx, this.eroe.ty - n2.figura.ty));
        void this.avviaDialogo(n2.def.dialogo);
        return true;
      }
    }
    const inter = this.mappa.interazioni?.find((i) => x >= i.x1 && x <= i.x2 && y >= i.y1 && y <= i.y2);
    if (inter) {
      void this.avviaDialogo(inter.dialogo);
      return true;
    }
    return false;
  }

  private apriForziere(f: Forziere): void {
    const flag = `forziere:${f.id}`;
    if (stato.condizione(flag)) {
      this.mostraAvviso('Il forziere è vuoto.', 1500);
      return;
    }
    stato.imposta(flag);
    stato.dai(f.oggetto, f.quantita);
    f.img.setTexture('forziere_aperto');
    audio.effetto('forziere');
    stato.salvaAuto();
    const nome = nomeOggetto(f.oggetto);
    this.mostraAvviso(`Hai trovato: ${nome} x${f.quantita}!`, 2200);
  }

  /** Avvia un dialogo: i comandi spariscono finché non finisce. */
  async avviaDialogo(id: string): Promise<void> {
    if (this.occupato) return;
    this.occupato = true;
    this.percorso = [];
    this.segnaposto.setVisible(false);
    this.avviso?.destroy();
    this.comandi.setAttivo(false);
    await this.dialogo.avvia(id, {
      evento: (nome) => this.evento(nome),
      unisci: (idPg) => this.unisci(idPg),
    });
    const viaggio = this.viaggioInAttesa;
    this.viaggioInAttesa = null;
    if (viaggio) {
      // Si cambia zona: i comandi tornano attivi nella nuova mappa
      this.comandi.setAttivo(true);
      this.occupato = false;
      this.usaUscita(viaggio);
      stato.salvaAuto();
      return;
    }
    this.aggiornaCondizioni();
    this.comandi.setAttivo(true);
    this.occupato = false;
    stato.salvaAuto();
  }

  private evento(nome: string): Promise<void> {
    if (nome.startsWith('negozio:')) {
      // Apre il negozio (pagine del menu); il dialogo riprende quando si esce.
      return new Promise((r) => {
        this.game.events.once('negozio-chiuso', () => r());
        this.scene.launch('MenuPausa', { negozio: nome.slice(8) });
        this.scene.bringToTop('MenuPausa');
      });
    }
    if (nome.startsWith('viaggio:')) {
      // viaggio:<mappa>:<x>:<y>:<direzione> (es. con U Liotru verso Aci Trezza)
      const [, verso, x, y, direzione] = nome.split(':');
      this.viaggioInAttesa = {
        nome: MAPPE[verso]?.nome ?? verso,
        x1: 0, y1: 0, x2: 0, y2: 0,
        attivazione: 'calpesta',
        verso,
        arrivo: { x: Number(x), y: Number(y), direzione: direzione as Direzione },
      };
      return Promise.resolve();
    }
    if (nome === 'terremoto') {
      this.cameras.main.shake(700, 0.012);
      return new Promise((r) => this.time.delayedCall(800, r));
    }
    if (nome === 'cura') {
      audio.effetto('cura');
      this.cameras.main.flash(400, 120, 220, 140);
      return new Promise((r) => this.time.delayedCall(450, r));
    }
    if (nome === 'fuoco') {
      // Aurora accende le torce
      audio.effetto('fuoco');
      this.cameras.main.flash(500, 240, 138, 44);
      stato.imposta('torce_accese');
      this.aggiornaCondizioni();
      return new Promise((r) => this.time.delayedCall(600, r));
    }
    if (nome === 'abbaio') {
      audio.effetto('abbaio');
      return new Promise((r) => this.time.delayedCall(300, r));
    }
    return Promise.resolve();
  }

  /** Un protagonista entra nel gruppo: l'NPC sparisce e un compagno si aggiunge in coda. */
  private unisci(id: string): void {
    const i = this.npc.findIndex((n) => n.def.id === id);
    const f = this.eroe.aggiungiSeguace(id);
    if (i >= 0) {
      const n = this.npc[i];
      this.npc.splice(i, 1);
      f.posiziona(n.figura.tx, n.figura.ty);
      f.gira(n.figura.direzione);
      n.figura.distruggi();
    }
  }

  // =====================================================================
  // Tocco sulla mappa
  // =====================================================================

  private toccoMappa(p: Phaser.Input.Pointer): void {
    if (this.occupato || toccoConsumato(p)) return;
    if (this.comandi.inZonaComandi(p.downX, p.downY)) return;
    if (p.getDistance() > 10) return; // era un trascinamento, non un tocco
    const mondo = this.cameras.main.getWorldPoint(p.x, p.y);
    const tx = Math.floor(mondo.x / TILE);
    const ty = Math.floor(mondo.y / TILE);
    const da = { x: this.eroe.tx, y: this.eroe.ty };
    // Il percorso non passa sulle porte (uscite "calpesta"), a meno che non sia proprio la porta toccata.
    const liberoFn = (x: number, y: number) =>
      this.libero(x, y) && (!this.uscitaIn(x, y, 'calpesta') || (x === tx && y === ty));

    // Tocco su qualcosa con cui interagire: si va vicino e poi si interagisce.
    const interagibile =
      !!this.npcIn(tx, ty) ||
      !!this.forziereIn(tx, ty) ||
      !!this.nemicoIn(tx, ty) ||
      !!this.mappa.interazioni?.some((i) => tx >= i.x1 && tx <= i.x2 && ty >= i.y1 && ty <= i.y2);
    if (interagibile) {
      if (Math.abs(tx - da.x) + Math.abs(ty - da.y) === 1 && !this.eroe.inMovimento) {
        this.eroe.gira(direzioneVerso(tx - da.x, ty - da.y));
        this.interagisci(tx, ty);
        return;
      }
      // Tile vicini da cui interagire (anche dall'altra parte di un bancone)
      const candidati: Punto[] = [];
      for (const [dx, dy] of Object.values(SPOSTAMENTO)) {
        const cx = tx + dx;
        const cy = ty + dy;
        candidati.push({ x: cx, y: cy });
        if (this.dentro(cx, cy) && this.bancone[cy][cx]) candidati.push({ x: cx + dx, y: cy + dy });
      }
      let migliore: Punto[] | null = null;
      for (const c of candidati) {
        const perc = c.x === da.x && c.y === da.y ? [] : trovaPercorso(da, c, this.larghezza, this.altezza, liberoFn);
        if (perc && (!migliore || perc.length < migliore.length)) migliore = perc;
      }
      if (migliore) {
        this.percorso = migliore;
        this.interazioneInAttesa = { x: tx, y: ty };
        if (migliore.length === 0 && !this.eroe.inMovimento) this.prossimaDirezione();
        return;
      }
    }

    const percorso = trovaPercorso(da, { x: tx, y: ty }, this.larghezza, this.altezza, liberoFn);
    if (!percorso || percorso.length === 0) {
      if (!this.eroe.inMovimento && (tx !== da.x || ty !== da.y)) this.eroe.gira(direzioneVerso(tx - da.x, ty - da.y));
      return;
    }
    this.percorso = percorso;
    this.interazioneInAttesa = null;
    this.segnaposto.setPosition(tx * TILE + 1, ty * TILE + 1).setVisible(true);
  }

  // =====================================================================
  // Menu e avvisi
  // =====================================================================

  private apriMenu(): void {
    if (this.occupato || this.eroe.inMovimento) return;
    this.occupato = true;
    this.comandi.setAttivo(false);
    stato.salvaAuto();
    this.scene.pause();
    this.scene.launch('MenuPausa', {}); // dati sempre espliciti: Phaser riusa quelli dell'ultimo avvio (es. un negozio)
    this.scene.bringToTop('MenuPausa');
  }

  /** Chiamato dal menu di pausa alla chiusura. ricostruisci = il gruppo o la partita sono cambiati. */
  chiudiMenu(ricostruisci: boolean): void {
    this.scene.resume();
    if (ricostruisci) {
      this.scene.restart({});
      return;
    }
    this.occupato = false;
    this.comandi.setAttivo(true);
  }

  /** Riquadro di testo in alto, che scompare da solo. */
  mostraAvviso(messaggio: string, durata: number): void {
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
