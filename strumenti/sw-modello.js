// Service worker del gioco (generato automaticamente da vite.config.ts a ogni build).
// Strategia: "prima la cache". Tutti i file vengono salvati all'installazione;
// quando esce una nuova versione, la vecchia cache viene cancellata.
const VERSIONE = 'trinacria-__VERSIONE__';
const FILE = __FILE__;

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(VERSIONE).then((cache) => cache.addAll(FILE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomi) => Promise.all(nomi.filter((n) => n !== VERSIONE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (evento) => {
  if (evento.request.method !== 'GET') return;
  evento.respondWith(
    caches.match(evento.request, { ignoreSearch: true, ignoreVary: true }).then(
      (trovato) => trovato || fetch(evento.request),
    ),
  );
});
