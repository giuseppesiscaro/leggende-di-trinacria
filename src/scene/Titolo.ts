// Schermata del titolo con il menu: Continua, Nuova partita, Carica.
import Phaser from 'phaser';
import { testo } from '../grafica/font';
import { hexDi } from '../grafica/palette';
import { avviaGioco } from '../sistemi/flusso';
import { CHIAVE_AUTO, riepilogo, stato, type Difficolta } from '../sistemi/stato';
import { avvolgiTesto, disegnaFinestra } from '../ui/finestra';
import { Lista, type VoceLista } from '../ui/Lista';

interface Voce extends VoceLista {
  descrizione: string;
  azione: () => void;
}

export class Titolo extends Phaser.Scene {
  private lista: Lista | null = null;
  private menu: () => Voce[] = () => this.menuPrincipale();
  private elementiMenu: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('Titolo');
  }

  create(): void {
    this.menu = () => this.menuPrincipale();
    this.disegna();
    this.scale.on('resize', this.disegna, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.disegna, this));
    // Quando si chiude il menu "Carica" si torna qui: ridisegniamo (i salvataggi possono essere cambiati).
    this.events.on('resume', () => this.disegna());

    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.lista?.su());
    kb.on('keydown-DOWN', () => this.lista?.giu());
    kb.on('keydown-ENTER', () => this.lista?.conferma());
    kb.on('keydown-SPACE', () => this.lista?.conferma());
    kb.on('keydown-ESC', () => {
      this.menu = () => this.menuPrincipale();
      this.disegnaMenu();
    });
  }

  private disegna(): void {
    this.children.removeAll(true);
    this.lista = null;
    this.elementiMenu = [];
    const { width: w, height: h } = this.scale;
    this.cameras.main.setBackgroundColor(hexDi('B')!);
    // Stelle
    const casuale = new Phaser.Math.RandomDataGenerator(['trinacria']);
    for (let i = 0; i < 40; i++) {
      this.add.rectangle(casuale.between(0, w), casuale.between(0, h * 0.6), 1, 1, 0xfbf7ef, casuale.realInRange(0.3, 1)).setOrigin(0);
    }
    // L'Etna (sprite 48x32 ingrandito 3 volte: sempre numeri interi per restare nitidi)
    const etna = this.add.image(Math.round(w / 2), h, 'etna').setOrigin(0.5, 1).setScale(3);
    this.tweens.add({ targets: etna, y: h + 1, yoyo: true, repeat: -1, duration: 160, hold: 2200, repeatDelay: 2200 });

    const centra = (t: Phaser.GameObjects.BitmapText, y: number) => t.setPosition(Math.round((w - t.width) / 2), y);
    centra(testo(this, 0, 0, 'LE LEGGENDE', 'font-oro'), 30);
    centra(testo(this, 0, 0, 'DI TRINACRIA', 'font-oro'), 44);
    centra(testo(this, 0, 0, `v${__VERSIONE__}`, 'font-grigio'), 4);
    this.disegnaMenu();
  }

  private disegnaMenu(): void {
    for (const o of this.elementiMenu) o.destroy();
    this.elementiMenu = [];
    this.lista?.destroy();
    const { width: w } = this.scale;
    const voci = this.menu();
    const lw = w - 24;
    const lista = new Lista(this, 12, 66, lw, voci);
    this.lista = lista;
    // Riquadro con la spiegazione della voce evidenziata
    const yDescr = 66 + lista.altezza + 4;
    // Il riquadro è alto quanto la descrizione più lunga
    const nRighe = Math.max(2, ...voci.map((v) => avvolgiTesto(v.descrizione, lw - 14).length));
    const g = disegnaFinestra(this.add.graphics(), 12, yDescr, lw, nRighe * 11 + 10);
    const righe = Array.from({ length: nRighe }, (_, i) => testo(this, 19, yDescr + 5 + i * 11, '', 'font-chiaro'));
    this.elementiMenu.push(g, ...righe);
    lista.onEvidenzia = (i) => {
      const r = avvolgiTesto(voci[i]?.descrizione ?? '', lw - 14);
      righe.forEach((t, j) => t.setText(r[j] ?? ''));
    };
    lista.onScelta = (i) => this.time.delayedCall(0, () => voci[i]?.azione());
    lista.seleziona(0);
  }

  private menuPrincipale(): Voce[] {
    const auto = stato.leggiSalvataggio(CHIAVE_AUTO);
    const voci: Voce[] = [];
    if (auto) {
      voci.push({
        testo: 'Continua',
        descrizione: `Riprendi da dove eri rimasto: ${riepilogo(auto, true)}.`,
        azione: () => {
          if (stato.carica(CHIAVE_AUTO)) avviaGioco(this, false);
        },
      });
    }
    voci.push({
      testo: 'Nuova partita',
      descrizione: 'Comincia l\'avventura dall\'inizio.',
      azione: () => {
        this.menu = () => this.menuDifficolta(!!auto);
        this.disegnaMenu();
      },
    });
    voci.push({
      testo: 'Carica partita',
      descrizione: 'Scegli uno dei salvataggi, o un file.',
      azione: () => {
        this.scene.launch('MenuPausa', { daTitolo: true });
        this.scene.pause();
      },
    });
    return voci;
  }

  private menuDifficolta(cePartita: boolean): Voce[] {
    const avviso = cePartita ? ' Attenzione: sostituisce il salvataggio automatico (gli slot 1-3 restano).' : '';
    const nuova = (d: Difficolta) => () => {
      stato.nuovaPartita(d);
      avviaGioco(this, true);
    };
    return [
      { testo: 'Facile', descrizione: `Nemici più deboli, per godersi la storia.${avviso}`, azione: nuova('facile') },
      { testo: 'Normale', descrizione: `L'avventura come è pensata.${avviso}`, azione: nuova('normale') },
      { testo: 'Difficile', descrizione: `Per chi vuole sudare!${avviso}`, azione: nuova('difficile') },
      {
        testo: '< Indietro',
        descrizione: 'Torna al menu.',
        azione: () => {
          this.menu = () => this.menuPrincipale();
          this.disegnaMenu();
        },
      },
    ];
  }
}
