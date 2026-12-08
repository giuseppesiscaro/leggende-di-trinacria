// Configurazione di Vite (lo strumento che avvia il gioco in sviluppo e prepara la versione da pubblicare).
import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const pacchetto = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

/**
 * Plugin che, a fine build, crea "sw.js": il service worker che salva tutti i file
 * del gioco nel telefono, così il gioco funziona anche offline.
 * La versione della cache cambia da sola quando cambia un qualsiasi file.
 */
function serviceWorkerOffline(): Plugin {
  return {
    name: 'service-worker-offline',
    apply: 'build',
    closeBundle() {
      const cartella = 'dist';
      const file: string[] = [];
      const hash = createHash('sha256');
      const visita = (dir: string) => {
        for (const nome of readdirSync(dir)) {
          const percorso = join(dir, nome);
          if (statSync(percorso).isDirectory()) visita(percorso);
          else if (nome !== 'sw.js' && !nome.startsWith('_') && nome !== 'robots.txt') {
            const rel = relative(cartella, percorso).split('\\').join('/');
            file.push(rel);
            hash.update(rel).update(readFileSync(percorso));
          }
        }
      };
      visita(cartella);
      file.sort();
      const versione = hash.digest('hex').slice(0, 12);
      const modello = readFileSync('strumenti/sw-modello.js', 'utf8');
      const sw = modello
        .replace('__VERSIONE__', versione)
        .replace('__FILE__', JSON.stringify(['./', ...file]));
      writeFileSync(join(cartella, 'sw.js'), sw);
      console.log(`[sw] service worker creato: ${file.length} file, versione ${versione}`);
    },
  };
}

export default defineConfig({
  // Percorsi relativi: il gioco funziona in qualunque sottocartella del sito.
  base: './',
  define: {
    __VERSIONE__: JSON.stringify(pacchetto.version),
    // giorno della build (ora italiana), per capire se sul telefono c'è l'ultimo aggiornamento
    __DATA_BUILD__: JSON.stringify(new Date().toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'numeric', year: 'numeric' })),
  },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
  plugins: [serviceWorkerOffline()],
});
