// Motore delle battaglie a turni: solo logica, senza grafica.
// La scena Battaglia (o un test automatico) fa da "regia": sceglie le azioni degli eroi
// e mostra gli eventi (danni, cure, messaggi) che il motore produce.
// Così le regole si possono provare e bilanciare con migliaia di battaglie simulate.

export type Elemento = 'fuoco' | 'acqua' | 'vento' | 'pietra';
export type IdStato = 'stordito' | 'accecato' | 'scottato' | 'difesa_su' | 'attacco_su' | 'invisibile' | 'provoca';
export type Bersaglio = 'nemico' | 'tutti_nemici' | 'nemico_casuale' | 'alleato' | 'tutti_alleati' | 'alleato_ko' | 'se_stesso';
export type Difficolta = 'facile' | 'normale' | 'difficile';

export interface Statistiche {
  pv: number;
  pe: number;
  att: number;
  mag: number;
  dif: number;
  vel: number;
}

export interface EffettoStato {
  id: IdStato;
  probabilita: number;
  turni: number;
}

export interface DefAbilita {
  nome: string;
  descrizione: string;
  pe: number;
  bersaglio: Bersaglio;
  tipo: 'fisico' | 'magico' | 'cura' | 'rianima' | 'stato' | 'ruba';
  potenza?: number;
  elemento?: Elemento;
  colpi?: number;
  critico?: number;
  stato?: EffettoStato;
  stato2?: EffettoStato;
  pulisce?: boolean;
  messaggio?: string;
}

export interface DefNemico {
  nome: string;
  sprite: string;
  statistiche: Statistiche;
  elemento?: Elemento;
  debolezze?: Elemento[];
  resistenze?: Elemento[];
  esp: number;
  /** Tarì lasciati quando torna buono. */
  tari?: number;
  abilita?: { id: string; probabilita: number }[];
  oggetti?: { id: string; probabilita: number }[];
  boss?: boolean;
  azioni?: number;
  sconfitta: string;
}

export interface DefAiutante {
  nome: string;
  sprite: string;
  mossa: string;
  descrizione: string;
  frase: string;
  /** tutti_alleati = cura i PV di tutto il gruppo (es. zia Vale). */
  bersaglio: 'nemico' | 'tutti_nemici' | 'tutti_alleati';
  potenza: number;
  perLivello: number;
  stato?: EffettoStato;
  /** true = è una persona: entra in battaglia con il suo sprite da personaggio (non un cane). */
  personaggio?: boolean;
  /** Fumetto mostrato quando entra (predefinito: "BAU!"). */
  verso?: string;
}

export interface DefOggettoBattaglia {
  nome: string;
  tipo: 'cura' | 'energia' | 'chiave';
  valore?: number;
}

export interface DatiBattaglia {
  abilita: Record<string, DefAbilita>;
  nemici: Record<string, DefNemico>;
  aiutanti: Record<string, DefAiutante>;
  oggetti: Record<string, DefOggettoBattaglia>;
}

/** Un partecipante alla battaglia (eroe o nemico). */
export interface Combattente {
  /** Identificativo unico in questa battaglia (es. "aurora", "n0"). */
  uid: string;
  /** Id del personaggio o del tipo di nemico. */
  id: string;
  nome: string;
  lato: 'eroi' | 'nemici';
  max: Statistiche;
  pv: number;
  pe: number;
  stati: Partial<Record<IdStato, number>>;
  difende: boolean;
  /** Turni in cui un boss non può essere stordito di nuovo. */
  immuneStordimento: number;
  boss: boolean;
  debolezze: Elemento[];
  resistenze: Elemento[];
  derubato: boolean;
  abilita: string[];
  nomeAttacco: string;
  sprite: string;
  azioni: number;
  sconfitta: string;
  oggetti: { id: string; probabilita: number }[];
  abilitaNemico: { id: string; probabilita: number }[];
  esp: number;
}

