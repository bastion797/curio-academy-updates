// Reuse the desktop server's current asset index and offline installer.
importScripts('./sw.js')
// Chromium can retain a route fragment on navigations. The registered
// asset is the page itself, with no fragment. Never intercept other paths.
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||r.mode!=='navigate'||!r.url.includes('#'))return
 const key=r.url.split('#')[0]
 if(!urls.has(key)||urls.has(r.url))return
 e.respondWith((async()=>{
  try{
   const live=await fetch(r)
   return live.status<500?live:(await saved(key))||live
  }catch{return (await saved(key))||new Response('Reconnect and save an offline copy in Settings.',{status:503})}
 })())
})
