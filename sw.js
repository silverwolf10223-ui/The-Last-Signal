// The Last Signal v2.8: offline-first library data and fixed artwork.
// NEVER cache AI responses, generated pictures, or private API output.
const APP_CACHE = 'nightfall-v8.4.5-life-openai-budget-isolation';
const APP_FILES = ['/', '/index.html', '/age-story-packs.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/art/menu-duo.webp', '/tls-v26.js', '/tls-v26.css', '/tls-v27.js', '/tls-v27.css', '/tls-v28.js', '/tls-v28.css', '/tls-v28-shared.js', '/conversation-generator.js', '/conversation-generator.css', '/tls-v30.js', '/tls-v30.css', '/tls-v31.js', '/tls-v31.css', '/tls-v32.js', '/tls-v32.css', '/tls-v34.js', '/nightfall-life-mode.js', '/nightfall-save-transfer.js', '/tls-v55-engine.js', '/tls-v55-rpg.js', '/tls-v35-visuals.js', '/tls-v34.css', '/tls-v34-art-index.js', '/art/live/v34-hero.webp', '/update-center.js', '/admin-workspace.js', '/admin-workspace.css'];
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
  const art=url.pathname.startsWith('/covers/')||url.pathname.startsWith('/scene-art/')||url.pathname.startsWith('/art/live/')||url.pathname.startsWith('/story-packs/');
  if(art){event.respondWith(fetch(req).then(response=>{if(response.ok){const clone=response.clone();caches.open(APP_CACHE).then(c=>c.put(req,clone)).catch(()=>{});}return response;}).catch(()=>caches.match(req)));return;}
  event.respondWith(fetch(req).then(response=>{
    if(response.ok&&(APP_FILES.includes(url.pathname)||url.pathname==='/')){
      const copy=response.clone();caches.open(APP_CACHE).then(c=>c.put(req,copy)).catch(()=>{});
    }
    return response;
  }).catch(()=>caches.match(req).then(cached=>cached||(req.mode==='navigate'?caches.match('/'):Response.error()))));
});
