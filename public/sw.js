const CACHE="fatteshou-v2";
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(["/","/offline","/manifest.webmanifest","/icons/icon-192.png"])))});
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET")return;
 const url=new URL(e.request.url);
 if(url.pathname.endsWith(".pdf"))return; // لا نخزن PDF تلقائيًا
 e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r})
  .catch(()=>caches.match(e.request).then(r=>r||caches.match("/offline"))))});