export type Azione =
  | { tipo: 'attacco'; bersaglio: string }
  | { tipo: 'abilita'; id: string; bersaglio?: string }
  | { tipo: 'oggetto'; id: string; bersaglio: string }
  | { tipo: 'difesa' }
  | { tipo: 'fuga' }
  | { tipo: 'aiutante'; id: string; bersaglio?: string };

export type Evento =
  | { tipo: 'messaggio'; testo: string }
  | { tipo: 'azione'; attore: string; elemento?: Elemento; magia?: boolean }
  | { tipo: 'danno'; bersaglio: string; valore: number; critico: boolean; efficacia?: 'debole' | 'resiste' }
  | { tipo: 'mancato'; bersaglio: string }
  | { tipo: 'cura'; bersaglio: string; valore: number; pe?: boolean }
  | { tipo: 'stato'; bersaglio: string; stato: IdStato; attivo: boolean }
  | { tipo: 'ko'; bersaglio: string }
  | { tipo: 'rianima'; bersaglio: string }
  | { tipo: 'aiutante'; id: string };

/** Chi "dirige" la battaglia: la scena di gioco o un test automatico. */
export interface Regia {
  /** Chiede l'azione di un eroe (il giocatore sceglie). */
  scegli(attore: Combattente, b: Battaglia): Promise<Azione>;
  /** Mostra gli eventi di un'azione (animazioni, numeri, messaggi). */
  mostra(eventi: Evento[], b: Battaglia): Promise<void>;
  /** Inizio di un nuovo turno, con l'ordine in cui agiranno. */
  nuovoTurno?(ordine: Combattente[], b: Battaglia): void;
  /** Chiamato prima che un combattente agisca (per evidenziarlo). */
  tocca?(attore: Combattente, b: Battaglia): void;
}

export interface EroeInBattaglia {
  id: string;
  nome: string;
  max: Statistiche;
  pv: number;
  pe: number;
  abilita: string[];
  nomeAttacco: string;
}

export interface OpzioniBattaglia {
  difficolta: Difficolta;
  /** Si può fuggire? (no contro i boss) */
  fuga: boolean;
  /** Inventario del gruppo: gli oggetti usati vengono tolti da qui. */
  inventario: Record<string, number>;
  /** Aiutanti equipaggiati, con il loro livello. */
  aiutanti: { id: string; livello: number }[];
  caricaAiuto: number;
  caricaNecessaria: number;
  /** Livello medio del gruppo (per la forza degli aiutanti). */
  livelloMedio: number;
  /** Generatore di numeri casuali (per i test si può rendere prevedibile). */
  casuale?: () => number;
}

/** Moltiplicatori dei nemici secondo la difficoltà. */
export const MOLTIPLICATORI: Record<Difficolta, { pv: number; att: number }> = {
  facile: { pv: 0.75, att: 0.75 },
  normale: { pv: 1, att: 1 },
  difficile: { pv: 1.25, att: 1.2 },
};

const STATI_NEGATIVI: IdStato[] = ['stordito', 'accecato', 'scottato'];
const NOMI_STATI: Record<IdStato, string> = {
  stordito: 'stordito',
  accecato: 'non vede niente',
  scottato: 'scottato',
  difesa_su: 'più resistente',
  attacco_su: 'più forte',
  invisibile: 'invisibile',
  provoca: 'attira i nemici',
};

export class Battaglia {
  readonly eroi: Combattente[];
  readonly nemici: Combattente[];
  turno = 0;
  esito: 'vittoria' | 'sconfitta' | 'fuga' | null = null;
  ordine: Combattente[] = [];
  attivo: Combattente | null = null;
  caricaAiuto: number;
  /** Oggetti trovati durante la battaglia (rubati). */
  bottino: string[] = [];
  /** Quante volte è stato chiamato ogni aiutante in questa battaglia. */
  chiamate: Record<string, number> = {};
  private readonly rnd: () => number;

