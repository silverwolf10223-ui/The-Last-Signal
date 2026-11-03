/* v3.2: story chat, temporary image-generator hiding, art assignment safety */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const imageLabels=/\b(?:image studio|picture generator|picture studio|generate (?:a |new )?(?:picture|image)|create new picture|regenerate \/ compose scene picture|art studio)\b/i;
function hideGeneratorEntrances(root=document){
 root.querySelectorAll('button,a').forEach(b=>{
  if(b.id==='tlsV28OpenImageStudio'||imageLabels.test((b.textContent||'').trim())||/^(?:tls26.*(?:studio|image)|.*imageStudio.*)$/i.test(b.id||'')){
   b.hidden=true;b.style.setProperty('display','none','important');b.setAttribute('aria-hidden','true');b.tabIndex=-1;
  }
 });
}
function init(){
 const game=$('game');if(game){
  const btn=document.createElement('button');btn.id='tlsV32StoryChat';btn.type='button';btn.className='btn tls-v32-story-chat';btn.textContent='💬 Talk to this character';
  btn.addEventListener('click',()=>{if(window.TLSConversationGenerator?.open)window.TLSConversationGenerator.open(true);else alert('Conversation Generator is still loading.');});
  const bar=game.querySelector('.story-topbar')||game.querySelector('.tools');if(bar)bar.append(btn);
  const drawer=$('gameNav');if(drawer){const chat=document.createElement('button');chat.className='btn tls-v32-nav';chat.textContent='💬 Conversation Generator · Current story';chat.onclick=()=>{$('gameDrawer')?.classList.add('hide');window.TLSConversationGenerator?.open?.(true)};drawer.prepend(chat)}
 }
 hideGeneratorEntrances();
 const obs=new MutationObserver(()=>{hideGeneratorEntrances()});obs.observe(document.body,{childList:true,subtree:true});
 window.TLSV32={hideGeneratorEntrances};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
/* v3.2.1: automatic WEB updates, not silent APK installation.
   Only refresh while safely at home. Never interrupt story decisions or editing. */
(()=>{'use strict';
const manifest=()=>typeof tlsApiPath==='function'?tlsApiPath('/api/web-manifest'):'/api/web-manifest',LAST='tls_web_seen_version_v321';
let busy=false,waiting=false,lastCheck=0;
const gameActive=()=>document.body.classList.contains('playing')||
  (!!document.querySelector('#game:not(.hide)'));
const editorActive=()=>!!document.querySelector('#tlsUpdateCenter:not([hidden]),#gameDrawer:not(.hide),#adminModal:not(.hide)');
const safe=()=>!gameActive()&&!editorActive()&&!document.querySelector('input:focus,textarea:focus,[contenteditable="true"]:focus');
const native=()=>!!window.TLSWebUpdateNative?.refresh;
async function check(){
 if(busy||document.visibilityState==='hidden'||!navigator.onLine)return;
 busy=true;lastCheck=Date.now();
 try{
  const r=await fetch(manifest(),{cache:'no-store'});
  if(!r.ok)return;
  const m=await r.json();if(!/^[0-9a-f]{16}$/.test(m.version||''))return;
  if(native()){
   const current=String(window.TLSWebUpdateNative.version?.()||'');
   if(current===m.version){waiting=false;return;}
   if(safe()){
    // Prevent a reload loop when a previously installed APK has lower cache limits.
    const guard='tls_native_attempted_'+m.version;
    if(!sessionStorage.getItem(guard)){
     sessionStorage.setItem(guard,'1');
     // Native bridge checks file hashes and caches a complete release before reloading.
     window.TLSWebUpdateNative.refresh();
    }
    waiting=false;
   }else waiting=true;
  }else{
   const old=localStorage.getItem(LAST);
   if(!old){localStorage.setItem(LAST,m.version);return;}
   if(old!==m.version){
    if(safe()){
     // Avoid repeated refreshes if Render/Cloudflare cache has not settled.
     const guard='tls_web_reloaded_'+m.version;
     if(!sessionStorage.getItem(guard)){
      sessionStorage.setItem(guard,'1');localStorage.setItem(LAST,m.version);location.reload();
     }
    }else waiting=true;
   }else waiting=false;
  }
 }catch(_){/* Keep the working offline version and try later. */}
 finally{busy=false;}
}
function scheduleCheck(){if(Date.now()-lastCheck>60000)void check();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(check,2500),{once:true});
else setTimeout(check,2500);
window.addEventListener('focus',scheduleCheck);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleCheck();});
setInterval(()=>{if(waiting&&safe())void check();else if(Date.now()-lastCheck>600000)void check();},15000);
window.TLSWebAutoUpdate={check};
})();


