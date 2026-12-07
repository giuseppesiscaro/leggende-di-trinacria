// Stato della partita e salvataggi.
// - Salvataggio automatico in localStorage (chiave "trinacria-auto")
// - 3 slot manuali ("trinacria-slot-1", -2, -3)
// - Esportazione / importazione su file .json
import { GLOSSARIO, MAPPE, OGGETTI, PROTAGONISTI } from '../dati';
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
}

export interface Opzioni {
  velocitaTesto: 'lenta' | 'normale' | 'veloce';
  /** true = croce a destra e pulsanti a sinistra (per mancini). */
  comandiInvertiti: boolean;
  audio: boolean;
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
  opzioni: Opzioni = { velocitaTesto: 'normale', comandiInvertiti: false, audio: true };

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
    const negata = c.startsWith('!');
    const testo = negata ? c.slice(1) : c;
    let vero: boolean;
    if (testo === 'tutti') vero = this.d.gruppo.length >= PROTAGONISTI.length;
    else if (testo.startsWith('gruppo:')) vero = this.d.gruppo.includes(testo.slice(7));
    else vero = !!this.d.flag[testo];
    return negata ? !vero : vero;
  }

  imposta(flag: string, valore = true): void {
    this.d.flag[flag] = valore;
  }

  unisci(id: string): void {
    if (!this.d.gruppo.includes(id)) this.d.gruppo.push(id);
  }

  dai(oggetto: string, quantita = 1): void {
    this.d.inventario[oggetto] = (this.d.inventario[oggetto] ?? 0) + quantita;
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
  for (const [k, v] of Object.entries(d.inventario ?? {})) if (OGGETTI[k] && typeof v === 'number' && v > 0) inventario[k] = Math.floor(v);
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
  };
}

/** Riepilogo leggibile di un salvataggio, es. "Via Etnea - 0:12 - 4 eroi". */
export function riepilogo(d: DatiSalvataggio): string {
  const ore = Math.floor(d.tempo / 3600);
  const min = Math.floor((d.tempo % 3600) / 60);
  const nomeMappa = MAPPE[d.mappa]?.nome.replace('Catania - ', '') ?? d.mappa;
  return `${nomeMappa.slice(0, 16)} ${ore}:${String(min).padStart(2, '0')}`;
}

export const stato = new Stato();
