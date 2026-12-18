const CACHE='financeiro-cecb-v10';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icon.svg'])));self.skipWaiting();});
self.addEventListener('activate',e=>self.clients.claim());
// dados.enc.json sempre da rede (nunca cachear versão velha do financeiro)
self.addEventListener('fetch',e=>{
  if(e.request.url.includes('dados.enc.json')){e.respondWith(fetch(e.request,{cache:'no-store'}));return;}
  e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
});
