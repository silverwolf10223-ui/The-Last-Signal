/* The Last Signal v2.6: interactive studio, scene-based choices, world tools, gallery and chat. */
(()=>{
'use strict';
const KEY='tls_v26_data';
const by=id=>document.getElementById(id);
const safeText=value=>String(value??'').slice(0,2500);
const store=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}};
const save=o=>{try{localStorage.setItem(KEY,JSON.stringify(o));return true}catch(e){console.warn('v2.6 local storage',e);return false}};
const h=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n};
const btn=(label,handler,className='')=>{const n=h('button',className,label);n.type='button';n.onclick=handler;return n};
const field=(label,child)=>{const n=h('label','tls26-field');n.append(h('span','',label),child);return n};
const input=(placeholder,value='')=>{const n=h('input','tls26-input');n.placeholder=placeholder;n.value=value;return n};
const select=(options,value)=>{const n=h('select','tls26-input');for(const [v,l] of options)n.append(new Option(l,v));if(value)n.value=value;return n};
const styles=[['anime','Anime'],['semi-realistic','Semi-realistic'],['realistic','Realistic'],['fantasy','Fantasy painting'],['cinematic','Dark cinematic'],['comic','Graphic novel'],['watercolor','Watercolor']];
const shots=[['portrait','Portrait'],['full-body','Full body'],['close-up','Close-up'],['scene','Environment'],['duo','Two characters']];
const artLibrary=['fantasy','romance','space','survival','cyber','detective'];
const imageFor=(key='fantasy',step=0)=>`/scene-art/${artLibrary.includes(key)?key:'fantasy'}-${Math.abs(step)%12}.svg`;
const heroFor=(mode)=>({chat:imageFor('romance',8),studio:imageFor('fantasy',5),characters:'/covers/tls-hero-019.svg',gallery:imageFor('cyber',2),world:imageFor('fantasy',8),lore:imageFor('detective',6),paths:imageFor('space',3),sandbox:imageFor('cyber',7),modes:imageFor('romance',5),developer:imageFor('detective',2)})[mode]||imageFor('fantasy',1);
let root,content,screenHead,active='';
const current=()=>{try{if(typeof selected==='undefined'||typeof state==='undefined'||!selected||!state)return null;return {world:selected,state,scene:state.aiScenes?.[state.scene]||selected.scenes?.[state.scene]}}catch{return null}};
const profile=()=>{try{return JSON.parse(localStorage.getItem('tls_player_profile_v1')||'{}')}catch{return {}}};
const adult=()=>Number(profile().age)>=18;
function log(type,value){console.info('TLS v2.6 '+type+':',value)}
function header(title,subtitle,mode){active=mode;root.hidden=false;root.dataset.mode=mode;screenHead.replaceChildren(h('div','tls26-head-text',''),btn('✕',close));const info=screenHead.firstChild;info.append(h('span','tls26-kicker','✦ THE LAST SIGNAL / v2.6'),h('h2','',title),h('p','',subtitle));screenHead.lastChild.onclick=close;content.replaceChildren();root.querySelector('.tls26-banner').style.backgroundImage=`linear-gradient(0deg,#080f23d9,#060c1a12),url("${heroFor(mode)}")`;
 root.scrollTop=0;}
