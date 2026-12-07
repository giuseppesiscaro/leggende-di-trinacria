// Stato della partita e salvataggi.
// - Salvataggio automatico in localStorage (chiave "trinacria-auto")
// - 3 slot manuali ("trinacria-slot-1", -2, -3)
// - Esportazione / importazione su file .json
import { AIUTANTI_BATTAGLIA, EQUIPAGGIAMENTO, GLOSSARIO, MAPPE, OGGETTI, PROTAGONISTI, prezzoDi } from '../dati';
import { limitaAlMassimo, livelloAiutante, livelloPer, nuovoStatoEroe, puoIndossare, statisticheEroe, TIPI_EQUIP, type StatoEroe } from '../battaglia/progressione';
import type { TipoEquip } from '../tipi';
import { completamento } from './completamento';
import type { Direzione } from '../tipi';

export type Difficolta = 'facile' | 'normale' | 'difficile';

export interface DatiSalvataggio {
  versione: 1;
  mappa: string;
  x: number;
  y: number;
  direzione: Direzione;
  /** Id dei personaggi nel gruppo; il primo è il capofila. */
  gruppo: string[];
  flag: Record<string, boolean>;
  inventario: Record<string, number>;
  difficolta: Difficolta;
  /** Tempo di gioco in secondi. */
  tempo: number;
  /** Data dell'ultimo salvataggio (ISO). */
  data: string;
  /** Parole in dialetto già incontrate. */
  glossario: string[];
  /** Livello, esperienza, PV e PE di ogni protagonista. */
  eroi: Record<string, StatoEroe>;
  /** Indicatore Aiuto (si conserva tra una battaglia e l'altra) e chiamate di ogni aiutante. */
  aiuto: { carica: number; usi: Record<string, number>; /** Aiutanti scelti per le battaglie (max 2). */ scelti?: string[] };
  /** Monete (tarì). */
  tari: number;
}

export interface Opzioni {
  velocitaTesto: 'lenta' | 'normale' | 'veloce';
  /** true = croce a destra e pulsanti a sinistra (per mancini). */
  comandiInvertiti: boolean;
  audio: boolean;
  /** Messaggi in battaglia: 'tocco' = restano finché non si tocca; 'automatici' = vanno avanti da soli. */
  messaggiBattaglia: 'tocco' | 'automatici';
}

export const CHIAVE_AUTO = 'trinacria-auto';
export const chiaveSlot = (n: number) => `trinacria-slot-${n}`;
const CHIAVE_OPZIONI = 'trinacria-opzioni';

/** localStorage può non essere disponibile (es. navigazione privata): gestiamo l'errore. */
function leggi(chiave: string): string | null {
  try {
    return localStorage.getItem(chiave);
  } catch {
    return null;
  }
}
function scrivi(chiave: string, valore: string): boolean {
  try {
    localStorage.setItem(chiave, valore);
    return true;
  } catch {
    return false;
  }
}

class Stato {
  dati: DatiSalvataggio | null = null;
  /** Durante una battaglia: lo stato di prima dello scontro (JSON). Il salvataggio automatico scrive questo,
   *  così chiudendo l'app a metà battaglia (o perdendo) non si perdono gli oggetti usati né i PV. */
  primaDellaBattaglia: string | null = null;
  opzioni: Opzioni = { velocitaTesto: 'normale', comandiInvertiti: false, audio: true, messaggiBattaglia: 'tocco' };

  constructor() {
    const o = leggi(CHIAVE_OPZIONI);
    if (o) {
      try {
        this.opzioni = { ...this.opzioni, ...JSON.parse(o) };
      } catch {
        /* opzioni rovinate: si usano quelle predefinite */
      }
    }
  }

  salvaOpzioni(): void {
    scrivi(CHIAVE_OPZIONI, JSON.stringify(this.opzioni));
  }

