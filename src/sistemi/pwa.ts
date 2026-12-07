// Registrazione del service worker (gioco offline e installabile).
export function registraServiceWorker(): void {
  // In sviluppo (npm run dev) il service worker non serve e darebbe fastidio con la cache.
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Service worker non registrato', e));
  });
}
