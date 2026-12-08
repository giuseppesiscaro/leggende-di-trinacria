// Le aree della prova 2: il paese di Fiumicino (da esplorare, con i personaggi e i dialoghi del capitolo 4)
// e il Porto di Traiano, fatto di stanze collegate da porte (si chiudono finché ci sono nemici).
//
// Pianta: griglia di caratteri.
//   # muro (si vede la cima)   f facciata (mattoni al porto, vetrate all'aeroporto)   g cancello nella facciata (porta Nord)
//   G varco nel muro (porte Sud, Est, Ovest)   . pavimento
//   Porto:      c colonna  r colonna rotta  x cassa  v vaso  b braciere  w acqua del lago  F fontana
//   Fiumicino:  R tetto  h facciata di casa  B bar con tenda  a acqua del canale  p ponte  e prato  T albero  l lampione  n panchina
//   Stretto:    m mare  y sabbia  P pilone  Y barca  k scoglio  u reti stese  L faro  (F sorgente, w pozza tra gli scogli)
//   Catania:    , basolato bianco  E U Liotru (2x2)  X bancarella della pescheria  f facciata del Duomo  w fontana dell'Amenano
//   Interni:    Q palco dei pupi  K bancone   Sotterranei: s sabbia smossa (dove scava Sole)
export type Porta = 'N' | 'S' | 'E' | 'O';
export type TipoNemico = 'pantegana' | 'anfora' | 'legionario' | 'centurione' | 'granchio' | 'gabbiano' | 'medusa' | 'cariddi' | 'lapillo' | 'vampata' | 'scarrafuni' | 'pupo_stregato' | 'turbine';
export const BOSS: TipoNemico[] = ['centurione', 'cariddi', 'turbine'];