  constructor(
    readonly dati: DatiBattaglia,
    eroi: EroeInBattaglia[],
    nemici: string[],
    readonly opzioni: OpzioniBattaglia,
  ) {
    this.rnd = opzioni.casuale ?? Math.random;
    this.caricaAiuto = opzioni.caricaAiuto;
    this.eroi = eroi.map((e) => ({
      uid: e.id,
      id: e.id,
      nome: e.nome,
      lato: 'eroi',
      max: { ...e.max },
      pv: Math.min(e.pv, e.max.pv),
      pe: Math.min(e.pe, e.max.pe),
      stati: {},
      difende: false,
      immuneStordimento: 0,
      boss: false,
      debolezze: [],
      resistenze: [],
      derubato: false,
      abilita: e.abilita,
      nomeAttacco: e.nomeAttacco,
      sprite: e.id,
      azioni: 1,
      sconfitta: '',
      oggetti: [],
      abilitaNemico: [],
      esp: 0,
    }));
    // Nemici con lo stesso nome: "Lapillo A", "Lapillo B"...
    const quanti: Record<string, number> = {};
    for (const id of nemici) quanti[id] = (quanti[id] ?? 0) + 1;
    const visti: Record<string, number> = {};
    const m = MOLTIPLICATORI[opzioni.difficolta];
    this.nemici = nemici.map((id, i) => {
      const def = dati.nemici[id];
      if (!def) throw new Error(`Nemico sconosciuto: ${id}`);
      const n = (visti[id] = (visti[id] ?? 0) + 1);
      const s = def.statistiche;
      const max: Statistiche = {
        pv: Math.round(s.pv * m.pv),
        pe: s.pe,
        att: Math.round(s.att * m.att),
        mag: Math.round(s.mag * m.att),
        dif: s.dif,
        vel: s.vel,
      };
      return {
        uid: `n${i}`,
        id,
        nome: quanti[id] > 1 ? `${def.nome} ${String.fromCharCode(64 + n)}` : def.nome,
        lato: 'nemici',
        max,
        pv: max.pv,
        pe: max.pe,
        stati: {},
        difende: false,
        immuneStordimento: 0,
        boss: !!def.boss,
        debolezze: def.debolezze ?? [],
        resistenze: def.resistenze ?? [],
        derubato: false,
        abilita: [],
        nomeAttacco: '',
        sprite: def.sprite,
        azioni: def.azioni ?? 1,
        sconfitta: def.sconfitta,
        oggetti: def.oggetti ?? [],
        abilitaNemico: def.abilita ?? [],
        esp: def.esp,
      } satisfies Combattente;
    });
  }

  // =====================================================================
  // Utilità
  // =====================================================================

  get tutti(): Combattente[] {
    return [...this.eroi, ...this.nemici];
  }

  trova(uid: string): Combattente | undefined {
    return this.tutti.find((c) => c.uid === uid);
  }

  vivi(lato: 'eroi' | 'nemici'): Combattente[] {
    return (lato === 'eroi' ? this.eroi : this.nemici).filter((c) => c.pv > 0);
  }

  private avversari(c: Combattente): 'eroi' | 'nemici' {
    return c.lato === 'eroi' ? 'nemici' : 'eroi';
  }

  private caso<T>(lista: T[]): T {
    return lista[Math.floor(this.rnd() * lista.length)];
  }

  /** Esperienza totale data dai nemici. */
  get esperienza(): number {
    return this.nemici.reduce((s, n) => s + n.esp, 0);
  }

  /** L'aiutante si può chiamare? */
  get aiutoPronto(): boolean {
    return this.opzioni.aiutanti.length > 0 && this.caricaAiuto >= this.opzioni.caricaNecessaria;
  }

  /** Può usare l'abilità (PE sufficienti e bersagli disponibili)? */
  puoUsare(c: Combattente, id: string): boolean {
    const a = this.dati.abilita[id];
    if (!a || c.pe < a.pe) return false;
    if (a.bersaglio === 'alleato_ko') return this.eroi.some((e) => e.pv <= 0);
    return true;
  }

