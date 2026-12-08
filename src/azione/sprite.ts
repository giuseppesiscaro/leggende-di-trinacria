// Sprite del prototipo "azione" (stile action con stanze, ispirato a Soul Knight: nessun asset copiato).
// Tutto è disegnato a mano a matrici di caratteri e trasformato in texture all'avvio.
// Personaggi chibi: testa grande (12 righe su 19), contorno scuro, 2-3 toni, colori della palette del gioco.
import Phaser from 'phaser';
import { PALETTE, SPRITE } from '../dati';
import { disegnaMatrice } from '../grafica/palette';

const PER_NOME = new Map(PALETTE.map((c) => [c.nome, c.hex]));

/** Colore "#rrggbb" da un nome della palette (o da un esadecimale già pronto). */
export function hx(n: string): string {
  if (n.startsWith('#')) return n;
  const h = PER_NOME.get(n);
  if (!h) throw new Error(`Colore sconosciuto: ${n}`);
  return h;
}
/** Colore numerico (per Phaser) da un nome della palette. */
export function num(n: string): number {
  return parseInt(hx(n).slice(1), 16);
}
/** Mescola due colori (t = 0 -> a, t = 1 -> b). */
export function mescola(a: string, b: string, t: number): string {
  const ca = parseInt(hx(a).slice(1), 16);
  const cb = parseInt(hx(b).slice(1), 16);
  const c = (s: number) => Math.round(((ca >> s) & 255) + (((cb >> s) & 255) - ((ca >> s) & 255)) * t);
  return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
}

type Colori = Record<string, string>;
type Griglia = string[];

