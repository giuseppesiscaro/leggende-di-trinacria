// Finestra dei dialoghi: testo "a macchina da scrivere", ritratto, nome, scelte
// e spiegazione delle parole in dialetto. Tocca lo schermo (o premi A) per andare avanti.
import Phaser from 'phaser';
import { GLOSSARIO, nomeDi } from '../dati';
import { testo } from '../grafica/font';
import { ritratto } from '../grafica/ritratti';
import { eseguiDialogo, type InterfacciaDialogo } from '../sistemi/dialoghi';
import { stato } from '../sistemi/stato';
import { avvolgiTesto, disegnaFinestra } from '../ui/finestra';
import { Lista } from '../ui/Lista';

const RIGHE_PER_PAGINA = 4;
const ALTEZZA_RIGA = 11;
const VELOCITA = { lenta: 25, normale: 45, veloce: 90 }; // caratteri al secondo

/** Segna un tocco come "già usato", così la mappa non lo usa anche per muovere l'eroe. */
export function consumaTocco(p: Phaser.Input.Pointer): void {
  (p.event as unknown as { consumato?: boolean }).consumato = true;
}
export function toccoConsumato(p: Phaser.Input.Pointer): boolean {
  return !!(p.event as unknown as { consumato?: boolean })?.consumato;
}

export class Dialogo extends Phaser.Scene {
  private gruppo!: Phaser.GameObjects.Container;
  private righe: Phaser.GameObjects.BitmapText[] = [];
  private freccia!: Phaser.GameObjects.BitmapText;
  private pagine: string[][] = [];
  private pagina = 0;
  private caratteriMostrati = 0;
  private totalePagina = 0;
  private quandoFinito: (() => void) | null = null;
  private lista: Lista | null = null;
  /** true mentre un dialogo è in corso */
  attivo = false;
  /** Per i test automatici: va avanti da solo e sceglie sempre l'ultima opzione. */
  automatico = false;
  /** Nei test: quale opzione sceglie il pilota automatico (di solito l'ultima, ma non "Non ancora"). */
  sceltaAuto: ((opzioni: string[]) => number) | null = null;
  private opzioni: string[] = [];
  /** Chi parla al posto di un nome generico (nel prototipo azione "eroe" è il cugino che si guida). */
  alias: Record<string, string> = {};
  private prossimoAuto = 0;

  constructor() {
    super('Dialogo');
  }

