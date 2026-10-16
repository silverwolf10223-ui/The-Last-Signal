/* Last Signal v3.1 — opt-in, character-initiated inbox and browser-based web patch controls. */
(()=>{'use strict';
const $=id=>document.getElementById(id),KEY='tls_v31_character_inbox';
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}};
let store={enabled:false,frequency:'daily',items:[],lastAt:0,...read()};
if(!Array.isArray(store.items))store.items=[];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(store))}catch(_){}};
const homeTemplates=[
 ['Luna','Hey, I came across something strange tonight. Can we talk when you have a moment?'],
 ['Mika','I was wondering how your day has been. There is something I wanted to tell you.'],
 ['Kael','An old passage has opened beyond the northern wall. I thought you should know.'],
 ['Rin','I think I found another clue. Tell me when you are ready to investigate.']
];
let overlay;
function node(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!=null)el.textContent=txt;return el}
function render(){if(!overlay)return;const list=$('tlsV31Messages');list.replaceChildren();
 for(const m of store.items.slice().reverse()){let row=node('div','tls-v31-message');row.append(node('strong','',m.character));row.append(node('small','',new Date(m.at).toLocaleString()));row.append(node('p','',m.text));const talk=node('button','',`Talk to ${m.character}`);talk.onclick=()=>{overlay.hidden=true;if(!m.synced){window.TLSConversationGenerator?.receiveInitiative?.(m.character,m.text);m.synced=true;save();}else{window.TLSConversationGenerator?.open?.();}};row.append(talk);list.append(row);}
 if(!store.items.length)list.append(node('p','','No messages yet. Characters can send an in-game message when you return after some time or reach a story moment.'));
 $('tlsV31Enabled').checked=store.enabled;$('tlsV31Frequency').value=store.frequency;const n=$('tlsV31InboxCount');if(n)n.textContent=String(store.items.filter(x=>!x.read).length);}
function open(){overlay.hidden=false;store.items.forEach(x=>x.read=true);save();render();$('tlsV31Close').focus()}
function close(){overlay.hidden=true;render()}
function promptMessage(){
 // Uses stable, authored messages if the online API is unavailable. No background
 // paid AI request or platform notification is made without player opt-in.
 const index=Math.floor(store.items.length/1)%homeTemplates.length;
 const [character,text]=homeTemplates[index];
 const id=Date.now();store.items.push({id,character,text,read:false,at:id});store.items=store.items.slice(-50);store.lastAt=id;save();render();
 const toast=$('tlsV31Toast');if(toast){toast.textContent=`✉ ${character} sent you a message`;toast.hidden=false;setTimeout(()=>toast.hidden=true,4200);}
}
function maybeDeliver(){if(!store.enabled)return;const step=store.frequency==='frequent'?6*3600000:store.frequency==='weekly'?7*86400000:86400000;
 if(Date.now()-(store.lastAt||0)>=step)promptMessage();}
function addSettings(){const panel=$('tlsV28ModelOnboard')||$('tlsV28AdminHub');if(!panel)return;const b=node('button','btn full','✉ Character Messages & Inbox');b.type='button';b.style.marginTop='10px';b.onclick=open;panel.insertAdjacentElement('afterend',b)}
function addToHome(){let target=$('entryOptions');if(!target)return;const b=node('button','btn tls-menu-card','✉ Character Inbox');b.type='button';b.onclick=open;target.append(b)}
function init(){
 overlay=node('div','tls-v31-overlay');overlay.id='tlsV31Overlay';overlay.hidden=true;
 overlay.innerHTML='<section class="tls-v31-dialog" role="dialog" aria-modal="true" aria-labelledby="tlsV31Title"><header><h2 id="tlsV31Title">✉ Character Inbox</h2><button id="tlsV31Close" type="button">✕ Close</button></header><p>Characters may start conversations while you are using the game. Messages are stored on your device. No messages are sent when the app is closed, and no system push notification is enabled in this version.</p><label class="tls-v31-switch"><input type="checkbox" id="tlsV31Enabled"> Allow characters to message me first</label><label>How often?<select id="tlsV31Frequency"><option value="daily">About once a day</option><option value="frequent">At most every six hours</option><option value="weekly">About once a week</option></select></label><p class="tls-v31-count">Unread messages: <span id="tlsV31InboxCount">0</span></p><div class="tls-v31-messages" id="tlsV31Messages"></div><button id="tlsV31Test" type="button">Preview a character message</button></section>';
 document.body.append(overlay);$('tlsV31Close').onclick=close;overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
 $('tlsV31Enabled').onchange=e=>{store.enabled=e.target.checked;save();maybeDeliver()};
 $('tlsV31Frequency').onchange=e=>{store.frequency=e.target.value;save()};
 $('tlsV31Test').onclick=promptMessage;document.addEventListener('visibilitychange',()=>{if(!document.hidden)maybeDeliver()});
 addToHome();addSettings();render();maybeDeliver();
 const bar=node('div','tls-v31-webbar');const status=node('span','', 'Web UI updates · online');bar.append(status);
 const btn=node('button','', 'Check & apply web update');btn.type='button';btn.onclick=()=>{
  if(window.TLSWebUpdateNative){status.textContent='Downloading verified website files…';window.TLSWebUpdateNative.refresh();}
  else{status.textContent='Web browser: reload to receive the latest published website.';location.reload();}
 };bar.append(btn);
 const admin=node('a','', 'Upload panel ↗');admin.href='https://the-last-signal-1.onrender.com/admin-content.html';bar.append(admin);
 const settings=$('tlsV28PublishStatus')?.parentElement||$('tlsV28AdminHub')?.parentElement;
 if(settings)settings.append(bar);
 window.TLSCharacterInbox={open,maybeDeliver};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
