/* The Last Signal 2.5 developer workspace. All edits are LOCAL to this browser/app. */
(function(){
'use strict';
const PROFILE='tls_player_profile_v1';
const STORE='tls_dev_workspace_v25';
const PIN_KEY='tls_dev_pin_v25';
const SAFE_BOOT='tls_dev_unsafe_boot_v25';
const data=()=>{try{return JSON.parse(localStorage.getItem(STORE)||'{}')||{}}catch{return {}}};
const save=d=>{try{localStorage.setItem(STORE,JSON.stringify(d));return true}catch(e){status('Storage unavailable: '+e.message);return false}};
let active='home',unlocked=false,currentTab='theme';
let root,card;
const el=(type,props={},text)=>{const node=document.createElement(type);for(const [key,val] of Object.entries(props))key==='class'?node.className=val:key==='type'?node.type=val:node.setAttribute(key,val);if(text!==undefined)node.textContent=text;return node};
const button=(label,click,style='')=>{const b=el('button',{type:'button',class:style},label);b.addEventListener('click',click);return b};
const field=(label,value,onChange,kind='text')=>{const wrap=el('label',{},label);const input=el('input',{type:kind});input.value=value??'';input.addEventListener('change',()=>onChange(input.value));wrap.append(input);return wrap};
const status=message=>{const n=document.getElementById('tlsDevStatus');if(n)n.textContent=message};
function clear(){card.replaceChildren();const head=el('div',{class:'tls-dev-head'});const title=el('div');title.append(el('h2',{},'✦ ADMIN / DEVELOPER'),el('p',{},'The Last Signal · local tools'));head.append(title,button('✕ Close',close));card.append(head)}
function notice(text){card.append(el('div',{class:'tls-dev-note'},text))}
function footer(){const s=el('p',{class:'tls-dev-status',id:'tlsDevStatus'},'');card.append(s)}
function close(){root.classList.add('tls-dev-hidden');active='';}
function open(){root.classList.remove('tls-dev-hidden');showHome()}
function showHome(){active='home';clear();card.append(el('h3',{},'What do you want to open?'));
 card.append(button('☷   Log screen',()=>{close();if(typeof window.TLSAdminOpenLogs==='function')window.TLSAdminOpenLogs();else status('Logs are not available.')},'tls-dev-choice'));
 card.append(button('⚙   Admin Controls   ·   developer workspace',()=>{if(unlocked)showControls();else showPin()},'tls-dev-choice'));
 notice('Logs capture errors and AI requests automatically. Admin Controls lets you preview initial setup, edit web styles, modify story data, and run locally supplied JavaScript. Native Android code still requires an APK rebuild.');footer()}
function fromLogs(){open()}
function fromSettings(){open()}
async function hash(pin,salt){
 if(!crypto?.subtle)throw new Error('This device cannot securely save a local admin PIN.');
 const bytes=new TextEncoder().encode(salt+':'+pin);
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
}
function showPin(){active='pin';clear();const existing=localStorage.getItem(PIN_KEY);card.append(el('h3',{},existing?'Unlock Admin Controls':'Create your local admin PIN'));notice('Enter a 6–12 digit PIN. This prevents accidental editing; it is not a secure replacement for Android user authentication.');const input=el('input',{type:'password',inputmode:'numeric',minlength:'6',maxlength:'12',placeholder:'6–12 digits'});card.append(input);
 card.append(button(existing?'Unlock Controls':'Create PIN & Open',async()=>{
 const pin=input.value.trim();if(!/^\d{6,12}$/.test(pin)){status('PIN must contain 6–12 digits.');return}
 try{
  const stored=existing?JSON.parse(existing):null;
  if(stored){if(await hash(pin,stored.salt)!==stored.hash){status('Wrong PIN.');return}}
  else{const salt=Array.from(crypto.getRandomValues(new Uint8Array(16))).map(x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem(PIN_KEY,JSON.stringify({salt,hash:await hash(pin,salt)}));}
  unlocked=true;showControls();
 }catch(e){status('Cannot unlock: '+e.message)}
 },'primary'));card.append(button('← Admin Hub',showHome));footer()}
function tabs(){const row=el('div',{class:'tls-dev-tabs'});for(const [key,name] of [['theme','Theme'],['css','CSS'],['javascript','JavaScript'],['stories','Story scenes'],['setup','One-time setup'],['updates','App updates'],['backups','Backup/restore']]){
 row.append(button(name,()=>{currentTab=key;showControls()},currentTab===key?'active':''));}
 card.append(row)}
function showControls(){active='controls';clear();card.append(el('h3',{},'Developer Workspace'));tabs();
 switch(currentTab){case'theme':theme();break;case'css':css();break;case'javascript':script();break;case'stories':stories();break;case'setup':setup();break;case'updates':updates();break;case'backups':backups();break;}
 card.append(button('← Admin Hub',showHome));footer()}
function updates(){
 notice('Configure APK updates here, behind your Admin PIN. Players see only Check for Updates on the home screen.');
 const url=field('HTTPS update feed (Render)',localStorage.getItem('tls_update_feed_v1')||'',v=>{
  if(v&&!/^https:\/\/[^\s]+$/.test(v)){status('Use a trusted HTTPS URL.');return}
  localStorage.setItem('tls_update_feed_v1',v.trim());status('Update endpoint saved.');
 });
 card.append(url);
 const label=el('label');const auto=el('input',{type:'checkbox'});auto.checked=localStorage.getItem('tls_update_autocheck_v1')==='1';
 auto.addEventListener('change',()=>{localStorage.setItem('tls_update_autocheck_v1',auto.checked?'1':'0');status('Automatic update checks '+(auto.checked?'enabled':'disabled')+'.')});
 label.append(auto,document.createTextNode(' Automatically check when game opens'));card.append(label);
 card.append(button('Open full update controls',()=>{close();window.TLSUpdateCenter?.openAdmin?.()},'primary'));
 card.append(button('Check for updates (player view)',()=>{close();window.TLSUpdateCenter?.open()},''));
 notice('Building a signed APK does not publish it. Publish the APK over HTTPS, configure the checksum and version on your update server, then use this URL.');
}
function makeCustomStyle(){let st=document.getElementById('tlsDevStyles');if(!st){st=document.createElement('style');st.id='tlsDevStyles';document.head.append(st)}return st}
function applyCss(){const d=data();const theme=d.theme||{};let c='';if(theme.cyan||theme.pink||theme.radius){c+=':root{';if(theme.cyan)c+='--cyan:'+theme.cyan+';';if(theme.pink)c+='--pink:'+theme.pink+';';c+='}';if(theme.radius)c+='.btn,.choice,.tls-menu-card{border-radius:'+theme.radius+'px!important}';}makeCustomStyle().textContent=c+'\n'+(d.css||'');}
function theme(){notice('Choose highlights and button corner style; changes apply immediately to menus and gameplay.');let d=data(),t=d.theme||{};
 card.append(field('Main accent (cyan)',t.cyan||'#67e8f9',v=>{t.cyan=v;d.theme=t;save(d);applyCss()},'color'));
 card.append(field('Secondary accent (pink)',t.pink||'#fb7185',v=>{t.pink=v;d.theme=t;save(d);applyCss()},'color'));
 card.append(field('Button corner radius (pixels)',String(t.radius??12),v=>{t.radius=Math.max(0,Math.min(40,Number(v)||0));d.theme=t;save(d);applyCss()},'number'));
 card.append(button('Restore default theme',()=>{delete d.theme;save(d);applyCss();showControls()}))}
function css(){const d=data();notice('Edit CSS selectors to change button positions, panel sizes, fonts and screen layouts. Revert if controls become hard to reach. This affects only this device.');
 const area=el('textarea',{spellcheck:'false',placeholder:'/* Example: larger story buttons */\nbody.playing .choice { min-height: 70px; }'});area.rows=12;area.value=d.css||'';card.append(area);
 const row=el('div',{class:'tls-dev-inline'});row.append(button('Preview CSS',()=>{makeCustomStyle().textContent=(d.theme?'': '')+'\n'+area.value;status('Preview applied for this session. Save to keep it.')},'primary'),button('Save & Apply',()=>{d.css=area.value.slice(0,60000);save(d);applyCss();status('Saved on this device.')},'primary'),button('Restore CSS',()=>{d.css='';area.value='';save(d);applyCss();status('Custom CSS cleared.')}));card.append(row)}
function runUserScript(source){if(!source.trim())throw new Error('Script is empty');if(source.length>60000)throw new Error('Script exceeds 60 KB');
 // Only runs after PIN unlock or an explicit startup opt-in. User-provided JS has full access to this app origin.
 new Function('"use strict";\n'+source)();}
function runAutoScript(){const d=data();if(!d.jsAuto||!d.js||localStorage.getItem(SAFE_BOOT)==='1'){
 if(d.jsAuto&&localStorage.getItem(SAFE_BOOT)==='1'){d.jsAuto=false;save(d);console.warn('Admin JS auto-run disabled after unsafe startup.');localStorage.removeItem(SAFE_BOOT)}return;}
 try{localStorage.setItem(SAFE_BOOT,'1');runUserScript(d.js);setTimeout(()=>localStorage.removeItem(SAFE_BOOT),1200)}catch(e){d.jsAuto=false;save(d);localStorage.removeItem(SAFE_BOOT);console.error('Admin script failed; auto-run disabled:',e);}}
function script(){let d=data();notice('Advanced mode: code runs in the same context as the game, with access to saves and native bridges. Only run your own trusted code. A mistake can break gameplay; keep auto-run OFF until tested. Native Java/C++ cannot be changed here.');
 const area=el('textarea',{spellcheck:'false',placeholder:'// Example\ndocument.body.style.fontSize = "16px";'});area.rows=12;area.value=d.js||'';card.append(area);
 const auto=el('label');const cb=el('input',{type:'checkbox'});cb.checked=!!d.jsAuto;auto.append(cb,document.createTextNode(' Run saved JavaScript when the app opens (advanced)'));card.append(auto);
 const row=el('div',{class:'tls-dev-inline'});row.append(button('Save script',()=>{d=data();d.js=area.value.slice(0,60000);d.jsAuto=cb.checked;save(d);status('Code saved. Startup execution '+(cb.checked?'ON':'OFF')+'.')},'primary'),button('Run once',()=>{try{runUserScript(area.value);status('JavaScript ran successfully.')}catch(e){status('Code error: '+e.message)}},'primary'),button('Disable & clear',()=>{d=data();d.js='';d.jsAuto=false;save(d);area.value='';cb.checked=false;localStorage.removeItem(SAFE_BOOT);status('Custom JavaScript cleared and startup execution disabled.')}));card.append(row)}
function getWorlds(){try{return typeof worlds!=='undefined'&&Array.isArray(worlds)?worlds:[]}catch{return []}}
function applySceneOverrides(){const d=data();const w=getWorlds();if(!w.length)return;for(const [key,scene] of Object.entries(d.sceneOverrides||{})){const sep=key.lastIndexOf('::');if(sep<0)continue;const world=w.find(x=>x.id===key.slice(0,sep)),sid=key.slice(sep+2);if(world&&world.scenes?.[sid])world.scenes[sid]=JSON.parse(JSON.stringify(scene));}}
function stories(){const w=getWorlds();if(!w.length){notice('Story library is not loaded yet.');return}notice('Edit one scene at a time as JSON. All choice destinations must exist in the same story. This modifies the story for this device only; your existing saved adventures are not automatically rewritten.');
 const world=el('select'),scene=el('select'),area=el('textarea',{spellcheck:'false'});
 for(const x of w)world.append(el('option',{value:x.id},x.title));
 const fillScenes=()=>{scene.replaceChildren();const chosen=w.find(x=>x.id===world.value);if(chosen)for(const id of Object.keys(chosen.scenes||{}))scene.append(el('option',{value:id},id));loadScene()};
 const loadScene=()=>{const chosen=w.find(x=>x.id===world.value);area.value=JSON.stringify(chosen?.scenes?.[scene.value]||{},null,2)};
 world.addEventListener('change',fillScenes);scene.addEventListener('change',loadScene);
 card.append(el('label',{},'Story'),world,el('label',{},'Scene'),scene,area);fillScenes();area.rows=13;
 card.append(button('Validate & Save Scene',()=>{try{
  const chosen=w.find(x=>x.id===world.value);if(!chosen||!chosen.scenes[scene.value])throw Error('Select a valid story scene');
  if(area.value.length>40000)throw Error('Scene is too large');
  const updated=JSON.parse(area.value);
  if(!updated||typeof updated!=='object'||Array.isArray(updated))throw Error('Scene must be a JSON object');
  if(typeof updated.title!=='string'||typeof updated.text!=='string'||typeof updated.line!=='string')throw Error('Scene must have title, text, and line strings');
  if(!Array.isArray(updated.choices)||updated.choices.some(c=>!Array.isArray(c)||typeof c[2]!=='string'||!chosen.scenes[c[2]]))throw Error('Every choice must point to an existing scene ID');
  const d=data();d.sceneOverrides ||= {};d.sceneOverrides[chosen.id+'::'+scene.value]=updated;save(d);chosen.scenes[scene.value]=updated;status('Scene validated, saved, and applied to this device.');
 }catch(e){status('Scene not saved: '+e.message)}},'primary'));
 card.append(button('Restore selected scene from APK',()=>{const d=data();const key=world.value+'::'+scene.value;if(d.sceneOverrides)delete d.sceneOverrides[key];save(d);status('Saved override removed. Restart the app to restore bundled scene.')}))}
function setup(){notice('Temporary admin-only preview of first-time questions. These values are NOT saved and the actual onboarding screen will stay hidden after first setup.');
 let p={};try{p=JSON.parse(localStorage.getItem(PROFILE)||'{}')}catch{}
 const age=field('Preview age (1–100)',String(p.age||18),()=>{},'number');age.querySelector('input').min='1';age.querySelector('input').max='100';
 const gender=el('select');for(const [value,label] of [['female','Female'],['male','Male']])gender.append(el('option',{value},label));gender.value=p.gender||'female';
 const label=el('label',{},'Preview gender');label.append(gender);
 const preview=el('div',{class:'tls-dev-note'},'');
 function update(){const a=Number(age.querySelector('input').value);preview.textContent=!Number.isInteger(a)||a<1||a>100?'Enter an age 1–100.':a<18?'Preview: Hero stories and shared stories; adult-only settings locked.':'Preview: Shared stories, and mature collection if adult preferences are enabled.';}
 age.querySelector('input').addEventListener('input',update);gender.addEventListener('change',update);
 card.append(age,label,preview);update();card.append(button('Close temporary preview',showControls,'primary'))}
function exportJson(obj,name){if(window.TLSNative?.exportBackup){window.TLSNative.exportBackup(name,JSON.stringify(obj,null,2));return;}const blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json'});const href=URL.createObjectURL(blob);const link=document.createElement('a');link.href=href;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(href),5000)}
function backups(){notice('Export your personal layout and code modifications before installing a new APK. Scripts are not included in ordinary My Stories backups. Imported changes are checked before they can run.');
 card.append(button('Export developer edits (JSON)',()=>exportJson({format:'tls-dev-v25',data:data()},'last-signal-developer-edits.json'),'primary'));
 const input=el('input',{type:'file',accept:'.json,application/json'});input.addEventListener('change',async()=>{try{const file=input.files?.[0];if(!file||file.size>250000)throw Error('Select a JSON file under 250 KB');const parsed=JSON.parse(await file.text());if(parsed.format!=='tls-dev-v25'||!parsed.data||typeof parsed.data!=='object')throw Error('Unrecognized developer backup');const imported=parsed.data;imported.jsAuto=false;save(imported);applyCss();applySceneOverrides();status('Edits imported. JavaScript auto-run stays OFF for safety.')}catch(e){status('Import failed: '+e.message)}});card.append(el('label',{},'Import developer backup'),input);
 card.append(button('RESET all developer changes',()=>{if(!window.confirm('Restore original game styles, script overrides and scene overrides? Saves remain intact.'))return;localStorage.removeItem(STORE);localStorage.removeItem(SAFE_BOOT);applyCss();status('Editor changes cleared. Restart to restore bundled story scenes.')},'danger'));
 notice('Your admin PIN is stored locally. Clearing Android app data also removes the PIN, edits, and local game saves; export backups first.')}
function init(){
 if(document.getElementById('tlsDevOverlay'))return;
 const launcher=button('⚙',open);launcher.id='tlsDevLauncher';launcher.title='Admin hub (available on every screen)';launcher.setAttribute('aria-label','Open admin hub');document.body.append(launcher);
 root=el('div',{id:'tlsDevOverlay',class:'tls-dev-hidden',role:'dialog','aria-modal':'true','aria-label':'Admin and developer tools'});
 card=el('div',{class:'tls-dev-card'});root.append(card);document.body.append(root);
 root.addEventListener('click',e=>{if(e.target===root)close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.classList.contains('tls-dev-hidden'))close()});
 applyCss();applySceneOverrides();setTimeout(runAutoScript,1500);
}
window.TLSAdminHub={open,backFromLogs:fromLogs,fromSettings};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
