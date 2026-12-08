// Punto di partenza del PROTOTIPO AZIONE (ramo "nuova-versione", prova 2).
// Schermo verticale 216 pixel di larghezza, altezza adattata al telefono, scala a numero intero.
import Phaser from 'phaser';
import { Hud } from './azione/Hud';
import { InizioAzione } from './azione/Inizio';
import { ScenaStanza } from './azione/ScenaStanza';
import { Dialogo } from './scene/Dialogo';
import { registraServiceWorker } from './sistemi/pwa';

const LARGHEZZA = 216;
const ALTEZZA_MIN = 384;
const ALTEZZA_MAX = 468;

function dimensioni(c: HTMLElement): { altezza: number; zoom: number } {
  const dpr = window.devicePixelRatio || 1;
  const w = c.clientWidth * dpr;
  const h = c.clientHeight * dpr;
  // fattore intero più grande che fa stare 216 x 384 nello schermo: i pixel restano quadrati e nitidi
  const fattore = Math.max(1, Math.floor(Math.min(w / LARGHEZZA, h / ALTEZZA_MIN)));
  const altezza = Math.max(ALTEZZA_MIN, Math.min(ALTEZZA_MAX, Math.floor(h / fattore)));
  return { altezza, zoom: fattore / dpr };
}

const contenitore = document.getElementById('gioco')!;
const iniziali = dimensioni(contenitore);

const gioco = new Phaser.Game({
  type: Phaser.AUTO,
  parent: contenitore,
  width: LARGHEZZA,
  height: iniziali.altezza,
  pixelArt: true,
  backgroundColor: '#1b1622',
  scale: { mode: Phaser.Scale.NONE, zoom: iniziali.zoom },
  physics: { default: 'arcade', arcade: { debug: false } },
  input: { activePointers: 4 },
  disableContextMenu: true,
  banner: false,
  scene: [InizioAzione, ScenaStanza, Hud, Dialogo],
});

let ultimo = `${iniziali.altezza}x${iniziali.zoom}`;
const adatta = () => {
  const d = dimensioni(contenitore);
  const chiave = `${d.altezza}x${d.zoom}`;
  if (chiave === ultimo) return;
  ultimo = chiave;
  gioco.scale.setZoom(d.zoom);
  gioco.scale.resize(LARGHEZZA, d.altezza);
};
window.addEventListener('resize', adatta);
window.visualViewport?.addEventListener('resize', adatta);
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

registraServiceWorker();

// Accesso per i test automatici.
(window as unknown as { __azione: Phaser.Game }).__azione = gioco;