// ---------------------------------------------------------------- teste (16 x 12), guardano a destra
// O contorno, H capelli, X capelli ombra, Y capelli luce, F pelle, f pelle ombra, E occhio, C guancia, G occhiali
const TESTA: Record<string, Griglia> = {
  aurora: [ // ricci castani, occhiali rossi
    '...OO.OOO.OO....',
    '..OHYOHYHOHYO...',
    '.OHHHHHXHHHHHO..',
    'OHHXHHHHHHXHHHO.',
    'OHHHHHHHHHHHHHHO',
    'OHXHHHHFFFFFFHHO',
    'OHHHHXFFFFFFFFFO',
    'OHHXHfFFGEGGGEGO',
    'OHHHHfFFGEGFGEGO',
    'OHXHHfFFFCFFFFFO',
    '.OHHHfFFFFFFFFO.',
    '..OOOOOOOOOOOO..',
  ],
  carla: [ // lisci lunghi neri con frangia
    '....OOOOOOO.....',
    '..OOHHHHHHHOO...',
    '.OHHYYHHHHHHHO..',
    '.OHYHHHHHHHHHHO.',
    'OHHYHHHHHHHHHHO.',
    'OHHHHHHHHHHHHHHO',
    'OHHHHHHXFFFXHFFO',
    'OHHHHXfFFEFFFEFO',
    'OHHHHXfFFEFFFEFO',
    'OHHHHXfFFFCFFFFO',
    'OHHHHXOFFFFFFFO.',
    'OHHHHXOOOOOOOO..',
  ],
  antonio: [ // spazzola castano scuro, occhiali blu
    '...O.O.O.O......',
    '..OHOYOHOYO.....',
    '.OHHYHHHYHHOO...',
    '.OHHHHHHHHHHHO..',
    'OHXHHHXHHHHHHHO.',
    'OHHHXHfFFFFFFFFO',
    'OHHXHfFFFFFFFFFO',
    'OHHHXfFFGGGGGGGO',
    'OHXHHfFFGEGGGEGO',
    'OHHHHfFFFCFFFFFO',
    '.OHHHfFFFFFFFFO.',
    '..OOOOOOOOOOOO..',
  ],
  isabella: [ // ricci lunghi neri
    '...OO.OOO.OO....',
    '..OHYOHYHOHYO...',
    '.OHXHHHXHHHXHO..',
    'OHHHXHHHHXHHHHO.',
    'OHXHHHHXHHHHXHHO',
    'OHHHXHHFFFFFFHHO',
    'OHHXHHFFFFFFFFFO',
    'OHHHXfFFFEFFFEFO',
    'OHXHHfFFFEFFFEFO',
    'OHHHXfFFFCFFFFCO',
    'OHXHHfFFFFFFFFO.',
    'OHHXHOOOOOOOOO..',
  ],
  zio_peppe: [ // spazzola castano scuro, barba
    '...O.O.O.O......',
    '..OHOYOHOYO.....',
    '.OHHYHHHYHHOO...',
    '.OHHHHHHHHHHHO..',
    'OHXHHHXHHHHHHHO.',
    'OHHHXHfFFFFFFFFO',
    'OHHXHfFFFFFFFFFO',
    'OHHHXfFFFEFFFEFO',
    'OHXHHfFFFEFFFEFO',
    'OHHHHMFMMMMMMMFO',
    '.OHHHMMMMMMMMMO.',
    '..OOOOOOOOOOOO..',
  ],
  zia_sarah: [ // ricci castani, occhiali rossi
    '...OO.OOO.OO....',
    '..OHYOHYHOHYO...',
    '.OHHHHHXHHHHHO..',
    'OHHXHHHHHHXHHHO.',
    'OHHHHHHHHHHHHHHO',
    'OHXHHHHFFFFFFHHO',
    'OHHHHXFFFFFFFFFO',
    'OHHXHfFFGEGGGEGO',
    'OHHHHfFFGEGFGEGO',
    'OHXHHfFFFCFFFFFO',
    '.OHHHfFFFFFFFFO.',
    '..OOOOOOOOOOOO..',
  ],
  sora_nina: [ // ricci rossi
    '...OO.OOO.OO....',
    '..OHYOHYHOHYO...',
    '.OHHHHHXHHHHHO..',
    'OHHXHHHHHHXHHHO.',
    'OHHHHHHHHHHHHHHO',
    'OHXHHHHFFFFFFHHO',
    'OHHHHXFFFFFFFFFO',
    'OHHXHfFFFEFFFEFO',
    'OHHHHfFFFEFFFEFO',
    'OHXHHfFFFCFFFFCO',
    '.OHHHfFFFFFFFFO.',
    '..OOOOOOOOOOOO..',
  ],
  livia: [ // lisci castani lunghi, occhiali
    '....OOOOOOO.....',
    '..OOHHHHHHHOO...',
    '.OHHYYHHHHHHHO..',
    '.OHYHHHHHHHHHHO.',
    'OHHYHHHHHHHHHHO.',
    'OHHHHHHHHHHHHHHO',
    'OHHHHHHFFFFFFFFO',
    'OHHHHXfFGEGGGEGO',
    'OHHHHXfFGEGFGEGO',
    'OHHHHXfFFFCFFFFO',
    'OHHHHXOFFFFFFFO.',
    'OHHHHXOOOOOOOO..',
  ],
  sor_settimio: [ // calvo, capelli e barba grigi, occhiali
    '....OOOOOOO.....',
    '..OOFFFFFFFOO...',
    '.OFFFFFFFFFFFO..',
    '.OFFFFFFFFFFFFO.',
    'OHFFFFFFFFFFFFO.',
    'OHHFFFFFFFFFFFFO',
    'OHHHfFFFFFFFFFFO',
    'OHHHfFFGEGGGEGFO',
    'OHHHfFFGEGFGEGFO',
    'OHHHfFFHHHHHHFFO',
    '.OHHHHHHHHHHHHO.',
    '..OOOOOOOOOOOO..',
  ],
  pilota: [ // capelli neri corti, cappello da pilota
    '....OOOOOOO.....',
    '..OOKKKKKKKOO...',
    '.OKKKKKeKKKKKO..',
    '.OKKKKKKKKKKKKO.',
    'OOOOOOOOOOOOOOOO',
    'OHHHHHFFFFFFFFFO',
    'OHHHHFFFFFFFFFFO',
    'OHHHfFFFFEFFFEFO',
    'OHHHfFFFFEFFFEFO',
    'OHHHfFFFFCFFFFFO',
    '.OHHHfFFFFFFFFO.',
    '..OOOOOOOOOOOO..',
  ],
};
// Capelli lunghi che scendono dietro le spalle (righe 12-15, a sinistra).
const CODA: Record<string, Griglia> = {
  carla: ['OHHHHXO', 'OHHHHXO', '.OHHXO.', '..OOO..'],
  isabella: ['OHXHHXO', 'OHHXHO.', '.OXHHO.', '..OOO..'],
  livia: ['OHHHHXO', 'OHHHHXO', '.OHHXO.', '..OOO..'],
};

// ---------------------------------------------------------------- corpi (righe 12-18), 3 pose: fermo, passo A, passo B
// B vestito, b vestito ombra, D dettaglio, A mano, L gambe, S scarpe
const GAMBE = {
  fermo: ['....OLLO.OLLO...', '....OSSO.OSSO...', '....OOOO.OOOO...'],
  passoA: ['....OLLO.OLLO...', '....OSSO.OOOO...', '....OOOO........'],
  passoB: ['....OLLO.OLLO...', '....OOOO.OSSO...', '.........OOOO...'],
};
const PIEDI_TUNICA = {
  fermo: ['....OSSO.OSSO...', '....OOOO.OOOO...'],
  passoA: ['....OSSO.OOOO...', '....OOOO........'],
  passoB: ['....OOOO.OSSO...', '.........OOOO...'],
};
type Posa = keyof typeof GAMBE;
const POSE: Posa[] = ['fermo', 'passoA', 'passoB'];

function corpo(tipo: 'base' | 'tunica' | 'righe', posa: Posa): Griglia {
  if (tipo === 'tunica')
    return ['....OBBBBBBO....', '...OABBDBBbAO...', '...OOBBDBBbOO...', '...OBBBBBBBbO...', '...ODDDDDDDDO...', ...PIEDI_TUNICA[posa]];
  if (tipo === 'righe')
    return ['....OBDBDBbO....', '...OABDBDBbAO...', '...OOBDBDBbOO...', '....OBDBDBbO....', ...GAMBE[posa]];
  return ['....OBBBBBBO....', '...OABBDBBbAO...', '...OOBBDBBbOO...', '....ODDDDDDO....', ...GAMBE[posa]];
}

