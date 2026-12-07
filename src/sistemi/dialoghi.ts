// Interprete dei dialoghi scritti in dati/dialoghi/*.json.
// Esegue i passi uno dopo l'altro; per mostrare testo e scelte usa un'"interfaccia"
// (la scena Dialogo), così la logica resta separata dalla grafica.
import { DIALOGHI, OGGETTI } from '../dati';
import { stato } from './stato';

export interface InterfacciaDialogo {
  /** Mostra una battuta e aspetta che il giocatore vada avanti. */
  battuta(chi: string, testo: string, glossa: string[]): Promise<void>;
  /** Mostra delle scelte e restituisce l'indice di quella scelta. */
  scelta(opzioni: string[]): Promise<number>;
  /** Effetti speciali sulla mappa (es. terremoto). */
  evento(nome: string): Promise<void>;
  /** Un personaggio entra nel gruppo. */
  unisci(id: string): void;
}

export async function eseguiDialogo(id: string, ui: InterfacciaDialogo): Promise<void> {
  let passi = DIALOGHI[id];
  if (!passi) {
    console.warn(`Dialogo inesistente: ${id}`);
    return;
  }
  let i = 0;
  let sicurezza = 0; // evita cicli infiniti se un dialogo punta a se stesso
  while (i < passi.length && sicurezza++ < 1000) {
    const p = passi[i++];

    if (p.se !== undefined) {
      if (stato.condizione(p.se)) {
        if (p.fine) return;
        if (p.vai) {
          passi = DIALOGHI[p.vai] ?? [];
          i = 0;
        }
      }
      continue;
    }
    if (p.vai) {
      passi = DIALOGHI[p.vai] ?? [];
      i = 0;
      continue;
    }
    if (p.fine) return;
    if (p.imposta) stato.imposta(p.imposta);
    if (p.unisci) {
      stato.unisci(p.unisci);
      ui.unisci(p.unisci);
    }
    if (p.dai) {
      const q = p.quantita ?? 1;
      stato.dai(p.dai, q);
      const nome = OGGETTI[p.dai]?.nome ?? p.dai;
      await ui.battuta('narratore', `Hai ricevuto: ${nome} x${q}!`, []);
    }
    if (p.cura) {
      stato.curaTutti();
      await ui.evento('cura');
    }
    if (p.evento) await ui.evento(p.evento);
    if (p.testo !== undefined) await ui.battuta(p.chi ?? 'narratore', p.testo, p.glossa ?? []);
    if (p.scelta) {
      const n = await ui.scelta(p.scelta.map((s) => s.testo));
      const s = p.scelta[n];
      if (s?.imposta) stato.imposta(s.imposta);
      if (s?.vai) {
        passi = DIALOGHI[s.vai] ?? [];
        i = 0;
      }
    }
  }
}
