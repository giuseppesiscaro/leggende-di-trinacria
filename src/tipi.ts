// Tipi dei file di dati JSON (servono a TypeScript per controllare gli errori).

export type Direzione = 'giu' | 'su' | 'sinistra' | 'destra';

export interface ColorePalette {
  car: string;
  nome: string;
  hex: string;
  ombra: string;
}

export interface DefinizioneTile {
  solido: boolean;
  /** Bancone: si può parlare con chi sta dall'altra parte. */
  bancone?: boolean;
  disegno?: string[];
  base?: string;
  da?: string;
  sostituisci?: Record<string, string>;
  png?: string;
}

export interface DefinizioneSprite {
  larghezza: number;
  altezza: number;
  disegno?: string[];
  /** Copia un altro sprite cambiando i colori indicati in "sostituisci". */
  da?: string;
  sostituisci?: Record<string, string>;
  png?: string;
}

export interface AspettoPersonaggio {
  altezza: number;
  corporatura: 'snella' | 'robusta';
  capelli: 'ricci' | 'ricci_lunghi' | 'lisci_lunghi' | 'spazzola' | 'corti' | 'calvo';
  coloreCapelli: string;
  pelle: string;
  occhiali: string | null;
  barba: boolean;
  vestito: 'tunica' | 'maglia' | 'armatura';
  coloreVestito: string;
  dettaglio: string;
  righe: boolean;
  pantaloni: string;
  scarpe: string;
}

export interface Cavalcatura {
  nome: string;
  corpo: string;
  criniera: string;
  criniera2: string;
  corno: string;
  zoccoli: string;
}

export interface Ritaglio {
  sprite: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DefinizionePersonaggio {
  id: string;
  nome: string;
  classe?: string;
  aspetto: AspettoPersonaggio;
  cavalcatura?: Cavalcatura;
  png?: string;
}

export interface PersonaggioSpeciale {
  id: string;
  nome: string;
  ritratto?: Ritaglio;
}

export interface Rettangolo {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Uscita extends Rettangolo {
  nome: string;
  attivazione: 'bordo' | 'calpesta';
  verso: string | null;
  /** L'uscita funziona solo se la condizione è vera (es. "sotterranei_aperti"). */
  condizione?: string;
  arrivo?: { x: number; y: number; direzione: Direzione };
  messaggio?: string;
}

export interface DefinizioneNpc {
  id: string;
  x: number;
  y: number;
  direzione: Direzione;
  dialogo: string;
  movimento?: 'fermo' | 'vaga';
  condizione?: string;
}

export interface DefinizioneMappa {
  id: string;
  nome: string;
  legenda: Record<string, string>;
  righe: string[];
  inizio: { x: number; y: number; direzione: Direzione };
  decorazioni: { sprite: string; x: number; y: number; condizione?: string; animazione?: string[]; /** Non ci si può camminare sopra (es. Sole). */ solida?: boolean }[];
  uscite?: Uscita[];
  interazioni?: (Rettangolo & { dialogo: string })[];
  npc?: DefinizioneNpc[];
  forzieri?: { id: string; x: number; y: number; oggetto: string; quantita: number }[];
  nemici?: DefinizioneNemicoMappa[];
  /** Tile che cambiano quando una condizione diventa vera (es. una scala che si apre). */
  modifiche?: { condizione: string; x: number; y: number; tile: string }[];
  /** Tutti i tile di un carattere cambiano quando la condizione è vera (es. torce accese). */
  sostituzioni?: { condizione: string; car: string; tile: string }[];
  /** Condizione per cui la mappa è al buio. */
  buio?: string;
  /** Dialoghi che partono da soli entrando nella mappa (se la condizione è vera). */
  allArrivo?: { condizione: string; dialogo: string }[];
  /** Sfondo delle battaglie in questa mappa. */
  sfondoBattaglia?: 'sotterranei' | 'piazza' | 'mare' | 'rovine';
  /** Musica di sottofondo (vedi dati/musica.json). */
  musica?: string;
}

export interface DefinizioneNemicoMappa {
  id: string;
  x: number;
  y: number;
  /** Sprite mostrato sulla mappa (di solito il primo nemico del gruppo). */
  sprite: string;
  /** Nemici che si affrontano in battaglia. */
  gruppo: string[];
  /** fermo | vaga | insegue (si avvicina quando l'eroe è vicino) */
  movimento?: 'fermo' | 'vaga' | 'insegue';
  boss?: boolean;
  dialogoPrima?: string;
  dialogoDopo?: string;
  condizione?: string;
  /** Nemico debole: se Ciro è nel gruppo, il suo abbaio lo fa scappare senza combattere. */
  debole?: boolean;
}

export type TipoEquip = 'arma' | 'armatura' | 'accessorio';

export interface DefinizioneEquip {
  nome: string;
  tipo: TipoEquip;
  /** Chi lo può usare (se manca: tutti). */
  chi?: string[];
  bonus: Partial<Record<'pv' | 'pe' | 'att' | 'mag' | 'dif' | 'vel', number>>;
  prezzo: number;
  descrizione: string;
}

export interface DefinizioneNegozio {
  nome: string;
  merce: { id: string; condizione?: string }[];
}

export interface DefinizioneOggetto {
  nome: string;
  tipo: 'cura' | 'energia' | 'chiave';
  valore?: number;
  descrizione: string;
}

/** Un passo di un dialogo (vedi dati/dialoghi/). */
export interface PassoDialogo {
  chi?: string;
  testo?: string;
  glossa?: string[];
  scelta?: { testo: string; vai?: string; imposta?: string }[];
  se?: string;
  vai?: string;
  fine?: boolean;
  imposta?: string;
  unisci?: string;
  dai?: string;
  quantita?: number;
  evento?: string;
  /** Cura completamente il gruppo (PV e PE). */
  cura?: boolean;
}

export interface DatiFont {
  altezzaRiga: number;
  spazio: number;
  spaziatura: number;
  glifi: Record<string, string[]>;
  maiuscoleAccentate: Record<string, { base: string; accento: 'grave' | 'acuto' }>;
}
