/* The Last Signal v5.0 — Offline Android local-file updates, optional legacy cloud.
 * No APK download/reinstallation is triggered by this Update Center.
 * The v4.9 Android TLSWebUpdateNative bridge installs a complete checked content snapshot.
 */
(()=>{'use strict';if(window.TLSUpdateCenter)return;
const AUTO='tls_web_autocheck_v35',SAVED='tls_web_release_v35',AUTO_SESSION='tls_web_autocheck_session_v1',PENDING='tls_web_update_pending_v1';
const root=document.createElement('div');root.id='tlsUpdateCenter';root.hidden=true;
root.innerHTML=`<section class="tls-update-card" role="dialog" aria-modal="true" aria-labelledby="tlsUpdateTitle">
 <header class="tls-update-head"><h2 id="tlsUpdateTitle">📁 Game Update Center</h2><button type="button" id="tlsUpdateClose" aria-label="Close update center">✕</button></header>
 <p class="tls-update-copy">Update stories, artwork, and screens directly from files on your Android phone. No hosting, subscription, or cloud account required.</p>
 <p id="tlsUpdateVersion" aria-live="polite">Checking installed game content…</p>
 <label class="tls-update-checkbox"><input id="tlsUpdateAuto" type="checkbox"> Automatically check remote website updates (web builds only)</label>
 <div class="tls-update-actions"><button type="button" id="tlsUpdateCheck">📁 Import an offline ZIP update</button><button type="button" id="tlsUpdateWeb">🌐 Update from NightFall server</button></div>
 <p id="tlsUpdateStatus" role="status" aria-live="polite">Ready. Your saved stories and settings are preserved.</p>
 <div id="tlsUpdateAdminFields" hidden><h3>Publish a game update</h3><p>The Android Offline Studio imports ZIP patches from this phone. Server publishing is not needed.</p><p>Illustration groups are compressed and fetched when needed. Previously downloaded stories can reopen offline.</p></div>
 <p class="tls-update-tip">Native Android code and permissions still require a newly built and correctly signed APK. Local ZIP updates do not replace native code.</p>
 </section>`;
const style=document.createElement('style');style.textContent=`
#tlsUpdateCenter{position:fixed;inset:0;z-index:2147483500;background:#050918e9;backdrop-filter:blur(10px);padding:14px;display:flex;justify-content:center;align-items:center}
#tlsUpdateCenter[hidden],#tlsUpdateCenter [hidden]{display:none!important}
#tlsUpdateCenter .tls-update-card{width:min(100%,550px);max-height:90dvh;overflow:auto;box-sizing:border-box;color:#e8f0ff;background:linear-gradient(140deg,#141c38,#100f2a);border:1px solid #8776d8;border-radius:18px;padding:20px;box-shadow:0 25px 80px #000b;font:14px/1.5 system-ui,sans-serif}
#tlsUpdateCenter .tls-update-head{display:flex;justify-content:space-between;align-items:center;gap:10px}
#tlsUpdateCenter h2{font-size:20px;margin:0;color:#e2deff}#tlsUpdateCenter h3{font-size:15px;margin:0 0 6px}
#tlsUpdateCenter button{background:#283a71;border:1px solid #9cb4f9;color:white;padding:12px 14px;border-radius:10px;font:inherit;cursor:pointer}
#tlsUpdateCenter button:disabled{opacity:.55}
#tlsUpdateCenter .tls-update-copy,#tlsUpdateCenter .tls-update-tip{color:#bccdeb;font-size:12px}
#tlsUpdateCenter .tls-update-checkbox{display:flex;gap:8px;align-items:center;margin-top:14px;font-size:12px;color:#d6e2ff}
#tlsUpdateCenter .tls-update-checkbox input{width:20px;height:20px;flex:0 0 auto}
#tlsUpdateCenter .tls-update-actions{display:flex;gap:8px;margin:16px 0;flex-wrap:wrap}#tlsUpdateCenter .tls-update-actions button{flex:1}
#tlsUpdateCenter #tlsUpdateStatus{padding:12px;border:1px solid #4e67ab;background:#0b1730;border-radius:10px;color:#c7e1ff;overflow-wrap:anywhere}
#tlsUpdateCenter #tlsUpdateAdminFields{border:1px solid #61588b;border-radius:10px;padding:12px;background:#17152d;color:#cfdbf5;font-size:12px}`;
function boot(){document.head.append(style);document.body.append(root);
 const $=id=>document.getElementById(id),status=$('tlsUpdateStatus'),checkBtn=$('tlsUpdateCheck'),webBtn=$('tlsUpdateWeb'),auto=$('tlsUpdateAuto');
 try{const saved=localStorage.getItem(AUTO);auto.checked=saved===null||saved==='1'}catch(_){auto.checked=true}
 auto.onchange=()=>{try{localStorage.setItem(AUTO,auto.checked?'1':'0')}catch(_){}};
 $('tlsUpdateClose').onclick=()=>root.hidden=true;
 function isAndroid(){return location.hostname==='appassets.androidplatform.net'}
 function isLocal(){return isAndroid()&&!!window.TLSLocalUpdateNative}
 function version(){
  $('tlsUpdateVersion').textContent=isLocal()?('Offline workspace: '+String(window.TLSLocalUpdateNative?.status?.()||'not configured')):(isAndroid()?('Installed game content: '+String(window.TLSWebUpdateNative?.version?.()||'Bundled version')):'Website game content: latest loaded page');
 }
 function show(admin=false){root.hidden=false;$('tlsUpdateAdminFields').hidden=!admin;version()}
 function checkRemote(){
  if(!isAndroid()||!window.TLSWebUpdateNative?.refresh){
   status.textContent='Online content updates require the NightFall Android update bridge. ZIP imports remain available.';return;
  }
  webBtn.disabled=true;
  status.textContent='Checking the official NightFall server for a verified game-content update. Saves are preserved.';
  // The native update bridge reloads the WebView after installing files. Guard
  // the automatic path against a refresh-download-reload loop in one session.
  try{
   sessionStorage.setItem(AUTO_SESSION,'checked');
   sessionStorage.setItem(PENDING,JSON.stringify({before:String(window.TLSLocalUpdateNative?.status?.()||window.TLSWebUpdateNative?.version?.()||''),at:Date.now()}));
  }catch(_){}
  try{window.TLSWebUpdateNative.refresh();}
  catch(err){try{sessionStorage.removeItem(PENDING)}catch(_){}status.textContent='Online update could not start: '+String(err?.message||err);webBtn.disabled=false;}
 }
 async function check(){
  if(isLocal()){status.textContent='Select a game-update ZIP from Files. No internet required.';window.TLSLocalUpdateNative.importZip();return;}
  checkBtn.disabled=true;status.textContent='Checking the published game content…';
  try{
   if(isAndroid()){
    checkRemote();return;
   }
   const res=await fetch('/api/latest-content-manifest',{cache:'no-store'});
   if(!res.ok)throw Error('The website manifest is not available ('+res.status+').');
   const meta=await res.json();if(typeof meta.version!=='string')throw Error('Invalid update response.');
   let previous=null;try{previous=localStorage.getItem(SAVED)}catch(_){}
   try{localStorage.setItem(SAVED,meta.version)}catch(_){}
   if(previous&&previous!==meta.version){
    status.textContent='A newer game website version was published.';
    const inStory=document.body.classList.contains('playing');
    if(!inStory||confirm('New game content is ready. Refresh now? Your progress is saved.'))location.reload();
   }else{status.textContent='Website version '+meta.version+' is available. Your game content is ready.'}
  }catch(err){status.textContent='Update check failed: '+err.message+'. Your current game stays available.'}
  finally{checkBtn.disabled=false}
 }
 checkBtn.addEventListener('click',check);
 webBtn.addEventListener('click',checkRemote);
 $('tlsOpenUpdateSettings')?.addEventListener('click',()=>show());
 window.TLSLatestContent={receive(phase,message){status.textContent=message||phase;const busy=phase==='checking'||phase==='downloading';checkBtn.disabled=busy;webBtn.disabled=busy;}};
 window.TLSUpdateCenter={open:()=>show(false),openAdmin:()=>show(true),closeIfOpen(){if(root.hidden)return false;root.hidden=true;return true},receive(payload){
  // Compatibility with older host bridges; the web update path never invokes APK installs.
  try{const p=JSON.parse(payload);status.textContent=p.message||'Update status changed'}catch(_){}}
 };
 if(isLocal()){
  checkBtn.textContent='📁 Import ZIP update from phone';
  $('tlsUpdateAdminFields').hidden=true;
  status.textContent='Import a ZIP offline, or check the official NightFall server for a content update. Your saves remain on this phone.';
 }
 version();webBtn.hidden=!isAndroid();
 // The native bridge reloads even when a transfer fails. Report whether its
 // installed-version marker changed, without touching the user's saves.
 if(isAndroid())try{
  const pending=sessionStorage.getItem(PENDING);
  if(pending){
   sessionStorage.removeItem(PENDING);
   const attempt=JSON.parse(pending),after=String(window.TLSLocalUpdateNative?.status?.()||window.TLSWebUpdateNative?.version?.()||'');
   if(Date.now()-Number(attempt.at||0)<20*60_000){
    status.textContent=after&&after!==attempt.before
     ?'NightFall server update installed: '+after+'. Your saves are preserved.'
     :'The server update did not confirm a new version. You may already be current, or the download failed. Use the cumulative ZIP if artwork controls still look outdated.';
   }
  }
 }catch(_){}
 if(auto.checked)setTimeout(()=>{
  if(!isAndroid()){check();return;}
  try{if(sessionStorage.getItem(AUTO_SESSION)==='checked')return}catch(_){}
  checkRemote();
 },1300);
 }
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
