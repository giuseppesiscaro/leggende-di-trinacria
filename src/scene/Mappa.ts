// Scena di esplorazione: mappa a tile, gruppo, NPC, forzieri, uscite verso altre mappe.
import Phaser from 'phaser';
import { TILE } from '../config';
import { MAPPE, OGGETTI, TILE as DEF_TILE } from '../dati';
import { indiceTile, tileSolidi } from '../grafica/tile';
import { testo } from '../grafica/font';
import { hexDi } from '../grafica/palette';
import { Eroe } from '../oggetti/Eroe';
import { direzioneVerso, Figura, SPOSTAMENTO } from '../oggetti/Figura';
import { trovaPercorso, type Punto } from '../sistemi/percorso';
import { stato } from '../sistemi/stato';
import type { DefinizioneMappa, DefinizioneNpc, Direzione, Uscita } from '../tipi';
import type { Comandi } from './Comandi';
import { toccoConsumato, type Dialogo } from './Dialogo';

interface Npc {
  def: DefinizioneNpc;
  figura: Figura;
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

  constructor() {
    super('Mappa');
  }

  init(dati: { intro?: boolean }): void {
    this.intro = !!dati.intro;
    this.mappa = MAPPE[stato.d.mappa] ?? MAPPE.catania;
    this.npc = [];
    this.forzieri = [];
    this.percorso = [];
    this.interazioneInAttesa = null;
    this.occupato = false;
  }

  create(): void {
    const m = this.mappa;
    this.altezza = m.righe.length;
    this.larghezza = m.righe[0].length;
    this.comandi = this.scene.get('Comandi') as Comandi;
    this.dialogo = this.scene.get('Dialogo') as Dialogo;

    // ---- Tilemap: ogni carattere della mappa diventa l'indice del tile corrispondente
    const indici = m.righe.map((riga, y) =>
      [...riga].map((car, x) => {
        const nome = m.legenda[car];
        const i = nome !== undefined ? indiceTile.get(nome) : undefined;
        if (i === undefined) throw new Error(`Mappa ${m.id}: carattere "${car}" sconosciuto in (${x},${y})`);
        return i;
      }),
    );
    this.solidi = indici.map((riga) => riga.map((i) => tileSolidi.has(i)));
    this.bancone = m.righe.map((riga) => [...riga].map((car) => !!DEF_TILE[m.legenda[car]]?.bancone));
    const tilemap = this.make.tilemap({ data: indici, tileWidth: TILE, tileHeight: TILE });
    const tileset = tilemap.addTilesetImage('tileset', 'tileset', TILE, TILE, 0, 0)!;
    tilemap.createLayer(0, tileset, 0, 0)!.setDepth(-1000);

    // ---- Decorazioni (es. U Liotru, i pupi): ordinate in profondità con la loro base
    for (const d of m.decorazioni) {
      const img = this.add.image(d.x * TILE, (d.y + 1) * TILE, d.sprite).setOrigin(0, 1);
      img.setDepth(img.y - 4);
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

    stato.salvaAuto();
    if (this.intro) {
      this.time.delayedCall(400, () => this.avviaDialogo('intro'));
    } else {
      this.mostraAvviso(m.nome, 2200);
    }
  }

  update(_t: number, delta: number): void {
    stato.d.tempo += delta / 1000;
    if (this.occupato || this.eroe.inMovimento) return;
    const dir = this.prossimaDirezione();
    if (dir && !this.eroe.passo(dir)) {
      this.percorso = [];
      this.segnaposto.setVisible(false);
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

  /** Un tile è libero se non è solido e non c'è un NPC o un forziere. */
  private libero(x: number, y: number): boolean {
    if (!this.dentro(x, y) || this.solidi[y][x]) return false;
    return !this.npcIn(x, y) && !this.forziereIn(x, y);
  }

  private uscitaIn(x: number, y: number, attivazione: Uscita['attivazione']): Uscita | undefined {
    return this.mappa.uscite?.find(
      (u) => u.attivazione === attivazione && x >= u.x1 && x <= u.x2 && y >= u.y1 && y <= u.y2,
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
    this.interagisci(this.eroe.tx + dx, this.eroe.ty + dy);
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
    stato.salvaAuto();
    const nome = OGGETTI[f.oggetto]?.nome ?? f.oggetto;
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
    this.comandi.setAttivo(true);
    this.occupato = false;
    stato.salvaAuto();
  }

  private evento(nome: string): Promise<void> {
    if (nome === 'terremoto') {
      this.cameras.main.shake(700, 0.012);
      return new Promise((r) => this.time.delayedCall(800, r));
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
    this.scene.launch('MenuPausa');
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
