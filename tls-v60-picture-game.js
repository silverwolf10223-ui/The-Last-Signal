/* The Last Signal v6.0 — Picture-led story renderer.
   No rectangle-built scenes. Displays an actual picture for every story screen;
   branch-specific pictures are generated and cached when online art is enabled.
   Includes a user-approved batch builder to complete one story's entire art coverage.
*/
(()=>{'use strict';
if(window.TLS60PictureGame)return;
const $=s=>document.querySelector(s);
const PREF='tls60_image_generation_opt_in';
const DBNAME='tls60_story_art_v1', STORE='pictures';
const PACKAGED=new Set('abyssal-echo bonus-world-0 bonus-world-1 bonus-world-2 bonus-world-3 bonus-world-4 ember grave-choir heart idol-exe midnight-orchard moonlit-academy neon noir orbit redwater-lab signal spirit-train tls-adult-001 tls-adult-002 tls-adult-003 tls-hero-001 violet-harbor wildwood-pact'.split(' '));
const VERSION='6.0';
let activeKey='',token=0,actualUrl='',visualObserver=null,bodyObserver=null,narrativeObserver=null;
let actionBtn,buildBtn,artStatus,coverage=null,packing=null,packId='',batchAbort=false,batchActive=false;
const processing=new Map(),artKeys=new Map();
const safe=s=>/^[A-Za-z0-9_-]{1,90}$/.test(String(s||''));
const world=()=>{try{return typeof selected==='undefined'?null:selected}catch(_){return null}};
const save=()=>{try{return typeof state==='undefined'?null:state}catch(_){return null}};
const sceneFor=(w,s,id)=>s?.aiScenes?.[id]||w?.scenes?.[id]||(id==='start'?w?.scenes?.start:null);
const art=()=>$('#stage .scene-art');
const hash=text=>{let v=2166136261;for(let i=0;i<String(text).length;i++)v=Math.imul(v^text.charCodeAt(i),16777619);return (v>>>0).toString(36)};
const idFor=(w,id,s,choice='')=>`${w.id}|${id}|${hash([s.title,s.label,s.speaker,s.line,s.text,choice].join('|'))}`;
const imageEndpoint=()=>typeof tlsApiPath==='function'?tlsApiPath('/api/scene-image'):'/api/scene-image';
const statusEndpoint=()=>typeof tlsApiPath==='function'?tlsApiPath('/api/image-status'):'/api/image-status';
const optIn=()=>localStorage.getItem(PREF)==='true';
const deleteUrl=()=>{if(actualUrl){URL.revokeObjectURL(actualUrl);actualUrl=''}};
const updateButtons=()=>{if(actionBtn){actionBtn.textContent=optIn()?'🖼 Pictures: ON':'🖼 Pictures: OFF';actionBtn.setAttribute('aria-pressed',String(optIn()));}if(buildBtn&&!batchActive)buildBtn.textContent='🎨 Illustrate This Story';};
function note(message,details=''){
 const stage=$('#stage');if(!stage)return;
 if(!artStatus){artStatus=document.createElement('div');artStatus.id='tls60ArtStatus';artStatus.setAttribute('role','status');artStatus.style.cssText='position:absolute;top:calc(env(safe-area-inset-top) + 206px);left:14px;right:14px;z-index:11;pointer-events:none;display:none;border:1px solid #93c5fd65;background:#090d20de;color:#eef1ff;border-radius:12px;padding:7px 10px;font:11px/1.4 system-ui;max-height:90px;overflow:hidden';stage.appendChild(artStatus)}
 artStatus.textContent=message+(details?' — '+details:'');artStatus.style.display=message?'block':'none';
}
function show(src,isBlob=false){const a=art();if(!a||!src)return;deleteUrl();if(isBlob)actualUrl=src;
 a.style.backgroundImage=`linear-gradient(180deg,#090b1836,#070b1a15 45%,#070a1ab3 100%),url("${src}")`;
 a.style.backgroundSize='cover';a.style.backgroundPosition='center 38%';a.style.filter='none';
 a.dataset.tls60Picture='1';}
function hideLegacyCanvas(){
 // v5.6–5.8 painted/live scenes used a canvas that covered actual pictures.
 $('#tls56SceneCanvas')?.remove();$('#tls56SceneHUD')?.remove();
 // no new canvas renderer is loaded in v6.0
}
function db(){return new Promise(resolve=>{if(!window.indexedDB)return resolve(null);let q;try{q=indexedDB.open(DBNAME,1)}catch(_){return resolve(null)}q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(STORE))q.result.createObjectStore(STORE,{keyPath:'key'})};q.onsuccess=()=>resolve(q.result);q.onerror=()=>resolve(null)})}
async function read(key){if(artKeys.has(key))return artKeys.get(key);const database=await db();if(!database)return null;return new Promise(resolve=>{try{const tx=database.transaction(STORE,'readonly'),q=tx.objectStore(STORE).get(key);q.onsuccess=()=>resolve(q.result?.blob||null);q.onerror=()=>resolve(null);tx.oncomplete=()=>database.close()}catch(_){database.close();resolve(null)}})}
async function store(key,w,blob){if(!blob||blob.size>5_000_000)throw Error('Image is too large');artKeys.set(key,blob);if(artKeys.size>8)artKeys.delete(artKeys.keys().next().value);
 const database=await db();if(!database)return;await new Promise(resolve=>{try{const tx=database.transaction(STORE,'readwrite');tx.objectStore(STORE).put({key,story:w,blob,at:Date.now()});tx.oncomplete=()=>resolve();tx.onerror=()=>resolve()}catch(_){resolve()}});database.close();schedulePrune()}
