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
  disegno: string[];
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
  decorazioni: { sprite: string; x: number; y: number }[];
  uscite?: Uscita[];
  interazioni?: (Rettangolo & { dialogo: string })[];
  npc?: DefinizioneNpc[];
  forzieri?: { id: string; x: number; y: number; oggetto: string; quantita: number }[];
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
}

export interface DatiFont {
  altezzaRiga: number;
  spazio: number;
  spaziatura: number;
  glifi: Record<string, string[]>;
  maiuscoleAccentate: Record<string, { base: string; accento: 'grave' | 'acuto' }>;
}