  // =====================================================================
  // Ciclo della battaglia
  // =====================================================================

  /** Ordine dei turni: per velocità, con un pizzico di caso. */
  calcolaOrdine(): Combattente[] {
    return this.tutti
      .filter((c) => c.pv > 0)
      .map((c) => ({ c, v: c.max.vel * (0.9 + this.rnd() * 0.2) }))
      .sort((a, b) => b.v - a.v)
      .map((x) => x.c);
  }

  async combatti(regia: Regia): Promise<'vittoria' | 'sconfitta' | 'fuga'> {
    let sicurezza = 0;
    while (!this.esito && sicurezza++ < 500) {
      this.turno++;
      this.ordine = this.calcolaOrdine();
      regia.nuovoTurno?.(this.ordine, this);
      for (const c of this.ordine) {
        if (this.esito) break;
        if (c.pv <= 0) continue;
        this.attivo = c;
        regia.tocca?.(c, this);
        c.difende = false;
        if (c.stati.stordito) {
          const ev: Evento[] = [{ tipo: 'messaggio', testo: `${c.nome} è stordito e salta il turno!` }];
          this.riduciStato(c, 'stordito', ev);
          await regia.mostra(ev, this);
          continue;
        }
        for (let k = 0; k < c.azioni && !this.esito && c.pv > 0; k++) {
          const azione = c.lato === 'eroi' ? await regia.scegli(c, this) : this.ia(c);
          const eventi = this.esegui(c, azione);
          this.controllaFine();
          await regia.mostra(eventi, this);
        }
      }
      this.attivo = null;
      if (!this.esito) {
        const ev = this.fineTurno();
        this.controllaFine();
        if (ev.length) await regia.mostra(ev, this);
      }
    }
    return this.esito ?? 'sconfitta';
  }

  private controllaFine(): void {
    if (this.esito) return;
    if (this.vivi('nemici').length === 0) this.esito = 'vittoria';
    else if (this.vivi('eroi').length === 0) this.esito = 'sconfitta';
  }

  /** Fine del turno: gli stati scadono, le scottature bruciano, l'indicatore Aiuto si riempie. */
  private fineTurno(): Evento[] {
    const ev: Evento[] = [];
    for (const c of this.tutti) {
      if (c.pv <= 0) continue;
      if (c.stati.scottato) {
        const d = Math.max(1, Math.round(c.max.pv * (c.boss ? 0.02 : 0.06)));
        c.pv = Math.max(0, c.pv - d);
        ev.push({ tipo: 'messaggio', testo: `${c.nome} brucia un po'.` }, { tipo: 'danno', bersaglio: c.uid, valore: d, critico: false });
        if (c.pv <= 0) this.mettiKo(c, ev);
      }
      for (const s of Object.keys(c.stati) as IdStato[]) if (s !== 'stordito') this.riduciStato(c, s, ev);
      if (c.immuneStordimento > 0) c.immuneStordimento--;
    }
    if (this.opzioni.aiutanti.length && this.caricaAiuto < this.opzioni.caricaNecessaria) {
      this.caricaAiuto++;
      if (this.caricaAiuto === this.opzioni.caricaNecessaria) ev.push({ tipo: 'messaggio', testo: 'L\'indicatore Aiuto è pieno!' });
    }
    return ev;
  }

  private riduciStato(c: Combattente, s: IdStato, ev: Evento[]): void {
    const t = (c.stati[s] ?? 0) - 1;
    if (t > 0) {
      c.stati[s] = t;
      return;
    }
    delete c.stati[s];
    ev.push({ tipo: 'stato', bersaglio: c.uid, stato: s, attivo: false });
    // Un boss appena ripreso da uno stordimento resta immune per qualche turno.
    if (s === 'stordito' && c.boss) c.immuneStordimento = 3;
  }

  // =====================================================================
  // Intelligenza dei nemici
  // =====================================================================