  nuovaPartita(difficolta: Difficolta): DatiSalvataggio {
    const m = MAPPE.catania;
    this.dati = {
      versione: 1,
      mappa: 'catania',
      x: m.inizio.x,
      y: m.inizio.y,
      direzione: m.inizio.direzione,
      gruppo: ['aurora'],
      flag: {},
      inventario: {},
      difficolta,
      tempo: 0,
      data: new Date().toISOString(),
      glossario: [],
      eroi: Object.fromEntries(PROTAGONISTI.map((p) => [p.id, nuovoStatoEroe(p.id)])),
      aiuto: { carica: 0, usi: {} },
      tari: 0,
    };
    return this.dati;
  }

  get d(): DatiSalvataggio {
    if (!this.dati) throw new Error('Nessuna partita in corso');
    return this.dati;
  }

  // ---------- condizioni e modifiche usate dai dialoghi ----------

  /** Valuta una condizione: "flag", "!flag", "gruppo:id", "tutti". */
  condizione(c: string): boolean {
    // "a & !b": tutte le condizioni devono essere vere
    if (c.includes('&')) return c.split('&').every((p) => this.condizione(p.trim()));
    const negata = c.startsWith('!');
    const testo = negata ? c.slice(1) : c;
    let vero: boolean;
    if (testo === 'tutti') vero = this.d.gruppo.length >= PROTAGONISTI.length;
    else if (testo.startsWith('gruppo:')) vero = this.d.gruppo.includes(testo.slice(7));
    else vero = !!this.d.flag[testo];
    return negata ? !vero : vero;
  }

  imposta(flag: string, valore = true): void {
    // Un aiutante appena arrivato entra subito tra i due che vengono in battaglia
    // (al posto di quello scelto da più tempo); si può cambiare dal menu Gruppo.
    const id = flag.startsWith('aiutante:') ? flag.slice(9) : '';
    const nuovoAiutante = valore && id in AIUTANTI_BATTAGLIA && !this.d.flag[flag];
    const prima = nuovoAiutante ? this.aiutantiEquipaggiati().map((a) => a.id) : [];
    this.d.flag[flag] = valore;
    if (nuovoAiutante) this.d.aiuto.scelti = [...prima, id].slice(-2);
  }

  unisci(id: string): void {
    if (!this.d.gruppo.includes(id)) this.d.gruppo.push(id);
  }

  /** Aggiunge un oggetto (o equipaggiamento) allo zaino; "tari" aggiunge monete. */
  dai(oggetto: string, quantita = 1): void {
    if (oggetto === 'tari') {
      this.d.tari += quantita;
      return;
    }
    this.d.inventario[oggetto] = (this.d.inventario[oggetto] ?? 0) + quantita;
  }

  /** Toglie un oggetto dallo zaino (se c'è). */
  togli(oggetto: string, quantita = 1): boolean {
    const n = this.d.inventario[oggetto] ?? 0;
    if (n < quantita) return false;
    if (n === quantita) delete this.d.inventario[oggetto];
    else this.d.inventario[oggetto] = n - quantita;
    return true;
  }

  // ---------- negozio ed equipaggiamento ----------

  compra(id: string): boolean {
    const prezzo = prezzoDi(id);
    if (prezzo <= 0 || this.d.tari < prezzo) return false;
    this.d.tari -= prezzo;
    this.dai(id, 1);
    return true;
  }

  /** Si rivende a metà prezzo (solo ciò che è nello zaino, non quello indossato). */
  vendi(id: string): boolean {
    if (!this.togli(id, 1)) return false;
    this.d.tari += Math.floor(prezzoDi(id) / 2);
    return true;
  }

  /** Indossa un equipaggiamento dallo zaino; quello di prima torna nello zaino. */
  equipaggia(idEroe: string, idEquip: string): boolean {
    const e = EQUIPAGGIAMENTO[idEquip];
    const eroe = this.d.eroi[idEroe];
    if (!e || !eroe || !puoIndossare(idEroe, idEquip) || !this.togli(idEquip, 1)) return false;
    eroe.equip ??= {};
    const vecchio = eroe.equip[e.tipo];
    if (vecchio) this.dai(vecchio, 1);
    eroe.equip[e.tipo] = idEquip;
    limitaAlMassimo(idEroe, eroe);
    return true;
  }

