/* Heures intermittence : fonctionnement hors connexion. Aucune donnée personnelle ici : seulement les fichiers de l'appli.
   V doit changer à chaque publication (sinon les fichiers en « cache d'abord » restent anciens). */
const V="heures-intermittence-2026-12-06b";
const FILES=["./","./index.html","./app.js","./bareme.json","./soutien.json","./manifest.json","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./icon-180.png","./inter-400.woff2","./inter-600.woff2","./fraunces-600.woff2","./xlsx.full.min.js","./jszip.min.js","./exceljs.min.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  const path=new URL(r.url).pathname;
  const fresh=r.mode==="navigate"||/\.(html|json|js)$/.test(path)&&!/\.min\.js$/.test(path);
  if(fresh){e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res.ok?res:caches.match(r).then(m=>m||res)}).catch(()=>caches.match(r).then(m=>m||caches.match("./index.html"))));}
  else{e.respondWith(caches.match(r).then(m=>m||fetch(r)));}
});
