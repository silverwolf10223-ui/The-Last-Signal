// The Last Signal v2.6: offline-first library data and fixed artwork.
// NEVER cache AI responses, generated pictures, or private API output.
const APP_CACHE = 'last-signal-v2.6-shell-1';
const APP_FILES = ['/', '/index.html', '/age-story-packs.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/art/menu-duo.webp', '/tls-v26.js', '/tls-v26.css', '/update-center.js', '/admin-workspace.js', '/admin-workspace.css'];
self.addEventListener('install', event => event.waitUntil(
  caches.open(APP_CACHE).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== APP_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', event => {
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
  // Fixed cover and scene assets are immutable for this version; keep them on device.
  const art=url.pathname.startsWith('/covers/')||url.pathname.startsWith('/scene-art/');
  if(art){event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(APP_CACHE).then(c=>c.put(req,copy)).catch(()=>{});}
    return response;
  })));return;}
  event.respondWith(fetch(req).then(response=>{
    if(response.ok&&(APP_FILES.includes(url.pathname)||url.pathname==='/')){
      const copy=response.clone();caches.open(APP_CACHE).then(c=>c.put(req,copy)).catch(()=>{});
    }
    return response;
  }).catch(()=>caches.match(req).then(cached=>cached||(req.mode==='navigate'?caches.match('/'):Response.error()))));
});