  create(): void {
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.attivo) return;
      consumaTocco(p);
      if (!this.lista) this.avanza();
    });
    const kb = this.input.keyboard!;
    const tastoAvanti = () => {
      if (!this.attivo) return;
      if (this.lista) this.lista.conferma();
      else this.avanza();
    };
    kb.on('keydown-SPACE', tastoAvanti);
    kb.on('keydown-ENTER', tastoAvanti);
    kb.on('keydown-UP', () => this.lista?.su());
    kb.on('keydown-DOWN', () => this.lista?.giu());
  }

  /** Esegue un dialogo. evento/unisci sono gestiti dalla mappa. */
  async avvia(id: string, extra: Pick<InterfacciaDialogo, 'evento' | 'unisci'>): Promise<void> {
    this.attivo = true;
    this.scene.bringToTop();
    const ui: InterfacciaDialogo = {
      battuta: (chi, t, glossa) => this.battuta(chi, t, glossa),
      scelta: (opzioni) => this.scelta(opzioni),
      evento: extra.evento,
      unisci: extra.unisci,
    };
    try {
      await eseguiDialogo(id, ui);
    } finally {
      this.pulisci();
      this.attivo = false;
    }
  }

  private pulisci(): void {
    this.gruppo?.destroy();
    this.lista?.destroy();
    this.lista = null;
    this.righe = [];
  }

  /** Mostra una battuta e si risolve quando il giocatore va avanti dall'ultima pagina. */
  private battuta(chi: string, contenuto: string, glossa: string[]): Promise<void> {
    chi = this.alias[chi] ?? chi;
    this.pulisci();
    const { width: W, height: H } = this.scale;
    const boxW = W - 4;
    const boxH = RIGHE_PER_PAGINA * ALTEZZA_RIGA + 10;
    const boxX = 2;
    const boxY = H - boxH - 2;
    const g = this.add.container(0, 0);
    this.gruppo = g;

    g.add(disegnaFinestra(this.add.graphics(), boxX, boxY, boxW, boxH));

    // Ritratto e nome
    let xNome = boxX;
    if (chi !== 'narratore') {
      const chiave = ritratto(this, chi);
      if (chiave) {
        g.add(disegnaFinestra(this.add.graphics(), boxX, boxY - 37, 38, 38));
        g.add(this.add.image(boxX + 3, boxY - 34, chiave).setOrigin(0));
        xNome = boxX + 37;
      }
      const nome = testo(this, 0, 0, nomeDi(chi), 'font-oro');
      const wNome = nome.width + 12;
      g.add(disegnaFinestra(this.add.graphics(), xNome, boxY - 16, wNome, 17));
      nome.setPosition(xNome + 6, boxY - 13);
      g.add(nome);
    }

    // Spiegazione delle parole in dialetto (solo la prima volta che si incontrano)
    const nuove = glossa.filter((p) => GLOSSARIO[p] && stato.registraGlossa(p));
    if (nuove.length) {
      const testi = nuove.flatMap((p) => avvolgiTesto(`${p}: ${GLOSSARIO[p]}`, boxW - 14));
      const hG = testi.length * ALTEZZA_RIGA + 19;
      g.add(disegnaFinestra(this.add.graphics(), boxX, 3, boxW, hG, 0x5b2f7a));
      g.add(testo(this, boxX + 7, 7, 'Dizionario siciliano', 'font-oro'));
      testi.forEach((r, i) => g.add(testo(this, boxX + 7, 18 + i * ALTEZZA_RIGA, r, 'font-chiaro')));
    }

    // Testo diviso in pagine da 4 righe
    const righe = avvolgiTesto(contenuto, boxW - 14);
    this.pagine = [];
    for (let i = 0; i < righe.length; i += RIGHE_PER_PAGINA) this.pagine.push(righe.slice(i, i + RIGHE_PER_PAGINA));
    for (let i = 0; i < RIGHE_PER_PAGINA; i++) {
      const r = testo(this, boxX + 7, boxY + 5 + i * ALTEZZA_RIGA, '', 'font-chiaro');
      this.righe.push(r);
      g.add(r);
    }
    this.freccia = testo(this, boxX + boxW - 11, boxY + boxH - 11, '~', 'font-oro').setVisible(false);
    g.add(this.freccia);
    this.tweens.add({ targets: this.freccia, y: this.freccia.y + 1, yoyo: true, repeat: -1, duration: 300 });

    this.pagina = 0;
    this.iniziaPagina();
    return new Promise((risolvi) => {
      this.quandoFinito = risolvi;
    });
  }

  private iniziaPagina(): void {
    this.caratteriMostrati = 0;
    this.totalePagina = this.pagine[this.pagina].join('').length;
    this.freccia.setVisible(false);
    this.aggiornaTesto();
  }

  update(_t: number, delta: number): void {
    if (this.attivo && this.automatico && _t > this.prossimoAuto) {
      this.prossimoAuto = _t + 60;
      if (this.lista) {
        this.lista.seleziona(this.sceltaAuto ? this.sceltaAuto(this.opzioni) : -1); // di solito l'ultima (l'indice gira)
        this.lista.conferma();
      } else if (this.pagine.length) {
        this.caratteriMostrati = this.totalePagina;
        this.avanza();
      }
      return;
    }
    if (!this.attivo || this.lista || this.caratteriMostrati >= this.totalePagina) return;
    this.caratteriMostrati = Math.min(
      this.totalePagina,
      this.caratteriMostrati + (delta / 1000) * VELOCITA[stato.opzioni.velocitaTesto],
    );
    this.aggiornaTesto();
  }

  private aggiornaTesto(): void {
    let restanti = Math.floor(this.caratteriMostrati);
    const pagina = this.pagine[this.pagina] ?? [];
    this.righe.forEach((r, i) => {
      const riga = pagina[i] ?? '';
      r.setText(riga.slice(0, Math.max(0, restanti)));
      restanti -= riga.length;
    });
    if (this.caratteriMostrati >= this.totalePagina) this.freccia.setVisible(true);
  }

  /** Tocco: completa il testo, oppure passa alla pagina o alla battuta successiva. */
  private avanza(): void {
    if (this.caratteriMostrati < this.totalePagina) {
      this.caratteriMostrati = this.totalePagina;
      this.aggiornaTesto();
      return;
    }
    if (this.pagina < this.pagine.length - 1) {
      this.pagina++;
      this.iniziaPagina();
      return;
    }
    const fatto = this.quandoFinito;
    this.quandoFinito = null;
    fatto?.();
  }

  /** Mostra le scelte sopra la finestra di testo (che resta visibile con l'ultima battuta). */
  private scelta(opzioni: string[]): Promise<number> {
    const { width: W, height: H } = this.scale;
    const w = W - 24;
    const boxH = RIGHE_PER_PAGINA * ALTEZZA_RIGA + 10;
    return new Promise((risolvi) => {
      this.opzioni = opzioni;
      const lista = new Lista(this, 0, 0, w, opzioni.map((t) => ({ testo: t })));
      lista.setPosition(W - w - 2, H - boxH - 4 - lista.altezza - 18);
      this.lista = lista;
      lista.onScelta = (i) => {
        this.time.delayedCall(0, () => {
          lista.destroy();
          this.lista = null;
          risolvi(i);
        });
      };
    });
  }
}
