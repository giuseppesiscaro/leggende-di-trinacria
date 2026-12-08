// Simulazione automatica delle battaglie dei capitoli 1, 2, 3 e 4 (per bilanciare i numeri).
// Uso: npm run simula   (compila questo file con Vite e lo esegue con Node)
// Un "giocatore automatico" ragionevole affronta in fila le battaglie dei sotterranei
// e il boss, a tutte le difficoltà, e stampa quante volte vince.
import { DATI_BATTAGLIA, PROTAGONISTI } from '../src/dati';
import { Battaglia, type Azione, type Combattente, type Difficolta } from '../src/battaglia/motore';
import { daiEsperienza, eroeInBattaglia, livelloAiutante, nuovoStatoEroe, statistiche, type StatoEroe } from '../src/battaglia/progressione';

// Solo gli scontri OBBLIGATORI dei sotterranei, nell'ordine della mappa (caso più difficile: chi evita
// gli scontri facoltativi arriva al Guardiano più debole). sole: da qui Sole è nel gruppo. oggetti: forzieri/scavi trovati prima.
const SEQUENZA: { nemici: string[]; boss?: boolean; cura?: boolean; sole?: boolean; ciro?: boolean; arcile?: boolean; zioAle?: boolean; roma?: boolean; facoltativo?: boolean; oggetti?: Record<string, number> }[] = [
  { nemici: ['pupo_stregato'] },
  { nemici: ['lapillo', 'lapillo', 'lapillo'], oggetti: { arancino: 2 } },
  { nemici: ['scarrafuni', 'scarrafuni'] },
  { nemici: ['vampata', 'vampata'], sole: true, oggetti: { granita: 2, arancino: 2 } },
  { nemici: ['turbine'], boss: true, cura: true, sole: true },
  // Capitolo 2: si riparte riposati; i nemici deboli (pecore, gabbiani) li scaccia Ciro.
  // Obbligatori: le tre strettoie sorvegliate della scogliera, poi la pozza (cura) e Polifemo.
  { nemici: ['granchio', 'granchio'], cura: true, ciro: true, oggetti: { granita: 2 } },
  { nemici: ['granchio', 'gabbiano', 'pecora'], oggetti: { cannolo: 1 } },
  { nemici: ['granchio', 'riccio', 'gabbiano'] },
  { nemici: ['polifemo'], boss: true, cura: true },
  // Capitolo 3: Arcile e la grotta marina. Obbligatorie le tre strettoie; la Murena gigante si può
  // evitare (Carla passa di nascosto: variante "furtiva"). Dopo di lei zio Ale entra tra gli aiutanti.
  { nemici: ['medusa', 'murena'], cura: true, arcile: true, oggetti: { granita: 3 } },
  { nemici: ['scorfano', 'pesce_palla', 'medusa'] },
  { nemici: ['murena_gigante'], boss: true, facoltativo: true, oggetti: { arancino: 3 } },
  { nemici: ['murena', 'scorfano', 'pesce_palla'], zioAle: true },
  { nemici: ['purpu'], boss: true, cura: true },
  // Capitolo 4: Fiumicino e i Porti di Claudio e Traiano. Da qui gli aiutanti sono zio Peppe e zia Sarah.
  // Obbligatori: l'ingresso del parco, una delle due guardie del lago, la legione e il Centurione
  // (la fontana, prima della legione, cura; ci si può tornare anche prima del boss).
  { nemici: ['anfora', 'anfora', 'pantegana'], cura: true, roma: true, oggetti: { cannolo: 2, suppli: 2 } },
  { nemici: ['legionario', 'anfora'], oggetti: { maritozzo: 2 } },
  { nemici: ['legionario', 'legionario', 'anfora'], cura: true },
  { nemici: ['centurione'], boss: true, cura: true },
];

/** Giocatore "semplice": attacca sempre il primo nemico, usa l'aiutante se pronto e un arancino/cannolo
 *  su chi sta per finire KO. Serve a capire se chi non usa le abilità ce la fa. */
function scegliSemplice(_c: Combattente, b: Battaglia, inv: Record<string, number>): Azione {
  const vivi = b.vivi('nemici');
  if (b.aiutoPronto) return { tipo: 'aiutante', id: b.opzioni.aiutanti[0].id, bersaglio: vivi[0].uid };
  const grave = b.eroi.find((e) => e.pv > 0 && e.pv < e.max.pv * 0.3);
  const cibo = inv.cannolo ? 'cannolo' : inv.suppli ? 'suppli' : inv.arancino ? 'arancino' : null;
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
    if (inv.suppli) return { tipo: 'oggetto', id: 'suppli', bersaglio: c.uid };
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
    if (c.pe < 5 && (inv.maritozzo || inv.granita)) return { tipo: 'oggetto', id: inv.maritozzo ? 'maritozzo' : 'granita', bersaglio: c.uid };
  }
  if (c.id === 'antonio') {
    if (vivi.length >= 3 && puo('windmill')) return { tipo: 'abilita', id: 'windmill' };
    if (puo('tiro_a_giro')) return { tipo: 'abilita', id: 'tiro_a_giro', bersaglio: bersaglio('pietra').uid };
  }
  if (c.id === 'carla' && puo('colpo_furtivo')) return { tipo: 'abilita', id: 'colpo_furtivo', bersaglio: bersaglio().uid };
  return { tipo: 'attacco', bersaglio: bersaglio().uid };
}