interface DefEroe {
  corpo: 'base' | 'tunica' | 'righe';
  colori: Colori;
}
const DEF_EROI: Record<string, DefEroe> = {
  aurora: { corpo: 'tunica', colori: { H: 'castano', X: 'castano_scuro', Y: 'legno', G: 'rosso', B: 'viola', b: 'viola_scuro', D: 'arancio', L: 'viola_scuro', S: 'legno_scuro' } },
  carla: { corpo: 'base', colori: { H: 'nero_capelli', X: '#1b1418', Y: 'basalto_chiaro', G: 'rosso', B: 'verde_scuro', b: '#1f4a28', D: 'rosso', L: 'basalto', S: 'basalto_scuro' } },
  antonio: { corpo: 'righe', colori: { H: 'castano_scuro', X: '#2f1a12', Y: 'castano', G: 'blu', B: 'rosso', b: 'rosso_scuro', D: 'blu', L: 'blu_scuro', S: 'bianco' } },
  isabella: { corpo: 'base', colori: { H: 'nero_capelli', X: '#1b1418', Y: 'basalto_chiaro', G: 'azzurro', B: 'grigio_pietra', b: 'basalto_chiaro', D: 'azzurro', L: 'blu', S: 'legno_scuro' } },
  // zio Peppe con la maglia giallorossa
  zio_peppe: { corpo: 'base', colori: { H: 'castano_scuro', X: '#2f1a12', Y: 'castano', M: 'castano_scuro', B: 'verde', b: 'verde_scuro', D: 'verde_scuro', L: 'blu_scuro', S: 'legno_scuro' } },
  zia_sarah: { corpo: 'tunica', colori: { H: 'castano', X: 'castano_scuro', Y: 'legno', G: 'rosso_scuro', B: 'rosso', b: 'rosso_scuro', D: 'oro', L: 'rosso_scuro', S: 'basalto_scuro' } },
  sora_nina: { corpo: 'tunica', colori: { H: 'rosso_scuro', X: '#5a1a1a', Y: 'rosso', B: 'rosa', b: '#c9708f', D: 'bianco', L: 'rosa', S: 'basalto_scuro' } },
  livia: { corpo: 'base', colori: { H: 'castano', X: 'castano_scuro', Y: 'legno', G: 'basalto', B: 'ocra', b: 'ocra_scura', D: 'bianco', L: 'castano', S: 'castano_scuro' } },
  sor_settimio: { corpo: 'base', colori: { H: 'grigio_pietra', X: 'basalto_chiaro', Y: 'calcare_ombra', G: 'basalto', B: 'verde_scuro', b: '#1f4a28', D: 'oro', L: 'verde_scuro', S: 'basalto_scuro' } },
  pilota: { corpo: 'base', colori: { H: 'nero_capelli', X: '#1b1418', Y: 'basalto_chiaro', K: 'blu_scuro', e: 'oro', B: 'blu_scuro', b: '#1a2350', D: 'oro', L: 'blu_scuro', S: 'basalto_scuro' } },
};
const BASE: Colori = { O: 'contorno', F: 'pelle', f: 'pelle_ombra', E: 'contorno', C: '#f59a9a', A: 'pelle' };

function grigliaEroe(id: string, posa: Posa): { g: Griglia; col: Colori } {
  const e = DEF_EROI[id];
  const righe = [...TESTA[id], ...corpo(e.corpo, posa)].map((r) => r.split(''));
  (CODA[id] ?? []).forEach((r, i) => {
    [...r].forEach((ch, j) => {
      if (ch !== '.' && '.O'.includes(righe[12 + i][j])) righe[12 + i][j] = ch;
    });
  });
  return { g: righe.map((r) => r.join('')), col: { ...BASE, ...e.colori } };
}

// ---------------------------------------------------------------- Cassatella (20 x 14), guarda a destra
const UNICORNO_TESTA = [
  '..............ON....',
  '.............ONnO...',
  '...........OMONOOO..',
  '..........OMMWWWWWO.',
  '..........OMWWWWEWWO',
  '.........OMmWWWWWWWO',
  '..OOOOOOOMmMWWWWPPPO',
  '.OWWWWWWWMmWWWOOOOO.',
  'OMWWWWWWWWWWWWO.....',
  'OmMWWWWWWWWWWWO.....',
  '.OMwWWWWWWWWWwO.....',
  '..OwwwwwwwwwwwO.....',
];
const ZAMPE_UNICORNO: Record<Posa, Griglia> = {
  fermo: ['..OWO..OWO.OWO......', '..OKO..OKO.OKO......'],
  passoA: ['.OWO...OWO..OWO.....', '.OKO...OKO..OKO.....'],
  passoB: ['...OWO..OWO.OWO.....', '...OKO..OKO.OKO.....'],
};
const COL_UNI: Colori = { O: 'contorno', W: 'bianco', w: 'calcare_ombra', M: 'rosa', m: 'verde', N: 'oro', n: 'arancio', E: 'contorno', P: 'rosa', K: 'grigio_pietra' };

