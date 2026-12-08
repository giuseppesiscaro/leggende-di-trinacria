// Le aree della prova 2: il paese di Fiumicino (da esplorare, con i personaggi e i dialoghi del capitolo 4)
// e il Porto di Traiano, fatto di stanze collegate da porte (si chiudono finché ci sono nemici).
//
// Pianta: griglia di caratteri.
//   # muro (si vede la cima)   f facciata (mattoni al porto, vetrate all'aeroporto)   g cancello nella facciata (porta Nord)
//   G varco nel muro (porte Sud, Est, Ovest)   . pavimento
//   Porto:      c colonna  r colonna rotta  x cassa  v vaso  b braciere  w acqua del lago  F fontana
//   Fiumicino:  R tetto  h facciata di casa  B bar con tenda  a acqua del canale  p ponte  e prato  T albero  l lampione  n panchina
export type Porta = 'N' | 'S' | 'E' | 'O';
export type TipoNemico = 'pantegana' | 'anfora' | 'legionario' | 'centurione';

export interface Npc {
  id: string;
  x: number; // casella
  y: number;
  dialogo: string;
}
export interface Interazione {
  x: number; // casella in alto a sinistra
  y: number;
  w: number;
  h: number;
  dialogo: string;
  etichetta: string; // scritta sul tasto (es. "Guarda")
  se?: string; // condizione dei dialoghi (stato.condizione)
}
export interface DefArea {
  id: string;
  nome: string;
  tema: 'porto' | 'fiumicino';
  pianta: string[];
  /** Posizione nella minimappa (solo stanze del porto). */
  griglia?: [number, number];
  /** Dove portano le porte. */
  porte: Partial<Record<Porta, string>>;
  /** Porta chiusa da una condizione (es. il cancello del parco senza il permesso del custode). */
  portaChiusa?: { porta: Porta; se: string; avviso: string };
  /** Dove compare il cugino all'inizio della partita (casella). */
  partenza?: [number, number];
  /** Ondate di nemici (difficoltà normale; facile e difficile le adattano). */
  ondate?: TipoNemico[][];
  dialogoEntrata?: { id: string; se?: string };
  dialogoPrimaOndata?: string;
  dialogoDopo?: string;
  npc?: Npc[];
  interazioni?: Interazione[];
  forziere?: { x: number; y: number; premio: 'tari' | 'elmo' };
  /** Disegni sul pavimento. */
  mosaico?: { x: number; y: number; w: number; h: number };
  mosaicoTifeo?: { x: number; y: number };
  dune?: [number, number, number, number][];
  segno?: 'boss' | 'fontana' | 'mosaico';
  musica: string;
}

/** Costruisce una stanza del porto: muri, facciata in alto, porte al centro dei lati. */
function stanza(porte: Porta[], interno: string[]): string[] {
  const w = interno[0].length + 2;
  const h = interno.length + 4;
  const m = Math.floor(w / 2);
  const righe: string[][] = [];
  for (let y = 0; y < h; y++) {
    let r: string[];
    if (y === 0 || y === h - 1) r = Array(w).fill('#');
    else if (y <= 2) r = ['#', ...Array(w - 2).fill('f'), '#'];
    else r = ['#', ...interno[y - 3].split(''), '#'];
    righe.push(r);
  }
  const mh = Math.floor((h + 2) / 2);
  for (const p of porte) {
    if (p === 'N') for (const y of [1, 2]) for (const x of [m - 1, m]) righe[y][x] = 'g';
    if (p === 'S') for (const x of [m - 1, m]) righe[h - 1][x] = 'G';
    if (p === 'O') for (const y of [mh - 1, mh]) righe[y][0] = 'G';
    if (p === 'E') for (const y of [mh - 1, mh]) righe[y][w - 1] = 'G';
  }
  for (const r of righe) if (r.length !== w) throw new Error('Pianta non rettangolare');
  return righe.map((r) => r.join(''));
}