function close(){root.hidden=true;active='';}
function info(message){content.append(h('p','tls26-note',message))}
function status(text){const n=h('p','tls26-status',text);content.append(n);return n}
function buildHome(){
 const main=by('entryOptions');if(!main||by('tls26-home-buttons'))return;
 const group=h('div','tls26-home-buttons');group.id='tls26-home-buttons';
 for(const [caption,name,act,image] of [
  ['☷ Talk to Characters','Live conversations in your current world',openTalk,'romance'],
  ['✦ AI Image Studio','Art styles, image prompts and gallery',openStudio,'fantasy'],
  ['◈ Create Character','Custom characters and profiles',openCharacters,'cyber'],
  ['▧ Gallery & Worlds','Generated images, lore and branching paths',openGallery,'detective']]){
  const tile=btn('',act,'tls26-home-tile');const cover=h('div','tls26-tile-art');cover.style.backgroundImage=`url("${imageFor(image,caption.length%12)}")`;const copy=h('span','');copy.append(h('b','',caption),h('small','',name));tile.append(cover,copy,h('span','tls26-arrow','›'));group.append(tile);
 }
 main.insertBefore(group,main.querySelector('.tls-menu-utility'));
 const update=btn('⬆ Check for Updates',()=>window.TLSUpdateCenter?.open(),'tls26-update-main');update.id='tls26-update-main';main.querySelector('.tls-menu-utility')?.prepend(update);
}
function enrichChoices(scene,choices){if(!Array.isArray(choices))return choices;
 const text=String([scene?.text,scene?.line,scene?.label].join(' '));const short=text.replace(/\s+/g,' ').trim();
 const nouns=(short.match(/(?:the|a|an)\s+([a-z-]+(?:\s+[a-z-]+){0,2})/ig)||[]).map(t=>t.toLowerCase().replace(/^(the|a|an)\s+/,'')).filter(t=>t.length>4).slice(0,3);
 const subject=nouns[0]||'the situation';
 const prompts=[`Investigate ${subject} before moving on`,`Ask what ${subject} means for the group`,`Take a careful route around ${subject}`,`Act before ${subject} becomes a greater threat`];
 return choices.map((entry,i)=>{if(!Array.isArray(entry))return entry;const v=[...entry],label=String(v[1]||'');
  if(/^(continue|go on|next|okay|ok|yes|no|decide|choose|proceed|move on|wait|leave)$/i.test(label.trim())||label.length<5){v[1]=prompts[i%4]}
  return v;});
}
function trackChoice(scene,label,next){const c=current();if(!c)return;const s=c.state;
 const name=String(scene?.speaker||c.world.hero||'Companion').split(/[·:]/)[0].trim().slice(0,45);
 s.bonds ||= {};s.memories ||= [];s.sceneStats ||= {fear:0,hope:40,danger:0};
 const b=s.bonds[name]||{trust:50,attraction:0,loyalty:50,suspicion:0};const t=String(label).toLowerCase();
 let d=0;if(/help|save|protect|trust|support|promise|comfort|listen|share/.test(t))d=7;
 if(/threat|betray|abandon|attack|lie|steal|intimidate/.test(t))d=-9;
 b.trust=Math.min(100,Math.max(0,b.trust+d));b.loyalty=Math.min(100,Math.max(0,b.loyalty+d));b.suspicion=Math.min(100,Math.max(0,b.suspicion-d));
 if(adult()&&/flirt|kiss|romance|compliment/.test(t))b.attraction=Math.min(100,b.attraction+6);
 s.bonds[name]=b;s.memories.unshift({character:name,scene:state.scene,fact:`You chose: ${String(label).slice(0,120)}`,at:Date.now()});s.memories=s.memories.slice(0,120);
 s.sceneStats.danger=Math.max(0,Math.min(100,s.sceneStats.danger+(/fight|attack|run|scream/.test(t)?12:-2)));
 s.sceneStats.hope=Math.max(0,Math.min(100,s.sceneStats.hope+(d>0?5:d<0?-5:0)));
}
function onScene(){const c=current();if(!c)return;const stage=by('stage');if(!stage||stage.querySelector('#tls26-story-tools'))return;
 const row=h('div','tls26-story-shortcuts');row.id='tls26-story-tools';
 for(const [label,fn] of [['♡ Talk',openTalk],['✦ Art Studio',openStudio],['◈ Relationships',openBonds],['↗ Paths',openPaths],['✧ Director',openDirector]])row.append(btn(label,fn));
 stage.append(row);
}
function getCharacters(){const c=current();const own=store().characters||[];const names=c?[c.scene?.speaker,c.world.hero,c.world.friend,c.world.foe]:[];
 return [...new Set([...names.filter(Boolean).map(x=>String(x).split('·')[0].trim()),...own.map(x=>x.name)])].filter(Boolean).slice(0,24);
}
function openTalk(){header('Character Conversations','Talk directly to the people in your story. They remember meaningful interactions.','chat');const c=current();const people=getCharacters();
 const person=select(people.length?people.map(x=>[x,x]):[['Companion','Companion']]);content.append(field('Talk to',person));
 const avatar=h('div','tls26-chat-avatar');avatar.style.backgroundImage=`url("${imageFor(c?.world.tone||'romance',c?.state.count||3)}")`;content.append(avatar);
 const thread=h('div','tls26-thread');content.append(thread);
 const messages=c?.state?.chats||{};
 const paint=()=>{thread.replaceChildren();const lines=(messages[person.value]||[]).slice(-40);if(!lines.length)thread.append(h('p','tls26-muted','Conversation starts here. Characters respond to the current scene and your past choices.'));for(const m of lines){thread.append(h('div','tls26-bubble '+(m.role==='you'?'mine':'theirs'),m.text));}thread.scrollTop=thread.scrollHeight};person.onchange=paint;paint();
 const entry=h('textarea','tls26-input');entry.placeholder='Say something to the character…';entry.rows=3;content.append(entry);
 const bar=h('div','tls26-row');const send=btn('Send message',async()=>{const text=entry.value.trim();if(!text)return;entry.value='';messages[person.value] ||= [];messages[person.value].push({role:'you',text:text.slice(0,900)});if(c){c.state.chats=messages;saveProgress()}paint();send.disabled=true;const pending=h('div','tls26-bubble theirs','Thinking…');thread.append(pending);
  try{const reply=await talkReply(person.value,text);messages[person.value].push({role:'character',text:reply});if(c){c.state.chats=messages;c.state.memories ||= [];c.state.memories.unshift({character:person.value,fact:'Talked about: '+text.slice(0,90),at:Date.now()});saveProgress();}paint();}
  catch(error){pending.textContent='Reply unavailable: '+error.message;console.warn('Character chat error',error)}finally{send.disabled=false}
 },'tls26-primary');bar.append(send,btn('View profile',()=>openCharacters(person.value)));content.append(bar);
 if(!c)info('Choose or open a story first to enable scene-aware dialogue. Custom characters remain available from the home menu.');
}
async function talkReply(name,message){const c=current();const s=c?.scene;
 if(typeof tlsOnlineAI==='function'&&tlsOnlineAI()){
  const response=await fetch(typeof tlsApiPath==='function'?tlsApiPath('/api/dialogue'):'/api/dialogue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({story:c?.world.title||'Original world',genre:c?.world.genre||'Drama',hero:c?.world.hero||'',scene:c?.state.scene||'home',speaker:name,dialogue:s?.line||'',narrative:s?.text||'',message,history:c?.state.history||[],inventory:c?.state.inventory||[],relationships:Object.entries(c?.state.bonds||{}).map(([k,v])=>({name:k,...v})),audience:typeof tlsAudience==='function'?tlsAudience():{age:0}})});
  const data=await response.json().catch(()=>({}));if(!response.ok||!data.reply)throw Error(data.error||'Online dialogue unavailable');return data.reply;
 }
 if(window.TLSOfflineAI?.generate){const prompt=`You are ${name}, an original fictional adult or age-appropriate character. Stay in character and answer naturally in 2-4 sentences. Scene: ${safeText(s?.text||'Before the story')}. Past events: ${safeText((c?.state.history||[]).slice(0,8).join('; '))}. Player: ${message}`;return String(await window.TLSOfflineAI.generate(prompt,160)).slice(0,900)}
 throw Error('Install the on-device text model or enable Online AI in Settings.');
}
function openCharacters(selectedName=''){header('Character Creator & Profiles','Keep personalities, ages, appearances, voices and memories consistent.','characters');const d=store(),people=getCharacters();const gallery=h('div','tls26-character-grid');content.append(gallery);
 for(const [i,name] of people.entries()){const card=btn('',()=>openBonds(name),'tls26-character-card');const pic=h('div','tls26-character-image');pic.style.backgroundImage=`url("${imageFor(['romance','cyber','fantasy'][i%3],i)}")`;card.append(pic,h('b','',name),h('small','','View relationship / memory'));gallery.append(card)}
 content.append(h('h3','','Create your own character'));const n=input('Character name',selectedName),age=input('Adult character age (18+)', '22'),traits=input('Personality, likes and dislikes'),appearance=input('Appearance and clothing'),voice=select([['soft','Soft'],['calm','Calm'],['energetic','Energetic'],['serious','Serious']]);
 content.append(field('Name',n),field('Age',age),field('Personality',traits),field('Appearance',appearance),field('Voice',voice));const notice=status('Created characters appear in chat and world notes.');
 content.append(btn('Save character',()=>{if(n.value.trim().length<2){notice.textContent='Enter a character name.';return;}if(!Number.isInteger(Number(age.value))||Number(age.value)<18){notice.textContent='Custom mature-content characters must be clearly adult (18+).';return;}
 const data=store();data.characters ||= [];data.characters=data.characters.filter(x=>x.name.toLowerCase()!==n.value.trim().toLowerCase());data.characters.push({name:n.value.trim().slice(0,60),age:Number(age.value),traits:traits.value.slice(0,300),appearance:appearance.value.slice(0,300),voice:voice.value});save(data);notice.textContent='Character saved on this device.';},'tls26-primary'));
}
function openBonds(focus){header('Relationships & Memories','Your actions affect trust, loyalty and character history.','characters');const c=current();if(!c){info('Begin a story to track relationships.');content.append(btn('Create a character',()=>openCharacters()));return;}
 const names=focus?[focus]:getCharacters();const bonds=c.state.bonds||{};
 for(const [i,name] of names.entries()){const card=h('div','tls26-glass');card.append(h('h3','',name));const b=bonds[name]||{trust:50,loyalty:50,attraction:0,suspicion:0};for(const [k,v] of Object.entries(b)){const line=h('div','tls26-stat-row');line.append(h('span','',k),h('b','',String(v)+'%'));const bar=h('div','tls26-meter');const fill=h('i','');fill.style.width=Math.min(100,Math.max(0,Number(v)||0))+'%';bar.append(fill);card.append(line,bar);}content.append(card);}
 const memories=(c.state.memories||[]).filter(x=>!focus||x.character===focus).slice(0,30);content.append(h('h3','','Character memories'));for(const m of memories)content.append(h('p','tls26-note',(m.character||'Character')+': '+m.fact));if(!memories.length)info('Make story decisions or start a character conversation to build memories.');
}
function scenePrompt(){const c=current();if(!c)return '';const s=c.scene;return `${c.world.title}. ${s.label}. ${s.text}. ${s.line}. Emotional mood: ${s.mood||c.world.tone}. Character: ${s.speaker}.`.slice(0,1200)}
function artFallback(prompt,style,composition){const p=prompt.toLowerCase();let tone=/cyber|neon|city|robot|terminal/.test(p)?'cyber':/space|ship|planet|stars|moon/.test(p)?'space':/romance|kiss|garden|sunset|flower/.test(p)?'romance':/mystery|detective|investigat|clue/.test(p)?'detective':/fear|dark|horror|blood|monster/.test(p)?'survival':'fantasy';
 let seed=2166136261;for(const char of (prompt+style+composition))seed=Math.imul(seed^char.charCodeAt(0),16777619)>>>0;
 return {src:imageFor(tone,seed%12),title:`${style} illustration · ${tone}`,generated:false};
}
function openStudio(){header('Image Studio','Choose your art style, subject, framing and image source.','studio');const prompt=h('textarea','tls26-input');prompt.rows=4;prompt.maxLength=1500;prompt.placeholder='Describe the scene, lighting, characters, atmosphere and action…';prompt.value=scenePrompt();
 const artStyle=select(styles,store().artStyle||'anime'),shot=select(shots,'scene'),mode=select([['online','Online AI generator (Render)'],['offline','Offline illustration composer (bundled art)']],'offline');
 const lock=h('input','');lock.type='checkbox';lock.checked=store().characterLock!==false;
 const mature=h('input','');mature.type='checkbox';mature.disabled=!adult();mature.checked=false;
 content.append(field('Picture prompt',prompt),field('Art style',artStyle),field('Camera framing',shot),field('Image source',mode),field('Keep character appearance consistent (prompt guidance)',lock));const matureLabel=field('Nonsexual adult nudity (18+, where image provider permits)',mature);content.append(matureLabel);
 info('Offline mode creates styled compositions from artwork bundled with the game; it is not an offline AI diffusion model. Online mode needs a configured Render image API. Adult-only safeguards apply regardless of art style.');
 const preview=h('div','tls26-art-preview');preview.style.backgroundImage=`url("${imageFor('fantasy',4)}")`;content.append(preview);
 const result=status('Ready to make a picture.');let last=null;
 const row=h('div','tls26-row');row.append(btn('Generate picture',async()=>{const description=prompt.value.trim();if(description.length<5){result.textContent='Describe what you want to see first.';return;}
  if(mature.checked&&!adult()){result.textContent='Adult content is not available to this profile.';return;}
  result.textContent='Preparing image…';const visual=artFallback(description,artStyle.value,shot.value);
  try{
   if(mode.value==='online'){
    const r=await fetch(typeof tlsApiPath==='function'?tlsApiPath('/api/studio-image'):'/api/studio-image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:description,style:artStyle.value,shot:shot.value,age:profile().age,mature:mature.checked,characterLock:lock.checked,hero:current()?.world.hero||''})});
    const data=await r.json().catch(()=>({}));if(!r.ok||!data.image)throw Error(data.error||`Image generation HTTP ${r.status}`);
    last={src:data.image,title:description.slice(0,120),generated:true,style:artStyle.value,createdAt:Date.now()};result.textContent='AI image generated. Save it to your gallery.';
   }else{last={...visual,prompt:description,style:artStyle.value,createdAt:Date.now()};result.textContent='Offline illustrated composition ready (bundled artwork, not AI-generated).';}
   preview.style.backgroundImage=`url("${last.src}")`;const d=store();d.artStyle=artStyle.value;d.characterLock=lock.checked;save(d);
  }catch(e){result.textContent='Image generation failed: '+e.message+'. Try offline illustrations while the API is configured.';console.error('Image Studio',e)}
 },'tls26-primary'),btn('Save to gallery',async()=>{if(!last){result.textContent='Generate an illustration first.';return}try{await saveArtwork(last);result.textContent='Saved to gallery.'}catch(e){result.textContent='Could not save: '+e.message}}));content.append(row);
 content.append(btn('Open image gallery',openGallery));
}
function openDB(){return new Promise((resolve,reject)=>{if(!window.indexedDB)return reject(Error('Gallery storage is unavailable'));const q=indexedDB.open('tls26_art_gallery',1);q.onupgradeneeded=()=>q.result.createObjectStore('images',{keyPath:'id'});q.onerror=()=>reject(q.error);q.onsuccess=()=>resolve(q.result)});}
async function saveArtwork(art){const db=await openDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').put({...art,id:String(Date.now())+'_'+Math.random().toString(36).slice(2,7)});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}finally{db.close()}}
async function readArtwork(){const db=await openDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('images','readonly');const q=tx.objectStore('images').getAll();q.onsuccess=()=>resolve(q.result||[]);q.onerror=()=>reject(q.error)})}finally{db.close()}}
function openGallery(){header('Picture Gallery','Your generated images and story artwork, arranged in one place.','gallery');const gallery=h('div','tls26-gallery-grid');content.append(gallery);
 for(const [i,tone] of artLibrary.entries()){const tile=btn('',()=>{const d=store();d.favArt=tone;save(d);openStudio()},'tls26-art-tile');const img=h('img','');img.src=imageFor(tone,(i*3)%12);img.alt=tone+' bundled artwork';tile.append(img,h('small','','Built in · '+tone));gallery.append(tile)}
 readArtwork().then(rows=>{for(const art of rows.reverse().slice(0,80)){const tile=h('div','tls26-art-tile');const img=h('img','');img.src=art.src;img.alt=art.title||'Gallery image';tile.append(img,h('small','',art.generated?'AI · '+art.style:'Illustration · '+art.style));gallery.prepend(tile)}}).catch(e=>info('Saved artwork unavailable: '+e.message));
 content.append(btn('Create new picture',openStudio,'tls26-primary'));
}
function openWorld(){header('Living World Map','Explore connected locations from your current story.','world');const c=current();if(!c){info('Enter a story to unlock its locations.');return}
 const scenes=c.world.scenes||{};const path=c.state.path||[];const visited=new Set([c.state.scene,...path.map(x=>x.from),...path.map(x=>x.to)]);
 const grid=h('div','tls26-world-map');content.append(grid);
 for(const [i,[id,s]] of Object.entries(scenes).entries()){const loc=h('div','tls26-world-location '+(id===c.state.scene?'here':''));loc.style.backgroundImage=`linear-gradient(0deg,#081227ed,#0b142b7a),url("${imageFor(c.world.tone,i)}")`;loc.append(h('strong','',s.label||s.title||id),h('small','',visited.has(id)?id===c.state.scene?'● Current scene':'✓ Discovered':'◌ Undiscovered'));grid.append(loc)}
 info('Locations unlock as you travel. Story choices control where you can go next.');
}
function openLore(){header('World Lorebook','People, places, factions and discoveries that make your story feel persistent.','lore');const c=current();if(!c){info('Choose a story to explore its lore.');return}
 const facts=[['World',c.world.title+' · '+c.world.genre],['Main character',c.world.hero],['Current location',c.scene.label],['Current scene',c.scene.text],['Inventory',(c.state.inventory||[]).join(', ')||'No items yet'],['Key memories',(c.state.memories||[]).slice(0,6).map(x=>x.fact).join(' / ')||'No memories yet']];
 facts.forEach(([k,v])=>{const tile=h('div','tls26-glass');tile.append(h('b','',k),h('p','',v));content.append(tile)});
}
function openPaths(){header('Branching Timeline','See the decisions you have made and the possible endings ahead.','paths');const c=current();if(!c){info('Enter a story to see its decision tree.');return}
 const wrap=h('div','tls26-paths');content.append(wrap);
 const moves=c.state.path||[];if(!moves.length)info('Your first choice will start the branch timeline.');
 for(const [i,p] of moves.entries()){const node=h('div','tls26-path-node');node.append(h('small','','Decision '+(i+1)),h('b','',p.choice||'Continue'),h('span','',p.from+' → '+p.to));wrap.append(node)}
 const endings=Object.entries(c.world.scenes).filter(([k,s])=>/ending|finale|epilogue/i.test(k+' '+s.title));
 content.append(h('h3','','Possible endings'));for(const [key,s] of endings)content.append(h('p','tls26-note',s.title+' ('+key+')'));
}
function openDirector(){header('Scene Director','Refine the mood, regenerate visuals or branch your story.','sandbox');const c=current();
 if(!c){info('Begin or resume a story before directing a scene.');return}
 const statusLine=status('Current scene: '+c.scene.title);
 const actions=[['Darken the atmosphere','dark, dramatic light, tense atmosphere'],['Make it more romantic','warm, romantic atmosphere and caring expressions (non-explicit)'],['Increase tension','urgent dramatic stakes and dynamic staging'],['Brighten the moment','hopeful light, calm atmosphere'],['Return to original','']];
 for(const [label,direction] of actions){content.append(btn(label,()=>{c.state.sceneDirection=direction;saveProgress();render();statusLine.textContent='Applied art direction: '+(direction||'Original')+'. Scene pictures will reflect this direction when regenerated.'},'tls26-mode-button'))}
 content.append(btn('Regenerate / compose scene picture',openStudio,'tls26-primary'));
 content.append(btn('Rewrite next story beat',()=>{close();by('aiBtn')?.click()}));
 content.append(btn('View alternate decisions and endings',openPaths));
 info('Changing visual direction affects image prompts. AI story rewrites need a working online or offline text generator.');
}
function openModes(){header('Play Modes','Choose how you want to spend time inside The Last Signal.','modes');const modes=[['◈ Story Mode',()=>{close();document.getElementById('selectOption')?.click()}],['☷ Character Chat',openTalk],['✦ Image Studio',openStudio],['♡ Romance / Drama',()=>{close();document.getElementById('selectOption')?.click()}],['◇ World Sandbox',openSandbox],['✧ Scene Director',openDirector],['⌖ World Map',openWorld],['▧ Gallery',openGallery]];
 for(const [label,fn] of modes)content.append(btn(label,fn,'tls26-mode-button'));}
