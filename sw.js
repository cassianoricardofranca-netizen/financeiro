const CACHE='financeiro-cecb-v12-historico-responsivo';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icon.svg'])));self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Supabase (auth/dados) sempre da rede, nunca do cache
self.addEventListener('fetch',e=>{
  if(e.request.url.includes('supabase.co')){e.respondWith(fetch(e.request));return;}
  e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
});