  /** Toglie l'equipaggiamento di un tipo e lo rimette nello zaino. */
  spoglia(idEroe: string, tipo: TipoEquip): void {
    const eroe = this.d.eroi[idEroe];
    const vecchio = eroe?.equip?.[tipo];
    if (!vecchio) return;
    delete eroe.equip![tipo];
    this.dai(vecchio, 1);
    limitaAlMassimo(idEroe, eroe);
  }

  /** Aiutanti trovati finora (flag "aiutante:<id>"). */
  aiutantiDisponibili(): string[] {
    return Object.keys(AIUTANTI_BATTAGLIA).filter((id) => this.d.flag[`aiutante:${id}`]);
  }

  /** Aiutanti che vengono in battaglia: quelli scelti nel menu Gruppo (max 2);
   *  se non si è mai scelto, i primi due trovati. */
  aiutantiEquipaggiati(): { id: string; livello: number }[] {
    const disp = this.aiutantiDisponibili();
    const ids = this.d.aiuto.scelti ? this.d.aiuto.scelti.filter((id) => disp.includes(id)) : disp.slice(0, 2);
    return ids.map((id) => ({ id, livello: livelloAiutante(this.d.aiuto.usi[id] ?? 0) }));
  }

  /** Porta (o lascia a casa) un aiutante: se ce ne sono già due, esce quello scelto da più tempo. */
  alternaAiutante(id: string): void {
    const attuali = this.aiutantiEquipaggiati().map((a) => a.id);
    let nuovi = attuali.includes(id) ? attuali.filter((x) => x !== id) : [...attuali, id];
    if (nuovi.length > 2) nuovi = nuovi.slice(-2);
    this.d.aiuto.scelti = nuovi;
  }

  /** Cura completamente il gruppo (fonti, riposo). */
  curaTutti(): void {
    for (const [id, e] of Object.entries(this.d.eroi)) {
      const s = statisticheEroe(id, e);
      e.pv = s.pv;
      e.pe = s.pe;
    }
  }

  /** Registra una parola del glossario. Restituisce true se è la prima volta. */
  registraGlossa(parola: string): boolean {
    if (this.d.glossario.includes(parola)) return false;
    this.d.glossario.push(parola);
    return true;
  }

  // ---------- salvataggi ----------

  salvaAuto(): boolean {
    if (!this.dati) return false;
    if (this.primaDellaBattaglia) return scrivi(CHIAVE_AUTO, this.primaDellaBattaglia);
    this.dati.data = new Date().toISOString();
    return scrivi(CHIAVE_AUTO, JSON.stringify(this.dati));
  }

  salvaSlot(n: number): boolean {
    if (!this.dati) return false;
    this.dati.data = new Date().toISOString();
    const testo = JSON.stringify(this.dati);
    return scrivi(chiaveSlot(n), testo) && scrivi(CHIAVE_AUTO, testo);
  }

  /** Legge un salvataggio senza caricarlo (per mostrarne il riepilogo). */
  leggiSalvataggio(chiave: string): DatiSalvataggio | null {
    const t = leggi(chiave);
    if (!t) return null;
    try {
      return valida(JSON.parse(t));
    } catch {
      return null;
    }
  }

  carica(chiave: string): boolean {
    const d = this.leggiSalvataggio(chiave);
    if (!d) return false;
    this.dati = d;
    return true;
  }

  /** Testo JSON del salvataggio corrente, da salvare in un file. */
  esporta(): string {
    return JSON.stringify(this.d, null, 2);
  }

  /** Carica un salvataggio da un testo JSON. Lancia un errore se il file non è valido. */
  importa(testo: string): void {
    let grezzo: unknown;
    try {
      grezzo = JSON.parse(testo);
    } catch {
      throw new Error('Il file non è un salvataggio valido.');
    }
    this.dati = valida(grezzo);
    this.salvaAuto();
  }
}