// ---------------------------------------------------------------- nemici (guardano a destra)
const LEGIONARIO: Griglia = [
  '....OOOOOOO.....',
  '...ORRRRRRRO....',
  '....OOOOOOOO....',
  '...OGGGGGGGGO...',
  '..OGgGGGGGGGGO..',
  '..OGGGGGGGGGGGO.',
  '..OGGOFFFFFFFGO.',
  '..OGGOFFEFFFEFO.',
  '..OGGOFFFFFFFFO.',
  '..OGGGOFFFFFFO..',
  '...OOOOOOOOOO...',
  '...ORRgggRRSSSO.',
  '..OFRgggggRSeSSO',
  '...ORRgggRRSSSO.',
  '...OrrrrrrrSSSO.',
  '....OrOrOrOOOO..',
];
const PIEDI_LEG: Record<Posa, Griglia> = {
  fermo: ['....OFO.OFO.....', '....OLO.OLO.....', '....OOO.OOO.....'],
  passoA: ['....OFO.OFO.....', '....OLO.OOO.....', '....OOO.........'],
  passoB: ['....OFO.OFO.....', '....OOO.OLO.....', '........OOO.....'],
};
const COL_LEG: Colori = { O: 'contorno', R: 'rosso', r: 'rosso_scuro', G: 'grigio_pietra', g: 'basalto_chiaro', F: 'pelle', E: 'rosso', S: 'rosso', e: 'oro', L: 'legno' };
// Il centurione: stesso disegno, elmo e scudo d'oro (in scena è ingrandito x2)
const COL_CENT: Colori = { ...COL_LEG, G: 'oro', g: 'ocra_scura', S: 'oro', e: 'rosso', R: 'rosso', E: 'contorno' };

const ANFORA: Griglia = [
  '....OOOO....',
  '...OttttO...',
  '....OTTO....',
  '..O.OTTO.O..',
  '.OTOTTTTOTO.',
  '.OTTTTTTTTO.',
  'OTTTTTTTTTTO',
  'OTkkTTTTkkTO',
  'OTTEkTTkETTO',
  'OTTTTTTTTTTO',
  'OTTTkkkkTTTO',
  'OTDDDDDDDDTO',
  '.OTTTTTTTTO.',
  '..OTTTTTTO..',
  '...OTTTTO...',
  '....OOOO....',
];
// Seconda posa: l'anfora "saltella" schiacciandosi
const ANFORA_SALTO: Griglia = [...ANFORA.slice(0, 5), ...ANFORA.slice(6)];
const COL_ANF: Colori = { O: 'contorno', t: 'arancio', T: 'terracotta', k: 'terracotta_scura', E: 'oro', D: 'ocra' };

const PANTEGANA: Griglia[] = [
  [
    '.........OO...',
    '....OOOOOgfO..',
    '...OGGGGGGGO..',
    '..OGgGGGGGEGO.',
    '.OGGGGGGGGGGfO',
    'OOGGGGGGGGGOO.',
    'f.OgggggggO...',
    '.f.OkO.OkO....',
    '..ff..........',
  ],
  [
    '.........OO...',
    '....OOOOOgfO..',
    '...OGGGGGGGO..',
    '..OGgGGGGGEGO.',
    '.OGGGGGGGGGGfO',
    'OOGGGGGGGGGOO.',
    '.fOgggggggO...',
    'f..OkO..OkO...',
    '.ff...........',
  ],
];
const COL_PAN: Colori = { O: 'contorno', G: 'grigio_pietra', g: 'basalto_chiaro', f: 'rosa', E: 'rosso', k: 'contorno' };

// ---------------------------------------------------------------- oggetti di scena
const COLONNA: Griglia = [
  'OOOOOOOOOOOO',
  'OllllllllllO',
  'OWWWWWWWWWWO',
  '.OOOOOOOOOO.',
  ...Array.from({ length: 18 }, () => '.OlwlwlwlwO.'),
  'OOOOOOOOOOOO',
  'OllllllllllO',
  'OWWWWWWWWWWO',
  'OOOOOOOOOOOO',
];
const COLONNA_ROTTA: Griglia = ['..O..OO.....', '.OlO.OlOO...', '.OlwlwlwlO..', '.OlwlwlwlwO.', ...COLONNA.slice(8)];
const COL_COLONNA: Colori = { O: 'contorno', l: 'bianco', w: 'calcare_ombra', W: 'calcare_ombra' };

