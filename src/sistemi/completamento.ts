// Percentuale di completamento e luoghi visitati (mappa della Sicilia nel menu).
// Storia: ogni capitolo finito vale una parte di "pesoStoria" (80%).
// Extra (pesoExtra, 20%): forzieri aperti, parole del dizionario, aiutanti trovati.
// Nota: gli extra si calcolano su quello che c'è ADESSO nel gioco; con nuovi capitoli
// arrivano nuovi forzieri e parole, quindi la parte extra può scendere un po'.
import mondoJson from '../../dati/mondo.json';
import { GLOSSARIO, MAPPE } from '../dati';
import type { DatiSalvataggio } from './stato';

export interface Luogo {
  id: string;
  nome: string;
  x: number;
  y: number;
  capitolo: number;
  mappe: string[];
}

export const LUOGHI = mondoJson.luoghi as Luogo[];
const OBIETTIVI = mondoJson.obiettivi as { condizione: string; testo: string }[];
const C = mondoJson.completamento;

function vero(d: DatiSalvataggio, c: string): boolean {
  const neg = c.startsWith('!');
  const t = neg ? c.slice(1) : c;
  let v: boolean;
  if (t === 'tutti') v = d.gruppo.length >= 4;
  else if (t.startsWith('gruppo:')) v = d.gruppo.includes(t.slice(7));
  else v = !!d.flag[t];
  return neg ? !v : v;
}

/** Tutti i forzieri esistenti nel gioco (id). */
function tuttiIForzieri(): string[] {
  return Object.values(MAPPE).flatMap((m) => (m.forzieri ?? []).map((f) => f.id));
}

export interface Completamento {
  totale: number;
  storia: number;
  capitoli: number;
  forzieri: [number, number];
  parole: [number, number];
  aiutanti: [number, number];
}

export function completamento(d: DatiSalvataggio): Completamento {
  const capitoli = C.capitoli.filter((f) => d.flag[f]).length;
  const storia = (capitoli / C.capitoli.length) * C.pesoStoria;
  const fz = tuttiIForzieri();
  const forzieri: [number, number] = [fz.filter((id) => d.flag[`forziere:${id}`]).length, fz.length];
  const parole: [number, number] = [d.glossario.length, Object.keys(GLOSSARIO).length];
  const aiutanti: [number, number] = [C.aiutantiTotali.filter((a) => d.flag[`aiutante:${a}`]).length, C.aiutantiTotali.length];
  const frazione = (x: [number, number]) => (x[1] ? x[0] / x[1] : 0);
  const extra = ((frazione(forzieri) + frazione(parole) + frazione(aiutanti)) / 3) * C.pesoExtra;
  // 100% solo se è davvero tutto completo
  let totale = Math.floor(storia + extra);
  if (totale >= 100 && storia + extra < 100) totale = 99;
  return { totale, storia: Math.floor(storia), capitoli, forzieri, parole, aiutanti };
}

/** Il luogo in cui si trova adesso il gruppo. */
export function luogoAttuale(d: DatiSalvataggio): Luogo | undefined {
  return LUOGHI.find((l) => l.mappe.includes(d.mappa));
}

/** Un luogo è visitato se ci sei stato (flag "visto:<mappa>") o se il suo capitolo è finito. */
export function visitato(d: DatiSalvataggio, l: Luogo): boolean {
  return l.mappe.some((m) => d.flag[`visto:${m}`] || d.mappa === m) || !!d.flag[C.capitoli[l.capitolo - 1]];
}

/** Cosa fare adesso (il primo obiettivo la cui condizione è vera). */
export function obiettivo(d: DatiSalvataggio): string {
  return OBIETTIVI.find((o) => vero(d, o.condizione))?.testo ?? 'Esplora!';
}