/** Controlla che un oggetto sia un salvataggio valido e corregge i valori mancanti. */
function valida(x: unknown): DatiSalvataggio {
  const d = x as Partial<DatiSalvataggio>;
  if (!d || typeof d !== 'object' || d.versione !== 1) throw new Error('Salvataggio non riconosciuto.');
  if (typeof d.mappa !== 'string' || !MAPPE[d.mappa]) throw new Error('Salvataggio con una mappa sconosciuta.');
  if (!Array.isArray(d.gruppo) || d.gruppo.length === 0) throw new Error('Salvataggio senza gruppo.');
  const ids = PROTAGONISTI.map((p) => p.id);
  const inventario: Record<string, number> = {};
  for (const [k, v] of Object.entries(d.inventario ?? {})) if ((OGGETTI[k] || EQUIPAGGIAMENTO[k]) && typeof v === 'number' && v > 0) inventario[k] = Math.floor(v);
  return {
    versione: 1,
    mappa: d.mappa,
    x: Number(d.x) || 0,
    y: Number(d.y) || 0,
    direzione: (['giu', 'su', 'sinistra', 'destra'] as Direzione[]).includes(d.direzione as Direzione) ? (d.direzione as Direzione) : 'giu',
    gruppo: d.gruppo.filter((g) => ids.includes(g)),
    flag: typeof d.flag === 'object' && d.flag ? d.flag : {},
    inventario,
    difficolta: (['facile', 'normale', 'difficile'] as Difficolta[]).includes(d.difficolta as Difficolta) ? (d.difficolta as Difficolta) : 'normale',
    tempo: Number(d.tempo) || 0,
    data: typeof d.data === 'string' ? d.data : new Date().toISOString(),
    glossario: Array.isArray(d.glossario) ? d.glossario.filter((p) => p in GLOSSARIO) : [],
    eroi: validaEroi(d.eroi),
    aiuto: {
      carica: Number(d.aiuto?.carica) || 0,
      usi: typeof d.aiuto?.usi === 'object' && d.aiuto.usi ? d.aiuto.usi : {},
      ...(Array.isArray(d.aiuto?.scelti) ? { scelti: d.aiuto.scelti.filter((id) => typeof id === 'string' && id in AIUTANTI_BATTAGLIA).slice(0, 2) } : {}),
    },
    tari: Math.max(0, Math.floor(Number(d.tari) || 0)),
  };
}

/** Controlla i dati degli eroi; quelli mancanti (salvataggi della Fase 2) partono dal livello 1. */
function validaEroi(x: unknown): Record<string, StatoEroe> {
  const r: Record<string, StatoEroe> = {};
  const src = (x && typeof x === 'object' ? x : {}) as Record<string, Partial<StatoEroe>>;
  for (const p of PROTAGONISTI) {
    const e = src[p.id];
    if (!e || typeof e.esp !== 'number') {
      r[p.id] = nuovoStatoEroe(p.id);
      continue;
    }
    const livello = livelloPer(e.esp);
    // Equipaggiamento: si tengono solo oggetti esistenti, del tipo giusto e adatti all'eroe
    const equip: Partial<Record<TipoEquip, string>> = {};
    for (const t of TIPI_EQUIP) {
      const id = e.equip?.[t];
      if (typeof id === 'string' && EQUIPAGGIAMENTO[id]?.tipo === t && puoIndossare(p.id, id)) equip[t] = id;
    }
    const max = statisticheEroe(p.id, { livello, esp: e.esp, pv: 0, pe: 0, equip });
    const num = (v: unknown, def: number) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(def, Math.round(v))) : def);
    r[p.id] = { livello, esp: e.esp, pv: num(e.pv, max.pv), pe: num(e.pe, max.pe), equip };
  }
  return r;
}

/** Riepilogo leggibile di un salvataggio, es. "Via Etnea - 0:12 - 4 eroi". */
export function riepilogo(d: DatiSalvataggio, completo = false): string {
  const ore = Math.floor(d.tempo / 3600);
  const min = Math.floor((d.tempo % 3600) / 60);
  const nomeMappa = MAPPE[d.mappa]?.nome.replace('Catania - ', '') ?? d.mappa;
  const tempo = `${ore}:${String(min).padStart(2, '0')}`;
  const perc = completamento(d).totale;
  // Versione completa (schermata del titolo) o accorciata (righe degli slot)
  if (completo) return `${nomeMappa}, tempo di gioco ${tempo}, completamento ${perc}%`;
  return `${nomeMappa.slice(0, 14)} ${tempo} ${perc}%`;
}

export const stato = new Stato();