  ia(c: Combattente): Azione {
    for (const a of c.abilitaNemico) {
      if (this.rnd() < a.probabilita) {
        const def = this.dati.abilita[a.id];
        if (!def) continue;
        if (def.bersaglio === 'tutti_nemici' || def.bersaglio === 'se_stesso' || def.bersaglio === 'tutti_alleati') return { tipo: 'abilita', id: a.id };
        const b = this.bersaglioNemico();
        if (b) return { tipo: 'abilita', id: a.id, bersaglio: b.uid };
      }
    }
    const b = this.bersaglioNemico();
    return b ? { tipo: 'attacco', bersaglio: b.uid } : { tipo: 'difesa' };
  }

  /** Il nemico sceglie chi colpire: chi "provoca" attira i colpi; chi è invisibile non si vede. */
  private bersaglioNemico(): Combattente | null {
    const visibili = this.vivi('eroi').filter((e) => !e.stati.invisibile);
    if (visibili.length === 0) return null;
    const provocatori = visibili.filter((e) => e.stati.provoca);
    if (provocatori.length && this.rnd() < 0.75) return this.caso(provocatori);
    return this.caso(visibili);
  }

  // =====================================================================
  // Esecuzione delle azioni
  // =====================================================================

  esegui(c: Combattente, a: Azione): Evento[] {
    const ev: Evento[] = [];
    switch (a.tipo) {
      case 'attacco': {
        const t = this.bersaglioValido(c, a.bersaglio, this.avversari(c));
        if (!t) break;
        const nome = c.lato === 'eroi' ? c.nomeAttacco : '';
        ev.push({ tipo: 'messaggio', testo: nome ? `${c.nome}: ${nome}!` : `${c.nome} attacca!` });
        ev.push({ tipo: 'azione', attore: c.uid });
        this.colpisci(c, t, { tipo: 'fisico', potenza: 10 }, ev);
        break;
      }
      case 'abilita':
        this.usaAbilita(c, a.id, a.bersaglio, ev);
        break;
      case 'oggetto':
        this.usaOggetto(c, a.id, a.bersaglio, ev);
        break;
      case 'difesa':
        c.difende = true;
        ev.push({ tipo: 'messaggio', testo: `${c.nome} si mette in difesa.` });
        break;
      case 'fuga':
        this.fuggi(c, ev);
        break;
      case 'aiutante':
        this.chiamaAiutante(a.id, a.bersaglio, ev);
        break;
    }
    return ev;
  }

  /** Se il bersaglio scelto è già fuori combattimento, ne prende un altro. */
  private bersaglioValido(c: Combattente, uid: string | undefined, lato: 'eroi' | 'nemici'): Combattente | null {
    const t = uid ? this.trova(uid) : undefined;
    if (t && t.pv > 0 && t.lato === lato) return t;
    const vivi = this.vivi(lato);
    if (vivi.length === 0) return null;
    // per gli eroi: il nemico più vicino nella lista; per i nemici: a caso
    return c.lato === 'eroi' ? vivi[0] : this.caso(vivi);
  }

