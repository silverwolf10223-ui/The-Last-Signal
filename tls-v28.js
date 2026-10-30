/* The Last Signal 2.8: clean navigation, published content, and offline-AI onboarding. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const isApp=location.hostname==='appassets.androidplatform.net';
 const server=typeof TLS_BACKEND==='string'?TLS_BACKEND:location.origin;
 const endpoint=isApp?server+'/api/content-pack':'/api/content-pack';
 const STATUS=$('tlsV28PublishStatus');
 const status=t=>{if(STATUS)STATUS.textContent=t;};
 const liveCover=id=>new RegExp('^https://the-last-signal-1\\.onrender\\.com/covers/live/'+id.replace(/[^a-zA-Z0-9_-]/g,'')+'\\.(?:png|webp|jpg)$');
 // Browser-published overrides never contain executable JS or arbitrary HTML.
 function applyPack(pack){
  if(!pack||pack.version!==1||!pack.stories||typeof pack.stories!=='object')throw Error('Unrecognized story update format');
  if(typeof worlds==='undefined')return 0;
  const byId=new Map(worlds.map(w=>[w.id,w]));let changes=0;
  for(const [id,entry] of Object.entries(pack.stories).slice(0,400)){
   const w=byId.get(id);if(!w||!entry||typeof entry!=='object')continue;
   // The authoritative age group stays in the installed library; updates cannot reclassify stories.
   if(typeof entry.title==='string'&&entry.title.length<=90&&entry.title.trim())w.title=entry.title.trim();
   if(typeof entry.desc==='string'&&entry.desc.length<=900&&entry.desc.trim())w.desc=entry.desc.trim();
   if(typeof entry.coverPrompt==='string'&&entry.coverPrompt.length<=1200)w.coverPrompt=entry.coverPrompt;
   if(typeof entry.coverSrc==='string'&&liveCover(id).test(entry.coverSrc))w.liveCover=entry.coverSrc;
   if(entry.scenes&&typeof entry.scenes==='object'){
    for(const [sid,patch] of Object.entries(entry.scenes).slice(0,100)){
     const scene=w.scenes?.[sid];if(!scene||!patch||typeof patch!=='object')continue;
     if(typeof patch.text==='string'&&patch.text.trim()&&patch.text.length<=12000)scene.text=patch.text;
     if(typeof patch.line==='string'&&patch.line.length<=400)scene.line=patch.line;
     if(typeof patch.title==='string'&&patch.title.length<=120)scene.title=patch.title;
     if(Array.isArray(patch.choices)&&patch.choices.length>=2&&patch.choices.length<=6&&patch.choices.every(c=>Array.isArray(c)&&c.length>=3&&c.every(x=>typeof x==='string')&&w.scenes[c[2]])){
      scene.choices=patch.choices.map(c=>c.slice(0,5).map(x=>x.slice(0,320)));
     }
    }
   }
   changes++;
  }
  try{if(typeof renderLibrary==='function')renderLibrary();if(document.body.classList.contains('playing')&&typeof render==='function')render();}catch(e){console.warn('Story update redraw',e)}
  status('Content updated: '+changes+' stories · '+(pack.publishedAt||'bundled version')+'.');
  return changes;
 }
 async function refreshContent(){
  status('Checking for browser-published story and cover updates…');
  try{const res=await fetch(endpoint,{cache:'no-store',headers:{'Accept':'application/json'}});if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();return applyPack(data);}
  catch(e){status('Offline/bundled stories ready. Remote update not available: '+e.message);console.warn('TLS content sync',e);return 0;}
 }
 const admin=$('tlsV28AdminHub');if(admin)admin.onclick=()=>{const settings=$('settingsModal');settings?.classList.add('hide');window.TLSAdminHub?.fromSettings?.();};
 const publish=$('tlsV28BrowserPublisher');if(publish)publish.onclick=()=>{
  // Publishing credentials remain in the trusted HTTPS site, not Android's local WebView.
  const url=server+'/admin-content.html';if(isApp)window.location.href=url;else window.open(url,'_blank','noopener,noreferrer');
 };
 $('tlsV28RefreshContent')?.addEventListener('click',refreshContent);
 // Add direct studio button to the standard AI & images settings section.
 const imageSettings=document.querySelector('.tls-ai-settings');if(imageSettings){const btn=document.createElement('button');btn.type='button';btn.className='btn full';btn.id='tlsV28OpenImageStudio';btn.textContent='✦ Open story-aware AI Image Studio';btn.onclick=()=>{ $('settingsModal')?.classList.add('hide');window.TLSV26?.openStudio?.()};imageSettings.append(btn);}
 const settingsButton=$('tlsV28ModelOnboard');
 let installDialog=null;
 const setupKey='tls_v28_offline_ai_install_choice';
 function modelStatus(){return window.TLSOfflineAI?.modelStatus?.()||{supported:false,ready:false,message:'Available in the Android app only.'}}
 function networkInfo(){try{return JSON.parse(window.TLSOfflineNative?.connectionInfo?.()||'{}')}catch(_){return {}}}
 function checkModel(){const s=modelStatus();if(settingsButton)settingsButton.textContent=s.ready?'✓ Offline conversation AI ready':s.downloading?'Download in progress — view status':'Set up built-in conversation AI';return s}
 function ensureDialog(){if(installDialog)return installDialog;
  installDialog=document.createElement('section');installDialog.className='tls-v28-install';installDialog.id='tlsV28InstallDialog';installDialog.hidden=true;installDialog.setAttribute('role','dialog');installDialog.setAttribute('aria-modal','true');installDialog.setAttribute('aria-label','Offline AI setup');
  installDialog.innerHTML='<div class="tls-v28-install-card"><h2>Conversation AI comes with your game</h2><p>Install the free on-device conversation model once (about 400 MB). After installation, character conversations work offline with no online text API credits.</p><p id="tlsV28ModelNetwork"></p><p id="tlsV28ModelProgress" role="status">Checking installation…</p><div class="tls-v28-install-actions"><button class="btn primary" id="tlsV28WifiInstall">Download on this connection</button><button class="btn" id="tlsV28WaitWifi">Wait for Wi-Fi</button><button class="btn" id="tlsV28InstallClose">Not now</button></div><p class="muted">Downloads can be resumed. The game remains playable during installation; model performance depends on available phone memory.</p></div>';
  document.body.append(installDialog);
  $('tlsV28InstallClose').onclick=()=>{localStorage.setItem(setupKey,'later');installDialog.hidden=true;};
  $('tlsV28WaitWifi').onclick=()=>{localStorage.setItem(setupKey,'wifi');installDialog.hidden=true;};
  $('tlsV28WifiInstall').onclick=()=>{localStorage.setItem(setupKey,'allow');window.TLSOfflineAI?.download?.();updateDialog();};
  return installDialog;
 }
 function updateDialog(){const s=checkModel();if(!installDialog)return;const info=networkInfo();$('tlsV28ModelNetwork').textContent=info.metered?'This network may use mobile data. Download only if you accept possible carrier charges.':info.connected?'Wi-Fi or an unmetered network detected.':'Network status unavailable — check your connection.';const progress=$('tlsV28ModelProgress');progress.textContent=s.message||window.TLSOfflineAI?.status||(s.ready?'Installed':'Ready to install');$('tlsV28WifiInstall').disabled=!!(s.ready||s.downloading);if(s.ready)installDialog.hidden=true;}
 const showInstall=()=>{if(!isApp){alert('The on-device AI model can only be installed in the Android app. Browser conversations can use the hosted text model.');return;}ensureDialog();installDialog.hidden=false;updateDialog();};
 settingsButton?.addEventListener('click',showInstall);
 let lastProgress='';const watch=setInterval(()=>{const s=checkModel();if(s.message!==lastProgress){lastProgress=s.message;updateDialog()}},2500);
 window.addEventListener('beforeunload',()=>clearInterval(watch));
 function maybeInstall(){if(!isApp)return;const m=modelStatus();if(!m.supported||m.ready||m.downloading)return;
  const choice=localStorage.getItem(setupKey);const net=networkInfo();
  if(choice==='later')return;
  // Auto-install only on known unmetered networks. Metered cellular requires explicit consent.
  if(net.connected&&net.metered===false){localStorage.setItem(setupKey,'wifi');window.TLSOfflineAI.download();status('Bundled AI model download started on unmetered network.');return;}
  if(choice==='allow'&&net.connected){window.TLSOfflineAI.download();return;}
  if(!choice&&net.connected&&net.metered===true){showInstall();}
 }
 window.addEventListener('online',maybeInstall);
 setTimeout(()=>{refreshContent();maybeInstall();checkModel();},2000);
 window.TLSV28={refreshContent,applyPack,openModelSetup:showInstall};
 console.info('TLS 2.8: story updates, admin in Settings, auto Wi-Fi model setup ready');
})();
