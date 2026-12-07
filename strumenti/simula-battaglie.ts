// Simulazione automatica delle battaglie del capitolo 1 (per bilanciare i numeri).
// Uso: npm run simula   (compila questo file con Vite e lo esegue con Node)
// Un "giocatore automatico" ragionevole affronta in fila le battaglie dei sotterranei
// e il boss, a tutte le difficoltà, e stampa quante volte vince.
import { DATI_BATTAGLIA, PROTAGONISTI } from '../src/dati';
import { Battaglia, type Azione, type Combattente, type Difficolta } from '../src/battaglia/motore';
import { daiEsperienza, eroeInBattaglia, livelloAiutante, nuovoStatoEroe, statistiche, type StatoEroe } from '../src/battaglia/progressione';

// Solo gli scontri OBBLIGATORI dei sotterranei, nell'ordine della mappa (caso più difficile: chi evita
// gli scontri facoltativi arriva al Guardiano più debole). sole: da qui Sole è nel gruppo. oggetti: forzieri/scavi trovati prima.
const SEQUENZA: { nemici: string[]; boss?: boolean; cura?: boolean; sole?: boolean; oggetti?: Record<string, number> }[] = [
  { nemici: ['pupo_stregato'] },
  { nemici: ['lapillo', 'lapillo', 'lapillo'], oggetti: { arancino: 2 } },
  { nemici: ['scarrafuni', 'scarrafuni'] },
  { nemici: ['vampata', 'vampata'], sole: true, oggetti: { granita: 2, arancino: 2 } },
  { nemici: ['turbine'], boss: true, cura: true, sole: true },
];

/** Giocatore "semplice": attacca sempre il primo nemico, usa l'aiutante se pronto e un arancino/cannolo
 *  su chi sta per finire KO. Serve a capire se chi non usa le abilità ce la fa. */
function scegliSemplice(_c: Combattente, b: Battaglia, inv: Record<string, number>): Azione {
  const vivi = b.vivi('nemici');
  if (b.aiutoPronto) return { tipo: 'aiutante', id: b.opzioni.aiutanti[0].id, bersaglio: vivi[0].uid };
  const grave = b.eroi.find((e) => e.pv > 0 && e.pv < e.max.pv * 0.3);
  const cibo = inv.cannolo ? 'cannolo' : inv.arancino ? 'arancino' : null;
  if (grave && cibo) return { tipo: 'oggetto', id: cibo, bersaglio: grave.uid };
  return { tipo: 'attacco', bersaglio: vivi[0].uid };
}

function scegli(c: Combattente, b: Battaglia, inv: Record<string, number>): Azione {
  const vivi = b.vivi('nemici');
  const eroi = b.eroi;
  const puo = (id: string) => c.abilita.includes(id) && b.puoUsare(c, id);
  const bersaglio = (el?: string) =>
    [...vivi].sort((x, y) => (el && y.debolezze.includes(el as never) ? 1 : 0) - (el && x.debolezze.includes(el as never) ? 1 : 0) || x.pv - y.pv)[0];
  if (b.aiutoPronto) return { tipo: 'aiutante', id: b.opzioni.aiutanti[0].id, bersaglio: vivi[0].uid };
  if (c.pv < c.max.pv * 0.3) {
    if (inv.cannolo) return { tipo: 'oggetto', id: 'cannolo', bersaglio: c.uid };
    if (inv.arancino) return { tipo: 'oggetto', id: 'arancino', bersaglio: c.uid };
  }
  if (c.id === 'isabella') {
    if (puo('soffio_vitale') && eroi.some((e) => e.pv <= 0)) return { tipo: 'abilita', id: 'soffio_vitale', bersaglio: eroi.find((e) => e.pv <= 0)!.uid };
    const feriti = eroi.filter((e) => e.pv > 0 && e.pv < e.max.pv * 0.6);
    if (feriti.length >= 2 && puo('arcobaleno')) return { tipo: 'abilita', id: 'arcobaleno' };
    const grave = eroi.filter((e) => e.pv > 0 && e.pv < e.max.pv * 0.45).sort((x, y) => x.pv / x.max.pv - y.pv / y.max.pv)[0];
    if (grave && puo('corno_curativo')) return { tipo: 'abilita', id: 'corno_curativo', bersaglio: grave.uid };
    if (puo('carica_unicorno') && c.pe > c.max.pe * 0.5) return { tipo: 'abilita', id: 'carica_unicorno', bersaglio: bersaglio('pietra').uid };
  }
  if (c.id === 'aurora') {
    const resistono = vivi.every((n) => n.resistenze.includes('fuoco'));
    if (!resistono) {
      if (vivi.length >= 2 && puo('pioggia_lapilli')) return { tipo: 'abilita', id: 'pioggia_lapilli' };
      if (puo('vampa')) return { tipo: 'abilita', id: 'vampa', bersaglio: bersaglio('fuoco').uid };
      if (puo('fiammata')) return { tipo: 'abilita', id: 'fiammata', bersaglio: bersaglio('fuoco').uid };
    }
    if (c.pe < 5 && inv.granita) return { tipo: 'oggetto', id: 'granita', bersaglio: c.uid };
  }
  if (c.id === 'antonio') {
    if (vivi.length >= 3 && puo('windmill')) return { tipo: 'abilita', id: 'windmill' };
    if (puo('tiro_a_giro')) return { tipo: 'abilita', id: 'tiro_a_giro', bersaglio: bersaglio('pietra').uid };
  }
  if (c.id === 'carla' && puo('colpo_furtivo')) return { tipo: 'abilita', id: 'colpo_furtivo', bersaglio: bersaglio().uid };
  return { tipo: 'attacco', bersaglio: bersaglio().uid };
}

