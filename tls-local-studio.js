/* The Last Signal — Offline Local Studio (Android only).
 * No network, subscriptions, keys, source host or build service required.
 * Native file work is gated by Android's own document picker or explicit user actions.
 */
(()=>{'use strict';
 const native=window.TLSLocalUpdateNative;
 if(!native||window.TLSLocalStudio)return;
 let mount=null,output=null,editor=null,path=null,loadedName='';
 const safePath=name => /^(?:index\.html|[A-Za-z0-9_-]+\.(?:js|css|webmanifest)|(?:artwork|covers|scene-art|art|icons|content|story-packs)\/(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.(?:js|css|json|html|webmanifest))$/.test(name) && !name.includes('..');
 const parse=raw=>{try{return JSON.parse(raw)}catch(err){return {ok:false,message:'Invalid native response: '+err.message}}};
 const status=()=>{try{const data=parse(native.status());return `Local revision ${data.revision ?? '?'} · ${data.files ?? '?'} changed files`;}catch(err){return 'Local workspace: '+err.message}};
 const say=(message,bad=false)=>{if(output){output.textContent=message;output.style.color=bad?'#ffc0c0':'#b5e2ff';}const legacy=document.getElementById('tlsUpdateStatus');if(legacy)legacy.textContent=message;};
 function boot(){
  const center=document.getElementById('tlsUpdateCenter');
  if(!center){document.addEventListener('DOMContentLoaded',boot,{once:true});return;}
  const card=center.querySelector('.tls-update-card');
  if(!card)return;
  const section=document.createElement('section');
  section.id='tlsLocalStudio';
  section.innerHTML=`
   <h3>🛠 Offline Developer Studio</h3>
   <p class="tlsLocalMuted">Make and test changes right on this phone. No server, account, API or monthly quota is used.</p>
   <p id="tlsLocalState"></p>
   <div class="tlsLocalActions">
    <button type="button" id="tlsLocalImport">📁 Import update ZIP</button>
    <button type="button" id="tlsLocalRollback">↶ Restore previous version</button><button type="button" id="tlsLocalApk">Install an APK with Android</button>
   </div>
   <details id="tlsLocalEditorBlock"><summary>Edit a game file</summary>
    <label for="tlsLocalPath">File path inside the game</label>
    <input id="tlsLocalPath" type="text" list="tlsLocalKnown" autocapitalize="none" spellcheck="false" value="tls-v32.css"/>
    <datalist id="tlsLocalKnown">
     <option value="index.html"><option value="tls-v32.css"><option value="tls-v32.js">
     <option value="tls-v34.css"><option value="tls-v30.css"><option value="tls-v35-visuals.js">
     <option value="tls35-art-loader.js"><option value="tls-local-studio.js"><option value="update-center.js">
     <option value="tls41-stories.js"><option value="content/story-catalog.json">
    </datalist>
    <div class="tlsLocalActions"><button id="tlsLocalLoad" type="button">Load file</button><button id="tlsLocalSave" type="button">Save & test</button><button id="tlsLocalClear" type="button">Remove this override</button></div>
    <textarea id="tlsLocalText" rows="10" spellcheck="false" placeholder="Tap Load file to view/edit the installed game source"></textarea>
    <p class="tlsLocalMuted">Edits override the existing file but never modify the installed APK. For images and large files, import a ZIP instead.</p>
   </details>
   <p id="tlsLocalMessage" role="status" aria-live="polite">Your original game and saves stay available.</p>
  `;
  card.append(section); mount=section;
  const style=document.createElement('style');style.textContent=`
#tlsLocalStudio{border-top:1px solid #5b64a6;margin-top:14px;padding-top:14px;color:#eaf1ff}
#tlsLocalStudio h3{color:#dbdaff;font-size:16px;margin:0 0 6px}
#tlsLocalStudio p{margin:7px 0 12px}#tlsLocalStudio #tlsLocalState{font-size:12px;color:#b9dcff}
#tlsLocalStudio .tlsLocalMuted{color:#a6b6d6;font-size:12px}
#tlsLocalStudio .tlsLocalActions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#tlsLocalStudio .tlsLocalActions button{flex:1 1 42%;font-size:12px;padding:10px}
#tlsLocalStudio details{border:1px solid #3c4779;border-radius:9px;padding:10px;background:#121a32}
#tlsLocalStudio summary{cursor:pointer;font-weight:600}#tlsLocalStudio label{display:block;font-size:12px;margin:12px 0 5px}
#tlsLocalStudio input,#tlsLocalStudio textarea{width:100%;box-sizing:border-box;border:1px solid #6275b5;border-radius:8px;background:#090f22;color:#f4f5ff;padding:9px;font:12px/1.6 ui-monospace,monospace}
#tlsLocalStudio textarea{resize:vertical;min-height:170px;white-space:pre;tab-size:2}
#tlsLocalStudio #tlsLocalMessage{font-size:12px;color:#b5e2ff;white-space:pre-wrap}`;
  document.head.append(style);
  output=section.querySelector('#tlsLocalMessage');editor=section.querySelector('#tlsLocalText');path=section.querySelector('#tlsLocalPath');
  const refresh=()=>section.querySelector('#tlsLocalState').textContent=status();
  section.querySelector('#tlsLocalImport').onclick=()=>{say('Choose a ZIP containing the changed game files.');native.importZip();};
  section.querySelector('#tlsLocalRollback').onclick=()=>native.rollback();
  section.querySelector('#tlsLocalApk').onclick=()=>native.installApk();
  section.querySelector('#tlsLocalLoad').onclick=async()=>{
   const name=path.value.trim();if(!safePath(name)){say('Use a safe editable path such as tls-v32.css or content/filename.json.',true);return;}
   try{
    const res=await fetch('/'+name,{cache:'no-store'});
    if(!res.ok)throw Error('File not found: '+name+' (HTTP '+res.status+')');
    const txt=await res.text();
    if(txt.length>2_000_000)throw Error('File is too large for the inline editor; use ZIP import.');
    editor.value=txt;loadedName=name;say('Loaded '+name+'. Edits remain on this phone until you save.');
   }catch(err){say('Load failed: '+err.message,true)}
  };
  section.querySelector('#tlsLocalSave').onclick=()=>{
   const name=path.value.trim();
   if(!safePath(name)||!editor.value){say('Enter a safe filename and nonempty content.',true);return;}
   if(loadedName!==name&&!confirm('You have not loaded this file yet. Save an override at '+name+'?'))return;
   if(!confirm('Save '+name+' to this phone and reload the game to test it?'))return;
   const result=parse(native.saveText(name,editor.value));
   say(result.message||'Local save failed',!result.ok);refresh();
   if(result.ok)native.reload();
  };
  section.querySelector('#tlsLocalClear').onclick=()=>{
   const name=path.value.trim();if(!safePath(name)){say('Invalid editable path.',true);return;}
   if(!confirm('Remove only the local override for '+name+'?'))return;
   const result=parse(native.clearOverride(name));say(result.message||'Cannot restore file',!result.ok);refresh();
   if(result.ok)native.reload();
  };
  window.TLSLocalUpdateEvents={receive(phase,message){say(message,phase==='error');refresh();}};
  window.TLSLocalStudio={open(){window.TLSUpdateCenter?.open?.();section.querySelector('#tlsLocalEditorBlock').open=true;refresh();},refresh};
  refresh();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
