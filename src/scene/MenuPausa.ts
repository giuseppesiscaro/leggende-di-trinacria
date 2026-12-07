// Menu di pausa: gruppo, zaino, dizionario, salvataggi, opzioni.
// Si apre con il pulsante ≡ (o ESC). Dal titolo si apre direttamente alla pagina "Carica".
import Phaser from 'phaser';
import { GLOSSARIO, OGGETTI, PROTAGONISTI, nomeDi } from '../dati';
import { testo } from '../grafica/font';
import { ritratto } from '../grafica/ritratti';
import { audio } from '../sistemi/audio';
import { avviaGioco, tornaAlTitolo } from '../sistemi/flusso';
import { CHIAVE_AUTO, chiaveSlot, riepilogo, stato, type Difficolta } from '../sistemi/stato';
import { avvolgiTesto, disegnaFinestra } from '../ui/finestra';
import { ALTEZZA_RIGA, Lista, type VoceLista } from '../ui/Lista';
import type { Mappa } from './Mappa';

const NOMI_DIFFICOLTA: Record<Difficolta, string> = { facile: 'Facile', normale: 'Normale', difficile: 'Difficile' };
const NOMI_VELOCITA = { lenta: 'Lenta', normale: 'Normale', veloce: 'Veloce' } as const;

/** Una voce di menu con la sua azione e la descrizione mostrata in basso. */
interface Voce extends VoceLista {
  descrizione?: string;
  azione?: () => void;
}

interface Pagina {
  titolo: string;
  voci: () => Voce[];
  /** Indice evidenziato all'apertura. */
  selezione?: number;
}

export class MenuPausa extends Phaser.Scene {
  private daTitolo = false;
  private pila: Pagina[] = [];
  private oggetti: Phaser.GameObjects.GameObject[] = [];
  private lista: Lista | null = null;
  /** Il gruppo o la partita sono cambiati: alla chiusura la mappa va ricostruita. */
  private ricostruisci = false;
  private inputFile!: HTMLInputElement;

  constructor() {
    super('MenuPausa');
  }

  init(dati: { daTitolo?: boolean }): void {
    this.daTitolo = !!dati.daTitolo;
    this.pila = [];
    this.oggetti = [];
    this.lista = null;
    this.ricostruisci = false;
  }

