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
  capelli: 'ricci' | 'ricci_lunghi' | 'lisci_lunghi' | 'spazzola';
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

export interface DefinizionePersonaggio {
  id: string;
  nome: string;
  classe?: string;
  aspetto: AspettoPersonaggio;
  png?: string;
}

export interface DefinizioneMappa {
  id: string;
  nome: string;
  legenda: Record<string, string>;
  righe: string[];
  inizio: { x: number; y: number; direzione: string };
  decorazioni: { sprite: string; x: number; y: number }[];
  luoghi: { nome: string; x: number; y: number }[];
  uscite?: { x1: number; y1: number; x2: number; y2: number; nome: string; verso: string | null; messaggio: string }[];
}

export interface DatiFont {
  altezzaRiga: number;
  spazio: number;
  spaziatura: number;
  glifi: Record<string, string[]>;
  maiuscoleAccentate: Record<string, { base: string; accento: 'grave' | 'acuto' }>;
}
