// Crescita dei protagonisti: livelli, esperienza, statistiche e abilità imparate.
import { ABILITA, EQUIPAGGIAMENTO, EROI_BATTAGLIA, ESPERIENZA_TOTALE, LIVELLO_MASSIMO, nomeDi } from '../dati';
import type { TipoEquip } from '../tipi';
import type { EroeInBattaglia, Statistiche } from './motore';

/** Stato di un eroe salvato nella partita. */
export interface StatoEroe {
  livello: number;
  esp: number;
  pv: number;
  pe: number;
  /** Equipaggiamento indossato (id da dati/equipaggiamento.json). */
  equip?: Partial<Record<TipoEquip, string>>;
}

export const TIPI_EQUIP: TipoEquip[] = ['arma', 'armatura', 'accessorio'];

const CHIAVI: (keyof Statistiche)[] = ['pv', 'pe', 'att', 'mag', 'dif', 'vel'];

/** Statistiche massime di un eroe a un certo livello. */
export function statistiche(id: string, livello: number): Statistiche {
  const d = EROI_BATTAGLIA[id];
  const s = {} as Statistiche;
  for (const k of CHIAVI) s[k] = Math.floor(d.base[k] + d.crescita[k] * (livello - 1));
  return s;
}

/** Somma dei bonus dell'equipaggiamento indossato. */
export function bonusEquip(s: StatoEroe): Statistiche {
  const b: Statistiche = { pv: 0, pe: 0, att: 0, mag: 0, dif: 0, vel: 0 };
  for (const t of TIPI_EQUIP) {
    const e = s.equip?.[t] ? EQUIPAGGIAMENTO[s.equip[t]!] : undefined;
    if (e) for (const k of CHIAVI) b[k] += e.bonus[k] ?? 0;
  }
  return b;
}

/** Statistiche vere di un eroe: livello + equipaggiamento (minimo 1). */
export function statisticheEroe(id: string, s: StatoEroe): Statistiche {
  const base = statistiche(id, s.livello);
  const b = bonusEquip(s);
  const r = {} as Statistiche;
  for (const k of CHIAVI) r[k] = Math.max(1, base[k] + b[k]);
  return r;
}

/** Un equipaggiamento può essere usato da questo eroe? */
export function puoIndossare(idEroe: string, idEquip: string): boolean {
  const e = EQUIPAGGIAMENTO[idEquip];
  return !!e && (!e.chi || e.chi.includes(idEroe));
}

/** Dopo un cambio di equipaggiamento i PV/PE non possono superare il massimo. */
export function limitaAlMassimo(id: string, s: StatoEroe): void {
  const m = statisticheEroe(id, s);
  s.pv = Math.min(s.pv, m.pv);
  s.pe = Math.min(s.pe, m.pe);
}

/** Livello raggiunto con una certa esperienza totale. */
export function livelloPer(esp: number): number {
  let l = 1;
  while (l < LIVELLO_MASSIMO && esp >= ESPERIENZA_TOTALE[l]) l++;
  return l;
}

/** Esperienza che manca al prossimo livello (0 se al massimo). */
export function espMancante(s: StatoEroe): number {
  if (s.livello >= LIVELLO_MASSIMO) return 0;
  return Math.max(0, ESPERIENZA_TOTALE[s.livello] - s.esp);
}

/** Abilità conosciute a un certo livello. */
export function abilitaFino(id: string, livello: number): string[] {
  return EROI_BATTAGLIA[id].abilita.filter((a) => a.livello <= livello).map((a) => a.id);
}

export function nuovoStatoEroe(id: string, livello = 1): StatoEroe {
  const s = statistiche(id, livello);
  return { livello, esp: ESPERIENZA_TOTALE[livello - 1] ?? 0, pv: s.pv, pe: s.pe };
}

/** Prepara un eroe per la battaglia. */
export function eroeInBattaglia(id: string, s: StatoEroe): EroeInBattaglia {
  return {
    id,
    nome: nomeDi(id),
    max: statisticheEroe(id, s),
    pv: s.pv,
    pe: s.pe,
    abilita: abilitaFino(id, s.livello),
    nomeAttacco: EROI_BATTAGLIA[id].attacco.nome,
  };
}

/** Aggiunge esperienza. Restituisce i messaggi (livelli saliti, abilità nuove). */
export function daiEsperienza(id: string, s: StatoEroe, esp: number): string[] {
  const msg: string[] = [];
  const prima = s.livello;
  s.esp += esp;
  const dopo = livelloPer(s.esp);
  if (dopo > prima) {
    const vecchie = statistiche(id, prima);
    s.livello = dopo;
    const nuove = statisticheEroe(id, s);
    // Salendo di livello si guadagnano i PV e PE in più (e un piccolo recupero).
    const crescita = statistiche(id, dopo);
    s.pv = Math.min(nuove.pv, s.pv + (crescita.pv - vecchie.pv) + Math.round(nuove.pv * 0.2));
    s.pe = Math.min(nuove.pe, s.pe + (crescita.pe - vecchie.pe) + Math.round(nuove.pe * 0.2));
    msg.push(`${nomeDi(id)} sale al livello ${dopo}!`);
    for (const a of EROI_BATTAGLIA[id].abilita) {
      if (a.livello > prima && a.livello <= dopo) msg.push(`${nomeDi(id)} impara: ${ABILITA[a.id]?.nome ?? a.id}!`);
    }
  }
  return msg;
}

/** Livello di un aiutante in base a quante volte è stato chiamato. */
export function livelloAiutante(usi: number): number {
  return Math.min(5, 1 + Math.floor(usi / 3));
}
