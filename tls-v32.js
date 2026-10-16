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