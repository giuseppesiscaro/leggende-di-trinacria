// Ricerca del percorso più breve sulla griglia (per il "tocca per andare").
// Algoritmo BFS: semplice e più che sufficiente per mappe piccole.

export interface Punto {
  x: number;
  y: number;
}

export function trovaPercorso(
  da: Punto,
  a: Punto,
  larghezza: number,
  altezza: number,
  libero: (x: number, y: number) => boolean,
  maxPassi = 400,
): Punto[] | null {
  if (!libero(a.x, a.y)) return null;
  const chiave = (x: number, y: number) => y * larghezza + x;
  const provenienza = new Map<number, number>();
  const coda: Punto[] = [da];
  provenienza.set(chiave(da.x, da.y), -1);
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  while (coda.length) {
    const p = coda.shift()!;
    if (p.x === a.x && p.y === a.y) {
      const percorso: Punto[] = [];
      let k = chiave(p.x, p.y);
      while (k !== chiave(da.x, da.y)) {
        percorso.unshift({ x: k % larghezza, y: Math.floor(k / larghezza) });
        k = provenienza.get(k)!;
      }
      return percorso.length > maxPassi ? null : percorso;
    }
    for (const [dx, dy] of dirs) {
      const nx = p.x + dx;
      const ny = p.y + dy;
      if (nx < 0 || ny < 0 || nx >= larghezza || ny >= altezza) continue;
      const k = chiave(nx, ny);
      if (provenienza.has(k) || !libero(nx, ny)) continue;
      provenienza.set(k, chiave(p.x, p.y));
      coda.push({ x: nx, y: ny });
    }
  }
  return null;
}
