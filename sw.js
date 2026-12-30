const version='daimao-v3-3f863b857db6f8f6'
const files=["manifest.webmanifest","icon180.png","icon192.png","icon512.png","index.html"].map(file=>file==='index.html'?'./':file)
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(version)
    // Cache the canonical homepage. Safari rejects redirected navigation responses.
    const page=await fetch('./',{cache:'reload'})
    if(!page.ok||!(await page.clone().text()).includes('id="points"'))throw Error('Game unavailable')
    await cache.put('./',new Response(await page.blob(),{headers:{'Content-Type':'text/html; charset=utf-8'}}))
    await Promise.allSettled(files.slice(0,-1).map(path=>cache.add(path)))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith('daimao-')&&key!==version)await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(event.request.method!=='GET'||url.origin!==location.origin)return
  const scope=new URL(self.registration.scope).pathname
  if(!url.pathname.startsWith(scope))return
  const relative=url.pathname.slice(scope.length)
  const path=relative===''||relative==='index.html'?'./':relative
  if(!files.includes(path))return
  event.respondWith(caches.open(version).then(async cache=>(await cache.match(path))||fetch(event.request)))
})
