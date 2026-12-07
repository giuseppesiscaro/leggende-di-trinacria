// Audio generato in codice con la Web Audio API: effetti sonori e musiche chiptune.
// Niente file audio: le musiche sono scritte come note in dati/musica.json.
// Su iPhone l'audio parte solo dopo il primo tocco e l'interruttore "silenzioso" lo spegne.
import musicaJson from '../../dati/musica.json';
import { stato } from './stato';

export type Effetto =
  | 'tocco'
  | 'conferma'
  | 'annulla'
  | 'colpo'
  | 'critico'
  | 'mancato'
  | 'fuoco'
  | 'magia'
  | 'cura'
  | 'ko'
  | 'livello'
  | 'sconfitta'
  | 'abbaio'
  | 'forziere';

interface Brano {
  tempo: number;
  ripeti: boolean;
  ritmo: boolean;
  melodia: string;
  basso: string;
}
const BRANI = musicaJson.brani as Record<string, Brano>;

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "A4" -> frequenza in Hz (null = pausa). */
function frequenza(nota: string): number | null {
  const m = /^([A-G])([#b]?)(\d)$/.exec(nota);
  if (!m) return null;
  const semitoni = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (semitoni - 69) / 12);
}
function leggiTraccia(t: string): { f: number | null; d: number }[] {
  return t
    .trim()
    .split(/\s+/)
    .map((x) => {
      const [n, d] = x.split(':');
      return { f: frequenza(n), d: Number(d) || 1 };
    });
}

class Audio {
  private ctx: AudioContext | null = null;
  private generale!: GainNode;
  private rumore!: AudioBuffer;
  private brano: string | null = null;
  private timer: number | null = null;
  private prossimo = 0;
  private eventi: { t: number; f: number | null; d: number; voce: 'melodia' | 'basso' | 'ritmo' }[] = [];
  private indice = 0;
  private durataCiclo = 0;
  private inizioCiclo = 0;

  constructor() {
    // Il browser permette l'audio solo dopo un gesto dell'utente.
    const sblocca = () => {
      this.prepara();
      void this.ctx?.resume();
    };
    for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, sblocca, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.visibilityState === 'hidden') void this.ctx.suspend();
      else void this.ctx.resume();
    });
  }

  private prepara(): void {
    if (this.ctx) return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.generale = this.ctx.createGain();
    this.generale.gain.value = stato.opzioni.audio ? 0.5 : 0;
    this.generale.connect(this.ctx.destination);
    // Rumore bianco per colpi e percussioni.
    this.rumore = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const dati = this.rumore.getChannelData(0);
    for (let i = 0; i < dati.length; i++) dati[i] = Math.random() * 2 - 1;
    if (this.brano) this.avviaBrano(this.brano);
  }

  /** Da chiamare quando cambia l'opzione Audio. */
  aggiorna(): void {
    if (!this.ctx) return;
    this.generale.gain.setTargetAtTime(stato.opzioni.audio ? 0.5 : 0, this.ctx.currentTime, 0.05);
  }

  private tono(f: number, inizio: number, durata: number, tipo: OscillatorType, volume: number, fFinale?: number): void {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, inizio);
    if (fFinale) o.frequency.exponentialRampToValueAtTime(fFinale, inizio + durata);
    g.gain.setValueAtTime(volume, inizio);
    g.gain.exponentialRampToValueAtTime(0.001, inizio + durata);
    o.connect(g).connect(this.generale);
    o.start(inizio);
    o.stop(inizio + durata + 0.02);
  }

  private fruscio(inizio: number, durata: number, volume: number, filtro = 3000, tipo: BiquadFilterType = 'lowpass', fFinale?: number): void {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.rumore;
    const f = c.createBiquadFilter();
    f.type = tipo;
    f.frequency.setValueAtTime(filtro, inizio);
    if (fFinale) f.frequency.exponentialRampToValueAtTime(fFinale, inizio + durata);
    const g = c.createGain();
    g.gain.setValueAtTime(volume, inizio);
    g.gain.exponentialRampToValueAtTime(0.001, inizio + durata);
    s.connect(f).connect(g).connect(this.generale);
    s.start(inizio, Math.random() * 0.5);
    s.stop(inizio + durata + 0.02);
  }

  effetto(nome: Effetto): void {
    if (!this.ctx || !stato.opzioni.audio || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + 0.01;
    const arpeggio = (note: number[], passo: number, tipo: OscillatorType, vol: number, durata = passo * 1.5) =>
      note.forEach((f, i) => this.tono(f, t + i * passo, durata, tipo, vol));
    switch (nome) {
      case 'tocco':
        this.tono(880, t, 0.04, 'square', 0.08);
        break;
      case 'conferma':
        arpeggio([660, 990], 0.05, 'square', 0.1);
        break;
      case 'annulla':
        arpeggio([440, 330], 0.05, 'square', 0.1);
        break;
      case 'colpo':
        this.fruscio(t, 0.12, 0.5, 1800);
        this.tono(160, t, 0.12, 'square', 0.25, 60);
        break;
      case 'critico':
        this.fruscio(t, 0.2, 0.6, 4000);
        this.tono(320, t, 0.18, 'square', 0.25, 80);
        this.tono(1200, t, 0.08, 'square', 0.1);
        break;
      case 'mancato':
        this.fruscio(t, 0.18, 0.25, 800, 'bandpass', 3000);
        break;
      case 'fuoco':
        this.fruscio(t, 0.4, 0.5, 400, 'lowpass', 4000);
        this.tono(200, t, 0.3, 'sawtooth', 0.08, 500);
        break;
      case 'magia':
        arpeggio([523, 784, 1047, 1568], 0.04, 'triangle', 0.18);
        break;
      case 'cura':
        arpeggio([523, 659, 784, 1047], 0.07, 'triangle', 0.2, 0.25);
        break;
      case 'ko':
        this.tono(500, t, 0.35, 'square', 0.15, 80);
        break;
      case 'livello':
        arpeggio([523, 659, 784, 1047, 784, 1047], 0.08, 'square', 0.12);
        break;
      case 'sconfitta':
        arpeggio([392, 370, 349, 330], 0.22, 'triangle', 0.25, 0.3);
        break;
      case 'abbaio':
        this.tono(420, t, 0.09, 'square', 0.2, 220);
        this.fruscio(t, 0.08, 0.2, 1500, 'bandpass');
        this.tono(420, t + 0.15, 0.09, 'square', 0.2, 220);
        this.fruscio(t + 0.15, 0.08, 0.2, 1500, 'bandpass');
        break;
      case 'forziere':
        arpeggio([784, 988, 1175, 1568], 0.06, 'square', 0.1);
        break;
    }
  }

  // ---------- musica ----------

  /** Avvia un brano di dati/musica.json (se è già in corso non fa niente). */
  musica(nome: string | null): void {
    if (nome === this.brano) return;
    this.fermaMusica();
    this.brano = nome;
    if (nome && this.ctx) this.avviaBrano(nome);
  }

  fermaMusica(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.brano = null;
  }

  private avviaBrano(nome: string): void {
    const b = BRANI[nome];
    if (!b || !this.ctx) return;
    const battito = 60 / b.tempo;
    this.eventi = [];
    let durata = 0;
    for (const voce of ['melodia', 'basso'] as const) {
      let t = 0;
      for (const n of leggiTraccia(b[voce])) {
        this.eventi.push({ t: t * battito, f: n.f, d: n.d * battito, voce });
        t += n.d;
      }
      durata = Math.max(durata, t * battito);
    }
    if (b.ritmo) for (let t = 0; t < durata - 0.001; t += battito) this.eventi.push({ t, f: null, d: 0.05, voce: 'ritmo' });
    this.eventi.sort((a, c) => a.t - c.t);
    this.durataCiclo = durata;
    this.inizioCiclo = this.ctx.currentTime + 0.1;
    this.indice = 0;
    this.timer = window.setInterval(() => this.programma(b), 50);
    this.programma(b);
  }

  /** Programma le note dei prossimi 0,3 secondi (tecnica "lookahead"). */
  private programma(b: Brano): void {
    const c = this.ctx;
    if (!c) return;
    const limite = c.currentTime + 0.3;
    while (true) {
      if (this.indice >= this.eventi.length) {
        if (!b.ripeti) {
          this.fermaMusica();
          return;
        }
        this.indice = 0;
        this.inizioCiclo += this.durataCiclo;
      }
      const e = this.eventi[this.indice];
      const t = this.inizioCiclo + e.t;
      if (t > limite) break;
      this.indice++;
      if (t < c.currentTime - 0.05) continue; // in ritardo (app nascosta): salta
      if (e.voce === 'ritmo') this.fruscio(t, 0.04, 0.08, 7000, 'highpass');
      else if (e.f) {
        if (e.voce === 'melodia') this.tono(e.f, t, e.d * 0.9, 'square', 0.07);
        else this.tono(e.f, t, e.d * 0.95, 'triangle', 0.22);
      }
      this.prossimo = t;
    }
  }
}

export const audio = new Audio();
