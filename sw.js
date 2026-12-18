const CACHE='financeiro-cecb-v11-supabase';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icon.svg'])));self.skipWaiting();});
self.addEventListener('activate',e=>self.clients.claim());
// Supabase (auth/dados) sempre da rede, nunca do cache
self.addEventListener('fetch',e=>{
  if(e.request.url.includes('supabase.co')){e.respondWith(fetch(e.request));return;}
  e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
});
