// Generatore della cavalcatura: disegna un unicorno con il personaggio in sella.
// Fotogrammi da 24x28, stesso ordine dei personaggi a piedi (giù, su, lato x fermo/passo1/passo2).
import type { AspettoPersonaggio, Cavalcatura } from '../tipi';
import { carDi, ombra } from './palette';
import { disegnaFotogramma, type Griglia, type Vista } from './personaggio';

export const CAV_LARGHEZZA = 24;
export const CAV_ALTEZZA = 28;
const W = CAV_LARGHEZZA;
const H = CAV_ALTEZZA;

export function disegnaCavalcatura(cav: Cavalcatura, cavaliere: AspettoPersonaggio, vista: Vista, passo: number): Griglia {
  const g: Griglia = Array.from({ length: H }, () => Array<string>(W).fill('.'));
  const px = (x: number, y: number, car: string) => {
    if (y >= 0 && y < H && x >= 0 && x < W) g[y][x] = car;
  };
  const rett = (x: number, y: number, w: number, h: number, car: string) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, car);
  };
  const corpo = carDi(cav.corpo);
  const corpoO = ombra(corpo);
  const crin = [carDi(cav.criniera), carDi(cav.criniera2)];
  const corno = carDi(cav.corno);
  const zoccoli = carDi(cav.zoccoli);
  const pant = carDi(cavaliere.pantaloni);
  const scarpe = carDi(cavaliere.scarpe);
  const sella = carDi(cavaliere.dettaglio);

  // Copia la parte alta (testa + busto) del cavaliere disegnato a piedi.
  const copiaCavaliere = (vistaPg: Vista, fondoBusto: number, dx: number) => {
    const pg = disegnaFotogramma(cavaliere, vistaPg, 0);
    const h = Math.min(28, Math.max(16, cavaliere.altezza));
    const y0 = 28 - h;
    const yL = 28 - Math.round(h * 0.3);
    const dy = fondoBusto - (yL - 1);
    for (let y = Math.max(0, y0 - 2); y < yL; y++) {
      for (let x = 0; x < 16; x++) {
        const c = pg[y][x];
        if (c !== '.' && !(y === yL - 1 && c === 'k')) px(x + dx, y + dy, c);
      }
    }
  };

  // Zampe: 6 righe, gli zoccoli in fondo. 'avanti' sposta il piede in avanti (vista di lato).
  const zampa = (x: number, avanti: number, alzata: boolean) => {
    for (let i = 0; i < 6; i++) {
      const y = 22 + i - (alzata ? 1 : 0);
      if (alzata && i === 5) continue;
      const off = Math.round((avanti * i) / 5);
      const ultima = i === 5 || (alzata && i === 4);
      rett(x + off, y, 2, 1, ultima ? zoccoli : i < 2 ? corpo : corpoO);
    }
  };

  if (vista === 'lato') {
    const s = passo === 0 ? 0 : passo === 1 ? 1 : -1;
    // coda
    [[3, 16], [2, 17], [2, 18], [1, 19], [1, 20], [2, 21], [1, 22]].forEach(([x, y], i) => {
      rett(x, y, 2, 1, crin[i % 2]);
    });
    // zampe posteriori e anteriori (alternate durante il passo)
    zampa(5, -s, false);
    zampa(8, s, false);
    zampa(14, s, false);
    zampa(17, -s, false);
    // corpo
    for (let y = 15; y <= 22; y++) {
      const dy = (y - 18.5) / 4;
      const mezza = Math.round(7.5 * Math.sqrt(Math.max(0, 1 - dy * dy)));
      rett(12 - mezza, y, mezza * 2, 1, y >= 21 ? corpoO : corpo);
    }
    // collo e testa
    for (let y = 11; y <= 17; y++) rett(15 + Math.floor((17 - y) / 2), y, 3, 1, corpo);
    rett(17, 9, 4, 4, corpo);
    rett(20, 11, 3, 2, corpo);
    px(22, 12, corpoO);
    px(19, 10, 'k');
    px(17, 8, corpo);
    // criniera lungo il collo
    for (let y = 9; y <= 16; y++) px(14 + Math.floor((17 - y) / 2), y, crin[y % 2]);
    px(17, 9, crin[0]);
    // corno
    px(19, 8, corno);
    px(20, 7, ombra(corno));
    px(21, 6, corno);
    px(22, 5, 'l');
    // sella, cavaliere e gamba
    rett(9, 15, 5, 1, sella);
    copiaCavaliere('lato', 15, 2);
    rett(10, 16, 2, 4, pant);
    rett(10, 20, 3, 1, scarpe);
  } else if (vista === 'giu') {
    // zampe anteriori: alternano il sollevamento
    zampa(8, 0, passo === 1);
    zampa(14, 0, passo === 2);
    rett(7, 16, 10, 6, corpo);
    rett(7, 20, 10, 2, corpoO);
    // cavaliere (dietro la testa dell'unicorno) e gambe ai lati
    copiaCavaliere('giu', 14, 4);
    rett(6, 15, 2, 4, pant);
    rett(16, 15, 2, 4, pant);
    rett(5, 19, 3, 1, scarpe);
    rett(16, 19, 3, 1, scarpe);
    // testa
    rett(9, 12, 6, 4, corpo);
    rett(10, 16, 4, 2, corpoO);
    px(10, 17, 'k');
    px(13, 17, 'k');
    px(9, 13, 'k');
    px(14, 13, 'k');
    px(9, 11, corpo);
    px(14, 11, corpo);
    px(10, 11, crin[0]);
    px(13, 11, crin[1]);
    // corno a spirale
    px(12, 11, corno);
    px(11, 10, ombra(corno));
    px(12, 9, corno);
    px(12, 8, 'l');
  } else {
    // da dietro
    zampa(8, 0, passo === 1);
    zampa(14, 0, passo === 2);
    rett(7, 16, 10, 6, corpo);
    rett(7, 20, 10, 2, corpoO);
    copiaCavaliere('su', 15, 4);
    rett(6, 15, 2, 4, pant);
    rett(16, 15, 2, 4, pant);
    rett(5, 19, 3, 1, scarpe);
    rett(16, 19, 3, 1, scarpe);
    for (let y = 16; y <= 24; y++) rett(11, y, 2, 1, crin[y % 2]); // coda
  }

  // Contorno scuro attorno a tutto
  const copia = g.map((r) => r.slice());
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (copia[y][x] !== '.') continue;
      const vicino =
        (x > 0 && copia[y][x - 1] !== '.') ||
        (x < W - 1 && copia[y][x + 1] !== '.') ||
        (y > 0 && copia[y - 1][x] !== '.') ||
        (y < H - 1 && copia[y + 1][x] !== '.');
      if (vicino) g[y][x] = 'k';
    }
  }
  return g;
}
