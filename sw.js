// Service worker: permite abrir la app sin internet una vez cargada.
const CACHE = 'caserito-v20';
const FILES = ['./', 'index.html', 'styles.css', 'catalogo.js', 'data.js', 'src/data/datos.js', 'src/ui/voz.js', 'src/ui/whisper.js', 'src/ui/whisper-worker.js', 'src/ui/escaner.js', 'src/ui/asistente.js', 'src/ui/tema.js', 'src/ia/comun.js', 'src/ia/herramientas.js', 'src/ia/cliente.js', 'src/ui/cuadre.js', 'app.js', 'manifest.json', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
// Solo borra versiones viejas de la app: el modelo de voz (≈250 MB, caché "transformers-cache") se queda.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('caserito-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Lo de otros sitios (modelo de voz, librería) lo guarda la propia librería: no duplicarlo aquí.
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
