// Controlla i file di dati prima della build: righe della lunghezza giusta, colori esistenti,
// tile e sprite definiti. Se trova errori li elenca in italiano e blocca la build.
// Uso: npm run verifica
import { readFileSync, readdirSync } from 'node:fs';

const leggi = (p) => {
  try { return JSON.parse(readFileSync(p, 'utf8')); }
  catch (e) { errori.push(`${p}: JSON non valido (${e.message})`); return null; }
};
const errori = [];
const palette = leggi('dati/palette.json');
const tile = leggi('dati/grafica/tile.json');
const sprite = leggi('dati/grafica/sprite.json');
const font = leggi('dati/grafica/font.json');
const personaggi = leggi('dati/personaggi.json');
if (errori.length) fine();

const caratteri = new Set(palette.colori.map((c) => c.car));
const nomi = new Set(palette.colori.map((c) => c.nome));
if (palette.colori.length > 32) errori.push(`palette: ${palette.colori.length} colori (massimo 32)`);
for (const c of palette.colori) {
  if (c.car.length !== 1 || c.car === '.') errori.push(`palette: carattere non valido "${c.car}"`);
  if (!/^#[0-9a-fA-F]{6}$/.test(c.hex)) errori.push(`palette: colore ${c.nome} non è nel formato #rrggbb`);
  if (!nomi.has(c.ombra)) errori.push(`palette: l'ombra di ${c.nome} ("${c.ombra}") non esiste`);
}

function matrice(dove, righe, w, h) {
  if (!Array.isArray(righe)) return errori.push(`${dove}: "disegno" mancante`);
  if (righe.length !== h) errori.push(`${dove}: ${righe.length} righe invece di ${h}`);
  righe.forEach((r, i) => {
    if (r.length !== w) errori.push(`${dove}, riga ${i + 1}: ${r.length} caratteri invece di ${w}`);
    for (const car of r) if (car !== '.' && !caratteri.has(car)) errori.push(`${dove}, riga ${i + 1}: colore "${car}" non nella palette`);
  });
}

for (const [nome, t] of Object.entries(tile.tile)) {
  if (t.da) { if (!tile.tile[t.da]) errori.push(`tile ${nome}: "da" punta a un tile inesistente (${t.da})`); }
  else if (!t.png) matrice(`tile ${nome}`, t.disegno, 16, 16);
  if (t.base && !tile.tile[t.base]) errori.push(`tile ${nome}: "base" punta a un tile inesistente (${t.base})`);
  for (const [, v] of Object.entries(t.sostituisci ?? {})) if (!caratteri.has(v)) errori.push(`tile ${nome}: sostituzione con colore inesistente "${v}"`);
}
for (const [nome, s] of Object.entries(sprite.sprite)) if (!s.png) matrice(`sprite ${nome}`, s.disegno, s.larghezza, s.altezza);

for (const [car, righe] of Object.entries(font.glifi)) {
  const w = righe[0].length;
  if (righe.length > 9) errori.push(`font "${car}": troppe righe (max 9)`);
  righe.forEach((r, i) => { if (r.length !== w || /[^#.]/.test(r)) errori.push(`font "${car}", riga ${i + 1}: larghezza diversa o caratteri non validi`); });
}

const campiColore = ['coloreCapelli', 'pelle', 'coloreVestito', 'dettaglio', 'pantaloni', 'scarpe'];
for (const pg of [...personaggi.protagonisti, ...personaggi.aiutanti]) {
  const a = pg.aspetto;
  for (const campo of campiColore) if (!nomi.has(a[campo])) errori.push(`${pg.nome}: colore "${a[campo]}" (${campo}) non esiste nella palette`);
  if (a.occhiali !== null && !nomi.has(a.occhiali)) errori.push(`${pg.nome}: colore occhiali "${a.occhiali}" non esiste`);
  if (a.altezza < 16 || a.altezza > 28) errori.push(`${pg.nome}: altezza ${a.altezza} fuori dai limiti (16-28)`);
  if (!['ricci', 'ricci_lunghi', 'lisci_lunghi', 'spazzola'].includes(a.capelli)) errori.push(`${pg.nome}: capelli "${a.capelli}" non validi`);
  if (!['tunica', 'maglia', 'armatura'].includes(a.vestito)) errori.push(`${pg.nome}: vestito "${a.vestito}" non valido`);
}

for (const file of readdirSync('dati/mappe')) {
  const m = leggi(`dati/mappe/${file}`);
  if (!m) continue;
  const w = m.righe[0].length;
  m.righe.forEach((r, i) => {
    if (r.length !== w) errori.push(`mappa ${file}, riga ${i + 1}: ${r.length} caratteri invece di ${w}`);
    for (const car of r) if (!(car in m.legenda)) errori.push(`mappa ${file}, riga ${i + 1}: carattere "${car}" non nella legenda`);
  });
  for (const [car, nome] of Object.entries(m.legenda)) if (!tile.tile[nome]) errori.push(`mappa ${file}: la legenda "${car}" usa il tile inesistente "${nome}"`);
  for (const d of m.decorazioni) if (!sprite.sprite[d.sprite]) errori.push(`mappa ${file}: decorazione con sprite inesistente "${d.sprite}"`);
  for (const u of m.uscite ?? []) if (u.verso && !readdirSync('dati/mappe').includes(`${u.verso}.json`)) errori.push(`mappa ${file}: l'uscita "${u.nome}" porta alla mappa inesistente "${u.verso}"`);
  const ini = m.inizio;
  const carIni = m.righe[ini.y]?.[ini.x];
  if (!carIni || tile.tile[m.legenda[carIni]]?.solido) errori.push(`mappa ${file}: il punto di inizio (${ini.x},${ini.y}) è su un tile solido o fuori mappa`);
}

fine();
function fine() {
  if (errori.length) {
    console.error(`\n✗ Trovati ${errori.length} errori nei dati:\n  - ` + errori.slice(0, 50).join('\n  - ') + '\n');
    process.exit(1);
  }
  console.log('✓ Dati verificati: nessun errore.');
}
