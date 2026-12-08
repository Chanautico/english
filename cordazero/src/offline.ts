// Registra o service worker (modo offline). Não roda em http comum, nem dentro de frames que proíbem SW.
export type OfflineState = 'unsupported' | 'installing' | 'ready' | 'error';

let state: OfflineState = 'unsupported';
const subs = new Set<(s: OfflineState) => void>();
const set = (s: OfflineState) => { state = s; subs.forEach((f) => f(s)); };

export function getOfflineState() { return state; }
export function onOfflineState(f: (s: OfflineState) => void) { subs.add(f); return () => { subs.delete(f); }; }

export function registerOffline() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext || import.meta.env.DEV) return;
  set('installing');
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        void reg;
        navigator.serviceWorker.ready.then(async () => {
          await cacheLoadedResources();
          set('ready');
        });
      })
      .catch(() => set('error')); // ex.: dentro do Artifact do claude.ai, que não permite service workers
  });
}

/** Guarda no cache tudo o que a página já carregou antes do service worker assumir (JS, CSS, fontes). */
async function cacheLoadedResources() {
  try {
    const cache = await caches.open('cordazero-v1');
    const urls = new Set<string>([location.href.split('#')[0]]);
    for (const e of performance.getEntriesByType('resource')) {
      const u = new URL(e.name);
      if (u.origin === location.origin || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') urls.add(e.name);
    }
    await Promise.all([...urls].map(async (url) => {
      if (await cache.match(url)) return;
      const same = new URL(url).origin === location.origin;
      const res = await fetch(url, same ? {} : { mode: 'no-cors' });
      if (res.ok || res.type === 'opaque') await cache.put(url, res);
    }));
  } catch { /* sem cache: segue online */ }
}
