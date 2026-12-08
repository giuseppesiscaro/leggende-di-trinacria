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
const npc = leggi('dati/npc.json');
const oggetti = leggi('dati/oggetti.json');
const glossario = leggi('dati/glossario.json');
const eroi = leggi('dati/battaglia/eroi.json');
const abilita = leggi('dati/battaglia/abilita.json');
const nemici = leggi('dati/battaglia/nemici.json');
const aiutanti = leggi('dati/battaglia/aiutanti.json');
const musica = leggi('dati/musica.json');
const equip = leggi('dati/equipaggiamento.json');
const negozi = leggi('dati/negozi.json');
const dialoghi = {};
for (const f of readdirSync('dati/dialoghi')) Object.assign(dialoghi, leggi(`dati/dialoghi/${f}`)?.dialoghi ?? {});
if (errori.length) fine();
// Oggetti validi in forzieri e dialoghi: oggetti, equipaggiamento e i tarì
const esiste = (id) => id === 'tari' || !!oggetti.oggetti[id] || !!equip.equipaggiamento[id];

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
for (const [nome, s] of Object.entries(sprite.sprite)) {
  if (s.da) {
    const b = sprite.sprite[s.da];
    if (!b) errori.push(`sprite ${nome}: "da" punta a uno sprite inesistente (${s.da})`);
    else if (b.larghezza !== s.larghezza || b.altezza !== s.altezza) errori.push(`sprite ${nome}: dimensioni diverse da ${s.da}`);
    for (const v of Object.values(s.sostituisci ?? {})) if (!caratteri.has(v)) errori.push(`sprite ${nome}: sostituzione con colore inesistente "${v}"`);
  } else if (!s.png) matrice(`sprite ${nome}`, s.disegno, s.larghezza, s.altezza);
}

