/* Browser-only v2.8 content manager. Publishing credentials are never saved. */
(()=>{'use strict';
 const by=id=>document.getElementById(id);let catalog=[],selected=null,source=null,live={version:1,stories:{}},pending={};let generated=null;let activeScene=null;
 const text=(id,t)=>by(id).textContent=t;
 const say=t=>text('status',String(t));
 const json=async(url,init)=>{const r=await fetch(url,{cache:'no-store',...init});const data=await r.json().catch(()=>({error:'Invalid JSON response'}));if(!r.ok)throw Error(data.error||'HTTP '+r.status);return data};
 const auth=()=>{'use strict';const v=by('password').value;if(!v||v.length<12)throw Error('Enter your publishing password (at least 12 characters).');return {'x-tls-admin-password':v,'Content-Type':'application/json'}};
 const allowedId=id=>/^[a-zA-Z0-9_-]+$/.test(id);
 function getEdit(){if(!selected)return {};return pending[selected.id]||(pending[selected.id]=JSON.parse(JSON.stringify(live.stories?.[selected.id]||{})))}
 function paintList(){const q=by('search').value.toLowerCase().trim();const matches=catalog.filter(r=>(r.title+' '+r.desc+' '+r.genre).toLowerCase().includes(q));const old=by('stories').value;by('stories').replaceChildren();for(const r of matches){const o=document.createElement('option');o.value=r.id;o.textContent=r.title+' · '+r.audience;by('stories').append(o)}if(matches.some(r=>r.id===old))by('stories').value=old;else if(selected&&matches.some(r=>r.id===selected.id))by('stories').value=selected.id;}
 function draftDetail(){if(!selected)return;const patch=getEdit();patch.title=by('title').value.trim();patch.desc=by('desc').value.trim();patch.coverPrompt=by('coverPrompt').value.trim();if(!patch.title||!patch.desc)throw Error('Story title and description cannot be blank.');}
 function scenePatch(targetId){if(!source)return;const sid=targetId||activeScene||by('scene').value;if(!source.scenes?.[sid])return;
  const record=getEdit();record.scenes ||= {};const detail=record.scenes[sid] ||= {};
  detail.title=by('sceneTitle').value.trim();detail.line=by('sceneLine').value.trim();detail.text=by('sceneText').value.trim();
  if(!detail.title||!detail.line||!detail.text)throw Error('Chapter title, dialogue and narrative are required.');
  const fields=[...document.querySelectorAll('.choice-row')];const choices=fields.map(row=>[row.querySelector('.tag').value.trim().slice(0,30),row.querySelector('.label').value.trim().slice(0,300),row.querySelector('.target').value,row.querySelector('.consequence').value.trim().slice(0,320)]);
  if(choices.length<2||choices.some(c=>!c[0]||!c[1]||!source.scenes[c[2]]))throw Error('Fix missing choice labels or destinations');
  detail.choices=choices;
 }
 function storyCopy(){if(!selected)return;const r=getEdit();by('title').value=r.title??selected.title;by('genre').value=selected.genre;by('desc').value=r.desc??selected.desc;by('coverPrompt').value=r.coverPrompt??selected.coverPrompt;by('storyNote').textContent=selected.audience+' · '+selected.id+' · '+selected.sceneIds.length+' linked scenes';by('coverPreview').src=r.coverSrc||'/covers/'+selected.id+'.svg';by('scene').replaceChildren();for(const id of selected.sceneIds){const o=document.createElement('option');o.value=id;o.textContent=(source?.scenes?.[id]?.title||id)+' — '+id;by('scene').append(o)}activeScene=by('scene').value;drawScene()}
 function drawScene(){if(!source)return;const sid=by('scene').value;const s=source.scenes[sid];if(!s)return;const edit=getEdit().scenes?.[sid]||{};
  by('sceneTitle').value=edit.title??s.title;by('sceneLine').value=edit.line??s.line;by('sceneText').value=edit.text??s.text;
  const root=by('choiceEditor');root.replaceChildren();const choices=edit.choices??s.choices;
  for(const choice of choices.slice(0,6)){
   const row=document.createElement('div');row.className='choice-row';for(const [cls,v] of [['tag',choice[0]],['label',choice[1]]]){const input=document.createElement('input');input.className=cls;input.value=v;input.maxLength=cls==='tag'?30:300;input.setAttribute('aria-label',cls==='tag'?'Choice label':'Choice action');row.append(input)}
   const sel=document.createElement('select');sel.className='target';sel.setAttribute('aria-label','Next chapter');for(const sid2 of selected.sceneIds){const option=document.createElement('option');option.value=sid2;option.textContent=sid2;sel.append(option)}sel.value=choice[2];row.append(sel);const consequence=document.createElement('input');consequence.className='consequence';consequence.placeholder='What changes after this choice?';consequence.value=choice[3]||'';consequence.maxLength=320;consequence.setAttribute('aria-label','Choice consequence');row.append(consequence);root.append(row);
  }
 }
 async function choose(id){try{const w=catalog.find(row=>row.id===id);if(!w)return;selected=w;source=await json('/api/editor-story?id='+encodeURIComponent(w.id));generated=null;storyCopy();say('Editing '+w.title+'. Draft edits do not affect players until published.');}catch(e){say('Could not load story: '+e.message)}}
 function recordChanges(){draftDetail();scenePatch();say('Draft saved locally for '+selected.title+'. Publish when ready.');}
 async function load(){try{const data=await Promise.all([json('/content/story-catalog.json'),json('/api/content-pack'),json('/api/content-status')]);catalog=data[0];live=data[1];pending=JSON.parse(JSON.stringify(live.stories||{}));text('unconfigured',data[2].editorReady?'Publisher configured on Render.':'Publisher not configured: set TLS_ADMIN_PASSWORD and TLS_GITHUB_TOKEN in Render Environment.');paintList();if(catalog[0]){by('stories').value=catalog[0].id;await choose(catalog[0].id)}else say('No stories were found.');}catch(e){say('Cannot load library: '+e.message)}}
 async function produceCover(){if(!selected)return;try{draftDetail();say('Requesting story-matched cover from the online image model (uses API credits)…');by('generateCover').disabled=true;
  const age=selected.audience==='adult'?25:15;const prompt=by('coverPrompt').value.trim()+' Story title: '+by('title').value.trim()+'. Accurate plot synopsis: '+by('desc').value.trim()+'. Ensure the setting and objects truly match this story. Illustration, portrait, no typography.';
  let imageCode=localStorage.getItem('tls63_image_access_code')||'';
  if(!imageCode){imageCode=window.prompt('Enter your private image access code from Render:', '')||'';if(imageCode)localStorage.setItem('tls63_image_access_code',imageCode)}
  if(!imageCode)throw Error('The image access code is required.');
  const data=await json('/api/studio-image',{method:'POST',headers:{'Content-Type':'application/json','X-TLS-Image-Code':imageCode},body:JSON.stringify({prompt:prompt.slice(0,1500),style:by('imageStyle').value,shot:'scene',age,mature:false,characterLock:true,hero:selected.title})});generated=data.image||null;
  if(!generated)throw Error('Image API returned no picture');by('coverPreview').src=generated;say('Cover generated. Review it, then click Upload this cover to GitHub.');
 }catch(e){say('Image generation error: '+e.message)}finally{by('generateCover').disabled=false}}
 async function uploadCover(){if(!selected)return;try{
  let raw=generated;if(by('uploadCoverFile').files?.[0]){
   const f=by('uploadCoverFile').files[0];if(!['image/png','image/webp','image/jpeg'].includes(f.type)||f.size>5_000_000)throw Error('Select PNG, WebP, or JPEG under 5 MB');raw=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)})
  }
  if(!raw||!raw.startsWith('data:image/'))throw Error('Generate an image or choose an existing picture first.');
  const match=raw.match(/^data:(image\/(?:png|webp|jpeg));base64,(.+)$/s);if(!match)throw Error('Unsupported image data format');
  say('Uploading your selected cover into your GitHub repository…');by('publishCover').disabled=true;
  const data=await json('/api/admin/cover',{method:'POST',headers:auth(),body:JSON.stringify({storyId:selected.id,mime:match[1],base64:match[2]})});
  getEdit().coverSrc=data.coverSrc;by('coverPreview').src=raw;say('Cover uploaded. Now Publish drafts to link it to the story. Render may take time to deploy.');
 }catch(e){say('Cover upload failed: '+e.message)}finally{by('publishCover').disabled=false}}
 async function publishAll(){try{if(!selected)throw Error('Choose a story');recordChanges();say('Publishing validated story edits to GitHub…');by('publishAll').disabled=true;const data=await json('/api/admin/content',{method:'POST',headers:auth(),body:JSON.stringify({stories:pending})});say(data.message+' GitHub commit: '+data.commit+'. After Render becomes Live, refresh the game content.');}catch(e){say('Could not publish: '+e.message)}finally{by('publishAll').disabled=false}}
 by('search').oninput=()=>{paintList();};by('stories').onchange=()=>choose(by('stories').value);
 by('scene').onchange=()=>{try{scenePatch(activeScene);}catch(e){say(e.message)}activeScene=by('scene').value;drawScene()};
 by('saveChapter').onclick=()=>{try{recordChanges()}catch(e){say(e.message)}};
 by('saveDraft').onclick=()=>{try{recordChanges()}catch(e){say(e.message)}};
 by('publishAll').onclick=publishAll;by('generateCover').onclick=produceCover;by('publishCover').onclick=uploadCover;by('reloadLive').onclick=load;
 load();
})();
