// Punto di partenza del gioco: crea Phaser, imposta la scala pixel-perfect e le scene.
import Phaser from 'phaser';
import { LARGHEZZA } from './config';
import { Avvio } from './scene/Avvio';
import { ScenaBattaglia } from './scene/Battaglia';
import { Comandi } from './scene/Comandi';
import { Dialogo } from './scene/Dialogo';
import { Galleria } from './scene/Galleria';
import { Mappa } from './scene/Mappa';
import { MappaMondo } from './scene/MappaMondo';
import { MenuPausa } from './scene/MenuPausa';
import { Titolo } from './scene/Titolo';
import { calcolaDimensioni } from './sistemi/scala';
import { registraServiceWorker } from './sistemi/pwa';
import { stato } from './sistemi/stato';

const contenitore = document.getElementById('gioco')!;
const iniziali = calcolaDimensioni(contenitore);

const gioco = new Phaser.Game({
  type: Phaser.AUTO,
  parent: contenitore,
  width: LARGHEZZA,
  height: iniziali.altezza,
  pixelArt: true, // niente sfocature: i pixel restano quadrati
  backgroundColor: '#1b1622',
  scale: {
    mode: Phaser.Scale.NONE,
    zoom: iniziali.zoom,
  },
  input: { activePointers: 3 },
  disableContextMenu: true,
  banner: false,
  scene: [Avvio, Titolo, Mappa, Comandi, Dialogo, MenuPausa, MappaMondo, ScenaBattaglia, Galleria],
});

// Quando cambia la dimensione dello schermo (rotazione, barra del browser...) ricalcoliamo la scala.
let ultimo = `${iniziali.altezza}x${iniziali.zoom}`;
const adatta = () => {
  const d = calcolaDimensioni(contenitore);
  const chiave = `${d.altezza}x${d.zoom}`;
  if (chiave === ultimo) return;
  ultimo = chiave;
  gioco.scale.setZoom(d.zoom);
  gioco.scale.resize(LARGHEZZA, d.altezza);
};
window.addEventListener('resize', adatta);
window.visualViewport?.addEventListener('resize', adatta);

// Evita il doppio tocco che fa zoom su iPhone.
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

// Salvataggio automatico quando si chiude o si nasconde l'app (cambio app, schermo spento...).
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') stato.salvaAuto();
});
window.addEventListener('pagehide', () => stato.salvaAuto());

registraServiceWorker();

// Accesso per i test automatici.
(window as unknown as { __trinacria: Phaser.Game }).__trinacria = gioco;
