// Gestione della palette: traduce caratteri e nomi dei colori in valori RGB.
import { PALETTE } from '../dati';

const perCarattere = new Map<string, string>();
const perNome = new Map<string, string>(); // nome -> carattere
const ombraDi = new Map<string, string>(); // carattere -> carattere dell'ombra

for (const c of PALETTE) {
  perCarattere.set(c.car, c.hex);
  perNome.set(c.nome, c.car);
}
for (const c of PALETTE) {
  ombraDi.set(c.car, perNome.get(c.ombra) ?? c.car);
}

/** Colore esadecimale (#rrggbb) di un carattere della palette; null se trasparente. */
export function hexDi(car: string): string | null {
  if (car === '.' || car === ' ') return null;
  const hex = perCarattere.get(car);
  if (!hex) throw new Error(`Colore sconosciuto nella palette: "${car}"`);
  return hex;
}

/** Carattere della palette a partire dal nome (es. "castano" -> "h"). */
export function carDi(nome: string): string {
  const car = perNome.get(nome);
  if (!car) throw new Error(`Nome di colore sconosciuto: "${nome}" (vedi dati/palette.json)`);
  return car;
}

/** Carattere del colore d'ombra di un altro carattere. */
export function ombra(car: string): string {
  return ombraDi.get(car) ?? car;
}

/** Disegna una matrice di caratteri su un contesto canvas 2D, a partire da (ox, oy). */
export function disegnaMatrice(
  ctx: CanvasRenderingContext2D,
  righe: string[],
  ox: number,
  oy: number,
  sostituisci?: Record<string, string>,
): void {
  for (let y = 0; y < righe.length; y++) {
    const riga = righe[y];
    for (let x = 0; x < riga.length; x++) {
      let car = riga[x];
      if (sostituisci && sostituisci[car]) car = sostituisci[car];
      const hex = hexDi(car);
      if (hex) {
        ctx.fillStyle = hex;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
}
