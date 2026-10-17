/* The Last Signal 3.5: network-first core, story archives cached only when visited.
   Sensitive API content and POSTs are never cached. */
const CACHE='the-last-signal-v47-cinematic-covers';
const SHELL=['/','/index.html','/age-story-packs.js','/tls-v26.js','/tls-v26.css','/tls-v27.js','/tls-v27.css','/tls-v28.js','/tls-v28.css','/tls-v28-shared.js','/conversation-generator.js','/conversation-generator.css','/tls-v30.js','/tls-v30.css','/tls-v31.js','/tls-v31.css','/tls-v32.js','/tls-v32.css','/tls-v34.js','/tls-v34.css','/tls-v34-art-index.js','/tls-v35-visuals.js','/tls35-art-loader.js','/tls35-pack-map.js','/tls35-worker.js','/tls44-cover-00.js','/tls44-cover-01.js','/tls44-cover-02.js','/tls44-cover-03.js','/tls44-cover-04.js','/tls45-cover-approved.js','/tls46-cover-loader.js','/tls47-cover-loader.js','/update-center.js','/admin-workspace.js','/admin-workspace.css','/manifest.webmanifest'];
self.addEventListener('install',ev=>ev.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(SHELL.map(p=>c.add(p)))).then(()=>self.skipWaiting())));
self.addEventListener('activate',ev=>ev.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',ev=>{
 const req=ev.request;if(req.method!=='GET')return;const url=new URL(req.url);
 if(url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
 const isPack=/^\/(?:tls35-pack|tls44-cover|tls46-cover|tls47-cover)-\d{2}\.js$/.test(url.pathname);
 const isArt=url.pathname.startsWith('/story-packs/')||url.pathname.startsWith('/covers/live/');
 const shell=SHELL.includes(url.pathname)||isPack||isArt;
 if(!shell)return;
 ev.respondWith(fetch(req).then(response=>{
   if(response.ok){const copy=response.clone();caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{});}return response;
 }).catch(()=>caches.match(req).then(x=>x||(req.mode==='navigate'?caches.match('/index.html'):Response.error()))));
});
