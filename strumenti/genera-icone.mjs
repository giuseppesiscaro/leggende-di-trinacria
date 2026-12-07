// Genera le icone dell'app (public/icone/*.png) dalla grafica in JSON: cielo notturno + Etna.
// Uso: npm run icone   (da rilanciare solo se cambi lo sprite "etna" o la palette)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const palette = JSON.parse(readFileSync('dati/palette.json', 'utf8')).colori;
const sprite = JSON.parse(readFileSync('dati/grafica/sprite.json', 'utf8')).sprite;
const rgb = (car) => { const c = palette.find((p) => p.car === car); const h = c.hex; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };

// Disegno base 48x48
const N = 48;
const arte = Array.from({ length: N }, () => Array(N).fill('B'));
for (const [x, y] of [[5, 6], [12, 3], [40, 8], [33, 4], [20, 10], [44, 15], [3, 18], [27, 2]]) arte[y][x] = 'l';
for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if ((x - 2.5) ** 2 + (y - 2.5) ** 2 < 8) arte[5 + y][34 + x] = 'C'; // luna
sprite.etna.disegno.forEach((riga, y) => [...riga].forEach((c, x) => { if (c !== '.') arte[16 + y][x] = c; }));

function png(lato, fattore) {
  const pad = Math.floor((lato - N * fattore) / 2);
  const sfondo = rgb('B');
  const righe = [];
  for (let y = 0; y < lato; y++) {
    const r = [0];
    for (let x = 0; x < lato; x++) {
      const ax = Math.floor((x - pad) / fattore), ay = Math.floor((y - pad) / fattore);
      const c = ax >= 0 && ay >= 0 && ax < N && ay < N ? rgb(arte[ay][ax]) : sfondo;
      r.push(...c);
    }
    righe.push(Buffer.from(r));
  }
  const blocco = (tipo, dati) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(dati.length);
    const td = Buffer.concat([Buffer.from(tipo), dati]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(lato, 0); ihdr.writeUInt32BE(lato, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    blocco('IHDR', ihdr), blocco('IDAT', deflateSync(Buffer.concat(righe))), blocco('IEND', Buffer.alloc(0)),
  ]);
}
mkdirSync('public/icone', { recursive: true });
writeFileSync('public/icone/icona-192.png', png(192, 4));
writeFileSync('public/icone/icona-512.png', png(512, 10));
writeFileSync('public/icone/icona-180.png', png(180, 3));
console.log('Icone create in public/icone/');