  private usaAbilita(c: Combattente, id: string, uid: string | undefined, ev: Evento[]): void {
    const a = this.dati.abilita[id];
    if (!a) return;
    if (c.lato === 'eroi') {
      if (c.pe < a.pe) {
        ev.push({ tipo: 'messaggio', testo: `${c.nome} non ha abbastanza PE!` });
        return;
      }
      c.pe -= a.pe;
    }
    const testo = a.messaggio ? a.messaggio.replace('{chi}', c.nome) : `${c.nome} usa ${a.nome}!`;
    ev.push({ tipo: 'messaggio', testo });
    ev.push({ tipo: 'azione', attore: c.uid, elemento: a.elemento, magia: a.tipo === 'magico' || a.tipo === 'cura' });

    const mio = c.lato;
    const altro = this.avversari(c);
    let bersagli: Combattente[] = [];
    switch (a.bersaglio) {
      case 'nemico': {
        const t = this.bersaglioValido(c, uid, altro);
        if (t) bersagli = [t];
        break;
      }
      case 'tutti_nemici':
        bersagli = this.vivi(altro);
        break;
      case 'nemico_casuale':
        for (let i = 0; i < (a.colpi ?? 1); i++) {
          const vivi = this.vivi(altro);
          if (vivi.length === 0) break;
          const t = this.caso(vivi);
          this.applicaAbilita(c, t, a, ev);
        }
        return;
      case 'alleato': {
        const t = this.bersaglioValido(c, uid, mio);
        if (t) bersagli = [t];
        break;
      }
      case 'tutti_alleati':
        bersagli = this.vivi(mio);
        break;
      case 'alleato_ko': {
        const t = (uid ? this.trova(uid) : undefined) ?? this.eroi.find((e) => e.pv <= 0);
        if (t && t.pv <= 0 && t.lato === mio) bersagli = [t];
        else ev.push({ tipo: 'messaggio', testo: 'Nessuno da rianimare.' });
        break;
      }
      case 'se_stesso':
        bersagli = [c];
        break;
    }
    for (const t of bersagli) this.applicaAbilita(c, t, a, ev);
  }

  private applicaAbilita(c: Combattente, t: Combattente, a: DefAbilita, ev: Evento[]): void {
    switch (a.tipo) {
      case 'fisico':
      case 'magico': {
        const colpito = this.colpisci(c, t, { tipo: a.tipo, potenza: a.potenza ?? 10, elemento: a.elemento, critico: a.critico }, ev);
        if (colpito && t.pv > 0) {
          if (a.stato) this.applicaStato(t, a.stato, ev);
          if (a.stato2) this.applicaStato(t, a.stato2, ev);
        }
        break;
      }
      case 'cura': {
        if (t.pv <= 0) break;
        const v = Math.max(1, Math.round(((c.max.mag * (a.potenza ?? 10)) / 10) * (0.95 + this.rnd() * 0.1)));
        const prima = t.pv;
        t.pv = Math.min(t.max.pv, t.pv + v);
        ev.push({ tipo: 'cura', bersaglio: t.uid, valore: t.pv - prima });
        if (a.pulisce) for (const s of STATI_NEGATIVI) if (t.stati[s]) {
          delete t.stati[s];
          ev.push({ tipo: 'stato', bersaglio: t.uid, stato: s, attivo: false });
        }
        break;
      }
      case 'rianima':
        t.pv = Math.max(1, Math.round((t.max.pv * (a.potenza ?? 50)) / 100));
        ev.push({ tipo: 'rianima', bersaglio: t.uid }, { tipo: 'messaggio', testo: `${t.nome} si rialza!` });
        break;
      case 'stato':
        if (a.stato) this.applicaStato(t, a.stato, ev);
        if (a.stato2) this.applicaStato(t, a.stato2, ev);
        break;
      case 'ruba':
        this.ruba(c, t, ev);
        break;
    }
  }