  create(): void {
    this.scene.bringToTop();
    this.creaInputFile();
    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.lista?.su());
    kb.on('keydown-DOWN', () => this.lista?.giu());
    kb.on('keydown-ENTER', () => this.lista?.conferma());
    kb.on('keydown-SPACE', () => this.lista?.conferma());
    kb.on('keydown-ESC', () => this.indietro());
    this.scale.on('resize', this.disegna, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.disegna, this);
      this.inputFile.remove();
    });

    if (this.daTitolo) this.apri(this.paginaCarica());
    else this.apri(this.paginaPrincipale());
  }

  // =====================================================================
  // Navigazione tra le pagine
  // =====================================================================

  private apri(p: Pagina): void {
    this.pila.push(p);
    this.disegna();
  }

  /** Torna alla pagina precedente; dalla prima pagina chiude il menu. */
  private indietro(): void {
    this.pila.pop();
    if (this.pila.length === 0) this.chiudi();
    else this.disegna();
  }

  private chiudi(): void {
    if (this.daTitolo) {
      this.scene.stop();
      this.scene.resume('Titolo');
      return;
    }
    const mappa = this.scene.get('Mappa') as Mappa;
    this.scene.stop();
    mappa.chiudiMenu(this.ricostruisci);
  }

  /** Ridisegna la pagina in cima alla pila. */
  private disegna(): void {
    for (const o of this.oggetti) o.destroy();
    this.oggetti = [];
    this.lista?.destroy();
    this.lista = null;
    const pagina = this.pila[this.pila.length - 1];
    if (!pagina) return;
    const { width: W, height: H } = this.scale;

    // Sfondo scuro semitrasparente: la mappa si intravede sotto.
    const fondo = this.add.rectangle(0, 0, W, H, 0x1b1622, this.daTitolo ? 1 : 0.75).setOrigin(0).setInteractive();
    this.oggetti.push(fondo);

    // Titolo della pagina con il pulsante "indietro" / "chiudi"
    this.oggetti.push(disegnaFinestra(this.add.graphics(), 2, 2, W - 4, 22));
    this.oggetti.push(testo(this, 9, 8, pagina.titolo, 'font-oro'));
    const ultimo = this.pila.length === 1;
    const etichetta = testo(this, 0, 8, ultimo ? 'Chiudi X' : '< Indietro', 'font-chiaro');
    etichetta.setX(W - 9 - etichetta.width);
    this.oggetti.push(etichetta);
    // Zona toccabile grande (tutta l'altezza della barra, 60 px di larghezza)
    const zonaIndietro = this.add.zone(W - 64, 0, 64, 26).setOrigin(0).setInteractive();
    zonaIndietro.on('pointerup', () => this.indietro());
    this.oggetti.push(zonaIndietro);

    // Riquadro della descrizione in basso
    const hDescr = 4 * 11 + 10;
    const yDescr = H - hDescr - 2;
    this.oggetti.push(disegnaFinestra(this.add.graphics(), 2, yDescr, W - 4, hDescr));
    const righeDescr = [0, 1, 2, 3].map((i) => testo(this, 9, yDescr + 5 + i * 11, '', 'font-chiaro'));
    this.oggetti.push(...righeDescr);

    // Lista delle voci, divisa in pagine se non ci sta
    const tutte = pagina.voci();
    const yLista = 28;
    const spazio = yDescr - yLista - 4;
    const maxRighe = Math.max(3, Math.floor((spazio - 6) / ALTEZZA_RIGA));
    const voci = this.impagina(pagina, tutte, maxRighe);
    const lista = new Lista(this, 2, yLista, W - 4, voci);
    this.lista = lista;
    lista.onEvidenzia = (i) => {
      pagina.selezione = i;
      const righe = avvolgiTesto(voci[i]?.descrizione ?? '', W - 18).slice(0, 4);
      righeDescr.forEach((r, j) => r.setText(righe[j] ?? ''));
    };
    lista.onScelta = (i) => this.time.delayedCall(0, () => voci[i]?.azione?.());
    lista.seleziona(Math.min(pagina.selezione ?? 0, voci.length - 1));
  }

  /** Se le voci sono troppe, ne mostra una parte e aggiunge "Altre..." per scorrere. */
  private scorrimento = new WeakMap<Pagina, number>();
  private impagina(pagina: Pagina, tutte: Voce[], maxRighe: number): Voce[] {
    if (tutte.length <= maxRighe) return tutte;
    const perPagina = maxRighe - 1;
    let inizio = this.scorrimento.get(pagina) ?? 0;
    if (inizio >= tutte.length) inizio = 0;
    const fine = Math.min(tutte.length, inizio + perPagina);
    return [
      ...tutte.slice(inizio, fine),
      {
        testo: fine < tutte.length ? 'Altre...' : 'Dall\'inizio...',
        destra: `${Math.floor(inizio / perPagina) + 1}/${Math.ceil(tutte.length / perPagina)}`,
        descrizione: 'Mostra le altre voci.',
        azione: () => {
          this.scorrimento.set(pagina, fine < tutte.length ? fine : 0);
          pagina.selezione = 0;
          this.disegna();
        },
      },
    ];
  }

  /** Piccola finestra di conferma Sì/No. */
  private conferma(domanda: string, siTesto: string, si: () => void): void {
    this.apri({
      titolo: 'Sei sicuro?',
      selezione: 1,
      voci: () => [
        { testo: siTesto, descrizione: domanda, azione: () => { this.pila.pop(); si(); } },
        { testo: 'No', descrizione: domanda, azione: () => this.indietro() },
      ],
    });
  }

  /** Messaggio breve nel riquadro in basso, che poi torna alla pagina. */
  private avviso(messaggio: string): void {
    this.apri({
      titolo: 'Avviso',
      voci: () => [{ testo: 'OK', descrizione: messaggio, azione: () => this.indietro() }],
    });
  }

  // =====================================================================
  // Pagine
  // =====================================================================

  private paginaPrincipale(): Pagina {
    return {
      titolo: 'Menu',
      voci: () => [
        { testo: 'Gruppo', descrizione: 'Chi viaggia con te. Puoi scegliere chi cammina davanti.', azione: () => this.apri(this.paginaGruppo()) },
        { testo: 'Zaino', destra: String(Object.keys(stato.d.inventario).length), descrizione: 'Gli oggetti che hai raccolto.', azione: () => this.apri(this.paginaZaino()) },
        { testo: 'Dizionario', destra: String(stato.d.glossario.length), descrizione: 'Le parole siciliane che hai imparato.', azione: () => this.apri(this.paginaDizionario()) },
        { testo: 'Salva', descrizione: 'Salva in uno dei 3 slot, oppure su un file. Il gioco salva anche da solo.', azione: () => this.apri(this.paginaSalva()) },
        { testo: 'Carica', descrizione: 'Riprendi una partita salvata.', azione: () => this.apri(this.paginaCarica()) },
        { testo: 'Opzioni', descrizione: 'Difficoltà, velocità del testo, comandi per mancini, audio.', azione: () => this.apri(this.paginaOpzioni()) },
        {
          testo: 'Torna al titolo',
          descrizione: 'La partita viene salvata in automatico.',
          azione: () =>
            this.conferma('Tornare al titolo? La partita è salvata in automatico.', 'Sì, torna al titolo', () => {
              stato.salvaAuto();
              tornaAlTitolo(this);
            }),
        },
      ],
    };
  }

  private paginaGruppo(): Pagina {
    return {
      titolo: 'Gruppo',
      voci: () =>
        stato.d.gruppo.map((id, i) => {
          const def = PROTAGONISTI.find((p) => p.id === id);
          const chiave = ritratto(this, id);
          return {
            testo: nomeDi(id),
            destra: i === 0 ? 'Davanti' : undefined,
            icona: chiave ? { chiave, scala: 0.5 } : undefined,
            descrizione: `${def?.classe ?? ''}. ${i === 0 ? 'Cammina davanti al gruppo.' : 'Tocca per farla/o camminare davanti.'}`,
            azione: () => {
              if (i === 0) return;
              const g = stato.d.gruppo;
              g.splice(i, 1);
              g.unshift(id);
              this.ricostruisci = true;
              this.pila[this.pila.length - 1].selezione = 0;
              this.disegna();
            },
          };
        }),
    };
  }

  private paginaZaino(): Pagina {
    return {
      titolo: 'Zaino',
      voci: () => {
        const voci: Voce[] = Object.entries(stato.d.inventario)
          .filter(([, n]) => n > 0)
          .map(([id, n]) => ({
            testo: OGGETTI[id]?.nome ?? id,
            destra: `x${n}`,
            descrizione: OGGETTI[id]?.descrizione ?? '',
            azione: () => {},
          }));
        if (voci.length === 0) voci.push({ testo: 'Lo zaino è vuoto', disabilitata: true, descrizione: 'Cerca nei forzieri e parla con tutti!' });
        return voci;
      },
    };
  }

  private paginaDizionario(): Pagina {
    return {
      titolo: 'Dizionario',
      voci: () => {
        const voci: Voce[] = stato.d.glossario.map((p) => ({ testo: p, descrizione: `${p}: ${GLOSSARIO[p] ?? ''}`, azione: () => {} }));
        if (voci.length === 0) voci.push({ testo: 'Nessuna parola, per ora', disabilitata: true, descrizione: 'Le parole in dialetto compaiono nei dialoghi.' });
        return voci;
      },
    };
  }

  private descrizioneSlot(chiave: string): { testo: string; vuoto: boolean } {
    const d = stato.leggiSalvataggio(chiave);
    if (!d) return { testo: 'vuoto', vuoto: true };
    return { testo: riepilogo(d), vuoto: false };
  }

  private dataLeggibile(chiave: string): string {
    const d = stato.leggiSalvataggio(chiave);
    if (!d) return 'Nessun salvataggio qui.';
    const data = new Date(d.data);
    const quando = isNaN(data.getTime())
      ? ''
      : `${data.toLocaleDateString('it-IT')} ${data.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`;
    const nomi = d.gruppo.map(nomeDi).join(', ');
    return `${quando} - ${NOMI_DIFFICOLTA[d.difficolta]}. Gruppo: ${nomi}.`;
  }

  private paginaSalva(): Pagina {
    return {
      titolo: 'Salva',
      voci: () => [
        ...[1, 2, 3].map((n) => {
          const s = this.descrizioneSlot(chiaveSlot(n));
          return {
            testo: `Slot ${n}`,
            destra: s.testo,
            descrizione: this.dataLeggibile(chiaveSlot(n)),
            azione: () => {
              const salva = () => {
                const ok = stato.salvaSlot(n);
                this.disegna();
                this.avviso(ok ? `Salvato nello slot ${n}!` : 'Non riesco a salvare: forse la memoria del browser è piena o bloccata.');
              };
              if (s.vuoto) salva();
              else this.conferma(`Sovrascrivere lo slot ${n}? Il vecchio salvataggio andrà perso.`, 'Sì, sovrascrivi', salva);
            },
          };
        }),
        {
          testo: 'Salva su file',
          descrizione: 'Crea un file da conservare o da passare a un altro telefono.',
          azione: () => this.esportaFile(),
        },
      ],
    };
  }

  private paginaCarica(): Pagina {
    const voce = (nome: string, chiave: string): Voce => {
      const s = this.descrizioneSlot(chiave);
      return {
        testo: nome,
        destra: s.testo,
        disabilitata: s.vuoto,
        descrizione: this.dataLeggibile(chiave),
        azione: () => {
          const carica = () => {
            if (stato.carica(chiave)) avviaGioco(this, false);
            else this.avviso('Questo salvataggio non si può leggere.');
          };
          if (this.daTitolo) carica();
          else this.conferma('Caricare? I progressi dopo l\'ultimo salvataggio andranno persi.', 'Sì, carica', carica);
        },
      };
    };
    return {
      titolo: 'Carica',
      voci: () => [
        voce('Automatico', CHIAVE_AUTO),
        voce('Slot 1', chiaveSlot(1)),
        voce('Slot 2', chiaveSlot(2)),
        voce('Slot 3', chiaveSlot(3)),
        { testo: 'Carica da file', descrizione: 'Scegli un file di salvataggio (.json) creato con "Salva su file".', azione: () => this.inputFile.click() },
      ],
    };
  }

  private paginaOpzioni(): Pagina {
    const o = stato.opzioni;
    const giro = <T,>(valori: T[], attuale: T): T => valori[(valori.indexOf(attuale) + 1) % valori.length];
    const aggiorna = () => {
      stato.salvaOpzioni();
      this.disegna();
    };
    return {
      titolo: 'Opzioni',
      voci: () => [
        {
          testo: 'Difficoltà',
          destra: NOMI_DIFFICOLTA[stato.d.difficolta],
          descrizione: 'Quanto sono forti i nemici in battaglia. Si può cambiare quando vuoi.',
          azione: () => {
            stato.d.difficolta = giro<Difficolta>(['facile', 'normale', 'difficile'], stato.d.difficolta);
            stato.salvaAuto();
            this.disegna();
          },
        },
        {
          testo: 'Testo',
          destra: NOMI_VELOCITA[o.velocitaTesto],
          descrizione: 'Velocità con cui compaiono le parole nei dialoghi.',
          azione: () => {
            o.velocitaTesto = giro<typeof o.velocitaTesto>(['lenta', 'normale', 'veloce'], o.velocitaTesto);
            aggiorna();
          },
        },
        {
          testo: 'Comandi',
          destra: o.comandiInvertiti ? 'Mancini' : 'Normali',
          descrizione: 'Mancini: la croce va a destra e i pulsanti a sinistra.',
          azione: () => {
            o.comandiInvertiti = !o.comandiInvertiti;
            aggiorna();
          },
        },
        {
          testo: 'Audio',
          destra: o.audio ? 'Sì' : 'No',
          descrizione: 'Musica ed effetti sonori. Su iPhone, se il telefono è in modalità silenziosa, l\'audio non si sente.',
          azione: () => {
            o.audio = !o.audio;
            aggiorna();
            audio.aggiorna();
            audio.effetto('conferma');
          },
        },
      ],
    };
  }

  // =====================================================================
  // File di salvataggio
  // =====================================================================

  private async esportaFile(): Promise<void> {
    const oggi = new Date().toISOString().slice(0, 10);
    const nome = `trinacria-${oggi}.json`;
    const contenuto = stato.esporta();
    // Sul telefono, se possibile, si apre il menu "Condividi" (salva in File, manda su WhatsApp...).
    try {
      const file = new File([contenuto], nome, { type: 'application/json' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Salvataggio Le Leggende di Trinacria' });
        return;
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // l'utente ha annullato
    }
    // Altrimenti: download normale del file.
    const url = URL.createObjectURL(new Blob([contenuto], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    this.avviso(`File "${nome}" creato. Lo trovi tra i download.`);
  }

  private creaInputFile(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,text/plain';
    input.style.display = 'none';
    input.addEventListener('change', () => {
      const f = input.files?.[0];
      input.value = '';
      if (!f) return;
      f.text()
        .then((t) => {
          stato.importa(t);
          avviaGioco(this, false);
        })
        .catch((e: Error) => this.avviso(e.message || 'Non riesco a leggere il file.'));
    });
    document.body.appendChild(input);
    this.inputFile = input;
  }
}