let pruneTimer=null;
function schedulePrune(){if(pruneTimer)return;pruneTimer=setTimeout(async()=>{pruneTimer=null;const database=await db();if(!database)return;try{const tx=database.transaction(STORE,'readwrite'),q=tx.objectStore(STORE).getAll();q.onsuccess=()=>{let rows=q.result||[];rows.sort((a,b)=>(b.at||0)-(a.at||0));let total=0;for(let i=0;i<rows.length;i++){total+=rows[i].blob?.size||0;if(i>=300||total>210_000_000)tx.objectStore(STORE).delete(rows[i].key)}};tx.oncomplete=()=>database.close();tx.onerror=()=>database.close()}catch(_){database.close()}},15000)}
async function ready(){
 if(navigator.onLine===false)throw Error('Your phone is offline. Connect to the internet to generate new pictures.');
 let r;try{r=await fetch(statusEndpoint(),{cache:'no-store'})}catch(_){throw Error('Cannot reach the image server. Check the internet or Render service.');}
 if(!r.ok)throw Error('Image service unavailable (HTTP '+r.status+')');
 const data=await r.json();if(!data.imageApiConfigured)throw Error('Image generation is not configured on the server (OPENAI_API_KEY missing).');
 return true;
}
async function compressed(data){const response=await fetch(data);if(!response.ok)throw Error('Image could not be downloaded');const blob=await response.blob();if(!('createImageBitmap'in window))return blob;
 let bitmap;try{bitmap=await createImageBitmap(blob);let c=document.createElement('canvas');const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);return await new Promise(resolve=>c.toBlob(b=>resolve(b||blob),'image/webp',0.86))}catch(_){return blob}finally{bitmap?.close?.()}}