const CASSA: Griglia = [
  'OOOOOOOOOOOO',
  'OsssssssssSO',
  'OSOOOOOOOOSO',
  'OsOsSsSsOsSO',
  'OsSOsSsOSsSO',
  'OsSsOsSOsSsO',
  'OsSsSOOsSsSO',
  'OsSsOSsOSsSO',
  'OsSOsSsSOsSO',
  'OsOsSsSsSOSO',
  'OSOOOOOOOOSO',
  'OOOOOOOOOOOO',
];
const VASO: Griglia = ['...OOOO...', '...OttO...', '..OOTTOO..', '.OTOTTOTO.', '.OTTTTTTO.', 'OTTTTTTTTO', 'OTtTTTTTTO', 'OTTTTTTTkO', 'OTDDDDDDkO', '.OTTTTTkO.', '..OTTTkO..', '...OOOO...'];
const BRACIERE: Griglia[] = [
  ['...o....', '..oeo.o.', '.eoroeo.', 'OOOOOOOO', 'OyyyyyyO', '.OYYYYO.', '..OYYO..', '..OYYO..', '.OOYYOO.', 'OYYYYYYO', 'OOOOOOOO'],
  ['....o...', '.o.oeo..', '.oeoreo.', 'OOOOOOOO', 'OyyyyyyO', '.OYYYYO.', '..OYYO..', '..OYYO..', '.OOYYOO.', 'OYYYYYYO', 'OOOOOOOO'],
];
const COL_BRAC: Colori = { O: 'contorno', o: 'arancio', e: 'oro', r: 'rosso', y: 'ocra', Y: 'ocra_scura' };
const FORZIERE: Griglia[] = [
  [
    '..OOOOOOOOOO..',
    '.OsssssssssSO.',
    'OssssssssssSSO',
    'OOOOOOOOOOOOOO',
    'OeeeeeOOeeeeeO',
    'OSSSSSOeOSSSSO',
    'OSsSSSOOSSSsSO',
    'OSsSSSSSSSSsSO',
    'OSsSSSSSSSSsSO',
    'OeeeeeeeeeeeeO',
    'OOOOOOOOOOOOOO',
  ],
  [
    '..............',
    '..OOOOOOOOOO..',
    '.OeeeeeeeeeeO.',
    'OOoeoeoeoeoeOO',
    'OeeeeeeeeeeeeO',
    'OSSSSSOeOSSSSO',
    'OSsSSSOOSSSsSO',
    'OSsSSSSSSSSsSO',
    'OSsSSSSSSSSsSO',
    'OeeeeeeeeeeeeO',
    'OOOOOOOOOOOOOO',
  ],
];
const COL_FORZ: Colori = { O: 'contorno', s: 'legno', S: 'legno_scuro', e: 'oro', o: 'arancio' };
const CANCELLO: Griglia = Array.from({ length: 32 }, (_, y) =>
  y === 0 || y === 31 ? 'O'.repeat(32) : y < 3 || y > 28 ? 'O' + 'g'.repeat(30) + 'O' : Array.from({ length: 32 }, (_, x) => (x % 5 === 2 ? 'O' : x % 5 === 3 ? 'g' : x % 5 === 1 ? 'G' : '.')).join(''),
);
const COL_CANC: Colori = { O: 'contorno', g: 'basalto_chiaro', G: 'grigio_pietra' };

const FONTANA: Griglia = [
  '..........OO..........',
  '.........OccO.........',
  '........OcllcO........',
  '.......OOOccOOO.......',
  '......OlllllllllO.....',
  '.....OwwwwwwwwwwO.....',
  '....OOOOOOOOOOOOOO....',
  '...OlllllllllllllllO..',
  '..OlwwwwwwwwwwwwwwwlO.',
  '.OlwwcwwwwwwwwcwwwwwlO',
  '.OlwwwwwwwcwwwwwwwwwlO',
  '.OlwwwwwwwwwwwwwwcwwlO',
  '..OlwwwwwwwwwwwwwwwlO.',
  '...OlllllllllllllllO..',
  '...OsssssssssssssssO..',
  '....OOOOOOOOOOOOOOO...',
].map((r) => r.padEnd(22, '.'));
const COL_FONTANA: Colori = { O: 'contorno', l: 'bianco', s: 'calcare_ombra', w: 'azzurro', c: 'azzurro_chiaro' };
const ALBERO: Griglia = [
  '.....OOOOOO.....',
  '...OOvVVVvvOO...',
  '..OvVVVVvvvvvO..',
  '.OvVVVVVvvvvvvO.',
  '.OVVVVvvvvvvvdO.',
  'OvVVVvvvvvvvvddO',
  'OvvvvvvvvvvvdddO',
  'OvvvvvvvvvvddddO',
  '.OvvvvvvvdddddO.',
  '.OddvvvvddddddO.',
  '..OOddddddddOO..',
  '....OOOkkOOO....',
  '......OkkO......',
  '......OkkO......',
  '......OkkO......',
  '.....OkkkkO.....',
  '.....OOOOOO.....',
];
const COL_ALBERO: Colori = { O: 'contorno', V: '#7fc35a', v: 'verde', d: 'verde_scuro', k: 'legno_scuro' };
const LAMPIONE: Griglia = ['.OOOOO.', 'OeeeeeO', 'OeyyyeO', '.OOOOO.', '..OgO..', '..OgO..', '..OgO..', '..OgO..', '..OgO..', '..OgO..', '..OgO..', '..OgO..', '..OgO..', '.OgggO.', 'OgggggO', 'OOOOOOO'];
const COL_LAMPIONE: Colori = { O: 'contorno', e: 'oro', y: 'bianco', g: 'basalto' };
const PANCHINA: Griglia = ['OOOOOOOOOOOOOO', 'OssssssssssssO', 'OSSSSSSSSSSSSO', 'OOOOOOOOOOOOOO', 'OssssssssssssO', 'OOOOOOOOOOOOOO', '.Og........gO.', '.Og........gO.', '.OO........OO.'];
const COL_PANCHINA: Colori = { O: 'contorno', s: 'legno', S: 'legno_scuro', g: 'basalto' };
const PARLA: Griglia = ['.OOOOOOO.', 'OwwwwwwwO', 'OwkwkwkwO', 'OwwwwwwwO', '.OOwOOOO.', '..OO.....'];
const COL_PARLA: Colori = { O: 'contorno', w: 'bianco', k: 'contorno' };
const CUORE: Griglia = ['.OO.OO.', 'OrrOrrO', 'OrwrrrO', 'OrrrrrO', '.OrrrO.', '..OrO..', '...O...'];
const COL_CUORE: Colori = { O: 'contorno', r: 'rosso', w: 'bianco' };

