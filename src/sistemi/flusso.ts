// Passaggi tra le scene principali: avvio della partita e ritorno al titolo.
// Si usano i metodi di scena.scene, che Phaser esegue in coda al fotogramma (più sicuro).
import Phaser from 'phaser';

function ferma(scena: Phaser.Scene, chiavi: string[]): void {
  for (const k of chiavi) {
    if (k !== scena.scene.key && (scena.scene.isActive(k) || scena.scene.isPaused(k) || scena.scene.isSleeping(k))) {
      scena.scene.stop(k);
    }
  }
}

/** Avvia (o riavvia) l'esplorazione con lo stato corrente. intro = mostra il dialogo iniziale. */
export function avviaGioco(scena: Phaser.Scene, intro = false, prova?: { nemici: string[]; boss: boolean }): void {
  ferma(scena, ['Titolo', 'MenuPausa', 'Mappa', 'Avvio']);
  // I comandi vanno creati prima della mappa, che li usa subito.
  if (!scena.scene.isActive('Comandi')) scena.scene.launch('Comandi');
  scena.scene.launch('Mappa', { intro, prova });
  scena.scene.bringToTop('Comandi');
  scena.scene.bringToTop('Dialogo');
  if (scena.scene.key !== 'Mappa' && scena.scene.key !== 'Comandi') scena.scene.stop();
}

/** Torna alla schermata del titolo. */
export function tornaAlTitolo(scena: Phaser.Scene): void {
  ferma(scena, ['MenuPausa', 'Mappa', 'Comandi']);
  scena.scene.launch('Titolo');
  if (scena.scene.key !== 'Titolo') scena.scene.stop();
}
