/* TLS v3.4: catalog-matched artwork, per-story color themes, safe startup, no story logic replacement. */
(()=>{'use strict';if(window.TLSV34)return;
const index=window.TLSV34ArtIndex||{};
const themes={romance:['#ff8ac6','#ac52ed','#36203b'],cyber:['#55daff','#a24cff','#0b294a'],detective:['#ecba85','#9c6bf3','#1b2239'],space:['#a2baff','#ac63fb','#151e48'],fantasy:['#caaaff','#62c9e8','#25224d'],survival:['#f3ac8b','#9e76c5','#202837']};
let lastStory='';let lastScene='';let changed=0;
const activeWorld=()=>{try{return typeof selected!=='undefined'?selected:null}catch(_){return null}};
function cover(w){return w&&index[w.id]?.path||null}
function theme(w){if(!w)return;
 const data=index[w.id];const tone=data?.tone||w.tone||'fantasy';const c=themes[tone]||themes.fantasy;
 const b=document.body;b.dataset.tlsStory=w.id;b.dataset.tlsStoryTone=tone;
 b.style.setProperty('--tls34-accent',c[0]);b.style.setProperty('--tls34-accent2',c[1]);b.style.setProperty('--tls34-dark',c[2]);
 const stage=document.getElementById('stage');if(stage){stage.dataset.tlsStoryTone=tone;stage.style.backgroundColor=c[2];}
}
function paintScene(){if(!document.body.classList.contains('playing'))return;
 const w=activeWorld();if(!w)return;theme(w);const image=cover(w);if(!image)return;
 const art=document.querySelector('#stage .scene-art');if(!art)return;
 const scene=art.dataset.sceneKey||'';const key=w.id+'|'+scene;
 if(key===lastScene)return;lastScene=key;
 art.style.backgroundImage='linear-gradient(180deg,#08132922,#0b112242 48%,#0a0a1b66 95%),url("'+image+'")';
 art.style.backgroundSize='cover';art.style.backgroundPosition='center 30%';
}
function paintCards(){for(const wrap of document.querySelectorAll('#storyGrid [data-story-id]')){
 const data=index[wrap.dataset.storyId];if(!data)continue;
 const poster=wrap.querySelector('.poster');if(poster){const bg='url("'+data.path+'")';if(poster.dataset.v34!==bg){poster.style.setProperty('background-image',bg,'important');poster.dataset.v34=bg;poster.style.backgroundPosition='center 30%';}}
 const card=wrap.querySelector('.story-card');if(card)card.dataset.bypass='1';
 }}
function cleanHome(){const hero=document.querySelector('.tls-home-hero');const entry=document.getElementById('entryOptions');
 if(hero&&entry&&entry.parentNode!==hero)hero.appendChild(entry);
 const dashboard=document.getElementById('tlsV30Dash'),continueBtn=document.getElementById('tlsV30Continue');
 if(continueBtn && entry && !entry.querySelector('.tls34-continue')){
  continueBtn.classList.add('tls34-continue');continueBtn.removeAttribute('id');
  // Preserve existing installed resume handler (bound by TLSV30) when moving the node.
  entry.prepend(continueBtn);
 }
 if(dashboard){dashboard.hidden=true;dashboard.style.display='none'}
 const misc=entry?.querySelector('.tls-menu-utility');if(misc&&!document.getElementById('tls34UpdateButton')){
  const btn=document.createElement('button');btn.id='tls34UpdateButton';btn.className='btn';btn.textContent='☁ Update Center';btn.type='button';btn.addEventListener('click',()=>window.TLSUpdateCenter?.open?.());misc.appendChild(btn);
 }
 const eyebrow=hero?.querySelector('.tls-eyebrow');if(eyebrow)eyebrow.textContent='THE LAST SIGNAL · ANIME STORIES';
}
function installAIStatus(){const settings=document.querySelector('.tls-v28-model-settings,.tls-ai-settings');if(!settings||document.getElementById('tls34AIStatus'))return;
 const status=document.createElement('div');status.id='tls34AIStatus';status.setAttribute('role','status');
 const msg=document.createElement('p');msg.id='tls34AIMessage';
 const retry=document.createElement('button');retry.type='button';retry.textContent='Retry AI setup';retry.addEventListener('click',()=>window.TLSOfflineAI?.download?.());
 const cellular=document.createElement('button');cellular.type='button';cellular.textContent='Allow mobile-data download';cellular.addEventListener('click',()=>{try{localStorage.setItem('tls_v28_offline_ai_install_choice','allow')}catch(_){}window.TLSOfflineAI?.download?.()});
 status.append(msg,retry,cellular);settings.appendChild(status);
 function refresh(){const st=window.TLSOfflineAI?.modelStatus?.();const android=!!window.TLSOfflineNative;
  msg.textContent=!android?'Browser: conversations use the hosted AI.':st?.ready?'Offline conversation AI is installed and ready.':st?.downloading?(st.message||'Offline AI is downloading automatically…'):(st?.supported===false?'This app build does not support offline AI.':st?.message||'Waiting for an unmetered connection to download the offline AI (about 400 MB).');
  retry.hidden=!android||!!st?.ready||!!st?.downloading;
  let meter=true;try{meter=JSON.parse(window.TLSOfflineNative?.connectionInfo?.()||'{}').metered!==false}catch(_){}
  cellular.hidden=!android||!!st?.ready||!!st?.downloading||!meter;
  if(android&&st?.supported&&!st.ready&&!st.downloading){try{const net=JSON.parse(window.TLSOfflineNative.connectionInfo());if(net.connected&&!net.metered){window.TLSOfflineAI?.download?.()}}catch(_){}}
 }
 refresh();const timer=setInterval(refresh,4000);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
}
function recoverHome(){
 const b=document.body, profile=document.getElementById('playerProfile'), entry=document.getElementById('entryOptions');
 if(!profile||!entry||b.classList.contains('playing')||b.classList.contains('tls-setup-open')||!profile.classList.contains('hide'))return;
 const otherPanels=['storySelection','customStoryPanel','myStoriesPanel'];
 if(otherPanels.some(id=>document.getElementById(id)&&!document.getElementById(id).classList.contains('hide')))return;
 entry.classList.remove('hide');b.classList.add('tls-home-screen');
}
function boot(){cleanHome();recoverHome();paintCards();paintScene();installAIStatus();
 const grid=document.getElementById('storyGrid');if(grid){new MutationObserver(paintCards).observe(grid,{childList:true});}
 const bodyObs=new MutationObserver(()=>{const w=activeWorld();if(document.body.classList.contains('playing')&&w){if(lastStory!==w.id){lastStory=w.id;theme(w);lastScene='';}paintScene();}});
 bodyObs.observe(document.body,{attributes:true,attributeFilter:['class']});
 const art=document.querySelector('#stage .scene-art');if(art)new MutationObserver(()=>{lastScene='';paintScene()}).observe(art,{attributes:true,attributeFilter:['data-scene-key']});
 // Close the splash only after DOM and render are viable. A built-in fallback also prevents permanent blocking.
 requestAnimationFrame(()=>setTimeout(()=>window.TLSV34HideSplash?.(),500));
 document.getElementById('saveProfileBtn')?.addEventListener('click',()=>queueMicrotask(recoverHome));
 window.TLSV34={paintCards,paintScene,theme,recoverHome,hideSplash:()=>window.TLSV34HideSplash?.()};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