async function partita(diff: Difficolta, semplice = false) {
  const eroi: Record<string, StatoEroe> = Object.fromEntries(PROTAGONISTI.map((p) => [p.id, nuovoStatoEroe(p.id)]));
  // Oggetti che si hanno arrivando nei sotterranei (forzieri e regali del capitolo)
  const inv: Record<string, number> = { arancino: 2, brioche: 1 };
  let sole = false;
  let carica = 0;
  let usi = 0;
  const info: string[] = [];
  for (const [i, s] of SEQUENZA.entries()) {
    for (const [k, v] of Object.entries(s.oggetti ?? {})) inv[k] = (inv[k] ?? 0) + v;
    if (s.sole) sole = true;
    if (s.cura) for (const [id, e] of Object.entries(eroi)) { const m = statistiche(id, e.livello); e.pv = m.pv; e.pe = m.pe; }
    const livMedio = Object.values(eroi).reduce((a, e) => a + e.livello, 0) / 4;
    const b = new Battaglia(DATI_BATTAGLIA, Object.entries(eroi).map(([id, e]) => eroeInBattaglia(id, e)), s.nemici, {
      difficolta: diff, fuga: !s.boss, inventario: inv, aiutanti: sole ? [{ id: 'sole', livello: livelloAiutante(usi) }] : [],
      caricaAiuto: carica, caricaNecessaria: DATI_BATTAGLIA.aiutanti ? 4 : 4, livelloMedio: livMedio,
    });
    const esito = await b.combatti({ scegli: async (c, bb) => (semplice ? scegliSemplice(c, bb, inv) : scegli(c, bb, inv)), mostra: async () => {} });
    carica = b.caricaAiuto;
    usi += b.chiamate.sole ?? 0;
    if (esito !== 'vittoria') return { vinto: false, dove: i, turni: b.turno, info, boss: b.nemici[0] };
    for (const c of b.eroi) {
      const e = eroi[c.id];
      e.pv = Math.max(1, c.pv);
      e.pe = c.pe;
      daiEsperienza(c.id, e, b.esperienza);
    }
    for (const o of b.bottino) inv[o] = (inv[o] ?? 0) + 1;
    info.push(`${s.nemici.join('+')}: ${b.turno} turni, PV ${b.eroi.map((c) => `${c.pv}/${c.max.pv}`).join(' ')}`);
    if (s.boss) return { vinto: true, dove: i, turni: b.turno, info, livelli: Object.values(eroi).map((e) => e.livello) };
  }
  return { vinto: true, dove: -1, turni: 0, info };
}

async function main() {
for (const [diff, semplice] of [['facile', false], ['normale', false], ['difficile', false], ['normale', true], ['facile', true]] as [Difficolta, boolean][]) {
  const N = 400;
  let vinte = 0;
  const perse: Record<number, number> = {};
  let turniBoss = 0;
  let esempio: string[] = [];
  let livelli: number[] = [];
  for (let k = 0; k < N; k++) {
    const r = await partita(diff, semplice);
    if (r.vinto) { vinte++; turniBoss += r.turni; livelli = r.livelli ?? livelli; if (!esempio.length) esempio = r.info; }
    else perse[r.dove] = (perse[r.dove] ?? 0) + 1;
  }
  console.log(`\n== ${diff}${semplice ? ' (giocatore che preme solo Attacca)' : ''}: vinte ${vinte}/${N} (${Math.round((vinte / N) * 100)}%), turni medi col boss ${(turniBoss / Math.max(1, vinte)).toFixed(1)}, livelli al boss ${livelli}`);
  console.log('   sconfitte per battaglia:', JSON.stringify(perse));
  for (const r of esempio) console.log('   ' + r);
}
}
main();
