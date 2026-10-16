/* The Last Signal Update Center. APK downloads happen through the native Android bridge. */
(()=>{
'use strict';
const KEY='tls_update_feed_v1';
const AUTO='tls_update_autocheck_v1';
const isAndroid=!!window.TLSUpdateNative;
const root=document.createElement('div');
root.id='tlsUpdateCenter';root.hidden=true;
root.innerHTML=`
 <div class="tls-update-card" role="dialog" aria-modal="true" aria-labelledby="tlsUpdateTitle">
  <header class="tls-update-head"><h2 id="tlsUpdateTitle">⬆ Update Center</h2><button type="button" id="tlsUpdateClose">✕</button></header>
  <p class="tls-update-copy">Check for a newer version of The Last Signal. APKs download inside the app; Android will ask you to approve installation.</p>
  <p id="tlsUpdateVersion">Installed version: checking…</p>
  <div id="tlsUpdateAdminFields" hidden><label for="tlsUpdateFeed">Update service URL (your Render website)</label>
  <input id="tlsUpdateFeed" type="url" autocapitalize="off" spellcheck="false" placeholder="https://your-site.onrender.com/api/app-update" />
  <p class="tls-update-tip">Use your own trusted HTTPS update service. Configure the release details on Render before updates can be found.</p>
  <label class="tls-update-checkbox"><input id="tlsUpdateAuto" type="checkbox"> Check for updates automatically when the app opens</label></div>
  <div class="tls-update-actions"><button type="button" id="tlsUpdateCheck">Check for updates</button><button type="button" id="tlsUpdateDownload" hidden>Download update</button><button type="button" id="tlsUpdateInstall" hidden>Install update</button></div>
  <p id="tlsUpdateStatus" role="status" aria-live="polite">Ready to check for updates.</p>
  <div id="tlsUpdateNotes" hidden></div>
  <p class="tls-update-tip">Android will confirm installation. Updating without uninstalling requires the same application ID and signing certificate.</p>
 </div>`;
const style=document.createElement('style');
style.textContent=`
#tlsUpdateCenter{position:fixed;inset:0;z-index:2147483500;background:#050918e8;backdrop-filter:blur(10px);padding:16px;display:flex;justify-content:center;align-items:center}
#tlsUpdateCenter[hidden]{display:none!important}
#tlsUpdateCenter .tls-update-card{width:min(100%,540px);max-height:94dvh;overflow-y:auto;color:#e8f0ff;background:linear-gradient(140deg,#151e3e,#101428);border:1px solid #8b83ca;border-radius:20px;padding:20px;box-shadow:0 25px 80px #000c;font:14px/1.55 system-ui,sans-serif}
#tlsUpdateCenter .tls-update-head{display:flex;justify-content:space-between;align-items:center;gap:10px}
#tlsUpdateCenter h2{font-size:20px;margin:0;color:#d9eaff}
#tlsUpdateCenter button{background:#293c70;border:1px solid #91b6ff;color:#fff;padding:12px 14px;border-radius:10px;font:inherit;cursor:pointer}
#tlsUpdateCenter button:disabled{opacity:.48}
#tlsUpdateCenter label{display:block;margin:12px 0 6px;color:#d4e0ff;font-weight:650}
#tlsUpdateCenter input[type=url]{display:block;width:100%;box-sizing:border-box;padding:12px;background:#060b1e;color:#eff7ff;border:1px solid #6d7bab;border-radius:10px;font:inherit}
#tlsUpdateCenter .tls-update-checkbox{font-size:13px;font-weight:400}
#tlsUpdateCenter .tls-update-checkbox input{width:18px;height:18px;vertical-align:middle}
#tlsUpdateCenter .tls-update-copy,#tlsUpdateCenter .tls-update-tip{color:#b7c9e3;font-size:12px;line-height:1.5}
#tlsUpdateCenter #tlsUpdateAdminFields[hidden]{display:none!important}
#tlsUpdateCenter .tls-update-actions{display:flex;gap:9px;flex-wrap:wrap;margin:16px 0}
#tlsUpdateCenter .tls-update-actions button{flex:1 1 138px}
#tlsUpdateCenter #tlsUpdateStatus{padding:12px;border:1px solid #5473a6;background:#0c1931;border-radius:11px;color:#bfeaff;overflow-wrap:anywhere}
#tlsUpdateCenter #tlsUpdateNotes{white-space:pre-wrap;color:#daeaff}
`;
function boot(){
 document.head.append(style);document.body.append(root);
 const $=id=>document.getElementById(id);
 const feed=$('tlsUpdateFeed'),status=$('tlsUpdateStatus'),download=$('tlsUpdateDownload'),install=$('tlsUpdateInstall'),notes=$('tlsUpdateNotes');
 feed.value=localStorage.getItem(KEY)||'https://the-last-signal-1.onrender.com/api/app-update';
 $('tlsUpdateAuto').checked=localStorage.getItem(AUTO)==='1';
 const save=()=>{
  localStorage.setItem(KEY,feed.value.trim());
  localStorage.setItem(AUTO,$('tlsUpdateAuto').checked?'1':'0');
 };
 feed.addEventListener('change',save);
 $('tlsUpdateAuto').addEventListener('change',save);
 const version=()=>{
  if(!isAndroid)return $('tlsUpdateVersion').textContent='Web version: Android APK updates require the installed app.';
  try{const data=JSON.parse(window.TLSUpdateNative.version());$('tlsUpdateVersion').textContent='Installed Android version: '+data.versionName+' (build '+data.versionCode+')';}
  catch(e){$('tlsUpdateVersion').textContent='Could not read installed Android version.';}
 };
 const show=(admin=false)=>{root.hidden=false;$('tlsUpdateAdminFields').hidden=!admin;version();};
 const check=()=>{
  save();download.hidden=true;install.hidden=true;notes.hidden=true;
  if(!isAndroid){status.textContent='APK update installation is only available inside the Android app.';return;}
  if(!/^https:\/\/[^\s]+$/i.test(feed.value.trim())){status.textContent='Enter your HTTPS Render update URL first.';return;}
  window.TLSUpdateNative.check(feed.value.trim());
 };
 $('tlsUpdateCheck').addEventListener('click',check);
 download.addEventListener('click',()=>{download.hidden=true;window.TLSUpdateNative?.download();});
 install.addEventListener('click',()=>window.TLSUpdateNative?.install());
 $('tlsUpdateClose').addEventListener('click',()=>root.hidden=true);
 document.getElementById('tlsOpenUpdateSettings')?.addEventListener('click',()=>show(false));
 window.TLSUpdateCenter={
  open(){show(false)},
  openAdmin(){show(true)},
  closeIfOpen(){if(root.hidden)return false;root.hidden=true;return true;},
  receive(payload){
   try{
    const data=JSON.parse(payload);
    status.textContent=data.message||'Update status changed.';
    if(data.state==='available'){
     download.hidden=false;
     notes.hidden=false;
     notes.textContent=data.update?.notes||'New version available.';
    }else if(data.state==='ready'){
     install.hidden=false;notes.hidden=false;
     notes.textContent=data.update?.notes||'';
    }else if(data.state==='current'||data.state==='error'){
     download.hidden=true;
    }
   }catch(e){status.textContent='Could not read update status: '+e.message;}
  }
 };
 version();
 if(isAndroid&&$('tlsUpdateAuto').checked&&feed.value.startsWith('https://'))setTimeout(check,2000);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
