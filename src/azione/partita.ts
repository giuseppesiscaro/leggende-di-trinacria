// Stato della partita del prototipo azione: resta uguale passando da una stanza all'altra.
// I tarì e i flag della storia (dialoghi) stanno invece in "stato", come nel gioco a turni.
import type { Porta } from './aree';
import type { Difficolta, IdEroe } from './ScenaStanza';

export interface Partita {
  eroe: IdEroe;
  /** Da dove è cominciata la partita (per "Ricomincia da capo"). */
  partenza: string;
  difficolta: Difficolta;
  pv: number;
  pvMax: number;
  scudo: number;
  /** Scudo massimo (si può alzare comprando all'armeria). */
  scudoMax: number;
  energia: number;
  /** Quanto manca (ms) prima di poter chiamare di nuovo un cugino. */
  aiutoAttesa: number;
  visitate: Set<string>;
  ripulite: Set<string>;
  forzieri: Set<string>;
  dialoghiVisti: Set<string>;
  inizio: number;
  fine: number;
  colpiSubiti: number;
  nemiciSconfitti: number;
  cadute: number;
  /** Com'era il cugino entrando nella stanza: se cade, si riprova da qui. */
  entrata: { area: string; porta: Porta | null; pv: number; scudo: number; energia: number } | null;
}

export function creaPartita(eroe: IdEroe, difficolta: Difficolta, pvMax: number, partenza = 'fiumicino'): Partita {
  return {
    eroe,
    partenza,
    difficolta,
    pv: pvMax,
    pvMax,
    scudo: 3,
    scudoMax: 3,
    energia: 100,
    aiutoAttesa: 0,
    visitate: new Set(),
    ripulite: new Set(),
    forzieri: new Set(),
    dialoghiVisti: new Set(),
    inizio: Date.now(),
    fine: 0,
    colpiSubiti: 0,
    nemiciSconfitti: 0,
    cadute: 0,
    entrata: null,
  };
}
