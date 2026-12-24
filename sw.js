const CACHE='financeiro-cecb-v21-mosqueteiro-voz';
const ASSETS=['./','index.html','app.css','app.js','assistente.js','pwa.js','manifest.webmanifest','icon.svg','icon-192.svg','icon-512.svg','icon-maskable-512.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const copia=r.clone();
    if(r.ok)caches.open(CACHE).then(c=>c.put(e.request,copia));
    return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