export interface Npc {
  id: string;
  x: number; // casella
  y: number;
  dialogo: string;
  /** Condizione dei dialoghi: se non vale, il personaggio non c'è (es. un cugino che si è già unito). */
  se?: string;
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
  tema: 'porto' | 'fiumicino' | 'faro' | 'costa' | 'catania' | 'interno' | 'terme';
  /** A quale livello appartiene (la minimappa mostra solo le stanze dello stesso livello). */
  livello: 'porto' | 'stretto' | 'catania' | 'sotterranei';
  /** Condizione per cui la stanza è al buio (es. finché Aurora non accende le torce). */
  buio?: string;
  pianta: string[];
  /** Posizione nella minimappa (solo stanze del porto). */
  griglia?: [number, number];
  /** Dove portano le porte. */
  porte: Partial<Record<Porta, string>>;
  /** Scritte sopra le porte (es. "Armeria"). */
  insegne?: Partial<Record<Porta, string>>;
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
  forziere?: { x: number; y: number; premio: 'tari' | 'vita'; nome?: string };
  /** Il gorgo di Cariddi (centro in caselle, raggio in pixel): acqua bassa che gira, ci si cammina. */
  gorgo?: { x: number; y: number; r: number };
  /** Disegni sul pavimento. */
  mosaico?: { x: number; y: number; w: number; h: number };
  mosaicoTifeo?: { x: number; y: number };
  dune?: [number, number, number, number][];
  segno?: 'boss' | 'fontana' | 'mosaico';
  /** Personaggi che si vedono ma non parlano (es. la colonna crepata sotto l'acqua). */
  decorazioni?: { tex: string; x: number; y: number; scala?: number; acqua?: boolean }[];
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
    livello: 'porto',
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
    livello: 'porto',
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
    livello: 'porto',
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
    livello: 'porto',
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
    livello: 'porto',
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
    forziere: { x: 6, y: 12, premio: 'vita', nome: 'Elmo di bronzo' },
    segno: 'fontana',
    musica: 'mare',
  },

  porto_legione: {
    id: 'porto_legione',
    nome: 'Porto: sala della legione',
    tema: 'porto',
    livello: 'porto',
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
    livello: 'porto',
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
    livello: 'porto',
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

  // ================================================================ lo Stretto di Messina
  torre_faro: {
    id: 'torre_faro',
    nome: 'Torre Faro',
    tema: 'faro',
    livello: 'stretto',
    griglia: [0, 0],
    partenza: [7, 15],
    pianta: [
      '##############',
      '#mmmmmmmmmmmm#',
      '#mmmmpmmmmmmm#',
      '#mmmYpmmmmmmm#',
      '#yyyyyyyyyyyy#',
      '#yyyyyyyyyPyy#',
      '#............#',
      '#.l....l....l#',
      '#RRRR....RRRR#',
      '#hhhB....hhhh#',
      '#............#',
      '#..n......n..#',
      '#aaaa....aaaa#',
      '#aaaa....aaaa#',
      '#............#',
      '#.T........T.#',
      '#............#',
      '#..l......l..#',
      '#............#',
      '#eeT......Tee#',
      '#ee........ee#',
      '######GG######',
    ],
    porte: { S: 'stretto_spiaggia' },
    portaChiusa: { porta: 'S', se: '!giubbotto', avviso: 'Senza giubbotto no! Chiedi a Capitano Ninu.' },
    dialogoEntrata: { id: 'st_arrivo', se: '!arrivati_stretto' },
    npc: [
      { id: 'capitano_ninu', x: 5, y: 2, dialogo: 'st_capitano_ninu' },
      { id: 'zio_peppe', x: 8, y: 10, dialogo: 'st_zio_peppe' },
      { id: 'zia_sarah', x: 9, y: 10, dialogo: 'st_zia_sarah' },
      { id: 'za_nunzia', x: 4, y: 10, dialogo: 'st_za_nunzia' },
      { id: 'nonna_tindara', x: 11, y: 11, dialogo: 'st_nonna_tindara' },
    ],
    interazioni: [{ x: 9, y: 4, w: 3, h: 3, dialogo: 'st_pilone', etichetta: 'Guarda' }],
    musica: 'mare',
  },

  stretto_spiaggia: {
    id: 'stretto_spiaggia',
    nome: 'La spiaggia',
    tema: 'costa',
    livello: 'stretto',
    griglia: [0, 1],
    porte: { N: 'torre_faro', S: 'stretto_reti' },
    pianta: stanza(
      ['N', 'S'],
      [
        '............',
        '.k........k.',
        '............',
        '....uuu.....',
        '....uuu...x.',
        '............',
        '.v..........',
        '.......kk...',
        '............',
        '..x.........',
        '............',
        '............',
      ],
    ),
    dialogoPrimaOndata: 'st_spiaggia',
    ondate: [
      ['granchio', 'granchio', 'granchio'],
      ['granchio', 'granchio', 'granchio', 'gabbiano'],
    ],
    musica: 'sotterranei',
  },

  stretto_reti: {
    id: 'stretto_reti',
    nome: 'Le reti dei pescatori',
    tema: 'costa',
    livello: 'stretto',
    griglia: [0, 2],
    porte: { N: 'stretto_spiaggia', S: 'stretto_scogli', E: 'stretto_barca' },
    pianta: stanza(
      ['N', 'S', 'E'],
      [
        '............',
        '.uuu....uuu.',
        '.uuu....uuu.',
        '............',
        '..x......x..',
        '............',
        '....k..k....',
        '............',
        '..x......x..',
        '............',
        '.uuu....uuu.',
        '............',
      ],
    ),
    dialogoPrimaOndata: 'st_reti',
    ondate: [
      ['gabbiano', 'gabbiano', 'granchio', 'granchio'],
      ['gabbiano', 'gabbiano', 'gabbiano', 'granchio', 'granchio'],
    ],
    musica: 'sotterranei',
  },

  stretto_barca: {
    id: 'stretto_barca',
    nome: 'La barca rovesciata',
    tema: 'costa',
    livello: 'stretto',
    griglia: [1, 2],
    porte: { O: 'stretto_reti' },
    pianta: stanza(
      ['O'],
      [
        '.........mmm',
        '..k......mmm',
        '.........mmm',
        '.....FF...mm',
        '.....FF...mm',
        '..........mm',
        '..YY......mm',
        '..........mm',
        '.k.......mmm',
        '.........mmm',
        '..v......mmm',
        '.........mmm',
      ],
    ),
    interazioni: [
      { x: 6, y: 8, w: 2, h: 1, dialogo: 'st_sorgente', etichetta: 'Bevi' },
      { x: 9, y: 9, w: 2, h: 3, dialogo: 'st_fata_morgana', etichetta: 'Guarda' },
    ],
    forziere: { x: 4, y: 13, premio: 'vita', nome: 'Corallo portafortuna' },
    segno: 'fontana',
    musica: 'mare',
  },

  stretto_scogli: {
    id: 'stretto_scogli',
    nome: 'Gli scogli',
    tema: 'costa',
    livello: 'stretto',
    griglia: [0, 3],
    porte: { N: 'stretto_reti', S: 'stretto_faro' },
    pianta: stanza(
      ['N', 'S'],
      [
        '............',
        '.ww....k....',
        '.ww.........',
        '.....k...ww.',
        '.........ww.',
        '..k.........',
        '............',
        '.ww.....k...',
        '.ww.........',
        '.......ww...',
        '..k....ww...',
        '............',
      ],
    ),
    dialogoPrimaOndata: 'st_scogli',
    ondate: [
      ['medusa', 'medusa', 'granchio', 'granchio'],
      ['medusa', 'medusa', 'medusa', 'gabbiano', 'gabbiano'],
    ],
    musica: 'sotterranei',
  },

  stretto_faro: {
    id: 'stretto_faro',
    nome: 'Il faro di Capo Peloro',
    tema: 'costa',
    livello: 'stretto',
    griglia: [0, 4],
    porte: { N: 'stretto_scogli', E: 'stretto_cariddi' },
    pianta: stanza(
      ['N', 'E'],
      [
        '............',
        '.k........k.',
        '............',
        '....LL......',
        '....LL......',
        '............',
        '..........x.',
        '.x..........',
        '......k.....',
        '............',
        '............',
        '.v..........',
      ],
    ),
    dialogoPrimaOndata: 'st_faro',
    ondate: [
      ['granchio', 'granchio', 'gabbiano', 'gabbiano', 'medusa'],
      ['granchio', 'granchio', 'granchio', 'gabbiano', 'gabbiano', 'medusa', 'medusa'],
    ],
    forziere: { x: 9, y: 14, premio: 'tari' },
    musica: 'sotterranei',
  },

  stretto_cariddi: {
    id: 'stretto_cariddi',
    nome: 'Il gorgo di Cariddi',
    tema: 'costa',
    livello: 'stretto',
    griglia: [1, 4],
    porte: { O: 'stretto_faro', E: 'stretto_grotta' },
    pianta: stanza(
      ['O', 'E'],
      [
        '............',
        '.k........k.',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '.k........k.',
        '............',
      ],
    ),
    gorgo: { x: 7, y: 9, r: 52 },
    dialogoPrimaOndata: 'st_cariddi_prima',
    dialogoDopo: 'st_cariddi_dopo',
    ondate: [['cariddi', 'granchio', 'granchio']],
    segno: 'boss',
    musica: 'boss',
  },

  stretto_grotta: {
    id: 'stretto_grotta',
    nome: 'Grotta di Colapesce',
    tema: 'costa',
    livello: 'stretto',
    griglia: [2, 4],
    porte: { O: 'stretto_cariddi' },
    pianta: stanza(
      ['O'],
      [
        '............',
        '.k........k.',
        '............',
        '...wwwwww...',
        '...wwwwww...',
        '...wwwwww...',
        '...wwwwww...',
        '............',
        '............',
        '.k........k.',
        '............',
        '............',
      ],
    ),
    npc: [{ id: 'colapesce', x: 7, y: 10, dialogo: 'st_colapesce' }],
    decorazioni: [{ acqua: true, tex: 'colonna_crepata', x: 7 * 16, y: 9 * 16 + 4 }],
    segno: 'mosaico',
    musica: 'grotta',
  },

  // ================================================================ Capitolo 1: Catania (testi originali del gioco a turni)

  catania: {
    id: 'catania',
    nome: 'Piazza del Duomo',
    tema: 'catania',
    livello: 'catania',
    griglia: [1, 1],
    pianta: [
      '##############',
      '#fffffffff#gg#',
      '#fffffffff#gg#',
      '#............#',
      '#.l..,,,,..l.#',
      '#....,..,....#',
      '#....,..,....#',
      '#,,,,,EE,,,,,#',
      '#....,EE,....#',
      'G....,..,....G',
      'G....,..,....G',
      '#....,,,,....#',
      '#.l........l.#',
      '#............#',
      '#.ww.........#',
      '#.ww.......n.#',
      '#............#',
      '#.XXX....XXX.#',
      '#............#',
      '#.x.......x..#',
      '#.XXX....XXX.#',
      '#............#',
      '######GG######',
    ],
    porte: { N: 'via_etnea', O: 'bottega_pupi', E: 'armeria', S: 'sott_scala' },
    insegne: { N: 'Via Etnea', O: 'Pupi', E: 'Armeria' },
    partenza: [7, 12],
    portaChiusa: { porta: 'S', se: '!sotterranei_aperti', avviso: 'Una grata chiusa. Sotto è buio...' },
    dialogoEntrata: { id: 'intro', se: '!intro_vista' },
    npc: [
      { id: 'za_pina', x: 3, y: 5, dialogo: 'za_pina' },
      { id: 'antonio', x: 9, y: 13, dialogo: 'antonio', se: '!gruppo:antonio' },
      { id: 'gnazio', x: 6, y: 18, dialogo: 'gnazio' },
      { id: 'carla', x: 12, y: 21, dialogo: 'carla', se: '!gruppo:carla' },
    ],
    interazioni: [
      { x: 5, y: 6, w: 4, h: 4, dialogo: 'liotru', etichetta: 'Parla' },
      { x: 4, y: 3, w: 3, h: 1, dialogo: 'duomo_porta', etichetta: 'Guarda' },
      { x: 1, y: 13, w: 3, h: 3, dialogo: 'amenano', etichetta: 'Guarda' },
      { x: 2, y: 16, w: 2, h: 1, dialogo: 'bancarella', etichetta: 'Guarda' },
    ],
    forziere: { x: 1, y: 21, premio: 'tari' },
    musica: 'mare',
  },

  via_etnea: {
    id: 'via_etnea',
    nome: 'Via Etnea',
    tema: 'catania',
    livello: 'catania',
    griglia: [1, 0],
    pianta: [
      '##############',
      '#RRRR....RRRR#',
      '#hhhh....hhhh#',
      '#.l........l.#',
      '#............#',
      '#eT........Te#',
      '#ee........ee#',
      '#.....RR.....#',
      '#.....BB.....#',
      '#............#',
      '#............#',
      '#RRR......RRR#',
      '#hhh......hhh#',
      '#.l........l.#',
      '#............#',
      '#eT........Te#',
      '#ee........ee#',
      '#............#',
      '#............#',
      '######GG######',
    ],
    porte: { S: 'catania' },
    npc: [
      { id: 'don_saro', x: 5, y: 9, dialogo: 'don_saro' },
      { id: 'isabella', x: 8, y: 10, dialogo: 'isabella', se: '!gruppo:isabella' },
      { id: 'turista', x: 4, y: 14, dialogo: 'turista' },
    ],
    interazioni: [{ x: 6, y: 8, w: 2, h: 1, dialogo: 'chiosco', etichetta: 'Guarda' }],
    forziere: { x: 12, y: 18, premio: 'tari' },
    musica: 'mare',
  },

  bottega_pupi: {
    id: 'bottega_pupi',
    nome: 'Bottega dei pupi',
    tema: 'interno',
    livello: 'catania',
    griglia: [0, 1],
    porte: { E: 'catania' },
    pianta: stanza(['E'], ['QQQQQQQQQQ', '..........', '..........', '..........', '..........', '..........']),
    npc: [{ id: 'mastro_turi', x: 3, y: 5, dialogo: 'mastro_turi' }],
    interazioni: [{ x: 1, y: 2, w: 10, h: 2, dialogo: 'palco_pupi', etichetta: 'Guarda' }],
    decorazioni: [
      { tex: 'vecchio_pupo', x: 4 * 16, y: 3 * 16 + 10 },
      { tex: 'vecchio_pupo2', x: 6 * 16, y: 3 * 16 + 10 },
      { tex: 'vecchio_pupo', x: 8 * 16, y: 3 * 16 + 10 },
    ],
    forziere: { x: 9, y: 8, premio: 'vita', nome: 'Elmo di latta dei pupi' },
    musica: 'mare',
  },

  armeria: {
    id: 'armeria',
    nome: 'Armeria di Mastro Nino',
    tema: 'interno',
    livello: 'catania',
    griglia: [2, 1],
    porte: { O: 'catania' },
    pianta: stanza(['O'], ['..........', 'KKKKKKK...', '..........', '..........', '..........', '..........']),
    npc: [{ id: 'mastro_nino', x: 9, y: 4, dialogo: 'mastro_nino' }],
    interazioni: [{ x: 1, y: 2, w: 10, h: 2, dialogo: 'rastrelliera', etichetta: 'Guarda' }],
    forziere: { x: 10, y: 8, premio: 'tari' },
    musica: 'mare',
  },

  // ---------------------------------------------------------------- i sotterranei: le terme romane sotto la piazza
  sott_scala: {
    id: 'sott_scala',
    nome: 'Terme: la scala',
    tema: 'terme',
    livello: 'sotterranei',
    griglia: [1, 0],
    porte: { N: 'catania', S: 'sott_pupi' },
    pianta: stanza(
      ['N', 'S'],
      [
        '............',
        '.b........b.',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '.c........c.',
        '............',
        '.b........b.',
        '............',
      ],
    ),
    buio: '!torce_accese',
    dialogoEntrata: { id: 'sotterranei_buio', se: '!torce_accese' },
    mosaico: { x: 3, y: 6, w: 8, h: 6 },
    forziere: { x: 11, y: 4, premio: 'tari' },
    musica: 'sotterranei',
  },

  sott_pupi: {
    id: 'sott_pupi',
    nome: 'Terme: i pupi stregati',
    tema: 'terme',
    livello: 'sotterranei',
    griglia: [1, 1],
    porte: { N: 'sott_scala', S: 'sott_fiume' },
    pianta: stanza(
      ['N', 'S'],
      [
        '............',
        '.b........b.',
        '............',
        '...c....c...',
        '............',
        '............',
        '............',
        '............',
        '...c....c...',
        '............',
        '..x......v..',
        '............',
      ],
    ),
    dialogoPrimaOndata: 'pupi_prima',
    dialogoDopo: 'pupi_dopo',
    ondate: [
      ['pupo_stregato', 'pupo_stregato'], // come nel gioco a turni: due pupi sbarrano la strada
      ['pupo_stregato', 'pupo_stregato', 'lapillo', 'lapillo'],
    ],
    musica: 'sotterranei',
  },

  sott_fiume: {
    id: 'sott_fiume',
    nome: "Terme: l'acqua",
    tema: 'terme',
    livello: 'sotterranei',
    griglia: [1, 2],
    porte: { N: 'sott_pupi', O: 'sott_sole', E: 'sott_colonne', S: 'sott_turbine' },
    portaChiusa: { porta: 'S', se: '!turbine_sconfitto', avviso: 'Macerie! Di qua non si passa.' },
    pianta: stanza(
      ['N', 'S', 'O', 'E'],
      [
        '............',
        '.c........c.',
        '............',
        'www.wwwwwwww',
        'www.wwwwwwww',
        '............',
        '............',
        'wwwwwwww.www',
        'wwwwwwww.www',
        '............',
        '.c........c.',
        '............',
      ],
    ),
    ondate: [
      ['lapillo', 'lapillo', 'lapillo'],
      ['vampata', 'lapillo', 'lapillo', 'lapillo'],
    ],
    musica: 'sotterranei',
  },

  sott_sole: {
    id: 'sott_sole',
    nome: 'Terme: la sabbia',
    tema: 'terme',
    livello: 'sotterranei',
    griglia: [0, 2],
    porte: { E: 'sott_fiume' },
    pianta: stanza(
      ['E'],
      [
        '............',
        '.ss.........',
        '.ss.....x...',
        '............',
        '....s.......',
        '............',
        '............',
        '.......ss...',
        '..x....ss...',
        '............',
        '.ss.......x.',
        '............',
      ],
    ),
    dialogoPrimaOndata: 'scarrafuni_prima',
    ondate: [
      ['scarrafuni', 'scarrafuni'], // come nel gioco a turni: due scarrafuni di guardia
      ['scarrafuni', 'scarrafuni', 'lapillo'],
    ],
    npc: [{ id: 'sole', x: 2, y: 9, dialogo: 'sole', se: '!aiutante:sole' }],
    interazioni: [
      { x: 1, y: 4, w: 2, h: 2, dialogo: 'scava_1', etichetta: 'Annusa' },
      { x: 8, y: 10, w: 2, h: 2, dialogo: 'scava_2', etichetta: 'Annusa' },
    ],
    musica: 'sotterranei',
  },

  sott_colonne: {
    id: 'sott_colonne',
    nome: 'Terme: le colonne',
    tema: 'terme',
    livello: 'sotterranei',
    griglia: [2, 2],
    porte: { O: 'sott_fiume', S: 'sott_sorgente' },
    pianta: stanza(
      ['O', 'S'],
      [
        '............',
        '..c..c..c...',
        '............',
        '............',
        '..c..c..c...',
        '............',
        '............',
        '..c..c..c...',
        '............',
        '............',
        '.v.......x..',
        '............',
      ],
    ),
    ondate: [
      ['vampata', 'vampata', 'lapillo'],
      ['scarrafuni', 'vampata', 'lapillo', 'scarrafuni'],
    ],
    forziere: { x: 10, y: 4, premio: 'vita', nome: 'Cannolo gigante' },
    musica: 'sotterranei',
  },

  sott_sorgente: {
    id: 'sott_sorgente',
    nome: 'Terme: la sorgente',
    tema: 'terme',
    livello: 'sotterranei',
    griglia: [2, 3],
    porte: { N: 'sott_colonne', O: 'sott_turbine' },
    pianta: stanza(
      ['N', 'O'],
      [
        '............',
        '.b........b.',
        '............',
        '.......www..',
        '.......www..',
        '............',
        '............',
        '............',
        '..c......c..',
        '............',
        '............',
        '............',
      ],
    ),
    interazioni: [{ x: 7, y: 7, w: 3, h: 1, dialogo: 'sorgente', etichetta: 'Bevi' }],
    forziere: { x: 3, y: 12, premio: 'tari' },
    segno: 'fontana',
    musica: 'grotta',
  },

  sott_turbine: {
    id: 'sott_turbine',
    nome: 'Terme: sala del Turbine',
    tema: 'terme',
    livello: 'sotterranei',
    griglia: [1, 3],
    porte: { E: 'sott_sorgente', N: 'sott_fiume' },
    pianta: stanza(
      ['E', 'N'],
      [
        '............',
        '.b........b.',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '.b........b.',
        '............',
      ],
    ),
    mosaico: { x: 3, y: 6, w: 8, h: 6 },
    dialogoPrimaOndata: 'turbine_prima',
    dialogoDopo: 'turbine_dopo',
    ondate: [['turbine']],
    segno: 'boss',
    musica: 'boss',
  },
};

/** Porta dall'altra parte: si esce a Nord, si entra dalla porta Sud della stanza dopo. */
export const OPPOSTA: Record<Porta, Porta> = { N: 'S', S: 'N', E: 'O', O: 'E' };

/** Ondate adattate alla difficoltà: a Facile un nemico in meno per ondata, a Difficile uno in più. */
export function ondatePer(area: DefArea, difficolta: 'facile' | 'normale' | 'difficile'): TipoNemico[][] {
  const o = area.ondate ?? [];
  if (difficolta === 'facile') return o.map((w) => (w.length > 2 ? w.slice(0, -1) : w));
  if (difficolta === 'difficile') return o.map((w) => [...w, w.find((t) => !BOSS.includes(t)) ?? (area.livello === 'stretto' ? 'medusa' : 'legionario')]);
  return o;
}
