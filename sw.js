const buildID='58246c609f53'
const version='daimao-v4-'+buildID
const files=["manifest.webmanifest","icon180.png","icon192.png","icon512.png","index.html"].map(file=>file==='index.html'?'./':file)
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    // Never pair a new worker with stale HTML from a CDN during rollout.
    const page=await fetch('./index.html?v='+buildID,{cache:'no-store'})
    const html=await page.text()
    if(!page.ok||!html.includes('data-build="'+buildID+'"'))throw Error('Game version mismatch')
    const cache=await caches.open(version)
    await cache.put('./',new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}}))
    await Promise.allSettled(files.filter(path=>path!=='./').map(path=>cache.add(path)))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith('daimao-')&&key!==version)await caches.delete(key)
    }
    await self.clients.claim()
    for(const client of await self.clients.matchAll({type:'window'})){
      client.postMessage({type:'game-ready',buildID})
    }
  })())
})
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(event.request.method!=='GET'||url.origin!==location.origin)return
  const scope=new URL(self.registration.scope).pathname
  if(!url.pathname.startsWith(scope))return
  const relative=url.pathname.slice(scope.length)
  // The extensionless Pages entry must bypass old cache-first installations.
  if(relative==='index'&&event.request.mode==='navigate'){
    event.respondWith((async()=>{
      try{
        const response=await fetch(event.request,{cache:'no-store'})
        if(response.ok)return response
      }catch{}
      return (await caches.open(version)).match('./')
    })())
    return
  }
  const path=relative===''||relative==='index.html'?'./':relative
  if(!files.includes(path))return
  event.respondWith(caches.open(version).then(async cache=>(await cache.match(path))||fetch(event.request)))
})