function openSandbox(){header('Sandbox & Creative Tools','Explore characters and scenes without restarting a story.','sandbox');const c=current();info(c?'Current story: '+c.world.title+'. Use these tools to explore freely.':'Start a story to unlock its scene context.');
 for(const [label,fn] of [['Create a character',openCharacters],['Talk to someone',openTalk],['Generate a scene image',openStudio],['Browse the world',openWorld],['Read lorebook',openLore],['Explore branches',openPaths],['Direct the scene',openDirector]])content.append(btn(label,fn,'tls26-mode-button'));
}
function openDeveloper(){header('Story Engine Diagnostics','Inspect the live scene, memory, relationships and image preferences.','developer');const c=current();if(!c){info('No story currently active.');return}
 const pre=h('pre','tls26-debug-json');pre.textContent=JSON.stringify({scene:c.state.scene,world:c.world.title,sceneData:c.scene,character:c.state.character,bonds:c.state.bonds||{},memories:(c.state.memories||[]).slice(0,12),path:c.state.path||[],imageStyle:store().artStyle||'anime'},null,2);content.append(pre);
 content.append(btn('Copy diagnostic snapshot',()=>navigator.clipboard?.writeText(pre.textContent).then(()=>alert('Copied')).catch(()=>alert('Copy is not available.')),'tls26-primary'));
}
function addStoryButtons(){const nav=by('gameNav');if(nav&&!nav.querySelector('.tls26-nav-item'))for(const [label,fn] of [['☷ Character Chat',openTalk],['✦ Image Studio',openStudio],['◈ Lorebook',openLore],['↗ Branch Map',openPaths],['✧ Scene Director',openDirector],['▧ Gallery',openGallery]]){const b=btn(label,()=>{document.getElementById('gameDrawer')?.classList.add('hide');fn()},'btn tls26-nav-item');nav.append(b)};}
function boot(){if(by('tls26-overlay'))return;root=h('section','tls26-overlay');root.id='tls26-overlay';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','The Last Signal extra tools');
 const shell=h('div','tls26-shell');shell.append(h('div','tls26-banner'));screenHead=h('div','tls26-head');content=h('div','tls26-content');shell.append(screenHead,content);root.append(shell);document.body.append(root);root.addEventListener('click',e=>{if(e.target===root)close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.hidden)close()});
 buildHome();addStoryButtons();const anchor=by('entryOptions');if(anchor){const mode=btn('✧ All Play Modes',openModes,'tls26-mode-home');anchor.append(mode)};
 log('ready','UI and scene tools loaded');}
window.TLSV26={enhanceChoices:enrichChoices,trackChoice,onSceneRender:onScene,openStudio,openTalk,openCharacters,openGallery,openBonds,openWorld,openLore,openPaths,openModes,openSandbox,openDirector,openDeveloper,openAdminUpdates:()=>window.TLSUpdateCenter?.openAdmin?.()};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