  /** Calcola e applica i danni. Restituisce true se il colpo è andato a segno. */
  colpisci(
    c: Combattente,
    t: Combattente,
    o: { tipo: 'fisico' | 'magico'; potenza: number; elemento?: Elemento; critico?: number; ignoraDifesa?: boolean },
    ev: Evento[],
  ): boolean {
    if (t.stati.invisibile && t.lato !== c.lato) {
      ev.push({ tipo: 'mancato', bersaglio: t.uid }, { tipo: 'messaggio', testo: `Non trova ${t.nome}!` });
      return false;
    }
    let probMancato = 0;
    if (c.stati.accecato) probMancato += 0.5;
    if (o.tipo === 'fisico') probMancato += Math.min(0.15, Math.max(0, (t.max.vel - c.max.vel) * 0.01));
    if (this.rnd() < probMancato) {
      ev.push({ tipo: 'mancato', bersaglio: t.uid });
      return false;
    }
    const fisico = o.tipo === 'fisico';
    let stat = fisico ? c.max.att : c.max.mag;
    if (fisico && c.stati.attacco_su) stat *= 1.3;
    let dif = t.max.dif;
    if (t.stati.difesa_su) dif *= 1.5;
    let d = (stat * o.potenza) / 10 - (o.ignoraDifesa ? 0 : dif * (fisico ? 0.5 : 0.25));
    d = Math.max(1, d) * (0.9 + this.rnd() * 0.2);
    let efficacia: 'debole' | 'resiste' | undefined;
    if (o.elemento && t.debolezze.includes(o.elemento)) {
      d *= 1.5;
      efficacia = 'debole';
    } else if (o.elemento && t.resistenze.includes(o.elemento)) {
      d *= 0.5;
      efficacia = 'resiste';
    }
    const critico = this.rnd() < 0.05 + (o.critico ?? 0);
    if (critico) d *= 1.5;
    if (t.difende) d *= 0.5;
    const valore = Math.max(1, Math.round(d));
    t.pv = Math.max(0, t.pv - valore);
    ev.push({ tipo: 'danno', bersaglio: t.uid, valore, critico, efficacia });
    if (t.pv <= 0) this.mettiKo(t, ev);
    return true;
  }

  private mettiKo(t: Combattente, ev: Evento[]): void {
    t.pv = 0;
    t.stati = {};
    ev.push({ tipo: 'ko', bersaglio: t.uid });
    if (t.lato === 'nemici') ev.push({ tipo: 'messaggio', testo: t.sconfitta.replace('{nome}', t.nome) });
    else ev.push({ tipo: 'messaggio', testo: `${t.nome} è esausto!` });
  }

  applicaStato(t: Combattente, s: { id: IdStato; probabilita: number; turni: number }, ev: Evento[], forza = 1): void {
    if (t.pv <= 0) return;
    if (s.id === 'stordito' && t.boss) {
      if (t.immuneStordimento > 0 || t.stati.stordito) {
        ev.push({ tipo: 'messaggio', testo: `${t.nome} resiste allo stordimento!` });
        return;
      }
    }
    // Contro i boss gli stati negativi riescono la metà delle volte.
    const prob = s.probabilita * forza * (t.boss && STATI_NEGATIVI.includes(s.id) ? 0.5 : 1);
    if (this.rnd() >= prob) return;
    const nuovo = !t.stati[s.id];
    t.stati[s.id] = Math.max(t.stati[s.id] ?? 0, s.turni);
    if (nuovo) {
      ev.push({ tipo: 'stato', bersaglio: t.uid, stato: s.id, attivo: true });
      ev.push({ tipo: 'messaggio', testo: `${t.nome}: ${NOMI_STATI[s.id]}!` });
    }
  }

  private ruba(c: Combattente, t: Combattente, ev: Evento[]): void {
    if (t.derubato || t.oggetti.length === 0) {
      ev.push({ tipo: 'messaggio', testo: `${t.nome} non ha niente da rubare.` });
      return;
    }
    if (this.rnd() < 0.3) {
      ev.push({ tipo: 'mancato', bersaglio: t.uid }, { tipo: 'messaggio', testo: `${t.nome} si accorge di ${c.nome}!` });
      return;
    }
    const o = this.caso(t.oggetti);
    t.derubato = true;
    this.bottino.push(o.id);
    ev.push({ tipo: 'messaggio', testo: `${c.nome} ruba: ${this.dati.oggetti[o.id]?.nome ?? o.id}!` });
  }