/* v3.3 artwork installation and main-menu placement. No game-story logic replaced. */
(()=>{'use strict';
 if(window.TLSAnimePatchV33)return;
 const match={
  'moonlit-academy':'moonlit-academy',
  'spirit-train':'spirit-train',
  'tls-adult-017':'tls-adult-017',
  'bonus-world-12':'bonus-world-12',
  'bonus-world-32':'bonus-world-32',
  'bonus-world-52':'bonus-world-52',
  'bonus-world-72':'bonus-world-72',
 };
 const url=id=>match[id]?'/covers/live/'+match[id]+'.webp':null;
 const official=id=>match[id]?TLS_BACKEND+url(id):null;
 function paintCovers(){
  const cards=document.querySelectorAll('#storyGrid [data-story-id]');
  cards.forEach(card=>{
   const src=url(card.dataset.storyId);
   if(!src)return;
   const poster=card.querySelector('.poster');
   if(poster && !poster.dataset.tlsAnime33){
    poster.dataset.tlsAnime33='1';
    poster.style.backgroundImage='url("'+src+'")';
    poster.style.backgroundSize='cover';
    poster.style.backgroundPosition='center 34%';
   }
  });
 }
 function paintScene(){
  const art=document.querySelector('#stage .scene-art');
  if(!art||!document.body.classList.contains('playing'))return;
  try{
   const src=url(selected?.id);
   if(!src)return;
   // The scene engine still decides story order, text, and choices.
   art.style.backgroundImage='url("'+src+'")';
   art.style.backgroundPosition='center 28%';
   art.style.backgroundSize='cover';
  }catch(e){console.warn('Artwork fallback retained:',e.message)}
 }
 function boot(){
  const hero=document.querySelector('.tls-home-hero');
  const options=document.getElementById('entryOptions');
  const dash=document.getElementById('tlsV30Dash');
  if(hero&&options&&options.parentNode!==hero){
   hero.appendChild(options);
   if(dash)hero.after(dash);
   const eyebrow=hero.querySelector('.tls-eyebrow');
   if(eyebrow)eyebrow.textContent='✧ THE LAST SIGNAL · ANIME STORIES';
  }
  try{
   if(typeof worlds!=='undefined'&&Array.isArray(worlds)){
    worlds.forEach(w=>{if(official(w.id))w.liveCover=official(w.id)});
    if(typeof renderLibrary==='function')renderLibrary();
   }
  }catch(e){console.warn('Cover index fallback:',e.message)}
  paintCovers();paintScene();
  const storyGrid=document.getElementById('storyGrid');
  if(storyGrid)new MutationObserver(()=>paintCovers()).observe(storyGrid,{childList:true});
  const art=document.querySelector('#stage .scene-art');
  if(art)new MutationObserver(()=>paintScene()).observe(art,{attributes:true,attributeFilter:['data-scene-key']});
  window.TLSAnimePatchV33={paintCovers,paintScene};
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
/* v3.6 living-world loader: deliberately separate from the game's original home and artwork. */
(()=>{'use strict';
 if(window.__tls36Requested)return;window.__tls36Requested=true;
 const style=document.createElement('link');style.rel='stylesheet';style.href='/tls-v36-world.css?v=360';document.head.appendChild(style);
 const s=document.createElement('script');s.src='/tls-v36-world.js?v=360';s.async=true;s.onerror=()=>console.warn('Living World optional update unavailable; original gameplay remains usable.');document.head.appendChild(s);
})();
