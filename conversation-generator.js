/* The Last Signal · integrated conversation studio v2.9.
   Entirely in-app; model calls use the existing Render server or installed Android offline model.
   Never puts secret keys in the browser, WebView, local storage, or downloadable app. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const STORAGE='tls_conversation_generator_v29';
 const presets={
  luna:{name:'Luna',emoji:'🌙',genre:'Science fiction',personality:'Observant, thoughtful, subtly playful, loyal',relationship:'Friend',setting:'A quiet observatory overlooking a neon-lit city',hello:'The signal changed again tonight. Do you want to help me figure out why?'},
  mika:{name:'Mika',emoji:'🌸',genre:'Romance / drama',personality:'Confident, witty, tender underneath her teasing',relationship:'Old friend',setting:'A rain-lit café after years apart',hello:'You really showed up. I was beginning to think you had forgotten me.'},
  kael:{name:'Kael',emoji:'⚔️',genre:'Fantasy',personality:'Protective, intense, dry sense of humor, honorable',relationship:'Ally',setting:'An ancient castle corridor before dawn',hello:'You heard the bells too? That means we have very little time.'},
  rin:{name:'Rin',emoji:'🔍',genre:'Mystery',personality:'Clever, suspicious, curious, quietly caring',relationship:'Partner',setting:'The detective office after midnight',hello:'Someone left a note with your name on it. I thought you should see it first.'}
 };
 let view,activeKey='luna',entries=[],busy=false,lastFocus=null,mode='custom',options=[];
 function storyData(){
  try{
   if($('game')?.classList.contains('hide')||typeof selected==='undefined'||typeof state==='undefined'||!(state?.aiScenes?.[state?.scene]||selected?.scenes?.[state?.scene]))return null;
   const scene=state.aiScenes?.[state.scene]||selected.scenes[state.scene];
   return {title:String(selected.title||'').slice(0,130),genre:String(selected.genre||'').slice(0,70),hero:String(selected.hero||'').slice(0,90),scene:String(scene.title||scene.label||state.scene).slice(0,100),speaker:String(scene.dialogue?.at(-1)?.speaker||scene.speaker||'Story character').slice(0,70),narrative:String(scene.text||'').slice(0,1000),lastLine:String(scene.line||'').slice(0,300),recentEvents:Array.isArray(state.history)?state.history.slice(0,8).map(x=>String(x).slice(0,180)):[],recentActions:Array.isArray(state.nfMemories)?state.nfMemories.slice(-7).map(m=>({action:String(m.action||'').slice(0,140),result:String(m.result||'').slice(0,200)})):[],inventory:Array.isArray(state.inventory)?state.inventory.slice(0,15):[],livingMemory:window.TLSLivingWorld?.aiContext?.()||''};
  }catch(e){return null;}
 }
 function character(){
  if(mode==='scene'){
   const context=storyData();
   if(context)return {name:context.speaker||'Story character',emoji:'🎭',genre:context.genre,personality:'React immediately to exact player words/actions with believable gestures, distinct personality and natural, emotionally appropriate speech. Never control the player.',relationship:'Character in the story',setting:context.scene,hello:context.lastLine||'What would you like to say?',storyContext:context};
  }
  if(activeKey==='custom')return {name:$('tlsCgName')?.value.trim()||'Original character',emoji:'✨',genre:$('tlsCgGenre')?.value||'Anime story',personality:$('tlsCgPersonality')?.value.trim()||'Natural, believable and emotionally consistent',relationship:$('tlsCgRelationship')?.value||'Acquaintance',setting:$('tlsCgSetting')?.value.trim()||'An anime story scene',hello:'What would you like to talk about?'};
  return presets[activeKey]||presets.luna;
 }
 function conversationId(){if(mode==='scene'){let s=storyData();return 'scene_'+(s?(String(selected?.id||s.title)+'_'+String(s.speaker||'character').toLowerCase()):'unknown');}return activeKey==='custom'?'custom_'+($('tlsCgName')?.value||'original').trim().toLowerCase():'preset_'+activeKey;}
 function save(){try{const old=JSON.parse(localStorage.getItem(STORAGE)||'{}')||{};old[conversationId()]={entries:entries.slice(-80),updatedAt:Date.now(),character:character()};const keys=Object.keys(old).sort((a,b)=>(old[b]?.updatedAt||0)-(old[a]?.updatedAt||0));for(const k of keys.slice(24))delete old[k];localStorage.setItem(STORAGE,JSON.stringify(old));}catch(e){setStatus('Could not save chat on this device: '+e.message);}}
 function load(){try{const data=JSON.parse(localStorage.getItem(STORAGE)||'{}')||{};entries=Array.isArray(data[conversationId()]?.entries)?data[conversationId()].entries.slice(-80).filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.text==='string'):[];}catch(e){entries=[];}options=[];renderChat();}
 function h(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=String(text);return el;}
 function renderChat(){
  const display=$('tlsCgChat');if(!display)return;display.replaceChildren();
  // Only the latest exchange is visible; old messages remain saved for model memory.
  if(!entries.length)display.append(h('p','tls-cg-empty',character().hello+'\n\nType a message to start a conversation.'));
  const latest=entries.slice(-2);
  const currentPair=latest.length===2&&latest[0].role==='user'&&latest[1].role==='assistant'?latest:entries.slice(-1);
  for(const msg of currentPair){const b=h('div','tls-cg-message '+(msg.role==='user'?'tls-cg-player':'tls-cg-character'));b.append(h('span','',msg.role==='user'?'You':character().name));b.append(document.createTextNode(msg.text));display.append(b)}
  display.scrollTop=0;
  const prompts=$('tlsCgPrompts');prompts.replaceChildren();
  for(const t of options.slice(0,3)){const button=h('button','tls-cg-button',t);button.type='button';button.onclick=()=>{$('tlsCgInput').value=t;$('tlsCgInput').focus();};prompts.append(button)}
 }
 function setStatus(text){const el=$('tlsCgStatus');if(el)el.textContent=text;}
 function setMeta(){const c=character();$('tlsCgAvatar').textContent=c.emoji;$('tlsCgDisplayName').textContent=c.name;$('tlsCgDisplayDesc').textContent=c.genre+' · '+c.relationship+' · '+c.setting;
  const custom=activeKey==='custom'&&mode!=='scene';$('tlsCgCustomFields').classList.toggle('tls-cg-hidden',!custom);$('tlsCgPresets').classList.toggle('tls-cg-hidden',mode==='scene');
  $('tlsCgStoryOption').disabled=!storyData();
  $('tlsCgModeLabel').textContent=mode==='scene'?'Current story scene':'Character creator';
 }
 function setMode(next){if(next==='scene'&&!storyData()){setStatus('Open a story scene first, then return here to talk to that character.');return;}save();mode=next;$('tlsCgMode').value=mode;setMeta();load();setStatus('Ready. Character conversations are generated, not scripted.');}
 async function send(){
  const input=$('tlsCgInput');const message=input.value.trim();if(busy||!message)return;
  if(message.length>900){setStatus('Messages must be 900 characters or shorter.');return}
  busy=true;$('tlsCgSend').disabled=true;setStatus('Generating '+character().name+'\'s reply…');
  const previous=entries.slice(-12);entries.push({role:'user',text:message});input.value='';renderChat();save();
  try{
   const ch=character();const isAndroid=location.hostname==='appassets.androidplatform.net';
   const userPref=localStorage.getItem('tls_text_ai_online_v2');
   const localPreferred=isAndroid&&(userPref==='false'||navigator.onLine===false);
   const offline=window.TLSOfflineAI;
   let result;
   if(localPreferred){
    if(!offline?.modelStatus?.()?.ready)throw Error('Offline conversation AI is not ready. Finish its download in Settings or enable Online AI in Settings.');
    const scene=ch.storyContext;
    let remembered='';
    if(scene)try{remembered=await window.NightFallMemory?.recall?.({action:message,sceneText:scene.narrative,character:ch.name,limit:5})||''}catch(e){console.warn('CHAT: local memory unavailable',e)}
    const canon=scene?'Story: '+scene.title+'; Scene: '+scene.scene+'; Recent events: '+String(scene.narrative||'').slice(-280)+'; Prior action: '+String(scene.recentActions?.at(-1)?.result||'').slice(-100)+'; Past moments this character witnessed: '+remembered.slice(-580):'';
    const recent=previous.slice(-5).map(e=>(e.role==='user'?'Player: ':'Character: ')+String(e.text||'').slice(-160)).join('\n');
    const prompt='You are '+ch.name+', an original anime character. Personality: '+ch.personality+'. Relationship: '+ch.relationship+'. Setting: '+ch.setting+'. React to the LATEST player input in 1-3 natural, expressive sentences. Remember small moments but only events this character witnessed or was told. Never know private secrets without learning them. Keep established facts; never control the player. Age-appropriate, non-explicit.\n'+canon.slice(-950)+'\n'+recent.slice(-500)+'\nLATEST PLAYER INPUT: '+message+'\n'+ch.name+':';
    const started=performance.now();
    const raw=await offline.generate(prompt,90);
    const ms=Math.round(performance.now()-started);
    console.info('AI OFFLINE CONVERSATION:',ms+'ms');
    window.dispatchEvent(new CustomEvent('nightfall:offline-performance',{detail:{kind:'character conversation',ms}}));
    const reply=String(raw||'').replace(/<\|im_(?:start|end|sep)\|>/g,'').trim().slice(0,900);
    if(!reply)throw Error('The offline AI did not return a reply.');result={reply,suggestedReplies:[]};
   }else{
    const path=isAndroid?'https://the-last-signal-1.onrender.com/api/conversation-generator':'/api/conversation-generator';
    const profile=(()=>{try{return JSON.parse(localStorage.getItem('tls_player_profile_v1')||'{}')}catch(_){return {}}})();
    // Phone-only memory mode: the server receives the new message and the
    // currently visible scene, never earlier private chat or story history.
    const scene=ch.storyContext;
    const onlineScene=scene?{title:scene.title,genre:scene.genre,hero:scene.hero,
      scene:scene.scene,speaker:scene.speaker,narrative:String(scene.narrative||'').slice(-650),
      lastLine:String(scene.lastLine||'').slice(-200)}:null;
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),24000);
     let r;try{r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({character:{name:ch.name,genre:ch.genre,personality:ch.personality,relationship:ch.relationship,setting:ch.setting},message,history:[],storyContext:onlineScene,audience:{age:profile.age,mature:profile.mature===true}})});}
     finally{clearTimeout(timer);}
    const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'Server HTTP '+r.status);result=data;
   }
   if(mode==='scene'&&window.TLSLivingWorld){window.dispatchEvent(new CustomEvent('tls-v27-chat',{detail:{role:'player',speaker:'You',text:message,story:(typeof selected!=='undefined'?selected.id:''),scene:(typeof state!=='undefined'?state.scene:'')}}));window.dispatchEvent(new CustomEvent('tls-v27-chat',{detail:{role:'character',speaker:ch.name,text:result.reply,story:(typeof selected!=='undefined'?selected.id:''),scene:(typeof state!=='undefined'?state.scene:'')}}));}
   if(mode==='scene')try{await window.NightFallMemory?.recordChat?.({character:ch.name,playerMessage:message,reply:result.reply,sceneId:typeof state!=='undefined'?state.scene:''})}catch(e){console.warn('CHAT: archive unavailable',e)}
   entries.push({role:'assistant',text:result.reply});
   if(localStorage.getItem('tls_auto_dialogue_voice_v1')!=='false'){try{window.NightFallCinema?.speakCharacter?.(result.reply,ch.name)}catch(e){console.warn('Conversation voice:',e.message)}}
   options=Array.isArray(result.suggestedReplies)?result.suggestedReplies.filter(x=>typeof x==='string').slice(0,3):[];save();renderChat();setStatus('Saved on this device · '+(localPreferred?'Offline AI with private memory':'Online AI · long-term memory stays on phone'));
  }catch(e){entries.pop(); // discard only the failed, pending player message
   renderChat();save();input.value=message;setStatus('Could not generate: '+e.message);
  }finally{busy=false;$('tlsCgSend').disabled=false;}
 }
 function downloadText(){const lines=[character().name+' · The Last Signal Conversation',new Date().toLocaleString(),''];for(const x of entries)lines.push((x.role==='user'?'You':character().name)+': '+x.text+'\n');const blob=new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='the-last-signal-conversation.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);setStatus('Conversation exported.');}
 function open(fromStory=false){if(!view)return;lastFocus=document.activeElement;view.hidden=false;document.body.style.overflow='hidden';$('tlsCgMode').value=fromStory&&storyData()?'scene':'custom';mode=$('tlsCgMode').value;setMeta();load();setStatus('Ready. Create your own character or talk to a story character.');$('tlsCgClose').focus();}
 function close(){if(!view)return;view.hidden=true;document.body.style.overflow='';lastFocus?.focus?.();}
 function init(){
  const home=$('entryOptions');if(home){const button=h('button','btn tls-menu-card tls-cg-home');button.type='button';button.id='tlsOpenConversationGenerator';button.innerHTML='<span class="tls-menu-icon" aria-hidden="true">◉</span><span class="tls-menu-copy"><b>Conversation Generator</b><small>Talk naturally with characters · Save conversations</small></span><span class="tls-menu-arrow" aria-hidden="true">→</span>';
   const saves=$('myStoriesOption');home.insertBefore(button,saves||home.firstElementChild);button.addEventListener('click',()=>open(false));}
  const gameTalk=$('sendBtn')?.closest('section');if(gameTalk){const b=h('button','btn full','◉ Open Conversation Generator · Current Scene');b.type='button';b.style.marginTop='10px';b.addEventListener('click',()=>open(true));gameTalk.append(b);}
  const settings=$('tlsV28ModelOnboard');if(settings){const b=h('button','btn full','◉ Open Conversation Generator');b.type='button';b.style.marginTop='8px';b.addEventListener('click',()=>open(false));settings.insertAdjacentElement('afterend',b);}
  const drawer=$('gameNav');if(drawer){const b=h('button','btn','◉ Conversation Generator');b.type='button';b.dataset.panel='conversation-generator';b.addEventListener('click',e=>{e.stopImmediatePropagation();$('gameDrawer')?.classList.add('hide');open(true);});drawer.append(b);}
  view=document.createElement('section');view.id='tlsConversationStudio';view.hidden=true;view.setAttribute('role','dialog');view.setAttribute('aria-modal','true');view.setAttribute('aria-labelledby','tlsCgHeading');view.innerHTML=`
   <div class="tls-cg-wrap">
    <header class="tls-cg-head"><div><div class="tls-cg-sub">✦ NIGHTFALL / CHARACTER CHAT</div><h1 id="tlsCgHeading">Conversation Generator</h1></div><button type="button" class="tls-cg-button tls-cg-back" id="tlsCgClose">✕ Close</button></header>
    <div class="tls-cg-panel"><span class="tls-cg-label" id="tlsCgModeLabel">Character creator</span>
     <div class="tls-cg-grid" style="margin-top:13px">
      <div class="tls-cg-span"><label for="tlsCgMode">Conversation type</label><select id="tlsCgMode"><option value="custom">Create a character conversation</option><option value="scene" id="tlsCgStoryOption">Talk to current story character</option></select></div>
      <div class="tls-cg-span" id="tlsCgPresets"><label for="tlsCgCharacter">Choose a character</label><select id="tlsCgCharacter"><option value="luna">Luna · Sci-Fi</option><option value="mika">Mika · Romance</option><option value="kael">Kael · Fantasy</option><option value="rin">Rin · Mystery</option><option value="custom">Create my own character</option></select></div>
      <div class="tls-cg-span tls-cg-grid tls-cg-hidden" id="tlsCgCustomFields"><div><label for="tlsCgName">Name</label><input id="tlsCgName" maxlength="70" placeholder="Character name" value="Nova"></div><div><label for="tlsCgGenre">Genre</label><select id="tlsCgGenre"><option>Anime story</option><option>Romance</option><option>Fantasy</option><option>Science fiction</option><option>Mystery</option><option>School life</option><option>Horror</option></select></div><div><label for="tlsCgRelationship">Relationship</label><select id="tlsCgRelationship"><option>Friend</option><option>Stranger</option><option>Rival</option><option>Ally</option><option>Romantic interest</option><option>Family member</option></select></div><div><label for="tlsCgPersonality">Personality</label><input id="tlsCgPersonality" maxlength="240" placeholder="Kind, clever, shy…" value="Clever, warm, curious"></div><div class="tls-cg-span"><label for="tlsCgSetting">Conversation setting</label><textarea id="tlsCgSetting" maxlength="500" rows="2">A moonlit station at the edge of the city</textarea></div></div>
     </div>
    </div>
    <section class="tls-cg-panel" aria-label="AI conversation">
     <div class="tls-cg-portrait-row"><div class="tls-cg-avatar" id="tlsCgAvatar">🌙</div><div><div class="tls-cg-title" id="tlsCgDisplayName">Luna</div><div class="tls-cg-desc" id="tlsCgDisplayDesc">Science fiction</div></div></div>
     <div id="tlsCgChat" class="tls-cg-chat" role="status" aria-live="polite" aria-label="Current conversation exchange"></div>
     <div id="tlsCgPrompts" class="tls-cg-promptbar"></div>
     <div class="tls-cg-inputline"><input id="tlsCgInput" maxlength="900" aria-label="Message to character" placeholder="Type what you want to say…" autocomplete="off"><button type="button" class="tls-cg-button main" id="tlsCgSend">➤ Send</button></div>
     <p id="tlsCgStatus" class="tls-cg-status" role="status">Ready.</p>
     <div class="tls-cg-actions"><button class="tls-cg-button" type="button" id="tlsCgNew">↻ New conversation</button></div>
     <p class="tls-cg-tip" style="margin-top:13px">Only the latest exchange is shown. Memory stays saved privately on this device. The Android app can use its installed offline AI model. Website chats use the existing game server; no API key is stored in this screen. Generated replies may be imperfect.</p>
    </section>
   </div>`;
  document.body.append(view);
  $('tlsCgClose').onclick=close;
  $('tlsCgMode').onchange=e=>setMode(e.target.value);
  $('tlsCgCharacter').onchange=e=>{save();activeKey=e.target.value;setMeta();load();setStatus('Character selected.');};
  for(const id of ['tlsCgName','tlsCgPersonality','tlsCgSetting','tlsCgGenre','tlsCgRelationship'])$(id).addEventListener('change',()=>{setMeta();load();});
  $('tlsCgSend').onclick=send;$('tlsCgInput').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}};
  $('tlsCgNew').onclick=()=>{if(busy)return;if(!confirm('Start a new conversation with this character? The current chat will be cleared.'))return;entries=[];options=[];save();renderChat();setStatus('New conversation ready.');};
  // Conversation history stays behind the scenes; no on-screen transcript export.
  view.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  function receiveInitiative(name,text){
   if(!view||typeof text!=='string'||!text.trim())return;
   if(view.hidden)open(false);
   mode='custom';$('tlsCgMode').value='custom';
   const nameText=String(name||'').toLowerCase();
   const matched=Object.keys(presets).find(k=>presets[k].name.toLowerCase()===nameText);
   activeKey=matched||'custom';$('tlsCgCharacter').value=activeKey;
   if(!matched)$('tlsCgName').value=String(name||'Original character').slice(0,70);
   setMeta();load();entries.push({role:'assistant',text:text.trim().slice(0,900)});
   save();renderChat();setStatus('This character started the conversation. You can reply whenever you like.');
  }
  window.TLSConversationGenerator={open,close,receiveInitiative};
  console.info('TLS v2.9: integrated Conversation Generator ready');
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

