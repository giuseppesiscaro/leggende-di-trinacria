// La stanza del prototipo: una sala dei Porti di Claudio e Traiano (vista dall'alto in 3/4).
// La pianta è una griglia di caratteri; il pavimento e i muri vengono dipinti una volta sola su una texture.
import Phaser from 'phaser';
import { hx, mescola } from './sprite';

export const T = 16; // lato di una casella in pixel

/**
 * Pianta della stanza.
 * # muro (si vede la cima)   f facciata di mattoni   g cancello (si apre a stanza ripulita)
 * . pavimento   c colonna   r colonna rotta   x cassa   v vaso   b braciere
 */
export const PIANTA = [
  '##############',
  '#fffffggfffff#',
  '#fffffggfffff#',
  '#...b....b..v#',
  '#............#',
  '#.c........c.#',
  '#............#',
  '#............#',
  '#....x.......#',
  '#...........x#',
  '#.r..........#',
  '#............#',
  '#............#',
  '#............#',
  '#............#',
  '#............#',
  '#..........r.#',
  '#............#',
  '#x...........#',
  '#x.......x...#',
  '#............#',
  '#.c........c.#',
  '#............#',
  '#............#',
  '#............#',
  '#v...........#',
  '#............#',
  '##############',
];
export const COLONNE = PIANTA[0].length;
export const RIGHE = PIANTA.length;
export const LARGHEZZA_STANZA = COLONNE * T;
export const ALTEZZA_STANZA = RIGHE * T;
/** Il mosaico al centro del pavimento (in caselle). */
const MOSAICO = { x: 3, y: 11, w: 8, h: 6 };

export function cella(cx: number, cy: number): string {
  if (cy < 0 || cy >= RIGHE || cx < 0 || cx >= COLONNE) return '#';
  return PIANTA[cy][cx];
}