// ---------------------------------------------------------------- proiettili, raccoglibili, armi
const SPRITE_PICCOLI: Record<string, { g: Griglia; c: Colori }> = {
  fuoco: { g: ['..OOO..', '.OaaaO.', 'OaewaaO', 'OaeeeaO', 'OaaeaaO', '.OaaaO.', '..OOO..'], c: { O: 'rosso', a: 'arancio', e: 'oro', w: 'bianco' } },
  sasso: { g: ['.OO.', 'OglO', 'OggO', '.OO.'], c: { O: 'contorno', g: 'grigio_pietra', l: 'bianco' } },
  pallone: { g: ['.OOOO.', 'OlkllO', 'OkllkO', 'OllklO', 'OlkllO', '.OOOO.'], c: { O: 'contorno', l: 'bianco', k: 'basalto' } },
  scintilla: { g: ['..O..', '.OwO.', 'OwrwO', '.OwO.', '..O..'], c: { O: 'rosa', w: 'bianco', r: 'azzurro_chiaro' } },
  pilum: {
    g: ['..............OO..', 'OOOOOOOOOOOOOOgGO.', 'LLLLLLLLLLLLLOgGGO', 'OOOOOOOOOOOOOOgGO.', '..............OO..'],
    c: { O: 'contorno', L: 'legno', g: 'grigio_pietra', G: 'bianco' },
  },
  coccio: { g: ['.OO.', 'OtTO', 'OTkO', '.OO.'], c: { O: 'contorno', t: 'arancio', T: 'terracotta', k: 'terracotta_scura' } },
  lapillo: { g: ['.OOOO.', 'OerroO', 'OrrkrO', 'OrkrrO', 'OorrkO', '.OOOO.'], c: { O: 'contorno', e: 'oro', r: 'rosso', o: 'arancio', k: 'rosso_scuro' } },
  moneta: { g: ['.OOO.', 'OeeYO', 'OeYeO', 'OeeYO', '.OOO.'], c: { O: 'contorno', e: 'oro', Y: 'ocra_scura' } },
  energia: { g: ['..O..', '.OCO.', 'OCcCO', '.OCO.', '..O..'], c: { O: 'blu_scuro', C: 'azzurro_chiaro', c: 'bianco' } },
  bastone: {
    // impugnatura a sinistra, gemma a destra (si ruota verso il bersaglio)
    g: ['..........OOO.', '.........OeaO.', 'OOOOOOOOOOarrO', 'LLLLLLLLLOarrO', 'OOOOOOOOO.OOO.'],
    c: { O: 'contorno', L: 'legno', e: 'oro', a: 'arancio', r: 'rosso' },
  },
  pugnale: {
    // impugnatura a sinistra, lama a destra
    g: ['...O.......', 'OOOgOOOOOO.', 'LLLgwwwwwlO', 'OOOgOOOOOO.', '...O.......'],
    c: { O: 'contorno', L: 'castano', g: 'oro', w: 'bianco', l: 'calcare_ombra' },
  },
  fionda: { g: ['....O.O', 'OOOOsOs', 'LLLLsss', 'OOOOsOs', '....O.O'], c: { O: 'contorno', L: 'legno', s: 'legno_scuro' } },
  stordito: { g: ['.O...O.', 'OeO.OeO', '.O...O.'], c: { O: 'contorno', e: 'oro' } },
};

// ---------------------------------------------------------------- creazione delle texture

