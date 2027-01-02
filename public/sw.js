// Serves the downloaded copy when offline. Change VERSION (here and in index.html) when clips change.
const VERSION='play-3';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==VERSION)await caches.delete(k);
  await clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request, url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==location.origin)return;
  if(req.headers.has('x-fresh'))return;            // the download button wants a new copy
  if(req.mode==='navigate'){                        // page: newest if online, saved copy if not
    e.respondWith((async()=>{
      const saved=await caches.match('./');
      if(!saved)return fetch(req);
      try{const r=await fetch(req,{signal:AbortSignal.timeout(3000)});if(r.ok)return r;}catch(x){}
      return saved;
    })());
    return;
  }
  e.respondWith((async()=>{                         // videos: saved copy first
    const saved=await caches.match(url.pathname);
    if(!saved)return fetch(req);
    const range=/bytes=(\d+)-(\d*)/.exec(req.headers.get('range')||'');
    if(!range)return saved;
    const blob=await saved.blob(), a=+range[1], b=range[2]?Math.min(+range[2],blob.size-1):blob.size-1;
    return new Response(blob.slice(a,b+1),{status:206,headers:{
      'Content-Type':saved.headers.get('Content-Type')||'video/mp4',
      'Content-Range':`bytes ${a}-${b}/${blob.size}`,'Content-Length':b-a+1,'Accept-Ranges':'bytes'}});
  })());
});
