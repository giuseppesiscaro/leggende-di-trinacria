// Registrazione del service worker (gioco offline e installabile).
export function registraServiceWorker(): void {
  // In sviluppo (npm run dev) il service worker non serve e darebbe fastidio con la cache.
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    // in alcune pagine "protette" (es. anteprime incorporate) il service worker è vietato: si gioca lo stesso, senza offline
    try {
      navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Service worker non registrato', e));
    } catch (e) {
      console.warn('Service worker non disponibile', e);
    }
  });
}