function disegna(ctx: CanvasRenderingContext2D, g: Griglia, col: Colori, ox: number, oy: number, bianco = false): void {
  for (let y = 0; y < g.length; y++)
    for (let x = 0; x < g[y].length; x++) {
      const ch = g[y][x];
      if (ch === '.' || ch === ' ') continue;
      const nome = col[ch];
      if (!nome) throw new Error(`Carattere "${ch}" senza colore`);
      ctx.fillStyle = bianco ? '#fbf7ef' : hx(nome);
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
}

/**
 * Crea una texture con più fotogrammi affiancati (numerati 0, 1, 2...) e la sua versione bianca
 * "<chiave>_lampo" usata per il lampo quando un personaggio viene colpito.
 */
function creaFoglio(scena: Phaser.Scene, chiave: string, fotogrammi: { g: Griglia; col: Colori; dx?: number; dy?: number }[][], w: number, h: number): void {
  for (const bianco of [false, true]) {
    const k = bianco ? `${chiave}_lampo` : chiave;
    if (scena.textures.exists(k)) continue; // già creata (le texture sono condivise da tutte le scene)
    const t = scena.textures.createCanvas(k, w * fotogrammi.length, h)!;
    const ctx = t.getContext();
    fotogrammi.forEach((strati, i) => {
      for (const s of strati) disegna(ctx, s.g, s.col, i * w + (s.dx ?? 0), s.dy ?? 0, bianco);
      t.add(i, 0, i * w, 0, w, h);
    });
    t.refresh();
  }
}

/** Crea tutte le texture del prototipo. */
export function creaSprite(scena: Phaser.Scene): void {
  for (const id of ['aurora', 'carla', 'antonio', 'zio_peppe']) {
    creaFoglio(scena, `eroe_${id}`, POSE.map((p) => [grigliaEroe(id, p)]), 16, 19);
  }
  // Isabella in groppa a Cassatella: busto (prime 15 righe) sopra l'unicorno
  const isa = grigliaEroe('isabella', 'fermo');
  creaFoglio(
    scena,
    'eroe_isabella',
    // prima l'unicorno, poi Isabella seduta sulla groppa (il busto copre un po' la criniera)
    POSE.map((p) => [
      { g: [...UNICORNO_TESTA, ...ZAMPE_UNICORNO[p]], col: COL_UNI, dy: 8 },
      { g: isa.g.slice(0, 15), col: isa.col },
    ]),
    20,
    22,
  );
  // Teste per i ritratti dell'interfaccia
  for (const id of ['aurora', 'carla', 'antonio', 'isabella', 'zio_peppe']) {
    const e = grigliaEroe(id, 'fermo');
    creaFoglio(scena, `testa_${id}`, [[{ g: e.g.slice(0, 12), col: e.col }]], 16, 12);
  }
  creaFoglio(scena, 'legionario', POSE.map((p) => [{ g: [...LEGIONARIO, ...PIEDI_LEG[p]], col: COL_LEG }]), 16, 19);
  creaFoglio(scena, 'centurione', POSE.map((p) => [{ g: [...LEGIONARIO, ...PIEDI_LEG[p]], col: COL_CENT }]), 16, 19);
  creaFoglio(scena, 'anfora', [[{ g: ANFORA, col: COL_ANF }], [{ g: ANFORA_SALTO, col: COL_ANF, dy: 1 }]], 12, 16);
  creaFoglio(scena, 'pantegana', PANTEGANA.map((g) => [{ g, col: COL_PAN }]), 14, 9);
  creaFoglio(scena, 'colonna', [[{ g: COLONNA, col: COL_COLONNA }]], 12, COLONNA.length);
  creaFoglio(scena, 'colonna_rotta', [[{ g: COLONNA_ROTTA, col: COL_COLONNA }]], 12, COLONNA_ROTTA.length);
  creaFoglio(scena, 'cassa', [[{ g: CASSA, col: { O: 'contorno', s: 'legno', S: 'legno_scuro' } }]], 12, 12);
  creaFoglio(scena, 'vaso', [[{ g: VASO, col: { O: 'contorno', t: 'arancio', T: 'terracotta', k: 'terracotta_scura', D: 'ocra' } }]], 10, 12);
  creaFoglio(scena, 'braciere', BRACIERE.map((g) => [{ g, col: COL_BRAC }]), 8, 11);
  creaFoglio(scena, 'forziere', FORZIERE.map((g) => [{ g, col: COL_FORZ }]), 14, 11);
  creaFoglio(scena, 'cancello', [[{ g: CANCELLO, col: COL_CANC }]], 32, 32);
  // cancello nei varchi dei muri (porte Sud, Est, Ovest): sbarre viste dall'alto
  creaFoglio(scena, 'grata', [[{ g: Array.from({ length: 16 }, (_, y) => (y % 4 === 1 ? 'O'.repeat(32) : y % 4 === 2 ? 'G'.repeat(32) : Array.from({ length: 32 }, (_, x) => (x % 6 === 2 ? 'O' : x % 6 === 3 ? 'g' : '.')).join(''))), col: COL_CANC }]], 32, 16);
  creaFoglio(scena, 'fontana', [[{ g: FONTANA, col: COL_FONTANA }]], 22, FONTANA.length);
  creaFoglio(scena, 'albero', [[{ g: ALBERO, col: COL_ALBERO }]], 16, ALBERO.length);
  creaFoglio(scena, 'lampione', [[{ g: LAMPIONE, col: COL_LAMPIONE }]], 7, LAMPIONE.length);
  creaFoglio(scena, 'panchina', [[{ g: PANCHINA, col: COL_PANCHINA }]], 14, PANCHINA.length);
  creaFoglio(scena, 'parla', [[{ g: PARLA, col: COL_PARLA }]], 9, PARLA.length);
  creaFoglio(scena, 'cuore', [[{ g: CUORE, col: COL_CUORE }]], 7, CUORE.length);
  // personaggi di Fiumicino
  for (const id of ['zia_sarah', 'sora_nina', 'livia', 'sor_settimio', 'pilota']) {
    creaFoglio(scena, `eroe_${id}`, POSE.map((p) => [grigliaEroe(id, p)]), 16, 19);
    const e = grigliaEroe(id, 'fermo');
    creaFoglio(scena, `testa_${id}`, [[{ g: e.g.slice(0, 12), col: e.col }]], 16, 12);
  }
  // ritratti dei dialoghi (32x32, la testa ingrandita x2): sostituiscono quelli del gioco a turni
  const ritratti: Record<string, { g: Griglia; col: Colori }> = {};
  for (const id of ['aurora', 'carla', 'antonio', 'isabella', 'zio_peppe', 'zia_sarah', 'sora_nina', 'livia', 'sor_settimio', 'pilota']) {
    const e = grigliaEroe(id, 'fermo');
    ritratti[id] = { g: e.g.slice(0, 15), col: e.col };
  }
  ritratti.legionario = { g: LEGIONARIO.slice(0, 15), col: COL_LEG };
  ritratti.centurione = { g: LEGIONARIO.slice(0, 15), col: COL_CENT };
  for (const [id, r] of Object.entries(ritratti)) {
    const k = `rit-${id}`;
    if (scena.textures.exists(k)) continue;
    const t = scena.textures.createCanvas(k, 32, 32)!;
    const ctx = t.getContext();
    for (let y = 0; y < r.g.length && y < 16; y++)
      for (let x = 0; x < r.g[y].length; x++) {
        const ch = r.g[y][x];
        if (ch === '.') continue;
        ctx.fillStyle = hx(r.col[ch]);
        ctx.fillRect(x * 2, 2 + y * 2, 2, 2);
      }
    t.refresh();
  }
  // il mosaico di Tifeo del gioco a turni (coperto di sabbia e svelato), riusato così com'è
  for (const nome of ['mosaico_tifeo', 'mosaico_coperto']) {
    const k = `vecchio_${nome}`;
    const def = SPRITE[nome];
    if (!def || scena.textures.exists(k)) continue;
    const t = scena.textures.createCanvas(k, def.larghezza, def.altezza)!;
    disegnaMatrice(t.getContext(), def.disegno ?? [], 0, 0);
    t.refresh();
  }
  for (const [k, s] of Object.entries(SPRITE_PICCOLI)) creaFoglio(scena, k, [[{ g: s.g, col: s.c }]], s.g[0].length, s.g.length);

  // Pixel colorati per le particelle (niente "tint": non funziona su tutti i telefoni)
  for (const c of ['arancio', 'rosso', 'oro', 'bianco', 'azzurro_chiaro', 'grigio_pietra', 'terracotta', 'rosa', 'calcare_ombra', 'verde']) {
    const k = `px_${c}`;
    if (scena.textures.exists(k)) continue;
    const t = scena.textures.createCanvas(k, 2, 2)!;
    t.getContext().fillStyle = hx(c);
    t.getContext().fillRect(0, 0, 2, 2);
    t.refresh();
  }
  // Ombra ellittica sotto i personaggi
  if (!scena.textures.exists('ombra')) {
    const g = scena.make.graphics({}, false);
    g.fillStyle(0x1b1622, 0.35).fillEllipse(8, 3, 14, 5);
    g.generateTexture('ombra', 16, 6);
    g.destroy();
  }
  // Animazioni di camminata (fermo -> passo A -> fermo -> passo B)
  for (const k of ['eroe_aurora', 'eroe_carla', 'eroe_antonio', 'eroe_isabella', 'eroe_zio_peppe', 'legionario', 'centurione', 'eroe_zia_sarah', 'eroe_sora_nina', 'eroe_livia', 'eroe_sor_settimio', 'eroe_pilota']) {
    if (scena.anims.exists(`${k}_cammina`)) continue;
    scena.anims.create({ key: `${k}_cammina`, frames: [1, 0, 2, 0].map((f) => ({ key: k, frame: f })), frameRate: 10, repeat: -1 });
  }
  if (!scena.anims.exists('anfora_salta')) scena.anims.create({ key: 'anfora_salta', frames: [0, 1].map((f) => ({ key: 'anfora', frame: f })), frameRate: 4, repeat: -1 });
  if (!scena.anims.exists('pantegana_corre')) scena.anims.create({ key: 'pantegana_corre', frames: [0, 1].map((f) => ({ key: 'pantegana', frame: f })), frameRate: 12, repeat: -1 });
  if (!scena.anims.exists('braciere_fiamma')) scena.anims.create({ key: 'braciere_fiamma', frames: [0, 1].map((f) => ({ key: 'braciere', frame: f })), frameRate: 5, repeat: -1 });
}