for (const [car, righe] of Object.entries(font.glifi)) {
  const w = righe[0].length;
  if (righe.length > 9) errori.push(`font "${car}": troppe righe (max 9)`);
  righe.forEach((r, i) => { if (r.length !== w || /[^#.]/.test(r)) errori.push(`font "${car}", riga ${i + 1}: larghezza diversa o caratteri non validi`); });
}

const campiColore = ['coloreCapelli', 'pelle', 'coloreVestito', 'dettaglio', 'pantaloni', 'scarpe'];
const tuttiPg = [...personaggi.protagonisti, ...personaggi.aiutanti, ...npc.personaggi];
const idPg = new Set([...tuttiPg.map((p) => p.id), ...npc.speciali.map((p) => p.id), 'narratore']);
for (const pg of tuttiPg) {
  const a = pg.aspetto;
  for (const campo of campiColore) if (!nomi.has(a[campo])) errori.push(`${pg.nome}: colore "${a[campo]}" (${campo}) non esiste nella palette`);
  if (a.occhiali !== null && !nomi.has(a.occhiali)) errori.push(`${pg.nome}: colore occhiali "${a.occhiali}" non esiste`);
  if (a.altezza < 16 || a.altezza > 28) errori.push(`${pg.nome}: altezza ${a.altezza} fuori dai limiti (16-28)`);
  if (!['ricci', 'ricci_lunghi', 'lisci_lunghi', 'spazzola', 'corti', 'calvo'].includes(a.capelli)) errori.push(`${pg.nome}: capelli "${a.capelli}" non validi`);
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
  const mappeEsistenti = readdirSync('dati/mappe').map((f) => f.replace('.json', ''));
  const solido = (x, y) => { const c = m.righe[y]?.[x]; return !c || !!tile.tile[m.legenda[c]]?.solido; };
  for (const u of m.uscite ?? []) {
    if (u.verso && !u.arrivo) errori.push(`mappa ${file}: l'uscita "${u.nome}" non ha "arrivo"`);
    if (u.verso && u.arrivo && mappeEsistenti.includes(u.verso)) {
      const dest = leggi(`dati/mappe/${u.verso}.json`);
      const c = dest?.righe[u.arrivo.y]?.[u.arrivo.x];
      if (!c || tile.tile[dest.legenda[c]]?.solido) errori.push(`mappa ${file}: l'uscita "${u.nome}" arriva su un tile solido o fuori da ${u.verso}`);
    }
  }
  for (const n of m.npc ?? []) {
    if (!idPg.has(n.id)) errori.push(`mappa ${file}: NPC "${n.id}" non esiste tra i personaggi`);
    if (!dialoghi[n.dialogo]) errori.push(`mappa ${file}: NPC "${n.id}" usa il dialogo inesistente "${n.dialogo}"`);
    if (solido(n.x, n.y)) errori.push(`mappa ${file}: NPC "${n.id}" su un tile solido (${n.x},${n.y})`);
  }
  for (const f of m.forzieri ?? []) {
    if (!esiste(f.oggetto)) errori.push(`mappa ${file}: forziere "${f.id}" contiene l'oggetto inesistente "${f.oggetto}"`);
    if (solido(f.x, f.y)) errori.push(`mappa ${file}: forziere "${f.id}" su un tile solido`);
  }
  for (const i of m.interazioni ?? []) if (!dialoghi[i.dialogo]) errori.push(`mappa ${file}: interazione con il dialogo inesistente "${i.dialogo}"`);
  for (const d of m.decorazioni) for (const a of d.animazione ?? []) if (!sprite.sprite[a]) errori.push(`mappa ${file}: animazione con sprite inesistente "${a}"`);
  for (const n of m.nemici ?? []) {
    const dove = `mappa ${file}, nemico "${n.id}"`;
    if (!sprite.sprite[n.sprite]) errori.push(`${dove}: sprite inesistente "${n.sprite}"`);
    if (!n.gruppo?.length || n.gruppo.length > 3) errori.push(`${dove}: il gruppo deve avere da 1 a 3 nemici`);
    for (const g of n.gruppo ?? []) if (!nemici.nemici[g]) errori.push(`${dove}: nemico "${g}" non definito in dati/battaglia/nemici.json`);
    for (const k of ['dialogoPrima', 'dialogoDopo']) if (n[k] && !dialoghi[n[k]]) errori.push(`${dove}: ${k} inesistente "${n[k]}"`);
    if (solido(n.x, n.y)) errori.push(`${dove}: su un tile solido (${n.x},${n.y})`);
  }
  for (const c of m.modifiche ?? []) if (!tile.tile[c.tile]) errori.push(`mappa ${file}: modifica con tile inesistente "${c.tile}"`);
  for (const c of m.sostituzioni ?? []) {
    if (!tile.tile[c.tile]) errori.push(`mappa ${file}: sostituzione con tile inesistente "${c.tile}"`);
    if (!(c.car in m.legenda)) errori.push(`mappa ${file}: sostituzione del carattere "${c.car}" che non è nella legenda`);
  }
  for (const a of m.allArrivo ?? []) if (!dialoghi[a.dialogo]) errori.push(`mappa ${file}: dialogo all'arrivo inesistente "${a.dialogo}"`);
  if (m.musica && !musica.brani[m.musica]) errori.push(`mappa ${file}: musica inesistente "${m.musica}"`);
  const ini = m.inizio;
  const carIni = m.righe[ini.y]?.[ini.x];
  if (!carIni || tile.tile[m.legenda[carIni]]?.solido) errori.push(`mappa ${file}: il punto di inizio (${ini.x},${ini.y}) è su un tile solido o fuori mappa`);
}

// Dialoghi: personaggi, parole del glossario, oggetti e dialoghi collegati devono esistere.
for (const [id, passi] of Object.entries(dialoghi)) {
  passi.forEach((p, i) => {
    const dove = `dialogo "${id}", passo ${i + 1}`;
    if (p.chi && !idPg.has(p.chi)) errori.push(`${dove}: personaggio "${p.chi}" inesistente`);
    for (const g of p.glossa ?? []) if (!(g in glossario.parole)) errori.push(`${dove}: parola "${g}" non nel glossario`);
    if (p.vai && !dialoghi[p.vai]) errori.push(`${dove}: "vai" verso il dialogo inesistente "${p.vai}"`);
    for (const s of p.scelta ?? []) if (s.vai && !dialoghi[s.vai]) errori.push(`${dove}: scelta verso il dialogo inesistente "${s.vai}"`);
    if (p.dai && !esiste(p.dai)) errori.push(`${dove}: oggetto "${p.dai}" inesistente`);
    if (p.unisci && !personaggi.protagonisti.some((x) => x.id === p.unisci)) errori.push(`${dove}: "${p.unisci}" non è un protagonista`);
  });
}

// Dialoghi del prototipo azione (dati/azione/dialoghi.json): stesse regole; in più "eroe" e i nomi propri del file.
{
  const az = leggi('dati/azione/dialoghi.json');
  const tutti = { ...dialoghi, ...az.dialoghi };
  for (const [id, passi] of Object.entries(az.dialoghi)) {
    passi.forEach((p, i) => {
      const dove = `azione: dialogo "${id}", passo ${i + 1}`;
      if (p.chi && !idPg.has(p.chi) && !(p.chi in az.nomi)) errori.push(`${dove}: personaggio "${p.chi}" inesistente`);
      for (const g of p.glossa ?? []) if (!(g in glossario.parole)) errori.push(`${dove}: parola "${g}" non nel glossario`);
      if (p.vai && !tutti[p.vai]) errori.push(`${dove}: "vai" verso il dialogo inesistente "${p.vai}"`);
      for (const s of p.scelta ?? []) if (s.vai && !tutti[s.vai]) errori.push(`${dove}: scelta verso il dialogo inesistente "${s.vai}"`);
      if (p.dai && !esiste(p.dai)) errori.push(`${dove}: oggetto "${p.dai}" inesistente`);
    });
  }
}

// Battaglia: abilità, nemici e aiutanti devono puntare a cose esistenti.
const ELEMENTI = ['fuoco', 'acqua', 'vento', 'pietra'];
const STATI = ['stordito', 'accecato', 'scottato', 'difesa_su', 'attacco_su', 'invisibile', 'provoca'];
for (const [id, a] of Object.entries(abilita.abilita)) {
  if (a.elemento && !ELEMENTI.includes(a.elemento)) errori.push(`abilità ${id}: elemento "${a.elemento}" non valido`);
  for (const k of ['stato', 'stato2']) if (a[k] && !STATI.includes(a[k].id)) errori.push(`abilità ${id}: stato "${a[k].id}" non valido`);
}
for (const p of personaggi.protagonisti) {
  const e = eroi.eroi[p.id];
  if (!e) { errori.push(`eroe ${p.id}: manca in dati/battaglia/eroi.json`); continue; }
  for (const a of e.abilita) if (!abilita.abilita[a.id]) errori.push(`eroe ${p.id}: abilità inesistente "${a.id}"`);
}
if (eroi.esperienzaTotale.length < eroi.livelloMassimo) errori.push('eroi.json: esperienzaTotale più corta di livelloMassimo');
for (const [id, n] of Object.entries(nemici.nemici)) {
  if (!sprite.sprite[n.sprite]) errori.push(`nemico ${id}: sprite inesistente "${n.sprite}"`);
  for (const a of n.abilita ?? []) if (!abilita.abilita[a.id]) errori.push(`nemico ${id}: abilità inesistente "${a.id}"`);
  for (const d of n.oggetti ?? []) if (!oggetti.oggetti[d.id]) errori.push(`nemico ${id}: oggetto inesistente "${d.id}"`);
  for (const el of [...(n.debolezze ?? []), ...(n.resistenze ?? [])]) if (!ELEMENTI.includes(el)) errori.push(`nemico ${id}: elemento "${el}" non valido`);
}
for (const [id, a] of Object.entries(aiutanti.aiutanti)) {
  if (a.personaggio ? ![...personaggi.protagonisti, ...personaggi.aiutanti].some((p) => p.id === a.sprite) : !sprite.sprite[a.sprite]) errori.push(`aiutante ${id}: sprite inesistente "${a.sprite}"`);
  if (!['nemico', 'tutti_nemici', 'tutti_alleati'].includes(a.bersaglio)) errori.push(`aiutante ${id}: bersaglio "${a.bersaglio}" non valido`);
  if (a.stato && !STATI.includes(a.stato.id)) errori.push(`aiutante ${id}: stato "${a.stato.id}" non valido`);
}
// Equipaggiamento e negozi
const STAT = ['pv', 'pe', 'att', 'mag', 'dif', 'vel'];
for (const [id, e] of Object.entries(equip.equipaggiamento)) {
  if (!['arma', 'armatura', 'accessorio'].includes(e.tipo)) errori.push(`equipaggiamento ${id}: tipo "${e.tipo}" non valido`);
  for (const k of Object.keys(e.bonus ?? {})) if (!STAT.includes(k)) errori.push(`equipaggiamento ${id}: statistica "${k}" non valida`);
  for (const c of e.chi ?? []) if (!personaggi.protagonisti.some((p) => p.id === c)) errori.push(`equipaggiamento ${id}: "${c}" non è un protagonista`);
  if (!(e.prezzo > 0)) errori.push(`equipaggiamento ${id}: prezzo mancante`);
  if (oggetti.oggetti[id]) errori.push(`equipaggiamento ${id}: stesso id di un oggetto`);
}
for (const [id, n] of Object.entries(negozi.negozi)) {
  for (const m of n.merce) {
    if (!equip.equipaggiamento[m.id] && !oggetti.oggetti[m.id]) errori.push(`negozio ${id}: merce inesistente "${m.id}"`);
    else if (!equip.equipaggiamento[m.id] && !(negozi.prezzi[m.id] > 0)) errori.push(`negozio ${id}: manca il prezzo di "${m.id}" in "prezzi"`);
  }
}
for (const [id, passi] of Object.entries(dialoghi)) for (const p of passi) {
  if (p.evento?.startsWith('negozio:') && !negozi.negozi[p.evento.slice(8)]) errori.push(`dialogo "${id}": negozio inesistente "${p.evento.slice(8)}"`);
  if (p.evento?.startsWith('viaggio:')) {
    // viaggio:<mappa>:<x>:<y>:<direzione>
    const [, verso, x, y, dir] = p.evento.split(':');
    const dest = readdirSync('dati/mappe').includes(`${verso}.json`) ? leggi(`dati/mappe/${verso}.json`) : null;
    if (!dest) errori.push(`dialogo "${id}": viaggio verso la mappa inesistente "${verso}"`);
    else if (!dest.righe[+y] || !dest.legenda[dest.righe[+y][+x]] || tile.tile[dest.legenda[dest.righe[+y][+x]]]?.solido) errori.push(`dialogo "${id}": il viaggio arriva su un tile non calpestabile (${x},${y}) di ${verso}`);
    if (!['su', 'giu', 'sinistra', 'destra'].includes(dir)) errori.push(`dialogo "${id}": direzione del viaggio non valida "${dir}"`);
  }
}

// Musica: note scritte bene (es. A4:.5, C#5:1, -:2)
for (const [id, b] of Object.entries(musica.brani)) {
  for (const t of ['melodia', 'basso']) {
    for (const x of (b[t] ?? '').split(/\s+/).filter(Boolean)) {
      if (!/^(-|[A-G](#|b)?[0-8]):(\d*\.?\d+)$/.test(x)) errori.push(`musica ${id} (${t}): nota non valida "${x}"`);
    }
  }
}

fine();
function fine() {
  if (errori.length) {
    console.error(`\n✗ Trovati ${errori.length} errori nei dati:\n  - ` + errori.slice(0, 50).join('\n  - ') + '\n');
    process.exit(1);
  }
  console.log('✓ Dati verificati: nessun errore.');
}
