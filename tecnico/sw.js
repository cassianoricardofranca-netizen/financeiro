const CACHE = 'tecnico-cecb-v13-excluir-jogo';
const ASSETS = ['./', 'index.html', 'app.css?v=13', 'app.js?v=13', 'pwa.js?v=9',
  'manifest.webmanifest', 'logo.svg', 'icon-192.svg', 'icon-512.svg', 'icon-maskable-512.svg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Supabase/API: rede direto
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })
    .then(m => m || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
