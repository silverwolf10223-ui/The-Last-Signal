/* Secure browser-based chunk uploader for The Last Signal. No base64/300MB RAM spike. */
(()=>{'use strict';
 const el=id=>document.getElementById(id);
 const status=t=>{const x=el('webUpdateFeedback');if(x)x.textContent=t;};
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 async function request(url,init={},password){
  const r=await fetch(url,{cache:'no-store',...init,headers:{...(init.headers||{}),'x-tls-admin-password':password}});
  const j=await r.json().catch(()=>({error:'Invalid server response'}));if(!r.ok)throw Error(j.error||'HTTP '+r.status);return j;
 }
 async function live(){try{const r=await fetch('/api/web-manifest',{cache:'no-store'});const m=await r.json();if(!r.ok)throw Error(m.error||r.status);status('Live game version: '+m.version+' · '+Object.keys(m.assets).length+' manifest assets.');}catch(e){status('Could not check release: '+e.message)}}
 const fmt=n=>(n/1e6).toFixed(1)+' MB';
 async function publish(){
  const btn=el('webUpdatePublish');btn.disabled=true;let session=null,password='';
  try{
   const file=el('webUpdateZip')?.files?.[0];if(!file||!file.name.toLowerCase().endsWith('.zip'))throw Error('Choose a .zip update file.');
   password=el('password')?.value||'';if(password.length<12)throw Error('Enter your publishing password.');
   const probe=await fetch('/api/web-large-upload-capabilities',{cache:'no-store'});
   if(!probe.ok)throw Error('The 300 MB server upgrade is not installed yet. Install the GitHub/Render bootstrap first.');
   const limits=await probe.json();if(!limits.serverReady||limits.maxZipBytes<300_000_000)throw Error('Large upload server is not active.');
   if(file.size>limits.maxZipBytes||file.size<22)throw Error('ZIP must be at most 300 MB. Selected: '+fmt(file.size));
   status('Creating secure upload session for '+fmt(file.size)+'…');
   session=await request('/api/admin/large-upload/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({size:file.size,notes:el('webReleaseNotes')?.value?.trim()||'Web and artwork update'})},password);
   let offset=session.offset||0;const bytes=Math.min(2_000_000,limits.chunkBytes||2_000_000);let fails=0;
   while(offset<file.size){
    const chunk=file.slice(offset,Math.min(file.size,offset+bytes));
    try{const r=await request('/api/admin/large-upload/chunk/'+session.id,{method:'POST',headers:{'Content-Type':'application/octet-stream','x-tls-offset':String(offset)},body:chunk},password);offset=r.offset;fails=0;}
    catch(e){if(++fails>5)throw Error('Upload paused after retries: '+e.message);
     await sleep(1000*fails);
     const state=await request('/api/admin/large-upload/status/'+session.id,{},password);
     if(state.state!=='uploading')throw Error(state.error||'Upload stopped');offset=state.received;
    }
    status('Uploading '+fmt(offset)+' / '+fmt(file.size)+' · '+Math.floor(100*offset/file.size)+'%. Keep this tab open.');
   }
   status('ZIP uploaded. Checking 1,000-file limit and publishing…');
   await request('/api/admin/large-upload/finish/'+session.id,{method:'POST'},password);
   let completed=false;
   for(let i=0;i<450;i++){
    await sleep(3000);
    let state;try{state=await request('/api/admin/large-upload/status/'+session.id,{},password)}catch(e){
      status('Upload was sent; reconnecting to the publishing status…');if(i<449)continue;throw e;
    }
    if(state.state==='failed')throw Error(state.error||'Server validation or GitHub publishing failed');
    if(state.state==='complete'){
      status('Published '+state.result.files+' files in '+state.result.parts+' compressed package parts. Commit: '+state.result.sha.slice(0,12)+'. Wait for Render to finish deploying; reload the game. No APK needed.');completed=true;break;
    }
    status((state.status||'Publishing to GitHub')+' · Please keep the browser tab open if possible.');
   }
   if(!completed)status('The upload was received but publishing is taking longer. Reopen the Update Center after Render deploys.');
  }catch(e){status('Upload failed: '+e.message);}
  finally{btn.disabled=false;}
 }
 function boot(){el('webUpdatePublish')?.addEventListener('click',publish);el('webUpdateVerify')?.addEventListener('click',live)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