async function generate(w,id,s,choice='',transition=''){
 const key=idFor(w,id,s,choice),existing=await read(key);if(existing)return existing;
 if(processing.has(key))return processing.get(key);
 const promise=(async()=>{
  const req={key,story:String(w.title||''),genre:String(w.genre||''),hero:String(w.hero||''),mood:String(w.tone||''),scene:id,
   label:String(s.label||''),title:String(s.title||''),speaker:String(s.speaker||''),line:String(s.line||''),
   narrative:[choice?`The player has JUST chosen: ${choice}. Illustrate the immediate visible consequences of this choice.`:'',transition, s.text||''].filter(Boolean).join('\n\n').slice(0,3100),
   beat:choice||id,
   visualDirection:`A SINGLE complete cinematic anime illustration without UI, lettering or captions. Show only this story's current moment, not a collage or generic poster. Exact physical environment, action, objects and named people must match the narration. IMPORTANT: ${choice?`Show the outcome of the player decision "${choice}"; this must look different from other choices that lead to the same chapter.`:"Show the scene itself."} Story premise: ${String(w.desc||'').slice(0,450)}. Maintain consistent main character appearance throughout this particular story. Portrait phone composition.`};
  const res=await fetch(imageEndpoint(),{method:'POST',headers:typeof tlsImageHeaders==='function'?tlsImageHeaders():{'Content-Type':'application/json'},body:JSON.stringify(req)});
  let data;try{data=await res.json()}catch(_){throw Error('Image server returned an invalid response (HTTP '+res.status+').')}
  if(!res.ok||!data.image)throw Error(data.error||`Scene image failed (HTTP ${res.status})`);
  const blob=await compressed(data.image);await store(key,w.id,blob);return blob;
 })();processing.set(key,promise);try{return await promise}finally{processing.delete(key)}
}
function packagedPath(w,id,scene){
 const storyId=String(w.id||'');
 if(storyId==='signal'){
   const txt=[id,scene.label,scene.title,scene.text].join(' ').toLowerCase();
   let name='signal-maya';
   if(/basement|cellar|downstairs|stairwell|underground/.test(txt))name='signal-outpost';
   else if(/camera|security|monitor|terminal|control/.test(txt))name='signal-security';
   else if(/outside|exterior|gate|whiteout|snowfield/.test(txt))name='signal-exterior';
   return `/art/anime-scenes/${name}.webp`;
 }
 if(PACKAGED.has(storyId))return `/art/anime-scenes/${storyId}.webp`;
 // Keep an actual pre-existing cover picture, NEVER revert to rectangle-generated canvas.
 if(typeof tlsFixedCover==='function')return tlsFixedCover(w);
 return `/covers/${storyId}.svg`;
}
let packPromise=null,packStoryId='',packFiles=null;
async function exactPackImage(w,id){
 if(!safe(w.id)||!safe(id))return null;
 if(packStoryId!==w.id){packStoryId=w.id;packFiles=null;packPromise=null}
 if(!packPromise){packPromise=(async()=>{
 try{
  let bytes=await window.TLS35PackStore?.getZip?.(w.id);
  if(!bytes){let r=await fetch('/story-packs/'+encodeURIComponent(w.id)+'.zip');if(!r.ok)return null;bytes=new Uint8Array(await r.arrayBuffer())}
  const zip=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const u16=i=>zip.getUint16(i,true),u32=i=>zip.getUint32(i,true);
  let loc=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(u32(i)===0x06054b50){loc=i;break}}
  if(loc<0)return null;
  const n=u16(loc+10);let pos=u32(loc+16);const files=new Map();
  for(let i=0;i<n;i++){
   if(pos+46>bytes.length||u32(pos)!==0x02014b50)break;
   const method=u16(pos+10),size=u32(pos+20),nlen=u16(pos+28),extra=u16(pos+30),comment=u16(pos+32),offset=u32(pos+42);
   const filename=new TextDecoder().decode(bytes.subarray(pos+46,pos+46+nlen));pos+=46+nlen+extra+comment;
   if(!/^scenes\/[A-Za-z0-9_-]{1,90}\.(webp|png|jpe?g)$/.test(filename)||method!==0||offset+30>bytes.length)continue;
   const start=offset+30+u16(offset+26)+u16(offset+28);if(start+size>bytes.length)continue;
   files.set(filename,bytes.slice(start,start+size));
  }
  return files;
 }catch(_){return null}
 })();}
 packFiles=await packPromise;
 if(!packFiles)return null;
 for(const ext of ['webp','png','jpg','jpeg']){
  const name=`scenes/${id}.${ext}`;if(packFiles.has(name))return new Blob([packFiles.get(name)],{type:ext==='webp'?'image/webp':ext==='png'?'image/png':'image/jpeg'});
 }
 return null;
}
function choiceOptions(s){const raw=Array.isArray(s?.choices)?s.choices:[];return raw.map(item=>Array.isArray(item)?{name:String(item[1]||''),to:String(item[2]||''),consequence:String(item[3]||'')}:item&&typeof item==='object'?{name:String(item.label||''),to:String(item.next||''),consequence:''}:null).filter(x=>x&&safe(x.to)&&x.name)}
function choiceContext(w,s){const d=s?.lastDecision;return d&&d.to===s.scene?{choice:String(d.label||''),transition:String(s.lastTransition||'')}:{choice:'',transition:''}}
async function render(){
 const w=world(),st=save(),a=art();if(!w||!st||!a||!document.body.classList.contains('playing'))return;
 const id=String(st.scene||w.start||'start'),scene=sceneFor(w,st,id);if(!scene||!safe(w.id)||!safe(id))return;
 hideLegacyCanvas();
 const info=choiceContext(w,st),key=idFor(w,id,scene,info.choice);if(key===activeKey)return;activeKey=key;const my=++token;
 const fallback=packagedPath(w,id,scene);show(fallback);
 let exact=null;try{exact=await exactPackImage(w,id)}catch(_){}if(my!==token)return;
 if(exact && !info.choice){show(URL.createObjectURL(exact),true)}
 let blob=await read(key);if(my!==token)return;
 if(blob){show(URL.createObjectURL(blob),true);note('');renderChoicePreviews(w,st,scene);return}
 if(!optIn()){
  note('Story-specific art not yet installed','Tap Pictures: OFF to enable generation.');renderChoicePreviews(w,st,scene);return;
 }
 try{await ready();if(my!==token)return;note('Creating anime picture for this choice…');blob=await generate(w,id,scene,info.choice,info.transition);if(my!==token)return;show(URL.createObjectURL(blob),true);note('');}
 catch(e){if(my===token)note('Cannot create scene picture',String(e.message).slice(0,155))}
 if(my===token)renderChoicePreviews(w,st,scene);
}
function renderChoicePreviews(w,st,scene){
 const buttons=[...document.querySelectorAll('#choices .choice')],options=choiceOptions(scene);
 buttons.forEach((button,i)=>{
  button.querySelector('.tls60-thumb')?.remove();const opt=options[i];if(!opt)return;
  const next=sceneFor(w,st,opt.to);if(!next)return;
  const key=idFor(w,opt.to,next,opt.name);
  read(key).then(blob=>{if(!blob||!button.isConnected)return;
   const src=URL.createObjectURL(blob),img=document.createElement('img');img.className='tls60-thumb';img.src=src;img.alt='Preview of '+opt.name;img.loading='lazy';img.onload=()=>URL.revokeObjectURL(src);img.onerror=()=>URL.revokeObjectURL(src);
   button.prepend(img);
  }).catch(()=>{});
 });
}
async function enable(){
 if(optIn()){localStorage.setItem(PREF,'false');updateButtons();activeKey='';render();return}
 if(!confirm('Create a different anime picture for each scene and choice? This uses the ONLINE image provider and can charge API credits each time a new picture is made. Generated images are saved locally.'))return;
 try{await ready();localStorage.setItem(PREF,'true');updateButtons();note('Picture generation enabled');activeKey='';render()}
 catch(e){note('Picture generation unavailable',String(e.message).slice(0,160));alert(String(e.message))}
}
function jobsFor(w){const list=[];for(const [id,scene] of Object.entries(w.scenes||{})){
 if(!safe(id)||!scene)continue;
 list.push({id,scene,choice:'',transition:''});
 for(const [src,other] of Object.entries(w.scenes||{})){
  if(!other||!safe(src))continue;
  for(const opt of choiceOptions(other)) if(opt.to===id) list.push({id,scene,choice:opt.name,transition:opt.consequence});
 }
 }
 const unique=new Map();for(const job of list)unique.set(idFor(w,job.id,job.scene,job.choice),job);return [...unique.values()];
}
async function buildStory(){
 if(batchActive){batchAbort=true;note('Stopping after current picture…');return}
 const w=world();if(!w||!w.scenes){note('Choose a built-in story first');return}
 let jobs=jobsFor(w);if(!jobs.length){note('No authored scenes found for this story');return}
 if(!confirm(`Illustrate ${w.title}? This can create up to ${jobs.length} separate pictures (one per chapter and option outcome). Each missing picture may use PAID image API credits. The game must remain open. Continue?`))return;
 try{await ready()}catch(e){alert(String(e.message));note('Picture server unavailable',String(e.message));return}
 batchActive=true;batchAbort=false;if(buildBtn)buildBtn.textContent='⏹ Stop Illustrating';
 let made=0,skipped=0,errors=0;
 for(let i=0;i<jobs.length&&!batchAbort;i++){
  const job=jobs[i],key=idFor(w,job.id,job.scene,job.choice);
  note(`Illustrating ${i+1}/${jobs.length}`,`${made} new · ${skipped} already saved · ${errors} errors`);
  try{if(await read(key)){skipped++;continue}
   if(!job.choice&&await exactPackImage(w,job.id)){skipped++;continue}
   await generate(w,job.id,job.scene,job.choice,job.transition);made++;
  }catch(e){errors++;note('Image error',String(e.message).slice(0,145));if(/not configured|quota|billing|429|401|403|503/i.test(String(e.message))){batchAbort=true;break}}
 }
 batchActive=false;if(buildBtn)buildBtn.textContent='🎨 Illustrate This Story';
 note(batchAbort?'Illustration stopped': 'Story art generation finished',`${made} new · ${skipped} already available · ${errors} errors`);
 activeKey='';render();
}
function mount(){
 const tb=$('#stage .story-topbar')||$('#game .tools');if(!tb)return;
 if(!$('#tls60ImageToggle')){actionBtn=document.createElement('button');actionBtn.id='tls60ImageToggle';actionBtn.className='btn';actionBtn.type='button';actionBtn.addEventListener('click',enable);tb.appendChild(actionBtn)}else actionBtn=$('#tls60ImageToggle');
 if(!$('#tls60BuildStory')){buildBtn=document.createElement('button');buildBtn.id='tls60BuildStory';buildBtn.className='btn';buildBtn.type='button';buildBtn.addEventListener('click',buildStory);tb.appendChild(buildBtn)}else buildBtn=$('#tls60BuildStory');
 updateButtons();
}
function boot(){mount();const a=art();if(!a)return;
 visualObserver=new MutationObserver(()=>{activeKey='';mount();render()});visualObserver.observe(a,{attributes:true,attributeFilter:['data-scene-key']});
 bodyObserver=new MutationObserver(()=>{mount();if(!document.body.classList.contains('playing')){activeKey='';note('');return}render()});bodyObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
 const narrative=$('#narrative');if(narrative){narrativeObserver=new MutationObserver(()=>{activeKey='';render()});narrativeObserver.observe(narrative,{childList:true,subtree:true,characterData:true});}
 document.addEventListener('click',e=>{if(e.target.closest('#choices .choice'))setTimeout(()=>{activeKey='';render()},0)},true);
 render();console.info('TLS v6.0 story picture renderer loaded');
}
window.TLS60PictureGame={version:VERSION,refresh:()=>{activeKey='';render()},illustrateStory:buildStory,status:()=>({artGeneration:optIn(),world:world()?.id||null,scene:save()?.scene||null,batchActive})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