export const AREE: Record<string, DefArea> = {
  fiumicino: {
    id: 'fiumicino',
    nome: 'Fiumicino',
    tema: 'fiumicino',
    pianta: [
      '##############',
      '#ffffffffffff#',
      '#ffffffffffff#',
      '#............#',
      '#.l........l.#',
      '#............#',
      '#RRRR...eeeee#',
      '#hhhB...eeTee#',
      '#...........e#',
      '#............#',
      '#aaaaappaaaaa#',
      '#aaaaappaaaaa#',
      '#............#',
      '#.n........n.#',
      '#............#',
      '#eeT......Tee#',
      '#eee......eee#',
      '#............#',
      '#.l........l.#',
      '#............#',
      '######GG######',
    ],
    porte: { S: 'porto_ingresso' },
    griglia: [1, 5],
    partenza: [7, 4],
    portaChiusa: { porta: 'S', se: '!permesso_custode', avviso: 'Chiuso! Chiedi a Sor Settimio.' },
    dialogoEntrata: { id: 'fiumicino_arrivo', se: '!arrivati_fiumicino' },
    npc: [
      { id: 'pilota', x: 4, y: 3, dialogo: 'pilota' },
      { id: 'zio_peppe', x: 9, y: 8, dialogo: 'zio_peppe' },
      { id: 'zia_sarah', x: 10, y: 8, dialogo: 'zia_sarah' },
      { id: 'sora_nina', x: 3, y: 8, dialogo: 'sora_nina' },
      { id: 'livia', x: 3, y: 14, dialogo: 'livia' },
      { id: 'sor_settimio', x: 9, y: 18, dialogo: 'sor_settimio' },
    ],
    musica: 'mare',
  },

  porto_ingresso: {
    id: 'porto_ingresso',
    nome: 'Porto: ingresso',
    tema: 'porto',
    griglia: [1, 4],
    porte: { S: 'fiumicino', N: 'porto_magazzini' },
    pianta: stanza(
      ['N', 'S'],
      [
        '............',
        '..c......c..',
        '............',
        '....x.......',
        '............',
        '.r........v.',
        '............',
        '............',
        '..c......c..',
        '............',
        '............',
        '............',
      ],
    ),
    dialogoEntrata: { id: 'porto_arrivo', se: '!porto_visto' },
    dialogoPrimaOndata: 'porto_ingresso',
    ondate: [
      ['anfora', 'anfora', 'pantegana'], // come nel dialogo: due anfore e una pantegana
      ['pantegana', 'pantegana', 'pantegana', 'anfora'],
    ],
    dune: [[60, 120, 16, 5], [170, 200, 14, 4]],
    musica: 'sotterranei',
  },

  porto_magazzini: {
    id: 'porto_magazzini',
    nome: 'Porto: magazzini',
    tema: 'porto',
    griglia: [1, 3],
    porte: { S: 'porto_ingresso', N: 'porto_lago' },
    pianta: stanza(
      ['N', 'S'],
      [
        '...........v',
        '.xx.....x...',
        '.x..........',
        '............',
        '.....xx.....',
        '...v........',
        '............',
        '........x...',
        '.x......xx..',
        '............',
        '..........v.',
        '............',
      ],
    ),
    dialogoPrimaOndata: 'pantegane',
    ondate: [
      ['anfora', 'anfora', 'pantegana', 'pantegana'],
      ['anfora', 'anfora', 'anfora', 'pantegana'],
    ],
    dune: [[120, 90, 18, 5]],
    musica: 'sotterranei',
  },

  porto_lago: {
    id: 'porto_lago',
    nome: 'Porto: lago esagonale',
    tema: 'porto',
    griglia: [1, 2],
    porte: { S: 'porto_magazzini', O: 'porto_fontana', E: 'porto_legione' },
    pianta: stanza(
      ['S', 'O', 'E'],
      [
        '............',
        '.c........c.',
        '............',
        '....wwww....',
        '...wwwwww...',
        '...wwwwww...',
        '....wwww....',
        '............',
        '............',
        '.c........c.',
        '............',
        '............',
      ],
    ),
    ondate: [
      ['legionario', 'legionario', 'pantegana', 'pantegana'],
      ['legionario', 'legionario', 'anfora', 'anfora'],
    ],
    interazioni: [{ x: 4, y: 10, w: 4, h: 1, dialogo: 'lago_esagonale', etichetta: 'Guarda' }],
    musica: 'sotterranei',
  },

  porto_fontana: {
    id: 'porto_fontana',
    nome: 'Porto: fontana',
    tema: 'porto',
    griglia: [0, 2],
    porte: { E: 'porto_lago' },
    pianta: stanza(
      ['E'],
      [
        '............',
        '..b......b..',
        '............',
        '.....FF.....',
        '.....FF.....',
        '............',
        '............',
        '.r..........',
        '............',
        '..........v.',
        '............',
        '............',
      ],
    ),
    interazioni: [{ x: 6, y: 8, w: 2, h: 1, dialogo: 'fontana_porto', etichetta: 'Bevi' }],
    forziere: { x: 6, y: 12, premio: 'elmo' },
    segno: 'fontana',
    musica: 'mare',
  },

  porto_legione: {
    id: 'porto_legione',
    nome: 'Porto: sala della legione',
    tema: 'porto',
    griglia: [2, 2],
    porte: { O: 'porto_lago', N: 'porto_centurione' },
    pianta: stanza(
      ['O', 'N'],
      [
        '............',
        '..b......b..',
        '............',
        '.c...c..c...',
        '............',
        '............',
        '............',
        '...c..c...c.',
        '............',
        '............',
        '.v..........',
        '............',
      ],
    ),
    dialogoPrimaOndata: 'porto_legione',
    ondate: [
      ['legionario', 'legionario', 'legionario'],
      ['legionario', 'legionario', 'legionario', 'anfora', 'anfora'],
    ],
    forziere: { x: 6, y: 9, premio: 'tari' },
    musica: 'sotterranei',
  },

  porto_centurione: {
    id: 'porto_centurione',
    nome: 'Porto: sala del Centurione',
    tema: 'porto',
    griglia: [2, 1],
    porte: { S: 'porto_legione', N: 'porto_mosaico' },
    pianta: stanza(
      ['S', 'N'],
      [
        '............',
        '..b......b..',
        '............',
        '............',
        '..c......c..',
        '............',
        '............',
        '............',
        '..c......c..',
        '............',
        '............',
        '............',
      ],
    ),
    dialogoPrimaOndata: 'centurione_prima',
    dialogoDopo: 'centurione_dopo',
    ondate: [['centurione', 'legionario', 'legionario']],
    mosaico: { x: 4, y: 9, w: 6, h: 4 },
    segno: 'boss',
    musica: 'boss',
  },

  porto_mosaico: {
    id: 'porto_mosaico',
    nome: 'Porto: sala del mosaico',
    tema: 'porto',
    griglia: [2, 0],
    porte: { S: 'porto_centurione' },
    pianta: stanza(
      ['S'],
      [
        '............',
        '..b......b..',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '.c........c.',
        '............',
        '............',
        '............',
      ],
    ),
    mosaicoTifeo: { x: 4, y: 6 },
    interazioni: [{ x: 4, y: 6, w: 6, h: 5, dialogo: 'mosaico', etichetta: 'Guarda' }],
    segno: 'mosaico',
    musica: 'grotta',
  },
};

/** Porta dall'altra parte: si esce a Nord, si entra dalla porta Sud della stanza dopo. */
export const OPPOSTA: Record<Porta, Porta> = { N: 'S', S: 'N', E: 'O', O: 'E' };

/** Ondate adattate alla difficoltà: a Facile un nemico in meno per ondata, a Difficile uno in più. */
export function ondatePer(area: DefArea, difficolta: 'facile' | 'normale' | 'difficile'): TipoNemico[][] {
  const o = area.ondate ?? [];
  if (difficolta === 'facile') return o.map((w) => (w.length > 2 ? w.slice(0, -1) : w));
  if (difficolta === 'difficile') return o.map((w) => [...w, w.find((t) => t !== 'centurione') ?? 'legionario']);
  return o;
}