/** Generatore pseudo-casuale con seme (stessa stanza a ogni partita). */
export function casuale(seme: number): () => number {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Dipinge pavimento, mosaico, sabbia e muri sulla texture "stanza". */
export function dipingiStanza(scena: Phaser.Scene): void {
  if (scena.textures.exists('stanza')) return;
  const tela = scena.textures.createCanvas('stanza', LARGHEZZA_STANZA, ALTEZZA_STANZA)!;
  const ctx = tela.getContext();
  const px = (x: number, y: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
  };
  const rnd = casuale(4);

  // ---- pavimento: lastre di travertino a scacchiera, con qualche crepa
  const LASTRA1 = hx('calcare');
  const LASTRA2 = mescola('calcare', 'calcare_ombra', 0.45);
  const LUCE = hx('bianco');
  const FUGA = hx('calcare_ombra');
  for (let cy = 0; cy < RIGHE; cy++)
    for (let cx = 0; cx < COLONNE; cx++) {
      const base = (cx + cy) % 2 === 0 ? LASTRA1 : LASTRA2;
      ctx.fillStyle = base;
      ctx.fillRect(cx * T, cy * T, T, T);
      ctx.fillStyle = FUGA;
      ctx.fillRect(cx * T + 15, cy * T, 1, T);
      ctx.fillRect(cx * T, cy * T + 15, T, 1);
      ctx.fillStyle = base === LASTRA1 ? LUCE : mescola(LUCE, base, 0.5);
      ctx.fillRect(cx * T, cy * T, 15, 1);
      ctx.fillRect(cx * T, cy * T, 1, 15);
      if (rnd() < 0.18) {
        let x = cx * T + 3 + Math.floor(rnd() * 9);
        let y = cy * T + 3 + Math.floor(rnd() * 9);
        const n = 3 + Math.floor(rnd() * 3);
        for (let k = 0; k < n; k++) {
          px(x, y, FUGA);
          x += rnd() < 0.5 ? 0 : 1;
          y += 1;
        }
      }
    }

  // ---- mosaico romano in bianco e nero con onde ricorrenti e rosa dei venti
  const MX = MOSAICO.x * T;
  const MY = MOSAICO.y * T;
  const MW = MOSAICO.w * T;
  const MH = MOSAICO.h * T;
  const NERO = hx('basalto_scuro');
  const BIANCO = hx('calcare');
  const onda = [1, 2, 3, 4, 4, 3, 2, 1];
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const bordo = Math.min(x, y, MW - 1 - x, MH - 1 - y);
      let c: string;
      if (bordo < 2) c = NERO;
      else if (bordo < 8) {
        const t = (Math.min(y, MH - 1 - y) < 8 ? x : y) % 8;
        c = bordo - 2 < onda[t] ? NERO : BIANCO;
      } else if (bordo < 9) c = NERO;
      else {
        c = BIANCO;
        if (x % 6 === 3 && y % 6 === 3) c = FUGA;
      }
      px(MX + x, MY + y, c);
    }
  const cx0 = MX + MW / 2;
  const cy0 = MY + MH / 2;
  for (let r = 0; r < 26; r++)
    for (const [ang, col] of [
      [0, 'terracotta'],
      [Math.PI / 2, 'basalto_scuro'],
      [Math.PI, 'basalto_scuro'],
      [(3 * Math.PI) / 2, 'basalto_scuro'],
    ] as [number, string][]) {
      const larg = Math.max(0, Math.floor((26 - r) / 8));
      for (let w = -larg; w <= larg; w++)
        px(Math.round(cx0 + Math.cos(ang) * r - Math.sin(ang) * w), Math.round(cy0 + Math.sin(ang) * r * 0.7 + Math.cos(ang) * w * 0.7), hx(col));
    }
  for (const ang of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4])
    for (let r = 0; r < 14; r++) px(Math.round(cx0 + Math.cos(ang) * r), Math.round(cy0 + Math.sin(ang) * r * 0.7), hx('ocra'));
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (dx * dx + dy * dy <= 4) px(cx0 + dx, cy0 + dy, hx('oro'));

  // ---- sabbia rossa portata dallo Scirocco
  const duna = (x0: number, y0: number, rx: number, ry: number, seme: number) => {
    const g = casuale(seme);
    const o = [g() * 6, g() * 6, g() * 6];
    const chiara = mescola('ocra', 'arancio', 0.45);
    const media = mescola('arancio', 'terracotta', 0.3);
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++) {
        const a = Math.atan2(y, x);
        const d = (x / rx) ** 2 + (y / ry) ** 2 - (Math.sin(a * 3 + o[0]) * 0.12 + Math.sin(a * 5 + o[1]) * 0.08);
        let c: string | null = null;
        if (d < 0.55) c = chiara;
        else if (d < 0.85) c = media;
        else if (d < 1 && (x + y) % 2 === 0) c = media;
        if (!c) continue;
        if (d < 0.5 && (y + Math.round(Math.sin(x / 4 + o[2]) * 1.5)) % 5 === 0) c = media;
        px(x0 + x, y0 + y, c);
      }
  };
  duna(46, 140, 18, 6, 1);
  duna(176, 330, 20, 5, 2);
  duna(150, 90, 12, 4, 3);
  duna(60, 392, 16, 5, 5);

  // ---- muri: cima chiara vista dall'alto + facciata di mattoni romani
  const MATT = 'terracotta';
  const MALTA = hx('calcare_ombra');
  const solido = (x: number, y: number) => cella(x, y) === '#';
  for (let cy = 0; cy < RIGHE; cy++)
    for (let cx = 0; cx < COLONNE; cx++) {
      const ch = cella(cx, cy);
      if (ch === '#') {
        // cima: contorno solo dove confina con qualcosa che non è muro
        for (let y = 0; y < T; y++)
          for (let x = 0; x < T; x++) {
            const gx = cx * T + x;
            const gy = cy * T + y;
            let c = hx('calcare_ombra');
            if (((gx >> 3) + (gy >> 2)) % 5 === 0) c = mescola('calcare_ombra', 'ocra_scura', 0.4);
            if (y === 0 && !solido(cx, cy - 1)) c = hx('contorno');
            else if (y === T - 1 && !solido(cx, cy + 1)) c = hx('contorno');
            else if (x === 0 && !solido(cx - 1, cy)) c = hx('contorno');
            else if (x === T - 1 && !solido(cx + 1, cy)) c = hx('contorno');
            else if (y === T - 2 && !solido(cx, cy + 1)) c = hx('ocra_scura');
            else if (y === 1 && !solido(cx, cy - 1)) c = hx('calcare');
            px(gx, gy, c);
          }
      } else if (ch === 'f' || ch === 'g') {
        // facciata: mattoni sfalsati, più scuri verso il basso
        const yTop = 1 * T;
        const h = 2 * T;
        for (let y = 0; y < T; y++)
          for (let x = 0; x < T; x++) {
            const gx = cx * T + x;
            const gy = cy * T + y;
            const yy = gy - yTop;
            const off = Math.floor(yy / 4) % 2 ? 4 : 0;
            let c: string;
            if (yy % 4 === 3 || (gx + off) % 8 === 7) c = MALTA;
            else {
              c = Math.floor((gx + off) / 8) % 3 ? hx(MATT) : mescola(MATT, 'terracotta_scura', 0.35);
              if (yy % 4 === 0) c = mescola(c, 'arancio', 0.3);
            }
            if (yy >= h - 3) c = mescola(c, 'contorno', 0.35 + 0.15 * (yy - (h - 3)));
            px(gx, gy, c);
          }
      }
    }
  // arco del passaggio (dietro il cancello)
  const ax = 6 * T;
  for (let y = T + 2; y < 3 * T; y++)
    for (let x = ax; x < ax + 2 * T; x++) {
      if (y < T + 14 && (x - ax - 15.5) ** 2 / 256 + (y - T - 14) ** 2 / 144 > 1) continue;
      px(x, y, y > T + 3 ? hx('contorno') : hx('ocra_scura'));
    }
  for (let y = T + 2; y < 3 * T; y++) {
    px(ax - 2, y, hx('calcare_ombra'));
    px(ax - 1, y, hx('ocra_scura'));
    px(ax + 2 * T, y, hx('ocra_scura'));
    px(ax + 2 * T + 1, y, hx('calcare_ombra'));
  }
  // ombre dei muri sul pavimento
  ctx.fillStyle = 'rgba(27,22,34,0.28)';
  ctx.fillRect(T, 3 * T, LARGHEZZA_STANZA - 2 * T, 5);
  ctx.fillRect(T, 3 * T, 4, ALTEZZA_STANZA - 4 * T);
  tela.refresh();
}