// Equipaggiamento comprato all'armeria prima del capitolo 2 (variante "con armeria"): armi base e gilet.
const ARMI_BASE: Record<string, string> = { aurora: 'bastone_ulivo', carla: 'fionda_carrubo', antonio: 'pallone_cuoio', isabella: 'ferri_argento' };
// ...e prima del capitolo 3 le armi del secondo livello (con i tarì dei capitoli 1 e 2) e il mantello.
const ARMI_2: Record<string, string> = { aurora: 'bacchetta_ossidiana', carla: 'pugnale_corallo', antonio: 'pallone_rossazzurro', isabella: 'cappuccio_corno' };
// ...e prima del capitolo 4 le armi del chiosco di Arcile e la muta da sub.
const ARMI_3: Record<string, string> = { aurora: 'conchiglia_tritone', carla: 'arpione_canna', antonio: 'pallone_giallorosso', isabella: 'briglie_posidonia' };

async function partita(diff: Difficolta, semplice = false, armeria = false, furtiva = false) {
  const eroi: Record<string, StatoEroe> = Object.fromEntries(PROTAGONISTI.map((p) => [p.id, nuovoStatoEroe(p.id)]));
  const livelliBoss: number[][] = [];
  // Oggetti che si hanno arrivando nei sotterranei (forzieri e regali del capitolo)
  const inv: Record<string, number> = { arancino: 2, brioche: 1 };
  let sole = false;
  let ciro = false;
  let zioAle = false;
  let roma = false;
  let carica = 0;
  let usi = 0;
  const info: string[] = [];
  for (const [i, s] of SEQUENZA.entries()) {
    for (const [k, v] of Object.entries(s.oggetti ?? {})) inv[k] = (inv[k] ?? 0) + v;
    if (s.sole) sole = true;
    if (s.ciro) {
      ciro = true;
      if (armeria) for (const [id, e] of Object.entries(eroi)) e.equip = { arma: ARMI_BASE[id], armatura: 'gilet_lino' };
    }
    if (s.facoltativo && furtiva) continue; // scontro evitato: niente esperienza (gli oggetti del forziere ci sono lo stesso)
    if (s.arcile) {
      if (armeria) for (const [id, e] of Object.entries(eroi)) e.equip = { arma: ARMI_2[id], armatura: 'mantello_madonie' };
    }
    if (s.zioAle) zioAle = true;
    if (s.roma) {
      roma = true;
      if (armeria) for (const [id, e] of Object.entries(eroi)) e.equip = { arma: ARMI_3[id], armatura: 'muta_sub' };
    }
    if (s.cura) for (const [id, e] of Object.entries(eroi)) { const m = statistiche(id, e.livello); e.pv = m.pv; e.pe = m.pe; }
    const livMedio = Object.values(eroi).reduce((a, e) => a + e.livello, 0) / 4;
    const b = new Battaglia(DATI_BATTAGLIA, Object.entries(eroi).map(([id, e]) => eroeInBattaglia(id, e)), s.nemici, {
      difficolta: diff, fuga: !s.boss, inventario: inv, // Due aiutanti in battaglia: quando arriva zio Ale prende il posto di Sole (come nel gioco)
      aiutanti: roma ? [{ id: 'zio_peppe', livello: 1 }, { id: 'zia_sarah', livello: 1 }] : zioAle ? [{ id: 'zio_ale', livello: 1 }, { id: 'ciro', livello: 1 }] : [...(sole ? [{ id: 'sole', livello: livelloAiutante(usi) }] : []), ...(ciro ? [{ id: 'ciro', livello: 1 }] : [])],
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
    if (s.boss) livelliBoss.push(Object.values(eroi).map((e) => e.livello));
  }
  return { vinto: true, dove: -1, turni: 0, info, livelli: livelliBoss };
}

async function main() {
const iBoss = SEQUENZA.map((s, i) => (s.boss ? i : -1)).filter((i) => i >= 0);
for (const [diff, semplice, armeria, furtiva] of [['facile', false, false, false], ['normale', false, false, false], ['normale', false, true, false], ['normale', false, true, true], ['difficile', false, true, false], ['normale', true, false, false], ['facile', true, false, false], ['facile', true, true, true]] as [Difficolta, boolean, boolean, boolean][]) {
  const N = 400;
  let vinte = 0;
  const perse: Record<number, number> = {};
  let turniBoss = 0;
  let esempio: string[] = [];
  let livelli: number[][] = [];
  for (let k = 0; k < N; k++) {
    const r = await partita(diff, semplice, armeria, furtiva);
    if (r.vinto) { vinte++; livelli = r.livelli ?? livelli; if (!esempio.length) esempio = r.info; }
    else perse[r.dove] = (perse[r.dove] ?? 0) + 1;
  }
  // Percentuale di chi supera ogni boss (le sconfitte prima del boss contano come non superato)
  const superati = iBoss.map((ib) => N - Object.entries(perse).filter(([d]) => +d <= ib).reduce((a, [, v]) => a + v, 0));
  void turniBoss;
  console.log(`\n== ${diff}${semplice ? ' (solo Attacca)' : ''}${armeria ? ' + armi' : ''}${furtiva ? ' + Carla furtiva' : ''}: ${iBoss.map((ib, k) => `${SEQUENZA[ib].nemici[0]} ${Math.round((superati[k] / N) * 100)}%`).join(', ')}; livelli ai boss ${JSON.stringify(livelli)}`);
  console.log('   sconfitte per battaglia:', JSON.stringify(perse));
  for (const r of esempio) console.log('   ' + r);
}
}
main();
