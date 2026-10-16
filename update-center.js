/* The Last Signal v3.2.3: foreground automatic web + APK update coordination.
 * Server manifest is checked without caching; no game-state data is transmitted.
 * Android installs always require the OS installer and a matching signing key.
 */
(()=>{
'use strict';
const HOST='https://the-last-signal-1.onrender.com';
const WEB_MANIFEST=HOST+'/api/web-manifest';
const APK_FEED=HOST+'/api/app-update';
const KEY='tls_update_feed_v1', AUTO='tls_update_autocheck_v1';
const DOWNLOAD='tls_update_autodownload_v1', WEB_AUTO='tls_web_auto_v323';
const INTERVAL_MS=10*60*1000, RETRY_MS=20*1000;
const android=typeof window.TLSUpdateNative?.check==='function';
const virtualAndroid=location.hostname==='appassets.androidplatform.net';
const webBridge=typeof window.TLSWebUpdateNative?.refresh==='function';
const root=document.createElement('div');
root.id='tlsUpdateCenter';root.hidden=true;
root.innerHTML=`
 <div class="tls-update-card" role="dialog" aria-modal="true" aria-labelledby="tlsUpdateTitle">
  <header class="tls-update-head"><h2 id="tlsUpdateTitle">⬆ Update Center</h2><button type="button" id="tlsUpdateClose">✕</button></header>
  <p class="tls-update-copy">Web content updates automatically when you are on a safe screen. Android app updates are checked automatically, but Android must approve installation of a signed APK.</p>
  <p id="tlsUpdateVersion">Checking installed version…</p>
  <p id="tlsUpdateWebStatus" role="status" aria-live="polite">Web updates: waiting for first check.</p>
  <label class="tls-update-checkbox"><input id="tlsWebAuto" type="checkbox"> Automatically apply web content updates when not playing</label>
  <label class="tls-update-checkbox"><input id="tlsUpdateAuto" type="checkbox"> Automatically check for Android APK updates</label>
  <label class="tls-update-checkbox"><input id="tlsUpdateAutoDownload" type="checkbox"> Automatically download available APKs (uses data; Android still asks to install)</label>
  <div id="tlsUpdateAdminFields" hidden><label for="tlsUpdateFeed">Trusted HTTPS APK update service</label>
  <input id="tlsUpdateFeed" type="url" autocapitalize="off" spellcheck="false" />
  <p class="tls-update-tip">Default: The Last Signal's Render /api/app-update feed. Publishing requires a signed release and SHA-256 manifest.</p></div>
  <div class="tls-update-actions"><button type="button" id="tlsUpdateCheck">Check now</button><button type="button" id="tlsUpdateDownload" hidden>Download APK</button><button type="button" id="tlsUpdateInstall" hidden>Install APK (Android approval)</button></div>
  <p id="tlsUpdateStatus" role="status" aria-live="polite">Android updates: not checked yet.</p>
  <div id="tlsUpdateNotes" hidden></div>
  <p class="tls-update-tip">APK updates require a newer version code, the same application ID and original signing certificate. No APK will be installed silently.</p>
 </div>`;
const style=document.createElement('style');style.textContent=`
#tlsUpdateCenter{position:fixed;inset:0;z-index:2147483500;background:#050918ed;backdrop-filter:blur(8px);padding:12px;display:flex;justify-content:center;align-items:center}
#tlsUpdateCenter[hidden]{display:none!important}
#tlsUpdateCenter .tls-update-card{box-sizing:border-box;width:min(100%,530px);max-height:92dvh;overflow-y:auto;color:#e8f0ff;background:linear-gradient(140deg,#151e3e,#101428);border:1px solid #8b83ca;border-radius:18px;padding:18px;box-shadow:0 25px 80px #000b;font:14px/1.55 system-ui,sans-serif}
#tlsUpdateCenter .tls-update-head{display:flex;justify-content:space-between;align-items:center;gap:10px}
#tlsUpdateCenter h2{font-size:20px;margin:0;color:#d9eaff}
#tlsUpdateCenter button{background:#293c70;border:1px solid #91b6ff;color:white;padding:11px 12px;border-radius:9px;font:inherit;cursor:pointer}
#tlsUpdateCenter button:disabled{opacity:.48}
#tlsUpdateCenter label{display:block;margin:12px 0 6px;color:#d4e0ff;font-weight:650}
#tlsUpdateCenter input[type=url]{display:block;width:100%;box-sizing:border-box;padding:12px;background:#060b1e;color:#eff7ff;border:1px solid #6d7bab;border-radius:10px;font:inherit}
#tlsUpdateCenter .tls-update-checkbox{display:flex;align-items:flex-start;gap:9px;font-size:13px;font-weight:450}
#tlsUpdateCenter .tls-update-checkbox input{width:18px;height:18px;flex-shrink:0;margin:3px 0 0;accent-color:#8e61f6}
#tlsUpdateCenter .tls-update-copy,#tlsUpdateCenter .tls-update-tip{color:#b7c9e3;font-size:12px;line-height:1.5}
#tlsUpdateCenter #tlsUpdateAdminFields[hidden]{display:none!important}
#tlsUpdateCenter .tls-update-actions{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}
#tlsUpdateCenter .tls-update-actions button{flex:1 1 135px}
#tlsUpdateCenter #tlsUpdateStatus,#tlsUpdateCenter #tlsUpdateWebStatus{padding:10px;border:1px solid #5473a6;background:#0c1931;border-radius:10px;color:#bfeaff;overflow-wrap:anywhere}
#tlsUpdateCenter #tlsUpdateNotes{white-space:pre-wrap;color:#daeaff}
`;
function boot(){
 document.head.appendChild(style);document.body.appendChild(root);
 const $=id=>document.getElementById(id);
 const feed=$('tlsUpdateFeed'), status=$('tlsUpdateStatus'), webStatus=$('tlsUpdateWebStatus');
 const download=$('tlsUpdateDownload'),install=$('tlsUpdateInstall'),notes=$('tlsUpdateNotes');
 const webAuto=$('tlsWebAuto'),auto=$('tlsUpdateAuto'),autoDownload=$('tlsUpdateAutoDownload');
 // Automatic checks are enabled by default, with explicit opt-out controls.
 // APK auto-download is opt-in to avoid unexpected metered data usage.
 webAuto.checked=localStorage.getItem(WEB_AUTO)!=='0';
 auto.checked=localStorage.getItem(AUTO)!=='0';
 autoDownload.checked=localStorage.getItem(DOWNLOAD)==='1';
 feed.value=localStorage.getItem(KEY)||APK_FEED;
 const save=()=>{
  localStorage.setItem(KEY,feed.value.trim());
  localStorage.setItem(AUTO,auto.checked?'1':'0');
  localStorage.setItem(WEB_AUTO,webAuto.checked?'1':'0');
  localStorage.setItem(DOWNLOAD,autoDownload.checked?'1':'0');
 };
 [feed,auto,webAuto,autoDownload].forEach(el=>el.addEventListener('change',save));
 const isPlaying=()=>document.body.classList.contains('playing') || (
  !!document.querySelector('#game') && !document.querySelector('#game').classList.contains('hide') &&
  window.getComputedStyle(document.querySelector('#game')).display!=='none');
 // Unsubmitted editing/admin forms must not be destroyed by background reloads.
 const safeToRefresh=()=>{
  if(document.visibilityState==='hidden'||isPlaying()||!root.hidden)return false;
  if(document.querySelector('#adminContentEditor:not([hidden]),#tlsAdminWorkspace:not([hidden])'))return false;
  const a=document.activeElement;
  if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return false;
  return true;
 };
 let webManifestAtOpen=null,pendingWebVersion=null,lastWebPoll=0,checkingWeb=false,refreshIssued=false;
 let lastApkPoll=0,checkingApk=false,apkDownloadStarted=false,apkReady=false,needsApkPrompt=false;
 const webStatusText=msg=>{webStatus.textContent='Web updates: '+msg;};
 const apkStatusText=msg=>{status.textContent='Android updates: '+msg;};
 const nativeWebVersion=()=>{try{return String(window.TLSWebUpdateNative.version()||'');}catch{return ''}};
 const checkWeb=async(force=false)=>{
  if(!webAuto.checked||checkingWeb||refreshIssued||document.visibilityState==='hidden')return;
  // v3.2.1 already runs a web updater on hosted pages; don't compete with it.
  if(!virtualAndroid && !webBridge && typeof window.TLSWebAutoUpdate?.check==='function'){
   webStatusText('automatic checking is active (site updater).');return;
  }
  if(virtualAndroid&&!webBridge){webStatusText('this APK needs a signed bridge upgrade for automatic web content updates.');return;}
  const now=Date.now();if(!force&&now-lastWebPoll<RETRY_MS)return;
  lastWebPoll=now;checkingWeb=true;
  try{
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),12000);
   let response;
   try{response=await fetch(WEB_MANIFEST+'?t='+now,{cache:'no-store',mode:'cors',credentials:'omit',signal:controller.signal});}
   finally{clearTimeout(timeout);}
   if(!response.ok)throw Error('HTTP '+response.status);
   const manifest=await response.json();
   if(!manifest||!(/^[0-9a-f]{16,64}$/i.test(manifest.version))||!manifest.assets||typeof manifest.assets!=='object'||!manifest.assets['index.html'])throw Error('Invalid release manifest');
   const current=manifest.version;
   if(webBridge){
    const installed=nativeWebVersion();
    if(installed!==current)pendingWebVersion=current;
    else{pendingWebVersion=null;webStatusText('up to date ('+current.slice(0,8)+').');}
   }else{
    if(webManifestAtOpen===null)webManifestAtOpen=current;
    if(current!==webManifestAtOpen)pendingWebVersion=current;
    else{pendingWebVersion=null;webStatusText('up to date ('+current.slice(0,8)+').');}
   }
   if(pendingWebVersion){webStatusText('new version available; waiting for a safe moment.');applyWebIfSafe();}
  }catch(e){webStatusText('offline or update server unavailable; keeping current files.');}
  finally{checkingWeb=false;}
 };
 function applyWebIfSafe(){
  if(!pendingWebVersion||!webAuto.checked||refreshIssued||!safeToRefresh())return;
  refreshIssued=true;webStatusText('applying verified update…');
  if(webBridge){
   // Existing v3.1 native bridge downloads allowlisted files, verifies SHA-256, then reloads.
   try{window.TLSWebUpdateNative.refresh();}
   catch(e){refreshIssued=false;webStatusText('could not start Android web update; retry later.');}
  }else{
   // Hosted/PWA UI already uses network-first service worker for the app shell.
   if(navigator.serviceWorker?.getRegistration)navigator.serviceWorker.getRegistration().then(r=>r?.update()).catch(()=>{});
   window.location.reload();
  }
 }
 const show=(adminView=false)=>{root.hidden=false;$('tlsUpdateAdminFields').hidden=!adminView;version();if(needsApkPrompt)needsApkPrompt=false;};
 function version(){
  if(!android){$('tlsUpdateVersion').textContent='Website: automatic web content updates enabled.';return;}
  try{const v=JSON.parse(window.TLSUpdateNative.version());$('tlsUpdateVersion').textContent='Android '+v.versionName+' (build '+v.versionCode+')';}
  catch{$('tlsUpdateVersion').textContent='Android version unavailable.';}
 }
 const checkApk=(force=false)=>{
  if(!android)return;
  if(!force&&!auto.checked)return;
  if(checkingApk)return;
  const now=Date.now();if(!force&&now-lastApkPoll<INTERVAL_MS)return;
  if(document.visibilityState==='hidden')return;
  if(!/^https:\/\/[^\s]+$/i.test(feed.value.trim())){apkStatusText('enter a trusted HTTPS update URL.');return;}
  lastApkPoll=now;checkingApk=true;
  // Native bridge serializes its own network checks and validates APK metadata/URL.
  download.hidden=true;install.hidden=true;notes.hidden=true;
  try{window.TLSUpdateNative.check(feed.value.trim());}
  catch(e){checkingApk=false;apkStatusText('could not start the update check.');}
 };
 $('tlsUpdateCheck').addEventListener('click',()=>{save();checkWeb(true);if(android)checkApk(true);else apkStatusText('APK installation is only available in the Android app.');});
 download.addEventListener('click',()=>{apkDownloadStarted=true;download.hidden=true;window.TLSUpdateNative?.download();});
 install.addEventListener('click',()=>window.TLSUpdateNative?.install());
 $('tlsUpdateClose').addEventListener('click',()=>{root.hidden=true;applyWebIfSafe();});
 document.getElementById('tlsOpenUpdateSettings')?.addEventListener('click',()=>show(false));
 window.TLSUpdateCenter={
  open(){show(false)},openAdmin(){show(true)},
  closeIfOpen(){if(root.hidden)return false;root.hidden=true;applyWebIfSafe();return true;},
  checkWebNow(){return checkWeb(true)},
  receive(payload){
   try{
    const data=JSON.parse(payload);
    apkStatusText(data.message||'Update status changed.');
    if(['current','available','error'].includes(data.state))checkingApk=false;
    if(data.state==='available'){
     notes.hidden=false;notes.textContent=data.update?.notes||'Signed Android update available.';
     install.hidden=true;download.hidden=false;apkReady=false;
     if(autoDownload.checked&&!apkDownloadStarted){
      apkDownloadStarted=true;download.hidden=true;window.TLSUpdateNative?.download();
     }else needsApkPrompt=true;
    }else if(data.state==='ready'){
     apkDownloadStarted=false;apkReady=true;install.hidden=false;download.hidden=true;
     notes.hidden=false;notes.textContent=data.update?.notes||'';
     needsApkPrompt=true;
     promptApkIfSafe();
    }else if(data.state==='current'){
     apkDownloadStarted=false;needsApkPrompt=false;download.hidden=true;install.hidden=true;
    }else if(data.state==='error'){
     apkDownloadStarted=false;download.hidden=true;
    }
   }catch(e){apkStatusText('Could not read native update status.');checkingApk=false;}
  }
 };
 function promptApkIfSafe(){
  if(!needsApkPrompt||!safeToRefresh())return;
  needsApkPrompt=false;show(false);
  if(apkReady)apkStatusText('Verified APK is ready. Tap Install; Android will ask for approval.');
 }
 const pulse=()=>{if(document.visibilityState==='hidden')return;applyWebIfSafe();promptApkIfSafe();checkWeb();checkApk();};
 version();
 if(android)apkStatusText('checking automatically when opened (when a release is published).');
 else apkStatusText('not applicable on a website; use the Android app for APK updates.');
 // Only check while the app/site is in the foreground. No background battery drain.
 setTimeout(pulse,2500);
 setInterval(pulse,INTERVAL_MS);
 setInterval(()=>{applyWebIfSafe();promptApkIfSafe();},12000);
 window.addEventListener('online',()=>setTimeout(()=>{checkWeb(true);checkApk(true);},1500));
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pulse();});
 window.addEventListener('focus',pulse);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
