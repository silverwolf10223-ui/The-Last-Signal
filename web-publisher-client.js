/* Browser upload dashboard; passwords are used only for the request, never persisted. */
(()=>{'use strict';const $=id=>document.getElementById(id),status=t=>{$('webUpdateFeedback').textContent=t};
async function live(){try{const url=typeof tlsApiPath==='function'?tlsApiPath('/api/web-manifest'):'/api/web-manifest';const r=await fetch(url,{cache:'no-store'}),m=await r.json();if(!r.ok)throw Error(m.error||r.status);status('Live UI release: '+(m.versionName||m.version)+' · '+Object.keys(m.assets).length+' web files. Native-only code is excluded.');}catch(e){status('Could not check web release: '+e.message)}}
async function publish(){let btn=$('webUpdatePublish');btn.disabled=true;try{
 const f=$('webUpdateZip').files?.[0];if(!f||!f.name.toLowerCase().endsWith('.zip')||f.size>12000000)throw Error('Choose a ZIP under 12 MB.');
 const password=$('password').value;if(password.length<12)throw Error('Enter your Render admin publishing password above.');
 status('Reading and validating ZIP…');const bytes=new Uint8Array(await f.arrayBuffer());
 let str='';for(let i=0;i<bytes.length;i+=32768)str+=String.fromCharCode(...bytes.subarray(i,i+32768));
 status('Publishing to GitHub using the secured Render server…');
 const url=typeof tlsApiPath==='function'?tlsApiPath('/api/admin/web-upload'):'/api/admin/web-upload';const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','x-tls-admin-password':password},body:JSON.stringify({zipBase64:btoa(str),notes:$('webReleaseNotes').value.trim()})});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Server HTTP '+r.status);
 status('Published '+j.files.length+' files. GitHub commit: '+j.commit.slice(0,12)+'. After Render finishes deployment, reopen the Android app and reload its web UI. No new APK for these web assets.');
 }catch(e){status('Upload failed: '+e.message)}finally{btn.disabled=false}}
function boot(){$('webUpdatePublish')?.addEventListener('click',publish);$('webUpdateVerify')?.addEventListener('click',live)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