  private usaOggetto(c: Combattente, id: string, uid: string, ev: Evento[]): void {
    const o = this.dati.oggetti[id];
    const inv = this.opzioni.inventario;
    if (!o || !inv[id]) return;
    const t = this.trova(uid);
    if (!t || t.pv <= 0) {
      ev.push({ tipo: 'messaggio', testo: 'Non si può usare su chi è esausto.' });
      return;
    }
    inv[id]--;
    if (inv[id] <= 0) delete inv[id];
    ev.push({ tipo: 'messaggio', testo: `${c.nome} usa ${o.nome}${t !== c ? ` su ${t.nome}` : ''}!` });
    if (o.tipo === 'cura') {
      const prima = t.pv;
      t.pv = Math.min(t.max.pv, t.pv + (o.valore ?? 0));
      ev.push({ tipo: 'cura', bersaglio: t.uid, valore: t.pv - prima });
    } else if (o.tipo === 'energia') {
      const prima = t.pe;
      t.pe = Math.min(t.max.pe, t.pe + (o.valore ?? 0));
      ev.push({ tipo: 'cura', bersaglio: t.uid, valore: t.pe - prima, pe: true });
    }
  }

  private fuggi(c: Combattente, ev: Evento[]): void {
    if (!this.opzioni.fuga) {
      ev.push({ tipo: 'messaggio', testo: 'Non si può scappare da questa battaglia!' });
      return;
    }
    const media = (l: Combattente[]) => l.reduce((s, x) => s + x.max.vel, 0) / Math.max(1, l.length);
    const p = Math.min(0.9, Math.max(0.3, 0.55 + (media(this.vivi('eroi')) - media(this.vivi('nemici'))) * 0.03));
    if (this.rnd() < p) {
      ev.push({ tipo: 'messaggio', testo: 'Il gruppo scappa!' });
      this.esito = 'fuga';
    } else ev.push({ tipo: 'messaggio', testo: `${c.nome} prova a scappare... ma non ci riesce!` });
  }

  private chiamaAiutante(id: string, uid: string | undefined, ev: Evento[]): void {
    const def = this.dati.aiutanti[id];
    const eq = this.opzioni.aiutanti.find((a) => a.id === id);
    if (!def || !eq || !this.aiutoPronto) return;
    this.caricaAiuto = 0;
    this.chiamate[id] = (this.chiamate[id] ?? 0) + 1;
    const forza = 1 + 0.15 * (eq.livello - 1);
    ev.push({ tipo: 'aiutante', id }, { tipo: 'messaggio', testo: `${def.nome}: ${def.mossa}!` }, { tipo: 'messaggio', testo: def.frase });
    if (def.bersaglio === 'tutti_alleati') {
      // Cura (non dimezzata contro i boss) e/o uno stato positivo per tutto il gruppo (es. attacco su)
      const v = (def.potenza + def.perLivello * this.opzioni.livelloMedio) * forza;
      for (const t of this.vivi('eroi')) {
        if (v > 0) {
          const prima = t.pv;
          t.pv = Math.min(t.max.pv, t.pv + Math.max(1, Math.round(v * (0.95 + this.rnd() * 0.1))));
          ev.push({ tipo: 'cura', bersaglio: t.uid, valore: t.pv - prima });
        }
        if (def.stato) this.applicaStato(t, def.stato, ev);
      }
      return;
    }
    const bersagli =
      def.bersaglio === 'tutti_nemici'
        ? this.vivi('nemici')
        : [this.bersaglioValido(this.eroi[0], uid, 'nemici')].filter((x): x is Combattente => !!x);
    for (const t of bersagli) {
      const base = (def.potenza + def.perLivello * this.opzioni.livelloMedio) * forza * (t.boss ? 0.5 : 1);
      if (base > 0) {
        const valore = Math.max(1, Math.round(base * (0.9 + this.rnd() * 0.2)));
        t.pv = Math.max(0, t.pv - valore);
        ev.push({ tipo: 'danno', bersaglio: t.uid, valore, critico: false });
        if (t.pv <= 0) {
          this.mettiKo(t, ev);
          continue;
        }
      }
      if (def.stato) this.applicaStato(t, def.stato, ev, t.boss ? 1 : forza);
    }
    this.controllaFine();
  }
}
