/* TLS v3.4: catalog-matched artwork, per-story color themes, safe startup, no story logic replacement. */
(()=>{'use strict';if(window.TLSV34)return;
const index=window.TLSV34ArtIndex||{};
const themes={romance:['#ff8ac6','#ac52ed','#36203b'],cyber:['#55daff','#a24cff','#0b294a'],detective:['#ecba85','#9c6bf3','#1b2239'],space:['#a2baff','#ac63fb','#151e48'],fantasy:['#caaaff','#62c9e8','#25224d'],survival:['#f3ac8b','#9e76c5','#202837']};
let lastStory='';let lastScene='';let changed=0;
const activeWorld=()=>{try{return typeof selected!=='undefined'?selected:null}catch(_){return null}};
function cover(w){return w&&index[w.id]?.path||null}
function theme(w){if(!w)return;
 const data=index[w.id];const tone=data?.tone||w.tone||'fantasy';const c=themes[tone]||themes.fantasy;
 const b=document.body;b.dataset.tlsStory=w.id;b.dataset.tlsStoryTone=tone;
 b.style.setProperty('--tls34-accent',c[0]);b.style.setProperty('--tls34-accent2',c[1]);b.style.setProperty('--tls34-dark',c[2]);
 const stage=document.getElementById('stage');if(stage){stage.dataset.tlsStoryTone=tone;stage.style.backgroundColor=c[2];}
}
function paintScene(){if(window.TLSVisuals?.paintScene)return;if(!document.body.classList.contains('playing'))return;
 const w=activeWorld();if(!w)return;theme(w);const image=cover(w);if(!image)return;
 const art=document.querySelector('#stage .scene-art');if(!art)return;
 const scene=art.dataset.sceneKey||'';const key=w.id+'|'+scene;
 if(key===lastScene)return;lastScene=key;
 art.style.backgroundImage='linear-gradient(180deg,#08132922,#0b112242 48%,#0a0a1b66 95%),url("'+image+'")';
 art.style.backgroundSize='cover';art.style.backgroundPosition='center 30%';
}
function paintCards(){for(const wrap of document.querySelectorAll('#storyGrid [data-story-id]')){
 const data=index[wrap.dataset.storyId];if(!data)continue;
 const poster=wrap.querySelector('.poster');if(poster){const bg='url("'+data.path+'")';if(poster.dataset.v34!==bg){poster.style.setProperty('background-image',bg,'important');poster.dataset.v34=bg;poster.style.backgroundPosition='center 30%';}}
 const card=wrap.querySelector('.story-card');if(card)card.dataset.bypass='1';
 }}
function cleanHome(){const hero=document.querySelector('.tls-home-hero');const entry=document.getElementById('entryOptions');
 if(hero&&entry&&entry.parentNode!==hero)hero.appendChild(entry);
 const dashboard=document.getElementById('tlsV30Dash'),continueBtn=document.getElementById('tlsV30Continue');
 if(continueBtn && entry && !entry.querySelector('.tls34-continue')){
  continueBtn.classList.add('tls34-continue');continueBtn.removeAttribute('id');
  // Preserve existing installed resume handler (bound by TLSV30) when moving the node.
  entry.prepend(continueBtn);
 }
 if(dashboard){dashboard.hidden=true;dashboard.style.display='none'}
 const misc=entry?.querySelector('.tls-menu-utility');if(misc&&!document.getElementById('tls34UpdateButton')){
  const btn=document.createElement('button');btn.id='tls34UpdateButton';btn.className='btn';btn.textContent='☁ Update Center';btn.type='button';btn.addEventListener('click',()=>window.TLSUpdateCenter?.open?.());misc.appendChild(btn);
 }
 const eyebrow=hero?.querySelector('.tls-eyebrow');if(eyebrow)eyebrow.textContent='NIGHTFALL · ANIME STORIES';
 document.title='NightFall — Interactive Anime Stories';
}
function installAIStatus(){const settings=document.querySelector('.tls-v28-model-settings,.tls-ai-settings');if(!settings||document.getElementById('tls34AIStatus'))return;
 const status=document.createElement('div');status.id='tls34AIStatus';status.setAttribute('role','status');
 const msg=document.createElement('p');msg.id='tls34AIMessage';
 const retry=document.createElement('button');retry.type='button';retry.textContent='Retry AI setup';retry.addEventListener('click',()=>window.TLSOfflineAI?.download?.());
 const cellular=document.createElement('button');cellular.type='button';cellular.textContent='Allow mobile-data download';cellular.addEventListener('click',()=>{try{localStorage.setItem('tls_v28_offline_ai_install_choice','allow')}catch(_){}window.TLSOfflineAI?.download?.()});
 status.append(msg,retry,cellular);settings.appendChild(status);
 function refresh(){const st=window.TLSOfflineAI?.modelStatus?.();const android=!!window.TLSOfflineNative;
  msg.textContent=!android?'Browser: conversations use the hosted AI.':st?.ready?'Offline conversation AI is installed and ready.':st?.downloading?(st.message||'Offline AI is downloading automatically…'):(st?.supported===false?'This app build does not support offline AI.':st?.message||'Waiting for an unmetered connection to download the offline AI (about 400 MB).');
  retry.hidden=!android||!!st?.ready||!!st?.downloading;
  let meter=true;try{meter=JSON.parse(window.TLSOfflineNative?.connectionInfo?.()||'{}').metered!==false}catch(_){}
  cellular.hidden=!android||!!st?.ready||!!st?.downloading||!meter;
  if(android&&st?.supported&&!st.ready&&!st.downloading){try{const net=JSON.parse(window.TLSOfflineNative.connectionInfo());if(net.connected&&!net.metered){window.TLSOfflineAI?.download?.()}}catch(_){}}
 }
 refresh();const timer=setInterval(refresh,4000);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
}
function recoverHome(){
 const b=document.body, profile=document.getElementById('playerProfile'), entry=document.getElementById('entryOptions');
 if(!profile||!entry||b.classList.contains('playing')||b.classList.contains('tls-setup-open')||!profile.classList.contains('hide'))return;
 const otherPanels=['storySelection','customStoryPanel','myStoriesPanel'];
 if(otherPanels.some(id=>document.getElementById(id)&&!document.getElementById(id).classList.contains('hide')))return;
 entry.classList.remove('hide');b.classList.add('tls-home-screen');
}
function boot(){cleanHome();recoverHome();paintCards();paintScene();installAIStatus();
 const grid=document.getElementById('storyGrid');if(grid){new MutationObserver(paintCards).observe(grid,{childList:true});}
 const bodyObs=new MutationObserver(()=>{const w=activeWorld();if(document.body.classList.contains('playing')&&w){if(lastStory!==w.id){lastStory=w.id;theme(w);lastScene='';}paintScene();}});
 bodyObs.observe(document.body,{attributes:true,attributeFilter:['class']});
 const art=document.querySelector('#stage .scene-art');if(art)new MutationObserver(()=>{lastScene='';paintScene()}).observe(art,{attributes:true,attributeFilter:['data-scene-key']});
 // Close the splash only after DOM and render are viable. A built-in fallback also prevents permanent blocking.
 requestAnimationFrame(()=>setTimeout(()=>window.TLSV34HideSplash?.(),500));
 document.getElementById('saveProfileBtn')?.addEventListener('click',()=>queueMicrotask(recoverHome));
 window.TLSV34={paintCards,paintScene,theme,recoverHome,hideSplash:()=>window.TLSV34HideSplash?.()};
  // This was never loaded by the legacy index, leaving the new artwork engine idle.
  if(!window.TLSVisuals&&!document.querySelector('script[data-nightfall-visuals]')){
    const artScript=document.createElement('script');artScript.src='/tls-v35-visuals.js?v=nightfall-scene-fix-2';
    artScript.dataset.nightfallVisuals='true';
    artScript.onerror=()=>console.warn('NightFall: scene artwork script was not installed');
    document.head.appendChild(artScript);
  }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();


/* NightFall cinematic player, original UI inspired by illustrated story RPGs.
 * Add this script after the existing game scripts. It uses the existing story,
 * save, voice, character-chat and artwork systems; it does not replace them.
 */
(()=>{'use strict';
  if(window.NightFallCinema)return;
  const $=id=>document.getElementById(id);
  const active=()=>document.body.classList.contains('playing')&&!$('game')?.classList.contains('hide');
  const world=()=>{try{return typeof selected==='undefined'?null:selected}catch(_){return null}};
  const progress=()=>{try{return typeof state==='undefined'?null:state}catch(_){return null}};
  const current=()=>{const w=world(),s=progress();return w&&s?(s.aiScenes?.[s.scene]||w.scenes?.[s.scene]||w.scenes?.start):null};
  const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node};
  let busy=false,mode='Do',fateOn=false,reader=false,imageOnly=false,playingVoice=false;
  let head,toolbar,composer,input,send,status,modeButton,rollButton,readerSheet,readerCopy,readerTitle,readerPlay;
  let legacyPanel=null,legacyField=null,legacyContinue=null,legacyGrow=null,growButton=null;
  let lastScene='',attached=false;
  try{fateOn=localStorage.getItem('nf_cinema_fate_v1')==='true'}catch(_){}

  function showStatus(message,isError=false){
    if(!status)return;status.textContent=message||'';status.classList.toggle('nf-error',!!isError);
  }
  function findLegacyAction(){
    if(legacyPanel?.isConnected&&legacyField?.isConnected&&legacyContinue?.isConnected)return true;
    legacyPanel=legacyField=legacyContinue=legacyGrow=null;
    for(const node of document.querySelectorAll('label,h2,h3,h4,strong,p,span,div')){
      if(node.children.length>3)continue;
      const direct=Array.from(node.childNodes).filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join(' ').trim();
      const label=direct||node.textContent.trim();
      if(!/^YOUR ACTION\s*[·•—:-]\s*SAY OR DO ANYTHING$/i.test(label))continue;
      let box=node;
      for(let depth=0;depth<5&&box;depth++,box=box.parentElement){
        if(box.id==='stage'||box.id==='game'||box.classList.contains('story-overlay'))break;
        const field=box.querySelector('textarea');
        const buttons=Array.from(box.querySelectorAll('button'));
        const next=buttons.find(b=>/continue story/i.test(b.textContent));
        if(field&&next){
          legacyPanel=box;legacyField=field;legacyContinue=next;
          legacyGrow=buttons.find(b=>/grow older/i.test(b.textContent))||null;
          box.classList.add('nf-legacy-action-hidden');
          if(growButton)growButton.hidden=!legacyGrow;
          console.info('NightFall: merged duplicate action panels');
          return true;
        }
      }
    }
    if(growButton)growButton.hidden=true;
    return false;
  }
  function textFromChoice(button){
    return Array.from(button.childNodes).filter(node=>node.nodeType===Node.TEXT_NODE)
      .map(node=>node.textContent).join(' ').trim()||button.textContent.trim();
  }
  let speechGeneration=0;
  function voiceEnabled(){try{return localStorage.getItem('tls_auto_dialogue_voice_v1')!=='false'}catch(_){return true}}
  function stopVoice(){
    speechGeneration++;
    try{window.TLSVoiceNative?.stop?.()}catch(_){}
    try{window.speechSynthesis?.cancel?.()}catch(_){}
    playingVoice=false;if(readerPlay)readerPlay.textContent='▶ Listen';
  }
  function sceneSegments(s=current()){
    if(!s)return [];
    const mood=String(s.mood||world()?.genre||'natural');
    const segments=[];
    if(String(s.text||'').trim())segments.push({speaker:'Narrator',text:String(s.text).trim().slice(0,950),mood:'narration',gender:''});
    const dialogue=Array.isArray(s.dialogue)?s.dialogue.filter(d=>d&&d.speaker&&d.text).slice(0,4):[];
    const opening=String(s.line||'').trim();
    if(opening&&!dialogue.some(d=>String(d.text).trim()===opening))segments.push({speaker:String(s.speaker||'Character').slice(0,60),text:opening.slice(0,320),mood,gender:String(s.gender||s.speakerGender||'')});
    for(const d of dialogue)segments.push({speaker:String(d.speaker).slice(0,60),text:String(d.text).slice(0,320),mood:String(d.emotion||mood).slice(0,70),gender:String(d.gender||'')});
    return segments;
  }
  function speakSegments(raw){
    const segments=(Array.isArray(raw)?raw:[]).filter(x=>x&&String(x.text||'').trim()).slice(0,6);
    stopVoice();if(!segments.length)return;
    const generation=speechGeneration;
    const rate=typeof voicePrefs!=='undefined'?voicePrefs.rate:0.96;
    const pitch=typeof voicePrefs!=='undefined'?voicePrefs.pitch:1;
    const native=window.TLSVoiceNative;
    // Newer APKs render each voice sequentially in the embedded neural engine.
    if(typeof native?.speakScene==='function'){
      try{native.speakScene(JSON.stringify(segments),rate,pitch);playingVoice=true;if(readerPlay)readerPlay.textContent='■ Stop';return}catch(e){console.warn('NightFall native voice queue:',e)}
    }
    // Earlier APKs have only a one-line native bridge. Browser speech can
    // queue distinct speakers in turn without cutting each other off.
    const synth=window.speechSynthesis;
    if(synth&&typeof SpeechSynthesisUtterance==='function'){
      const voices=synth.getVoices?.()||[];
      const english=voices.filter(v=>/^en(-|_)/i.test(v.lang));
      const chosen=english.filter(v=>v.localService!==false);
      const pool=chosen.length?chosen:english;
      const stableHash=name=>[...String(name)].reduce((a,c)=>(a*33+c.charCodeAt(0))>>>0,7);
      let index=0;
      const next=()=>{
        if(generation!==speechGeneration)return;
        if(index>=segments.length){playingVoice=false;if(readerPlay)readerPlay.textContent='▶ Listen';return}
        const segment=segments[index++],msg=new SpeechSynthesisUtterance(segment.text);
        const narrator=segment.speaker.toLowerCase()==='narrator';
        const selectedVoice=pool.length?pool[(narrator?0:1+stableHash(segment.speaker))%pool.length]:null;
        if(selectedVoice)msg.voice=selectedVoice;
        msg.rate=narrator?Math.min(rate,0.97):rate;msg.pitch=narrator?Math.max(.85,pitch-.09):pitch;
        msg.onend=next;msg.onerror=next;try{synth.speak(msg)}catch(e){console.warn('NightFall browser voice:',e);next()}
      };
      playingVoice=true;if(readerPlay)readerPlay.textContent='■ Stop';next();return;
    }
    // Compatibility fallback for installed APKs without a queue interface.
    if(typeof native?.speakCharacter==='function'){
      const last=segments.findLast(x=>x.speaker!=='Narrator')||segments[0];
      try{native.speakCharacter(last.text,last.speaker,last.mood||'natural',last.gender||'',rate,pitch);
        playingVoice=true;if(readerPlay)readerPlay.textContent='■ Stop';return}catch(e){console.warn('NightFall character voice:',e)}
    }
    showStatus('Voice playback is unavailable on this device.',true);
  }
  function playVoice(){
    if(playingVoice){stopVoice();return}
    speakSegments(sceneSegments());
  }
  function speakCharacter(text,speaker,mood='natural',gender=''){
    if(!voiceEnabled())return;
    speakSegments([{speaker:String(speaker||'Character'),text:String(text||''),mood,gender}]);
  }
  function updateReader(){
    const s=current(),w=world();if(!s)return;
    const voices=Array.isArray(s.dialogue)&&s.dialogue.length?s.dialogue.map(d=>d.speaker+': '+d.text).join('\n'):s.line;
    if(readerCopy)readerCopy.textContent=[s.text,voices].filter(Boolean).join('\n\n');
    if(readerTitle)readerTitle.textContent='NARRATOR · '+String(w?.title||'NIGHTFALL').toUpperCase();
  }
  function toggleReader(force){
    reader=typeof force==='boolean'?force:!reader;
    if(reader)imageOnly=false;
    document.body.classList.toggle('nf-reader-mode',reader);
    document.body.classList.toggle('nf-image-only',imageOnly);
    if(readerSheet)readerSheet.hidden=!reader;
    updateReader();if(!reader)stopVoice();
  }
  function toggleImage(){
    imageOnly=!imageOnly;reader=false;stopVoice();
    document.body.classList.toggle('nf-image-only',imageOnly);
    document.body.classList.remove('nf-reader-mode');
    if(readerSheet)readerSheet.hidden=true;
  }
  function updateSceneUI(){
    if(!active())return;
    const s=current(),w=world(),p=progress();if(!s||!w||!p)return;
    const key=w.id+'|'+p.scene;
    findLegacyAction();
    const newBeat=key!==lastScene;if(newBeat){lastScene=key;stopVoice();showStatus('');}
    const title=head?.querySelector('.nf-cinema-title');if(title)title.textContent=s.label||s.title||w.title;
    const count=head?.querySelector('.nf-cinema-count');if(count)count.textContent=String((Number(p.count)||0)+1);
    const dialogue=$('nfCinemaDialogue');
    if(dialogue){
      const lines=Array.isArray(s.dialogue)?s.dialogue.filter(d=>d&&d.speaker&&d.text).slice(0,4):[];
      dialogue.replaceChildren();dialogue.hidden=!lines.length;
      for(const line of lines){
        const row=el('div','nf-dialogue-line');
        row.append(el('span','nf-dialogue-speaker',String(line.speaker).slice(0,60)),el('p','nf-dialogue-text',String(line.text).slice(0,300)));
        dialogue.append(row);
      }
      if(document.body.classList.contains('nf-has-dialogue')!==!!lines.length)document.body.classList.toggle('nf-has-dialogue',!!lines.length);
    }
    updateReader();
    if(newBeat&&voiceEnabled()){
      setTimeout(()=>{if(active()&&lastScene===key)speakSegments(sceneSegments())},70);
    }
  }
  function setMode(next){
    mode=next;modeButton.textContent=mode+' ▾';
    input.placeholder=mode==='Do'?'What do you do next?':mode==='Say'?'What do you say?':'Guide how the narrator tells this story…';
    input.setAttribute('aria-label',input.placeholder);
  }
  function choicesFor(text,raw){
    let options=[];
    if(Array.isArray(raw?.choices))options=raw.choices.map(c=>typeof c==='string'?c:c?.label).filter(c=>typeof c==='string'&&c.trim());
    if(!options.length){
      const matches=[...String(text||'').matchAll(/(?:^|\n)\s*(?:OPTION|CHOICE)\s*[1-4]\s*:\s*([^\n]+)/gi)];
      options=matches.map(m=>m[1].trim());
    }
    const original=current();
    const who=String(original?.speaker||'the other character').replace(/[^a-zA-Z0-9 .'-]/g,'').slice(0,55);
    const where=String(original?.label||'the area').replace(/[^a-zA-Z0-9 .'-]/g,'').slice(0,55);
    const fallback=[`Ask ${who} what happens next`,`Examine the changes around ${where}`,'Take a cautious, different approach','Act immediately on what you noticed'];
    return [...new Set([...options,...fallback].map(s=>String(s).replace(/^(?:[-*]|\d+[.)])\s*/,'').trim()).filter(Boolean))].slice(0,4);
  }
  function parseLocal(raw){
    const value=(typeof tlsParseGeneratedText==='function'?tlsParseGeneratedText(raw):String(raw||'')).trim();
    const take=(field)=>{const match=value.match(new RegExp('(?:^|\\n)\\s*'+field+'\\s*:\\s*([^\\n]+)','i'));return match?.[1]?.trim()||''};
    let narrative=value.match(/(?:^|\n)\s*NARRATIVE\s*:\s*([\s\S]*?)(?=\n\s*(?:DIALOGUE|OPTION|CHOICE)\s*[1-4]\s*:|$)/i)?.[1]?.trim();
    if(!narrative)narrative=value.replace(/(?:^|\n)\s*(?:LINE|SPEAKER|OPTION\s*[1-4]|CHOICE\s*[1-4])\s*:[^\n]*/gi,'').trim();
    narrative=narrative.replace(/\n\s*(?:OPTION|CHOICE)\s*[1-4]\s*:[^\n]*/gi,'').trim();
    const dialogue=[...value.matchAll(/(?:^|\n)\s*DIALOGUE\s*[1-4]\s*:\s*([^|:\n]{1,60})\s*[|:]\s*([^\n]+)/gi)]
      .map(m=>({speaker:m[1].trim(),text:m[2].trim()})).slice(0,4);
    return {speaker:take('SPEAKER'),line:take('LINE'),narrative,dialogue,choices:choicesFor(value,null).map(label=>({label}))};
  }
  function contextFor(action,chosenMode,roll){
    const w=world(),p=progress(),s=current();
    return {
      story:w.title,genre:w.genre,hero:w.hero,scene:p.scene,current:s,
      history:(p.history||[]).slice(0,12),recentDecisions:(p.path||[]).slice(-8),
      inventory:(p.inventory||[]).slice(0,15),power:p.power,focus:p.focus,
      availableScenes:Object.keys(w.scenes||{}).slice(0,40),
      audience:typeof tlsAudience==='function'?tlsAudience():{},
      action:action.slice(0,500),actionMode:chosenMode,
      direction:String(p.nfDirectorNote||'').slice(0,500),
      recentMemory:(p.nfMemories||[]).slice(-18),roll
    };
  }
  async function requestBeat(action,chosenMode,roll){
    const c=contextFor(action,chosenMode,roll);
    const generateOffline=async()=>{
      if(!window.TLSOfflineAI?.generate)throw Error('The offline story model is not installed. Install it in Settings, or choose online text AI.');
      const model=window.TLSOfflineAI.modelStatus?.();
      if(model&&model.ready===false)throw Error('Offline story AI is not ready. Install its text model in Settings, or use online story AI.');
      const system='Narrate a living original anime adventure. The PLAYER ACTION must happen now in a NEW scene; never rewrite the introduction or choose extra actions for the player. Characters have independent motives, distinctive natural speech and emotional reactions; no canned filler or repeated lines. Remember names, promises, outfits and facts. Write 3 vivid sentences and 2 short conversational replies. Format exactly SPEAKER:, LINE:, NARRATIVE:, DIALOGUE1: Name | words, DIALOGUE2: Name | words, OPTION1:, OPTION2:, OPTION3:, OPTION4:. Options are concrete actions without spoilers. Respect age and content preferences.';
      const prompt=typeof tlsLocalChatPrompt==='function'?tlsLocalChatPrompt(system,JSON.stringify(c).slice(0,1900)):(system+'\n'+JSON.stringify(c));
      const raw=await window.TLSOfflineAI.generate(prompt,220);
      return parseLocal(raw);
    };
    // The owner explicitly chose cloud-first generation for responsive scenes.
    // Preserve offline play when the connection is unavailable.
    const online=typeof navigator!=='undefined'&&navigator.onLine!==false;
    if(!online)return generateOffline();
    // Keep older hosted /api/story deployments compatible until the new action
    // endpoint is deployed. The new endpoint also receives the action directly.
    const context={...c,current:{...c.current,text:String(c.current?.text||'').slice(0,1300)+
      '\n\nPLAYER ACTION JUST TAKEN ('+chosenMode+'): '+action},
      history:[...c.history,'Player '+chosenMode+': '+action],
      recentDecisions:[...c.recentDecisions,{from:c.scene,choice:chosenMode+': '+action}]};
    const path=typeof tlsApiPath==='function'?tlsApiPath('/api/story'):'/api/story';
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),25000);
    let response;
    try{response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(context),signal:controller.signal});}
    catch(e){
      const model=window.TLSOfflineAI?.modelStatus?.();
      if(model?.ready===true&&navigator.onLine===false)return generateOffline()
      if(e?.name==='AbortError')throw Error('Online story generation timed out. Your action was not lost.');throw e
    }
    finally{clearTimeout(timeout)}
    const data=await response.json().catch(()=>({}));
    if(!response.ok){
      const model=window.TLSOfflineAI?.modelStatus?.();
      if(model?.ready===true&&navigator.onLine===false)return generateOffline()
      throw Error(String(data.error||'Online story generation unavailable.').slice(0,180));
    }
    return data;
  }
  async function actionTurn(action,chosenMode='Do'){
    if(busy||!active()||!world()||!progress()||!current())return;
    action=String(action||'').trim().slice(0,500);
    if(!action)return showStatus('Type an action or choose a story option.',true);
    const p=progress();
    if(chosenMode==='Direct'){
      p.nfDirectorNote=action;try{saveProgress()}catch(_){}
      showStatus('Director instruction saved for the next story turn.');return;
    }
    // Newer Life Story builds already have a working age/action engine. Reuse
    // that path rather than running a second competing AI generator on top.
    if(findLegacyAction()){
      if(legacyContinue.disabled)return showStatus('The life-story engine is still working. Wait for its current turn.',true);
      legacyField.value=chosenMode==='Say'?'"'+action+'"':action;
      legacyField.dispatchEvent(new Event('input',{bubbles:true}));
      showStatus('Continuing your life story…');
      legacyContinue.click();input.value='';return;
    }
    busy=true;send.disabled=true;input.disabled=true;document.body.classList.add('nf-generating');
    const originalScene=p.scene,previous=current();
    let roll=null;
    if(fateOn){const die=1+Math.floor(Math.random()*20);roll={die,dc:11,outcome:die>=11?'success':'setback'};}
    const cloud=typeof navigator!=='undefined'&&navigator.onLine!==false;
    showStatus(roll?'Fate: '+roll.die+'/20 · '+roll.outcome+' · '+(cloud?'Online':'Offline')+' AI is writing…':(cloud?'Online AI is writing the next scene…':'Offline AI is writing the next scene…'));
    try{
      const data=await requestBeat(action,chosenMode,roll);
      if(progress()!==p||p.scene!==originalScene)throw Error('The story changed during generation; please retry your action.');
      const narrative=String(data.narrative||data.text||'').trim().slice(0,1800);
      if(narrative.length<35)throw Error('The AI did not create a full next scene. Your current scene is unchanged.');
      if(narrative===String(previous?.text||'').trim())throw Error('The AI repeated the old scene. Retry this turn.');
      const nextId='nf-ai-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
      const labels=choicesFor(narrative,data);
      const nextScene={label:String(data.label||previous?.label||'NEW SCENE').slice(0,90),
        title:String(data.title||('Scene '+((Number(p.count)||0)+2))).slice(0,110),
        speaker:String(data.speaker||previous?.speaker||'Narrator').slice(0,70),
        line:String(data.line||'').slice(0,320),text:narrative,
        dialogue:Array.isArray(data.dialogue)?data.dialogue.filter(d=>d&&typeof d.speaker==='string'&&typeof d.text==='string').slice(0,4).map(d=>({speaker:d.speaker.slice(0,60),text:d.text.slice(0,320),emotion:String(d.emotion||'').slice(0,50)})):[],
        mood:previous?.mood||world().tone,
        choices:labels.map((label,i)=>[String(i+1),label,nextId])};
      p.aiScenes=p.aiScenes||{};p.aiScenes[nextId]=nextScene;
      p.path=Array.isArray(p.path)?p.path:[];
      p.path.push({from:originalScene,to:nextId,choice:chosenMode+': '+action});p.path=p.path.slice(-80);
      p.nfMemories=Array.isArray(p.nfMemories)?p.nfMemories:[];
      p.nfMemories.push({action:chosenMode+': '+action,result:narrative.slice(0,340),dialogue:nextScene.dialogue.map(d=>d.speaker+': '+d.text).join(' | ').slice(0,640),scene:nextId});
      p.nfMemories=p.nfMemories.slice(-60);
      p.aiHistory=Array.isArray(p.aiHistory)?p.aiHistory:[];
      p.aiHistory.push({scene:nextId,at:Date.now(),line:nextScene.line});p.aiHistory=p.aiHistory.slice(-35);
      p.lastDecision={from:originalScene,to:nextId,choice:action,at:Date.now()};p.lastTransition='';
      p.scene=nextId;p.count=(Number(p.count)||0)+1;
      try{addLog(chosenMode+': '+action)}catch(_){}
      try{render()}catch(e){p.scene=originalScene;throw e}
      input.value='';toggleReader(false);
      showStatus(roll?'Fate rolled '+roll.die+'/20 · '+roll.outcome:'');
    }catch(e){console.warn('NightFall action did not advance:',e);showStatus(String(e?.message||e).slice(0,180),true);}
    finally{busy=false;send.disabled=false;input.disabled=false;document.body.classList.remove('nf-generating');}
  }
  function makeButton(label,role,handler){const b=el('button','nf-cinema-tool',label);b.type='button';b.dataset.role=role;b.addEventListener('click',handler);return b;}
  function attach(){
    if(attached)return;
    const stage=$('stage'),overlay=stage?.querySelector('.story-overlay'),choices=$('choices');
    if(!stage||!overlay||!choices)return;attached=true;
    head=el('div','nf-cinema-header');head.id='nfCinemaHeader';
    const back=makeButton('‹','back',()=>$('libraryBtn')?.click());back.setAttribute('aria-label','Back to library');
    const title=el('div','nf-cinema-title','NIGHTFALL');const count=el('span','nf-cinema-count','1');
    head.append(back,title,el('span','nf-cinema-scene-label','SCENE'),count);stage.append(head);
    const modeRow=el('div','nf-cinema-composer');modeRow.id='nfCinemaComposer';
    modeButton=makeButton('Do ▾','mode',()=>{const opts=['Do','Say','Direct'];setMode(opts[(opts.indexOf(mode)+1)%opts.length])});
    input=el('input','nf-cinema-input');input.type='text';input.maxLength=500;input.autocomplete='off';input.placeholder='What do you do next?';input.setAttribute('aria-label',input.placeholder);
    input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();actionTurn(input.value,mode)}});
    rollButton=makeButton(fateOn?'⚄ On':'⚄ Off','fate',()=>{fateOn=!fateOn;rollButton.textContent=fateOn?'⚄ On':'⚄ Off';try{localStorage.setItem('nf_cinema_fate_v1',String(fateOn))}catch(_){}showStatus(fateOn?'Fate rolls enabled for generated actions.':'Fate rolls disabled.');});
    rollButton.setAttribute('aria-label','Toggle optional dice rolls');
    send=makeButton('➤','send',()=>actionTurn(input.value,mode));send.setAttribute('aria-label','Generate next story scene');
    modeRow.append(modeButton,input,rollButton,send);
    growButton=makeButton('⏳ Grow','grow',()=>{
      if(findLegacyAction()&&legacyGrow&&!legacyGrow.disabled){legacyGrow.click();showStatus('Advancing to the next life stage…')}
    });
    growButton.hidden=true;modeRow.insertBefore(growButton,send);
    status=el('p','nf-cinema-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    stage.append(modeRow,status);
    toolbar=el('nav','nf-cinema-toolbar');toolbar.id='nfCinemaToolbar';toolbar.setAttribute('aria-label','Story controls');
    toolbar.append(
      makeButton('◈ Scene','scene',toggleImage),
      makeButton('☷ Text','text',()=>toggleReader()),
      makeButton('↻ Replay','replay',playVoice),
      makeButton('♡ Chat','chat',()=>{if(window.TLSConversationGenerator?.open)window.TLSConversationGenerator.open(true);else showStatus('Character conversation is still loading.',true)}),
      makeButton('☰ Menu','menu',()=>$('gameMenuBtn')?.click())
    );stage.append(toolbar);
    const reveal=makeButton('Show controls','reveal',toggleImage);reveal.id='nfCinemaReveal';stage.append(reveal);
    readerSheet=el('section','nf-cinema-reader');readerSheet.id='nfCinemaReader';readerSheet.hidden=true;
    readerTitle=el('div','nf-reader-speaker','NARRATOR');readerCopy=el('div','nf-reader-text');
    readerPlay=makeButton('▶ Listen','listen',playVoice);const readerClose=makeButton('✕','close',()=>toggleReader(false));
    const readerHead=el('div','nf-reader-head');readerHead.append(readerTitle,readerPlay,readerClose);
    readerSheet.append(readerHead,readerCopy);stage.append(readerSheet);
    stage.addEventListener('click',event=>{
      if(reader&&event.target.closest('.scene-art'))playVoice();
      if(imageOnly&&event.target.closest('.scene-art'))toggleImage();
    });
    choices.addEventListener('click',event=>{
      const button=event.target.closest('button.choice');
      const p=progress();if(!button||!p||!String(p.scene).startsWith('nf-ai-'))return;
      // In AI-generated scenes, choices are prompts for NEW beats, not branches
      // back into the same scene. Capture before the legacy button handler runs.
      event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
      actionTurn(textFromChoice(button),'Do');
    },true);
    const ai=$('aiBtn');if(ai)ai.onclick=()=>actionTurn('Let the next story beat happen naturally, respecting the last choice.','Do');
    const dialogueHost=el('div','nf-cinema-dialogue');dialogueHost.id='nfCinemaDialogue';dialogueHost.hidden=true;
    overlay.insertBefore(dialogueHost,choices);
    const narrative=$('narrative');if(narrative)new MutationObserver(updateSceneUI).observe(narrative,{childList:true,subtree:true,characterData:true});
    new MutationObserver(findLegacyAction).observe(stage,{childList:true,subtree:true});
    new MutationObserver(()=>{if(!active()){stopVoice();toggleReader(false);imageOnly=false;document.body.classList.remove('nf-image-only');lastScene=''}else updateSceneUI();}).observe(document.body,{attributes:true,attributeFilter:['class']});
    window.NightFallCinema={generate:actionTurn,showReader:toggleReader,toggleImage,speakCharacter,stopVoice,version:'1.1'};
    updateSceneUI();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})();
