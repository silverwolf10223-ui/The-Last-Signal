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
function paintScene(){if(!document.body.classList.contains('playing'))return;
 const w=activeWorld();if(!w)return;theme(w);
 // Never paint the story cover over a different scene while online art loads.
 window.TLSVisuals?.paintScene?.();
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
  const unsupported=!android||st?.supported===false;
  msg.textContent=unsupported?'This version uses online story AI. Offline-model installation is not supported by this APK.':st?.ready?'Offline conversation AI is installed and ready.':st?.downloading?(st.message||'Offline AI is downloading automatically…'):(st?.message||'Waiting for an unmetered connection to download the offline AI (about 400 MB).');
  const offlineControls=document.querySelector('.tls-ai-mode-control');
  if(offlineControls){
   for(const id of ['tlsDownloadModel','tlsImportModel']){const control=document.getElementById(id);if(control)control.hidden=unsupported}
   const link=offlineControls.querySelector('a[href*="huggingface.co"]');if(link)link.hidden=unsupported;
   for(const p of offlineControls.querySelectorAll('p.settings-note'))if(p.id!=='tlsLocalModelStatus')p.hidden=unsupported;
   const caption=offlineControls.querySelector('label[for="tlsOnlineAiToggle"] small');if(caption)caption.textContent=unsupported?'Hosted AI is available; the offline model requires another APK build.':'Off = free AI on your phone · On = hosted AI with API credits';
  }
  const extra=document.querySelector('.tls-ai-settings > p.settings-note');if(extra&&unsupported)extra.textContent='Online AI generates story text. Scene paintings are handled separately by the scene artwork engine.';
  const oldScenery=document.querySelector('.tls-v27-settings');if(oldScenery)oldScenery.hidden=true;
  const summary=document.getElementById('settingsProfileSummary');
  const age=(()=>{try{return typeof state!=='undefined'?state?.nfLife?.age:null}catch(_){return null}})();
  if(summary&&age!==null&&age!==undefined)summary.textContent=summary.textContent.replace(/\s*·\s*Current story age:\s*\d+/, '')+' · Current story age: '+age;
  const oldSetup=document.querySelector('.tls-v28-model-settings');if(oldSetup)oldSetup.hidden=unsupported;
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
    const artScript=document.createElement('script');artScript.src='/tls-v35-visuals.js?v=nf-room-8412';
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
  // Back/exit invalidates pending generations so they cannot repaint a hidden
  // story or race with a newly reopened saved playthrough.
  let storyEpoch=0;
  const pendingControllers=new Set();
  let head,toolbar,composer,input,send,status,modeButton,rollButton,readerSheet,readerCopy,readerTitle,readerPlay;
  let legacyPanel=null,legacyField=null,legacyContinue=null,legacyGrow=null,growButton=null;
  let lastScene='',attached=false;
  // Optional RPG dice are no longer part of story generation.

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
          legacyGrow=buttons.find(b=>/grow older|age\s*\+\s*1\s*year/i.test(b.textContent))||null;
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
  function spokenOnly(value){
    // NPC stage directions belong in the emotion field, not the spoken caption.
    return String(value||'').replace(/^(?:\s*\*[^*\n]{2,65}\*\s*)+/g,'').trim();
  }
  function sceneSegments(s=current()){
    if(!s)return [];
    const mood=String(s.mood||world()?.genre||'natural');
    const segments=[];
    const latest=typeof tlsVisibleSceneBeat==='function'?tlsVisibleSceneBeat(s):String(s.text||'');
    if(latest.trim())segments.push({speaker:'Narrator',text:latest.trim().slice(0,265),mood:'narration',gender:''});
    const dialogue=Array.isArray(s.dialogue)?s.dialogue.filter(d=>d&&d.speaker&&d.text).slice(-4):[];
    const opening=spokenOnly(s.line);
    if(opening&&!dialogue.length)segments.push({speaker:String(s.speaker||'Character').slice(0,60),text:opening.slice(0,220),mood,gender:String(s.gender||s.speakerGender||'')});
    for(const d of dialogue)segments.push({speaker:String(d.speaker).slice(0,60),text:spokenOnly(d.text).slice(0,220),mood:String(d.emotion||mood).slice(0,70),gender:String(d.gender||'')});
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
    // Existing NightFall APKs already have the neural character bridge but no
    // scene-queue bridge. Use local browser narration then the neural character
    // voice; do not generate four long clips or block the next story turn.
    if(typeof native?.speakCharacter==='function'){
      const character=segments.findLast(x=>x.speaker.toLowerCase()!=='narrator');
      const narrator=segments.find(x=>x.speaker.toLowerCase()==='narrator');
      const speakNative=segment=>{if(generation!==speechGeneration||!segment)return;
        try{native.speakCharacter(segment.text,segment.speaker,segment.mood||'natural',segment.gender||'',rate,pitch)}
        catch(e){console.warn('NightFall character voice:',e)}
      };
      playingVoice=true;if(readerPlay)readerPlay.textContent='■ Stop';
      if(narrator&&character&&window.speechSynthesis&&typeof SpeechSynthesisUtterance==='function'){
        const synth=window.speechSynthesis,voice=synth.getVoices?.().find(v=>/^en(-|_)/i.test(v.lang)&&v.localService!==false);
        const utterance=new SpeechSynthesisUtterance(narrator.text.slice(0,225));
        if(voice)utterance.voice=voice;
        utterance.rate=Math.min(rate,1.1);utterance.pitch=Math.max(.85,pitch-.07);
        utterance.onend=()=>speakNative(character);utterance.onerror=()=>speakNative(character);
        try{synth.speak(utterance)}catch(_){speakNative(character)}
      }else speakNative(character||narrator);
      return;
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
    const voices=Array.isArray(s.dialogue)&&s.dialogue.length?s.dialogue.slice(-4).map(d=>d.speaker+': '+spokenOnly(d.text)).join('\n'):spokenOnly(s.line);
    if(readerCopy)readerCopy.textContent=[typeof tlsVisibleSceneBeat==='function'?tlsVisibleSceneBeat(s):s.text,voices].filter(Boolean).join('\n\n');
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
    const key=w.id+'|'+p.scene+'|'+(p.lastDecision?.at||'start')+'|'+(p.count||0);
    findLegacyAction();
    const newBeat=key!==lastScene;if(newBeat){lastScene=key;stopVoice();showStatus('');}
    const title=head?.querySelector('.nf-cinema-title');if(title)title.textContent=s.label||s.title||w.title;
    const count=head?.querySelector('.nf-cinema-count');if(count)count.textContent=String((Number(p.count)||0)+1);
    const actionEcho=$('nfCinemaActionEcho');
    // Player actions stay in the save and transcript, but are integrated into
    // narration rather than repeated as a separate "You:" line.
    if(actionEcho){actionEcho.textContent='';actionEcho.hidden=true}
    const dialogue=$('nfCinemaDialogue');
    if(dialogue){
      const lines=Array.isArray(s.dialogue)?s.dialogue.filter(d=>d&&d.speaker&&d.text).slice(-4):[];
      dialogue.replaceChildren();dialogue.hidden=!lines.length;
      for(const line of lines){
        const row=el('div','nf-dialogue-line');
        row.append(el('span','nf-dialogue-speaker',String(line.speaker).slice(0,60)),el('p','nf-dialogue-text',spokenOnly(line.text).slice(0,300)));
        dialogue.append(row);
      }
      if(document.body.classList.contains('nf-has-dialogue')!==!!lines.length)document.body.classList.toggle('nf-has-dialogue',!!lines.length);
    }
    const box=$('choices');
    if(box&&s.nfCanContinue&&!box.querySelector('.nf-continue-story')){
      const continueButton=el('button','nf-continue-story','Continue story →');continueButton.type='button';
      continueButton.onclick=()=>actionTurn('Let the next story beat happen naturally, respecting the last choice.','Do');
      box.append(continueButton);
    }
    updateReader();
    if(newBeat&&voiceEnabled()){
      setTimeout(()=>{if(active()&&lastScene===key)speakSegments(sceneSegments())},70);
    }
  }
  function setMode(next){
    mode=next;modeButton.textContent=mode+' ▾';
    input.placeholder=mode==='Do'?'What do you do next?':mode==='Say'?'What do you say?':'Change the world or move the plot forward…';
    input.setAttribute('aria-label',input.placeholder);
  }
  function choicesFor(text,raw,sceneHint=null){
    let options=[];
    if(Array.isArray(raw?.choices))options=raw.choices.map(c=>typeof c==='string'?c:c?.label).filter(c=>typeof c==='string'&&c.trim());
    if(!options.length){
      const matches=[...String(text||'').matchAll(/(?:^|\n)\s*(?:OPTION|CHOICE)\s*[1-4]\s*:\s*([^\n]+)/gi)];
      options=matches.map(m=>m[1].trim());
    }
    const original=sceneHint||current(),setting=String(original?.text||'')+' '+String(original?.line||'');
    const candidate=String(original?.speaker||'').split('·')[0].trim().replace(/[^a-zA-Z .'-]/g,'').slice(0,40);
    const who=/^(?:you|your|player|narrator|someone|character|unknown)?$/i.test(candidate)?'':candidate;
    // Chapter/age labels describe time, not a physical place. Never insert them
    // into choice text as though they were a hallway, school, or city.
    const danger=/scream|threat|chase|attack|danger|weapon|escape|emergency|panic|fight|footsteps|fire|siren/i.test(setting);
    const school=/school|classroom|teacher|locker|classmate|playground|homework/i.test(setting);
    const conversation=!!who||/asks?|repl(?:y|ies)|conversation|quietly|whispers?|argue|tell me/i.test(setting);
    const fallback=danger?
      ['Move away from the immediate danger','Warn the people beside you','Check the source of the disturbance','Stay close and work out a plan']:
      school?['Speak to someone nearby','Go toward the classroom','Pause and see what happens','Ask what everyone is discussing']:
      conversation?[who?`Ask ${who} to explain`: 'Ask for an explanation','Say what you really think',who?`Watch ${who}'s reaction`:'Watch how everyone reacts','Let the conversation unfold']:
      ['Look closer at what just changed','Speak to someone nearby','Take a careful step forward','Wait and see what happens'];
    const clean=s=>String(s).replace(/^(?:[-*]|\d+[.)])\s*/,'')
      .split(/\s+(?:→|⇒|—|\(result:|\(outcome:)/i)[0]
      .replace(/\s+(?:and (?:discover|find out|learn|realize) (?:that |how )).*/i,'')
      .trim().slice(0,125);
    const sensible=s=>s&&!/\b(?:teen years|childhood|chapter\s*\d|age\s*\d|new scene)\b/i.test(s)
      && !/\b(?:answer|tell|ask|follow|protect|help|comfort)\s+you\b/i.test(s)
      && !/\b(?:result|outcome|will happen|you discover that)\b/i.test(s)
      && !['spaceship','starship','dragon','castle','tavern','spacesuit','magic portal','battlefield','hospital','classroom','rooftop']
        .some(place=>s.toLowerCase().includes(place)&&!setting.toLowerCase().includes(place));
    const result=[...new Set([...options.map(clean).filter(sensible),...fallback.map(clean)].filter(Boolean))].slice(0,4);
    // Shuffle once when the scene is created; the saved scene keeps its order.
    for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}
    return result;
  }
  function decisionCadence(action,previousQuiet,urgentDecision){
    const natural=/^Let the next story beat happen naturally/i.test(String(action||''));
    const quietBeats=natural?(Number(previousQuiet)||0)+1:0;
    const showChoices=quietBeats>=2||(quietBeats>=1&&urgentDecision);
    return {quietBeats,showChoices};
  }
  function shortNarration(value){
    const input=String(value||'').replace(/\s+/g,' ').trim();
    // Quoted player speech can contain multiple sentences. Keep it as one
    // beat so the NPC's reaction is not truncated.
    const roleplay=input.match(/^([^“]{1,90} says,\s*“[^”]{1,300}”)\s*(.*)$/);
    if(roleplay){
      const follow=(roleplay[2].match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[]).slice(0,2).join(' ').trim();
      return (roleplay[1]+' '+follow).trim().slice(0,600);
    }
    const parts=input.match(/[^.!?]+[.!?]+(?:[”"'](?=\s|$))?|[^.!?]+$/g)||[input];
    let result='';for(const sentence of parts){
      if(result&&((result+' '+sentence).length>390||result.split(/[.!?]+/).length>2))break;
      result+=(result?' ':'')+sentence.trim();
    }
    return (result||input).slice(0,430);
  }
  function playerActionLabel(action,chosenMode){
    const raw=String(action||'').trim().replace(/^\*+|\*+$/g,'').trim();
    if(chosenMode==='Direct')return 'OUT-OF-STORY DIRECTOR CHANGE (never spoken or performed by the player): '+raw;
    const npcOrder=/\b(?:tell|told|ask|asked|order|ordered|instruct|instructed|signal|signaled|shout|shouted|yell|yelled)\s+(?:the\s+|my\s+)?(?:her|him|them|[A-Za-z][A-Za-z'-]+)\s+to\b/i.test(raw)||
      /^\s*(?:hey\s+)?[A-Z][A-Za-z'-]{1,40}\s*[,!:]\s*(?:shoot|fire|unload|reload|aim|cover|drive|run|move|follow|attack|help|stop)\b/i.test(raw);
    return (chosenMode==='Say'?'PLAYER SPOKE THESE EXACT WORDS: ':npcOrder?'PLAYER ACTION AND SPOKEN ORDER TO AN NPC (the NPC owns the ordered act): ':'PLAYER ATTEMPTED THIS EXACT ACTION: ')+raw;
  }
  function playerActionAnchor(action,chosenMode){
    if(chosenMode==='Direct')return '';
    const raw=String(action||'').trim();
    if(!raw)return '';
    // The player owns these words and stage directions. Never recast *actions*
    // as awkward third-person prose or strip asterisks from mixed roleplay.
    // A mixed Do turn can contain speech between action markers.
    if(/\*[^*\n]+\*/.test(raw))return 'You: '+raw;
    return (chosenMode==='Say'?'You said: ':'You did: ')+raw;
  }
  function dialoguePlan(action,chosenMode,scene,run){
    if(chosenMode==='Direct')return {target:'',explicit:false,mentioned:[],questions:[],prior:[],voiceExamples:[],
      playerMeaning:'This is a director-level world change, not the protagonist speaking or moving.'};
    // A person mentioned in a sentence is not necessarily the person being
    // addressed. In particular, "Teacher, Claire is lying" is TO the teacher.
    const phrase=String(action||'').trim().slice(0,500);
    const nameOf=value=>String(value||'').split(/\s+[·|—]\s+/)[0].replace(/^(?:Mr\.?|Mrs\.?|Ms\.?)\s+/i,'').trim().slice(0,48);
    const all=[scene?.speaker,...(scene?.dialogue||[]).map(d=>d?.speaker),
      ...(run?.relationships||[]).map(p=>p?.name),...(run?.nfDialogueTurns||[]).slice(-8).flatMap(t=>(t.responses||[]).map(r=>r.speaker)),
      'Teacher','Classmate'];
    const hero=nameOf(run?.character?.name||run?.playerName);
    const candidates=[...new Set(all.map(nameOf).filter(x=>x.length>1&&x.toLowerCase()!==hero.toLowerCase()&&!/^(?:narrator|player|you|unknown|story character)$/i.test(x)))];
    const escaped=name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const first=phrase.split(/[.!?](?:\s|$)/)[0].slice(0,220);
    let target='',explicit=false;
    for(const name of candidates){
      const n=escaped(name);
      const opening=new RegExp('^(?:(?:hey|listen|please|excuse me)\\s+)?'+n+'\\s*[,!?:]','i');
      const address=new RegExp('\\b(?:hey|listen|please|excuse me|to|at|me|you)\\s*,?\\s*'+n+'\\b','i');
      const directed=new RegExp('\\b(?:tell|ask|order|instruct|warn|signal|call to|shout to)\\s+(?:the\\s+)?'+n+'\\s+(?:to|that|about|whether)\\b','i');
      if(opening.test(first)||address.test(first)||directed.test(phrase)){target=name;explicit=true;break;}
    }
    // "I told her to shoot" addresses an NPC even when the composer was
    // left on Do. A third-person pronoun must never resolve to the player.
    if(!target){
      const pronoun=phrase.match(/\b(?:tell|told|ask|asked|order|ordered|instruct|instructed|signal|signaled|shout|shouted|yell|yelled)\s+(her|him|them)\s+to\b/i);
      if(pronoun){
        const prior=nameOf(scene?.speaker);
        target=prior&&prior.toLowerCase()!==hero.toLowerCase()&&!/^(?:narrator|player|you)$/i.test(prior)
          ?prior:({her:'the woman addressed',him:'the man addressed',them:'the people addressed'}[pronoun[1].toLowerCase()]);
        explicit=true;
      }
    }
    if(!target&&chosenMode==='Say')target=nameOf(scene?.speaker);
    const mentioned=candidates.filter(name=>new RegExp('\\b'+escaped(name)+'\\b','i').test(phrase)).slice(0,7);
    const questions=(phrase.match(/[^?!.]{3,}\?/g)||[]).map(s=>s.trim()).slice(0,3);
    const prior=(run?.nfDialogueTurns||[]).slice(-9).map(t=>({
      to:String(t.target||'').slice(0,48),player:String(t.player||'').slice(0,240),
      replies:(t.responses||[]).slice(0,3).map(r=>String(r.speaker||'')+': '+String(r.text||'').slice(0,170))
    }));
    const voiceExamples=prior.flatMap(t=>t.replies).slice(-7);
    const npcOrder=/\b(?:tell|told|ask|asked|order|ordered|instruct|instructed|signal|signaled|shout|shouted|yell|yelled)\s+(?:the\s+|my\s+)?(?:her|him|them|[A-Za-z][A-Za-z'-]+)\s+to\b/i.test(phrase)||
      /^\s*(?:hey\s+)?[A-Z][A-Za-z'-]{1,40}\s*[,!:]\s*(?:shoot|fire|unload|reload|aim|cover|drive|run|move|follow|attack|help|stop)\b/i.test(phrase);
    return {target,explicit,mentioned,questions,prior,voiceExamples,
      playerMeaning:chosenMode==='Say'?'These are the player’s actual spoken words, including any claims or accusations. A player claim is not automatically an established fact.':npcOrder?'The player is directing a spoken ORDER to '+target+'. If the player also drives or moves, only that physical action belongs to the player. The requested NPC action belongs to '+target+', never to the protagonist.':'This is the player’s attempted action, not an instruction for a different person to perform it.'};
  }
  function actionMatchesText(action,reply){
    const words=String(action).toLowerCase().replace(/^\*|\*$/g,'').match(/[a-z]{4,}/g)||[];
    const terms=[...new Set(words.filter(w=>!['start','starts','begins','their','there','about','toward','really','just','with','from'].includes(w)))];
    const text=String(reply).toLowerCase();
    if(terms.some(w=>text.includes(w.slice(0,Math.min(5,w.length)))))return true;
    const synonyms={cry:['tear','sob','weep','wail','sniff'],laugh:['giggl','chuckl','smil'],hug:['embrac','arms','hold'],whisper:['quiet','murmur','softly'],attack:['strik','lunge','swing','fight'],run:['sprint','flee','dash'],kiss:['lips','lean','affection'],shout:['yell','raised voice','call out']};
    return Object.entries(synonyms).some(([word,alts])=>terms.some(t=>t.startsWith(word))&&alts.some(t=>text.includes(t)));
  }

  function followActionUnresolved(data,action,mode,run){
    if(mode!=='Do'||!/\bfollow(?:s|ing|ed)?\b/i.test(String(action||'')))return false;
    const narration=String(data?.narrative||data?.text||'');
    const hero=String(run?.character?.name||run?.playerName||'You').trim().split(/\s+/)[0].replace(/[^a-z]/gi,'');
    // The player must really move, or be visibly blocked. An NPC saying
    // "follow" is not itself a completed player choice.
    const blocked=new RegExp('\\b'+hero+'\\b[^.!?]{0,130}\\b(?:attempts?|tries?|tried)\\s+to\\s+follow\\b[^.!?]{0,160}\\b(?:but|blocked|collapsed|sealed|prevented|stopped)','i');
    if(blocked.test(narration))return false;
    const playerMoves=new RegExp('\\b'+hero+'\\b(?:\\s+and\\s+[^.!?]{2,65})?\\s+(?:follows?|followed|runs?|ran|sprints?|sprinted|scrambles?|scrambled|crawls?|crawled|rushes?|rushed|moves?|moved|steps?|stepped|escapes?|escaped|enters?|entered|crosses?|crossed)\\b','i');
    const groupMoves=/\b(?:the two|both|the pair|they)\b[^.!?]{0,85}\b(?:scramble|sprint|run|rush|crawl|move|cross|enter|escape|follow|make it)\b[^.!?]{0,100}\b(?:together|through|across|inside|past|into|out)\b/i;
    return !playerMoves.test(narration)&&!groupMoves.test(narration);
  }
  function completeFollowBeat(data,action,run,oldScene){
    if(!followActionUnresolved(data,action,'Do',run))return data;
    const hero=String(run?.character?.name||run?.playerName||'You').trim().split(/\s+/)[0];
    const target=String(action||'').replace(/[*]/g,'').match(/\bfollow(?:s|ed|ing)?\s+(?:the\s+)?([a-z][a-z\s'-]{0,45})/i)?.[1]?.trim()||'companion';
    const who=/^classmate$/i.test(target)?'the Classmate':target;
    const old=String(oldScene?.text||'')+' '+String(oldScene?.label||'');
    const narrow=/\b(?:gap|opening|collapsed|corridor|rubble)\b/i.test(old);
    const passage=narrow?'through the narrow opening':'into the next area';
    const actionText=hero+' follows '+who+' '+passage+', reaching the other side before the scene shifts.';
    const girls=/\bgirls\b/i.test(old)?'Both characters are GIRLS; preserve '+hero+' and her female classmate consistently. ':'';
    return {...data,narrative:actionText,
      visualPrompt:(girls+'Illustrate the completed follow action: '+actionText).slice(0,430)};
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
  // Recover small physical details in older saves without replacing their canon.
  // These details then live with the same per-save playerSpace record as the bed,
  // couch, posture and consciousness fields.
  function locationChanged(from,to){
    const norm=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
    const a=norm(from),b=norm(to);
    return !!a&&!!b&&a!==b&&!a.includes(b)&&!b.includes(a);
  }
  function explicitBlanketAction(action){
    return /\b(?:blanket|quilt|duvet|bedcovers|bed covers)\b/i.test(String(action||''));
  }
  function blanketTransported(action){
    const t=String(action||'');
    return /\b(?:carry|carrying|carries|bring|brings|bringing|pack|packs|packed|wrapped in|walking with)\b[^.!?]{0,65}\b(?:blanket|quilt|duvet)\b|\b(?:blanket|quilt|duvet)\b[^.!?]{0,35}\b(?:with me|with us|around us|around them)\b/i.test(t);
  }
  function blanketAuthorized(p,scene){
    const owned=(Array.isArray(p?.items)?p.items:[]).some(item=>Number(item?.qty)>0&&
      /\b(?:blanket|quilt|duvet|bedcovers)\b/i.test(String(item?.name||'')));
    const playerEstablished=explicitBlanketAction(scene?.playerAction)||/\b(?:blanket|quilt|duvet|bedcovers)\b/i.test(String(scene?.text||''));
    const label=String(scene?.label||'');
    const room=/\b(?:hotel room|bedroom|dorm room|guest room|sleeping quarters)\b/i.test(label);
    const outdoors=/\b(?:alley|street|rooftop|garden|sidewalk|corridor|stairwell|schoolyard)\b/i.test(label);
    if(outdoors)return !!(owned||blanketTransported(scene?.playerAction));
    return !!(owned||playerEstablished||room);
  }
  function physicalRoom(...values){
    return values.map(v=>String(v||'').trim()).find(s=>s&&!/^(?:unknown|current scene|new scene|a new location|new location|adulthood|childhood|teen(?:age)? years|toddler|newborn|later life|age\s*\d+)(?:\s|[·:—-]|$)/i.test(s))||'';
  }
  function physicalTableau(p,scene){
    const raw=scene?.playerSpace||p.nfPlayerSpace||{};
    const label=physicalRoom(scene?.location,scene?.label,raw.location,p.nfPlayerSpace?.location);
    const stale=raw.location&&raw.location!=='unknown'&&locationChanged(raw.location,label);
    const saved=stale?{wardrobe:raw.wardrobe}:raw;
    const inferred={};
    const roomKey=v=>String(v||'').trim().toLowerCase();
    const local=[];
    for(const m of (Array.isArray(p.nfMemories)?p.nfMemories:[]).slice(-9).reverse()){
      const room=physicalRoom(m.location,p.aiScenes?.[m.scene]?.location,p.aiScenes?.[m.scene]?.label);
      if(!label||!room||roomKey(room)!==roomKey(label))break;
      local.unshift(String(m.result||''));
    }
    const turns=[...local,String(scene?.text||'')];
    const companionNames=(Array.isArray(p.relationships)?p.relationships:[]).map(r=>String(r?.name||'').trim()).filter(Boolean);
    if(scene?.speaker&&!/^(?:narrator|you|player)$/i.test(scene.speaker))companionNames.push(scene.speaker);
    for(const source of turns){
      const t=String(source||'');
      if(/\b(?:under|beneath|tucked (?:in|under))\b[^.!?]{0,60}\b(?:blanket|covers|duvet|quilt)\b|\b(?:blanket|duvet|quilt)\b[^.!?]{0,35}\b(?:over|around|covering) (?:both|them|us)\b/i.test(t))inferred.covering='one shared blanket over both people';
      if(/\b(?:throws?|kicks?|pulls?|pushes?|tosses?)\b[^.!?]{0,25}\b(?:blanket|covers|duvet|quilt)\b[^.!?]{0,15}\b(?:off|aside|away)\b/i.test(t))inferred.covering='none';
      if(/\b(?:cuddl\w*|snuggl\w*|spoon\w*|embrac\w*|lying (?:together|beside)|curled up (?:together|against))\b/i.test(t)){
        inferred.contact='cuddling closely';
        inferred.orientation='lying together beside each other';
        const named=companionNames.find(n=>new RegExp('\\b'+n.replace(/[^a-zA-Z -]/g,'').trim().replace(/\s+/g,'\\s+')+'\\b','i').test(t));
        if(named)inferred.companion=named;
        else if(scene?.speaker&&!/^(?:narrator|you|player)$/i.test(scene.speaker))inferred.companion=scene.speaker;
      }
      if(/\b(?:pulls? away|breaks? (?:the )?embrace|stops? cuddling|lets? go|moves? apart)\b/i.test(t))inferred.contact='none';
    }
    const result={...saved,...(label?{location:label}:{})};
    for(const [key,value] of Object.entries(inferred))if(!result[key]||result[key]==='unknown')result[key]=value;
    // Recover legacy saves where an explicit later action was recorded while
    // consciousness remained incorrectly locked to "unconscious".
    const recentActions=[String(scene?.playerActionMode==='Say'?'':scene?.playerAction||'')];
    const active=/\b(?:aim|aiming|grab|grabs|shoot|shooting|reload|reloading|wake|waking|stand|standing|walk|walking|speak|speaking)\b/i;
    const inactive=/\b(?:snor|snoring|sleep|sleeping|passes? out|unconscious|knocked out)\b/i;
    const latestActive=recentActions.findLastIndex(a=>active.test(a)&&!inactive.test(a));
    const latestInactive=recentActions.findLastIndex(a=>inactive.test(a)&&!active.test(a));
    if(result.consciousness==='unconscious'&&latestActive>latestInactive)
      result.consciousness='awake';
    // Older saves kept bedding from a hotel scene after arriving on a roof or
    // street. Never rebuild covering from nine past scenes across relocation.
    const lastStep=Array.isArray(p.path)?p.path.at(-1):null;
    const preceding=p.aiScenes?.[lastStep?.from]||null;
    const moved=preceding&&locationChanged(preceding.label,scene?.label);
    if(moved&&!blanketTransported(scene?.playerAction)){
      result.covering='none';
      if(/blanket|cuddling|lying together/i.test(String(result.contact||'')))result.contact='none';
      if(/lying together|beside each other/i.test(String(result.orientation||'')))result.orientation='unknown';
    }
    if(!blanketAuthorized(p,scene)&&/\b(?:alley|street|rooftop|garden|sidewalk|corridor|stairwell|schoolyard)\b/i.test(String(scene?.label||'')))
      result.covering='none';
    return result;
  }
  function mergePhysicalTableau(previous,next,{fromLabel='',toLabel='',action='',allowBlanket=true}={}){
    const result={...previous};
    if(next&&typeof next==='object')for(const [key,value] of Object.entries(next)){
      if(typeof value==='string'&&value.trim()&&value.trim().toLowerCase()!=='unknown')result[key]=value.trim().slice(0,180);
    }
    const relocated=locationChanged(fromLabel,toLabel);
    if(relocated){
      result.location=String(toLabel).slice(0,100);
      if(!blanketTransported(action))result.covering='none';
      if(!next?.surface||next.surface==='unknown')result.surface='unknown';
      if(!next?.posture||next.posture==='unknown')result.posture='unknown';
      if(!next?.orientation||next.orientation==='unknown')result.orientation='unknown';
      if(!next?.contact||next.contact==='unknown')result.contact='none';
    }
    if(!allowBlanket&&!blanketTransported(action)&&
       /\b(?:alley|street|rooftop|garden|sidewalk|corridor|stairwell|schoolyard)\b/i.test(String(toLabel)))
      result.covering='none';
    return result;
  }
  function ongoingEncounterPressure(p,w){
    // An encounter may run for dozens of scenes; the server sees only a
    // handful of recent lines. Summarize the actual save's scene history.
    const groups={
      intruders:/\b(?:intruders?|attackers?|raiders?)\b/i,
      monsters:/\b(?:monsters?|creatures?)\b/i,
      soldiers:/\b(?:soldiers?|gunmen|troops)\b/i
    };
    const result={};
    const path=Array.isArray(p.path)?p.path.slice(-70):[];
    const scenes=path.map(step=>{
      const scene=p.aiScenes?.[step?.to]||w.scenes?.[step?.to]||{};
      return String(scene.text||'')+' '+String(scene.line||'');
    });
    const end=/\b(?:retreat(?:s|ed)?|fled|flee|surrender(?:s|ed)?|defeat(?:s|ed)?|driven off|fight(?:ing)? (?:is|was) over|battle (?:is|was) over|no (?:more|remaining) (?:intruders|attackers|raiders|monsters)|gunfire (?:ends|stops)|withdraw(?:s|n)|cleared? (?:the )?(?:room|building|area))\b/i;
    const resolved=new Set((p.nfResolvedConflicts||[]).map(x=>String(x).toLowerCase()));
    for(const [name,re] of Object.entries(groups)){
      if(resolved.has(name))continue;
      let mentions=0,lastMention=-1;
      for(let i=0;i<scenes.length;i++){
        const t=scenes[i];
        if(end.test(t))mentions=0;
        if(re.test(t)){mentions++;lastMention=i;}
      }
      if(mentions>=4&&lastMention>=0)result[name]={
        mentions:Math.min(70,mentions),lastMentionAgo:scenes.length-1-lastMention};
    }
    return result;
  }
  function selectedRunTitle(w){
    try{
      const id=typeof activeSlotId!=='undefined'?activeSlotId:'';
      const slot=id&&typeof getSlot==='function'?getSlot(id):null;
      if(slot?.name)return String(slot.name).slice(0,120);
    }catch(_){}
    return String(w?.title||'Current story').slice(0,120);
  }
  function contextFor(action,chosenMode,roll,choiceMeta=null){
    const w=world(),p=progress(),s=current();
    const conversation=dialoguePlan(action,chosenMode,s,p);
    const heroName=p.character?.name||p.playerName||w.hero;
    const continuity=p.nfContinuity||{};
    const storyPremise=String(p.nfStoryPremise||p.storyOpening?.direction||w.storyIdea||w.desc||'').slice(0,800);
    const storyGenre=String(p.nfStoryGenre||w.genre||'Anime adventure').slice(0,110);
    return {
      story:selectedRunTitle(w),genre:storyGenre,storyPremise,hero:heroName,scene:p.scene,current:s,
      playerSpace:physicalTableau(p,s),
      blanketAuthorized:blanketAuthorized(p,s),
      resolvedConflicts:(p.nfResolvedConflicts||[]).slice(-15),
       ongoingEncounters:ongoingEncounterPressure(p,w),
      continuity:{playerName:heroName,
        memories:(continuity.memories||[]).slice(-8).map(m=>({title:m.title,action:m.action,narrative:m.narrative})),
        relationships:(p.relationships||[]).filter(x=>x?.name).slice(0,15).map(x=>({name:x.name,status:x.status,trust:x.trust,friendship:x.friendship,romance:x.romance})),
        carried:(p.items||[]).filter(x=>x?.qty>0).slice(0,35).map(x=>({name:x.name,quantity:x.qty,location:x.location||'bag'})),
        npcHeld:Object.entries(p.npcInventory||{}).slice(0,25).map(([person,items])=>({
          person,items:(Array.isArray(items)?items:[]).filter(x=>x?.qty>0).slice(0,25).map(x=>({name:x.name,quantity:x.qty,location:x.location||'held'}))})).filter(x=>x.items.length),
        onGround:(p.worldItems||[]).filter(x=>x?.qty>0).slice(0,25).map(x=>({name:x.name,quantity:x.qty}))},
      history:(p.history||[]).slice(-12),recentDecisions:(p.path||[]).slice(-8),
      recentLocations:(p.path||[]).slice(-12).map(step=>String(p.aiScenes?.[step.to]?.label||w.scenes?.[step.to]?.label||'').slice(0,85)).filter(Boolean),
      inventory:(p.inventory||[]).slice(0,15),power:p.power,focus:p.focus,
      availableScenes:Object.keys(w.scenes||{}).slice(0,40),
      audience:typeof tlsAudience==='function'?tlsAudience():{},
      dungeonContext:(()=>{
        if(w.id!=='nightfall-hollow-vault')return '';
        const a=window.TLSRPG55?.rpg?.();if(!a)return '';
        const tree=window.TLSRPG55?.engine?.SKILL_TREE||[];
        const skills=tree.filter(node=>a.hero?.skills?.[node.id]).map(node=>node.name).slice(0,12);
        const gear=(p.items||[]).filter(i=>i&&Number(i.qty)>0).slice(0,14).map(i=>String(i.name).slice(0,45)+' ×'+i.qty);
        const facts=(a.canon||[]).filter(x=>x.locked).slice(0,3).map(x=>String(x.text).slice(0,100));
        const quests=(a.quests||[]).filter(x=>x.status==='open').slice(0,2).map(x=>String(x.name).slice(0,70));
        const people=Object.values(a.npcs||{}).slice(-2).map(x=>x.name+': '+String(x.goal||'no stated goal').slice(0,65));
        return ('RULES-VERIFIED DUNGEON: Hero '+a.hero.name+', Floor '+(a.dungeon?.floor??0)+', level '+a.hero.level+
          ', HP '+a.hero.hp+'/'+a.hero.maxHp+', unlocked '+(skills.join(', ')||'none')+
          ', inventory '+(gear.join(', ')||'empty')+
          ', room '+(a.dungeon?.currentRoom?.name||'Guild Academy')+
          ', hazard '+(a.dungeon?.currentRoom?.hazard||'none')+
          ', enemy '+(a.combat?.enemy||a.dungeon?.currentRoom?.enemy||'none')+
          ', enemy HP '+(a.combat?.hp??'none')+'/'+(a.combat?.maxHp??'none')+
          ', canon '+(facts.join('; ')||'none')+
          ', quests '+(quests.join('; ')||'none')+
          ', people '+(people.join('; ')||'none')+'. Never invent equipment, forget locked facts, or change numeric outcomes.').slice(0,950);
      })(),
      storyAge:Number.isFinite(Number(p.nfLife?.age))?Number(p.nfLife.age):null,
      action:action.slice(0,500),actionMode:chosenMode,
      conversationIntent:{target:conversation.target,explicit:conversation.explicit,mentioned:conversation.mentioned,questions:conversation.questions},
      recentConversations:conversation.prior.slice(-7),
      direction:String(p.nfDirectorNote||'').slice(0,500),
      directorFacts:(p.nfDirectorFacts||[]).slice(-12).map(x=>String(x).slice(0,210)),
      recentMemory:(p.nfMemories||[]).slice(-12).map(m=>({...m,location:m.location||p.aiScenes?.[m.scene]?.label||w.scenes?.[m.scene]?.label||''})),roll,
      choiceMeta:choiceMeta&&typeof choiceMeta==='object'?choiceMeta:null,
      castBible:(()=>{try{return window.NightFallCharacter?.bible?.({world:w,scene:s,state:p})||''}catch(_){return ''}})()
    };
  }
  function immediateVisualPlan(action,chosenMode,previous){
    // Describe the instant the player acts, before an AI has invented the
    // consequence. That image and the story will share this binding anchor.
    // A generic "continue" has no visible action to anchor; use the server's
    // early story plan for those beats instead.
    if(/^(?:let the next story beat happen naturally|continue(?: the story)?|next scene)/i.test(action))return '';
    const location=String(previous?.location||previous?.label||'').slice(0,58);
    const environment=String(previous?.text||'').replace(/\s+/g,' ').slice(-155);
    const moment=chosenMode==='Say'
      ?'The protagonist SPEAKS to someone: '+action.slice(0,230)+'. Show the listener reacting, no written dialogue.'
      :'The protagonist visibly ATTEMPTS: '+action.slice(0,230)+'. Show the gesture, object, and immediate reaction.';
    return (moment+' Continuation of the same anime scene. Location: '+location+
      '. Surroundings: '+environment+'. Same established cast, faces and clothes; no assumed outcome or text in art.').slice(0,430);
  }
  function enforceDungeonBeat(data,roll,action,hero){
    if(!roll||!data||typeof data!=='object')return data;
    const contents=[data.narrative,data.visualPrompt,data.line,...(data.dialogue||[]).map(d=>d.text)].join(' ');
    const phrase=value=>String(value||'').replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'\\s+');
    const actor=phrase(hero)?'(?:you|'+phrase(hero)+')':'you';
    const enemy=phrase(roll.enemy),enemyName=String(roll.enemy||'').trim();
    const attack=/\b(?:swing|slash|stab|strike|attack|punch|kick|shoot|fire)\b/i.test(action||'');
    let wrong=false;
    if(roll.blocked){
      const used=new RegExp('\\b'+actor+'\\b[^.!?]{0,35}\\b(?:swings?|slashes?|stabs?|fires?|shoots?|draws?|wields?)\\b','i');
      const denied=/\b(?:cannot|can.t|couldn.t|unable|no (?:sword|gun|rifle|pistol|bow|weapon)|empty hands|unarmed|tries? to|attempts? to|fails? to|without a)\b/i;
      wrong=used.test(contents)&&!denied.test(contents);
      if((data.itemEvents||[]).some(e=>/^(?:pickup|take|equip)$/i.test(String(e.type||''))&&
        /\b(?:sword|dagger|bow|gun|rifle|pistol|axe|spear|hammer)\b/i.test(String(e.item||''))))wrong=true;
    }
    if(enemy){
      if(roll.victory){
        const alive=new RegExp('\\b'+enemy+'\\b[^.!?]{0,90}\\b(?:still\\s+(?:stands?|fights?)|(?:continues?|keeps?)\\s+(?:fighting|attacking)|gets?\\s+back\\s+up|lunges?\\s+again|attacks?\\s+again)\\b','i');
        if(alive.test(contents))wrong=true;
      }else if(Number(roll.enemyHp)>0){
        const dead=new RegExp('\\b'+enemy+'\\b[^.!?]{0,80}\\b(?:dies?|dead|lifeless|slain|is defeated|collapses? dead)\\b','i');
        if(dead.test(contents))wrong=true;
      }
      if(attack&&!roll.pass){
        const hit=new RegExp('\\b'+actor+'\\b[^.!?]{0,90}\\b(?:hits?|wounds?|injures?|pierces?|impales?|kills?|slays?)\\s+(?:the\\s+)?'+enemy+'\\b','i');
        const damage=new RegExp('\\b'+enemy+'\\b[^.!?]{0,60}\\b(?:takes?|suffers?)\\s+\\d+\\s+(?:damage|hp)\\b','i');
        if(hit.test(contents)||damage.test(contents))wrong=true;
      }
    }else if(attack&&!roll.pass&&!roll.blocked&&
      /\b(?:blade|sword|arrow|shot|attack|strike)\b[^.!?]{0,40}\b(?:hits?|connects?|lands?|pierces?|wounds?)\b/i.test(contents))wrong=true;
    if(!wrong)return data;
    const name=String(hero||'You').replace(/[\r\n]/g,' ').slice(0,70);
    let narrative='';
    if(roll.blocked)narrative=name+' cannot use the missing equipment: '+String(roll.reason||'item not owned').slice(0,110)+'. The attempted action fails; no unowned weapon appears.';
    else if(attack&&enemyName){
      narrative=roll.pass?
        name+' strikes '+enemyName+' for '+Math.max(0,Number(roll.damage)||0)+' damage. '+(roll.victory?'The enemy is defeated and can no longer fight.':enemyName+' remains active at '+roll.enemyHp+'/'+roll.enemyMaxHp+' HP.'):
        name+' attacks '+enemyName+' but misses completely. The enemy takes no damage and remains at '+roll.enemyHp+'/'+roll.enemyMaxHp+' HP.';
      if(Number(roll.counterDamage)>0)narrative+=' The counterattack costs '+name+' '+roll.counterDamage+' HP.';
    }else narrative=name+' attempts the action, but the '+String(roll.skill||'attribute')+' check '+(roll.pass?'succeeds':'fails')+' ('+roll.total+' vs DC '+roll.dc+'). The immediate consequence is settled by the dice.';
    console.warn('NightFall: replaced an offline or uncorrected AI beat that contradicted the verified dungeon result');
    return {...data,narrative,visualPrompt:'Illustrate exactly this verified dungeon outcome: '+narrative,
      line:'',dialogue:[],choices:[],itemEvents:[]};
  }
  async function requestBeat(action,chosenMode,roll,choiceMeta=null,onVisual=null,visualPlan=''){
    const c=contextFor(action,chosenMode,roll,choiceMeta);
    const dialogue=dialoguePlan(action,chosenMode,c.current,progress());
    const generateOffline=async()=>{
      if(!window.TLSOfflineAI?.generate)throw Error('The offline story model is not installed. Install it in Settings, or choose online text AI.');
      const model=window.TLSOfflineAI.modelStatus?.();
      if(model&&model.ready===false)throw Error('Offline story AI is not ready. Install its text model in Settings, or use online story AI.');
      let remembered='';
      try{remembered=await window.NightFallMemory?.recall?.({action,sceneText:String(c.current?.text||'').slice(-450),limit:6})||''}
      catch(e){console.warn('NIGHTFALL MEMORY: local recall unavailable',e)}
      // On modest Android hardware, processing a long prompt and emitting 220
      // tokens can take much longer than the network call. Keep the immediate
      // action and the essential continuity, then let choicesFor supply options.
      const system='Write the NEXT short beat of an original anime story, never an introduction or repeat. Direct mode is an out-of-story instruction: establish its specified world change NOW, without putting those words in the player’s mouth. Do executes only the attempted action and immediate consequences, no extra unrequested actions. Say uses the player’s exact spoken words, and the addressed person responds directly. If the player asks WHY, the first NPC reply must explain the specific cause; vague affection or “I am not going anywhere” is not an answer. Claims are not confirmed history until proven. Advance or resolve recurring conflict instead of resetting enemy reinforcements or repeating the same obstacle. Maintain all canonical director facts and possession records. Every physical detail persists: room, furniture, whether a person is lying or sitting, the person beside them, cuddling/contact, clothes and shared blanket; change a detail only when an action explicitly causes it. Never illustrate an upright couple if they are still lying together beneath a blanket. Characters react with distinct, concise speech, never filler. If verifiedRoll is supplied, its pass/blocked result is FINAL: failed weapon attacks miss and no missing equipment appears; successes must actually succeed. Output SPEAKER:, LINE:, NARRATIVE: (1-2 brief sentences), DIALOGUE1: Name | a specific short response; DIALOGUE2 only when necessary. No explicit content.';
      const critical={action:c.action,mode:c.actionMode,hero:c.hero,verifiedRoll:c.roll||null,
        dungeonContext:String(c.dungeonContext||'').slice(0,560)};
      const compact={story:c.story,genre:c.genre,storyPremise:c.storyPremise,scene:c.scene,
        current:{label:c.current?.label,line:String(c.current?.line||'').slice(-140),text:String(c.current?.text||'').slice(-280)},
        playerSpace:c.playerSpace,resolvedConflicts:c.resolvedConflicts,
        action:c.action,mode:c.actionMode,direction:c.direction,directorFacts:c.directorFacts,
        addressed:dialogue.target,explicitAddressee:dialogue.explicit,questions:dialogue.questions,
        mentioned:dialogue.mentioned,recentDialogue:dialogue.prior.slice(-3),voiceExamples:dialogue.voiceExamples.slice(-3),
        decisions:c.recentDecisions.slice(-3),remembered:remembered.slice(-470),relationships:c.continuity.relationships.slice(0,3),items:c.continuity.carried.slice(0,8),verifiedRoll:c.roll||null,
        choiceMeta:c.choiceMeta?{consequence:String(c.choiceMeta.consequence||'').slice(0,160)}:null};
      const required='VERIFIED ACTION AND DICE (NEVER OVERRIDE): '+JSON.stringify(critical);
      const supporting='\nSAVED STORY CONTEXT: '+JSON.stringify(compact).slice(0,Math.max(260,1900-required.length-24));
      const localContext=required+supporting;
      const prompt=typeof tlsLocalChatPrompt==='function'?tlsLocalChatPrompt(system,localContext):(system+'\n'+localContext);
      const started=performance.now();
      const raw=await window.TLSOfflineAI.generate(prompt,115);
      const ms=Math.round(performance.now()-started);
      console.info('AI OFFLINE STORY:',ms+'ms');
      window.dispatchEvent(new CustomEvent('nightfall:offline-performance',{detail:{kind:'story scene',ms}}));
      return enforceDungeonBeat(parseLocal(raw),c.roll,action,c.hero);
    };
    // Respect the setting. Connectivity does not grant permission to switch
    // from the selected on-device model to online text generation.
    const online=(typeof tlsOnlineAI==='function'?tlsOnlineAI():true)&&navigator.onLine!==false;
    if(!online)return generateOffline();
    // Retrieve the relevant lifetime archive for THIS save before each online turn.
    // Recent prompt snippets alone lose early relationships and item handoffs.
    let longTermRecall='';
    try{longTermRecall=await window.NightFallMemory?.recall?.({
      action,sceneText:String(c.current?.text||'').slice(-450),limit:10
    })||''}catch(e){console.warn('NIGHTFALL MEMORY: online recall unavailable',String(e?.name||'error'))}
    // Keep older hosted /api/story deployments compatible until the new action
    // endpoint is deployed. The new endpoint also receives the action directly.
    const actionLabel=playerActionLabel(action,chosenMode);
    const future=choiceMeta?.nextSceneContext||null;
    const sceneContext=[
      'NON-NEGOTIABLE INPUT: '+actionLabel,
      chosenMode==='Direct'?'DIRECTOR PRIORITY: Alter the canon of this save immediately. Show the resulting shift in THIS next beat, including practical consequences. Do not ask the player to fight through the old obstacle, add replacement forces, or narrate the director text as spoken dialogue.':'PLAYER SPEAKER: '+c.hero+'. '+dialogue.playerMeaning,
      chosenMode==='Say'?'PERSON BEING ADDRESSED: '+(dialogue.target||'not explicitly named')+(dialogue.explicit?' (explicitly addressed, not merely mentioned)':' (inferred from the present speaker; correct only if the words indicate otherwise)'):'',
      chosenMode!=='Say'&&dialogue.explicit?'PLAYER IS DIRECTING AN ORDER, REQUEST OR COMMUNICATION TO '+dialogue.target+'. The player communicates it; '+dialogue.target+' decides how to respond and whether to obey. NEVER make the player perform the requested NPC action.':'',
      dialogue.mentioned.length?'OTHER PEOPLE MENTIONED IN THE INPUT: '+dialogue.mentioned.join(', ')+'. Being mentioned does NOT make them the recipient of an instruction.':'',
      dialogue.questions.length?'QUESTIONS THAT REQUIRE A DIRECT CHARACTER REACTION: '+JSON.stringify(dialogue.questions):'',
      dialogue.questions.some(q=>/\bwhy\b/i.test(q))?'WHY QUESTION: Give a specific reason for the exact circumstance being asked about in the first NPC reply. Reassurance and teasing may follow, but neither substitutes for the explanation.':'',
      dialogue.prior.length?'REAL PRIOR PLAYER WORDS AND CHARACTER REPLIES (remember what each person actually heard): '+JSON.stringify(dialogue.prior.slice(-5)).slice(0,1100):'',
      dialogue.voiceExamples.length?'ESTABLISHED CHARACTER VOICE EXAMPLES (preserve their distinct style; do not simply repeat): '+JSON.stringify(dialogue.voiceExamples.slice(-3)):'',
      chosenMode==='Direct'?'The change is now part of the world. Characters notice its consequences and the plot moves on.':'Show this action being attempted NOW and let the other characters react. Do not take extra steps for the player, resolve unrelated tasks, rewrite the introduction, or jump ahead.',
      chosenMode==='Say'?'Give the addressed person the FIRST meaningful answer. Address a concrete claim or question in the player’s words: they can disagree, explain, challenge, or show uncertainty. Then let others react to the exchange. Do not reply with off-topic banter or generic authority scolding. Do not present an unverified player claim as historical truth.':'Characters should visibly REACT to what the player did; allow interruption, comfort, resistance or independent action as fits their personalities.',
      c.playerSpace?'PLAYER PHYSICAL STATE (persist unless movement is explicitly narrated): '+JSON.stringify(c.playerSpace):'',
      c.resolvedConflicts.length?'COMPLETED CONFLICTS (do not repeat the same encounter): '+c.resolvedConflicts.join(', '):'',
      c.dungeonContext?'DUNGEON STATE VERIFIED BY GAME ENGINE: '+c.dungeonContext:'',
      c.storyAge!==null?'PROTAGONIST CURRENT STORY AGE: '+c.storyAge+'. Never change age or time period unless the player explicitly grows older.':'',
      c.direction?'OUT-OF-CHARACTER STORY DIRECTION (not spoken): '+c.direction:'',
      c.directorFacts.length?'PERMANENT STORY FACTS ESTABLISHED BY PREVIOUS DIRECTOR CHANGES (do not reverse): '+JSON.stringify(c.directorFacts):'',
      future?'INTENDED AUTHORED BRANCH (hidden from player): '+JSON.stringify(future).slice(0,750):'',
      choiceMeta?.consequence?'AUTHOR-DEFINED CONSEQUENCE TO RESPECT: '+String(choiceMeta.consequence).slice(0,350):'',
      'Each beat: 1–2 concise narration sentences, 1 specific NPC reaction (2 only if necessary), then a meaningful change in circumstance. Never pad a single attack, chase, standoff or argument across endless scenes: by the third beat, resolve it or materially change the stakes. Do not restock defeated enemies without explicit story justification. Respect the player’s exact action scope and ownership. Preserve established character identities and facts. Options must fit the scene and never spoil outcomes.',
      'SCENE JUST BEFORE ACTION: '+String(c.current?.text||'').slice(-700)
    ].filter(Boolean).join('\n');
    const context={...c,visualPlan,remembered:longTermRecall.slice(-3400),
      priorScene:{label:physicalRoom(c.current?.location,c.current?.label,c.playerSpace?.location).slice(0,100),location:physicalRoom(c.current?.location,c.current?.label,c.playerSpace?.location).slice(0,100),
        text:String(c.current?.text||'').slice(-850),line:String(c.current?.line||'').slice(0,310),
        speaker:String(c.current?.speaker||'').slice(0,75)},
      current:{speaker:c.current?.speaker||'Narrator',title:chosenMode==='Direct'?'World changes by story direction':'Immediately after: '+action.slice(0,95),
      label:(physicalRoom(c.current?.location,c.current?.label,c.playerSpace?.location)||'Unknown physical location').slice(0,95),
      line:actionLabel,
      text:sceneContext},
      // Only recent continuity summaries and player decisions are sent to online AI;
      // the full private IndexedDB memory archive remains on the device.
      history:[...c.history.slice(-6),actionLabel],recentMemory:c.recentMemory.slice(-6),
      recentConversations:dialogue.prior.slice(-7),conversationIntent:c.conversationIntent,
      recentDecisions:c.recentDecisions.slice(-6).concat([{from:c.scene,choice:chosenMode+': '+action}])};
    const streamPath=typeof tlsApiPath==='function'?tlsApiPath('/api/story-stream'):'/api/story-stream';
    const legacyPath=typeof tlsApiPath==='function'?tlsApiPath('/api/story'):'/api/story';
    const controller=new AbortController();
    pendingControllers.add(controller);
    const timeout=setTimeout(()=>controller.abort(),28000);
    const init={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(context),signal:controller.signal};
    try{
      let response=await fetch(streamPath,init);
      // Installed client ZIPs remain compatible with older Render releases.
      if(response.status===404||response.status===405)response=await fetch(legacyPath,init);
      if(!response.ok){
        const data=await response.json().catch(()=>({}));
        throw Error(String(data.error||'Online story generation unavailable.').slice(0,180));
      }
      if(!response.headers?.get?.('content-type')?.includes('application/x-ndjson')||!response.body?.getReader)
        return await response.json();
      const reader=response.body.getReader(),decoder=new TextDecoder();
      let buffer='',story=null;
      const accept=line=>{
        if(!line.trim())return;
        const frame=JSON.parse(line);
        if(frame.kind==='error')throw Error(frame.error||'Online story generation failed');
        // A provisional visual can be invalidated by the server's actor,
        // spatial or pacing guard. Never paint before the FINAL scene passes.
        if(frame.kind==='story')story=frame;
      };
      try{
        while(true){
          const chunk=await reader.read();if(chunk.done)break;
          buffer+=decoder.decode(chunk.value,{stream:true});
          if(buffer.length>50000)throw Error('Online story stream exceeded its size limit');
          let i;while((i=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);accept(line);if(story)break}
          if(story){reader.cancel().catch(()=>{});break;}
        }
        if(!story){buffer+=decoder.decode();if(buffer.trim())accept(buffer); }
      }finally{reader.releaseLock?.()}
      if(!story)throw Error('Online story stream ended before a complete scene.');
      if(story.visualPrompt)onVisual?.(String(story.visualPrompt).slice(0,430));
      return story;
    }
    catch(e){
      const model=window.TLSOfflineAI?.modelStatus?.();
      if(model?.ready===true&&navigator.onLine===false)return generateOffline()
      if(e?.name==='AbortError')throw Error('Online story generation timed out. Your action was not lost.');throw e
    }
    finally{clearTimeout(timeout);pendingControllers.delete(controller)}
  }
  function inferredActionMode(action,chosenMode){
    if(chosenMode==='Direct')return chosenMode;
    const phrase=String(action||'').trim();
    // A direct instruction to another character is spoken, even if the last
    // turn left the composer on Do. Mixed physical+spoken turns remain Do.
    const npcOrder=/\b(?:tell|told|ask|asked|order|ordered|instruct|instructed)\s+(?:the\s+|my\s+)?(?:her|him|them|[A-Za-z][A-Za-z'-]+)\s+to\b/i.test(phrase);
    const namedOrder=/^\s*(?:hey\s+)?[A-Z][A-Za-z'-]{1,40}\s*[,!:]\s*(?:shoot|fire|unload|reload|aim|cover|drive|run|move|follow|attack|help|stop)\b/i.test(phrase);
    const physicalBefore=/^\s*(?:I\s+)?(?:(?:was|am|keep|kept|continue|continued)\s+)?(?:driv(?:e|es|ing)|steer(?:s|ing)?|run(?:s|ning)?|aim(?:s|ing)?|hold(?:s|ing)?|fight(?:s|ing)?)\b/i.test(phrase);
    if(chosenMode==='Do'&&(npcOrder||namedOrder)&&!physicalBefore&&!/^\*/.test(phrase))return 'Say';
    // A plain question is dialogue even if the composer remembers its prior
    // Do selection. Do not turn mixed stage directions into spoken-only turns.
    const plainQuestion=(/\?/.test(phrase)||/^[\s'"“]*(?:who|what|where|when|why|how|which|can|could|would|will|should|do|did|does|are|is|was|were|have|has)\b/i.test(phrase))&&
      !/\*[^*\n]{2,300}\*/.test(phrase)&&
      !/^\s*(?:I\s+)?(?:look(?:s|ed|ing)?|walk(?:s|ed|ing)?|stand(?:s|ing)?|sit(?:s|ting)?|reach(?:es|ed|ing)?|grab(?:s|bed|bing)?|drive|driving|run|running|fight(?:s|ing)?|open(?:s|ed|ing)?|move(?:s|d|ing)?)\b/i.test(phrase);
    if(chosenMode==='Do'&&plainQuestion)return 'Say';
    if(chosenMode!=='Say')return chosenMode;
    // Respect explicit Say selection. "Shoot!" is a spoken command, not
    // the player firing. Fully starred *actions* remain physical roleplay.
    const starred=/^\*[^*\n]{2,480}\*$/.test(phrase);
    const mixedNpcOrder=npcOrder&&physicalBefore;
    return starred||mixedNpcOrder?'Do':chosenMode;
  }
  async function actionTurn(action,chosenMode='Do',choiceMeta=null){
    if(busy||!active()||!world()||!progress()||!current())return;
    action=String(action||'').trim().slice(0,500);
    if(!action)return showStatus('Type an action or choose a story option.',true);
    const actualMode=inferredActionMode(action,chosenMode);
    if(actualMode!==chosenMode){chosenMode=actualMode;setMode(actualMode)}
    const p=progress(),epoch=storyEpoch;
    let dungeonSnapshot=null,dungeonItemsSnapshot=null;
    const rollbackDungeon=()=>{if(dungeonSnapshot)p.rpg55=JSON.parse(dungeonSnapshot);
      if(dungeonItemsSnapshot!==null){p.items=JSON.parse(dungeonItemsSnapshot);
        p.inventory=p.items.filter(item=>Number(item?.qty)>0).map(item=>item.name);}};
    const wantsDungeonDescent=chosenMode==='Do'&&world()?.id==='nightfall-hollow-vault'&&
      /\b(?:descend|go down|climb down|enter (?:the )?(?:vault|dungeon)|take the stairs down)\b/i.test(action);
    if(wantsDungeonDescent){
      const rpg=window.TLSRPG55?.rpg?.(),engine=window.TLSRPG55?.engine;
      if(rpg?.combat)return showStatus('Finish, negotiate or escape the current encounter before descending.',true);
      if(rpg&&engine?.descendDungeon){
        dungeonSnapshot=JSON.stringify(rpg);dungeonItemsSnapshot=JSON.stringify(p.items||[]);
        try{engine.descendDungeon(rpg);}
        catch(error){rollbackDungeon();return showStatus(String(error.message||error).slice(0,150),true);}
      }
    }
    if(chosenMode==='Direct')p.nfDirectorNote=action;
    // The Life Story age engine still handles its dedicated Grow button.
    // Regular Do/Say actions use the faster cloud-first one-scene engine so
    // a simple action never waits on the old lengthy introduction generator.
    findLegacyAction();
    stopVoice();busy=true;send.disabled=true;input.disabled=true;document.body.classList.add('nf-generating');
    const originalScene=p.scene,previous=current();
    const nextId='nf-ai-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
    const actionStartedAt=performance.now();
    // Use only the final validated story image plan. Early drafts sometimes
    // disagreed with the eventual scene and spent a picture on the wrong pose.
    let visualPlan='';
    let roll=null;
    // Only the dungeon side story uses enforced, save-contained RPG checks.
    // The result is calculated once before AI generation and passed to the server.
    if(world()?.id==='nightfall-hollow-vault'&&chosenMode==='Do'){
      const rpg=window.TLSRPG55?.rpg?.();
      const engine=window.TLSRPG55?.engine;
      if(rpg&&engine?.resolveAttempt){
        if(!dungeonSnapshot){dungeonSnapshot=JSON.stringify(rpg);dungeonItemsSnapshot=JSON.stringify(p.items||[]);}
        try{
          roll=engine.resolveAttempt(rpg,action,{mode:chosenMode,inventory:Array.isArray(p.items)?p.items:[],difficulty:rpg.rules?.difficulty});
          // Defer saving the roll, HP and floor until the scene commits.
        }catch(error){
          rollbackDungeon();
          busy=false;send.disabled=false;input.disabled=false;document.body.classList.remove('nf-generating');
          return showStatus('RPG rule error: '+String(error.message||error).slice(0,120),true);
        }
      }
    }
    // Story outcomes come from the authoritative roll when a dungeon check exists.
    const cloud=(typeof tlsOnlineAI==='function'?tlsOnlineAI():true)&&navigator.onLine!==false;
    showStatus(roll?'Fate: '+roll.die+'/20 · '+roll.outcome+' · '+(cloud?'Online':'Offline')+' AI is writing…':(cloud?'Online AI is writing the next scene…':'Offline AI is writing the next scene…'));
    try{
      let data=await requestBeat(action,chosenMode,roll,choiceMeta,null,'');
      if(chosenMode==='Do')data=completeFollowBeat(data,action,p,previous);
      if(roll)data=enforceDungeonBeat(data,roll,action,p.character?.name||world()?.hero);
      if(!active()||storyEpoch!==epoch){rollbackDungeon();return;}
      if(progress()!==p||p.scene!==originalScene)throw Error('The story changed during generation; please retry your action.');
      const generated=shortNarration(data.narrative||data.text);
      const spoken=String(data.line||'').trim();
      const rawDialogue=Array.isArray(data.dialogue)?data.dialogue.filter(d=>d&&typeof d.speaker==='string'&&typeof d.text==='string').slice(0,2):[];
      const replies=rawDialogue.map(d=>({speaker:d.speaker.slice(0,60),text:spokenOnly(d.text).slice(0,190),emotion:String(d.emotion||'').slice(0,50)}));
      if(!replies.length&&spoken)replies.push({speaker:String(data.speaker||previous?.speaker||'Character').slice(0,60),text:spoken.slice(0,240),emotion:''});
      // Even if an older server forgets to mention an unusual roleplay action,
      // the chosen attempt cannot disappear from the new visible scene.
      // The exact player turn already has its own on-screen echo. Appending
      // another paraphrased echo to narration made actions appear twice.
      const narrative=generated.slice(0,1800);
      if(narrative.length<35)throw Error('The AI did not create a full next scene. Your current scene is unchanged.');
      if(generated===String(previous?.text||'').trim())throw Error('The AI repeated the old scene. Retry this turn.');
      // After an intentional choice, allow a couple of natural story beats
      // before another four-way decision. Continue is not itself a decision.
      const urgentDecision=data.decisionPoint===true||/^(yes|true)$/i.test(String(data.decisionPoint||''));
      const {quietBeats,showChoices}=decisionCadence(action,p.nfQuietBeats,urgentDecision);
      const labels=showChoices?choicesFor(narrative,data,{text:narrative,line:spoken,speaker:data.speaker||previous?.speaker}):[];
      const previousSpace=physicalTableau(p,previous);
      const room=physicalRoom(data.label,data.playerSpace?.location,previousSpace.location)||'Unknown physical location';
      const stableSpace=mergePhysicalTableau(previousSpace,data.playerSpace,{
        fromLabel:previousSpace.location,toLabel:room,action,
        allowBlanket:blanketAuthorized(p,previous)});
      visualPlan=String(data.visualPrompt||'').slice(0,430);
      stableSpace.location=room;
      const nextScene={label:room.slice(0,90),location:room.slice(0,110),
        title:String(data.title||('After: '+action.replace(/^[*\s]+|[*\s]+$/g,'').slice(0,70))).slice(0,110),
        speaker:String(data.speaker||previous?.speaker||'Narrator').slice(0,70),
        line:spoken.slice(0,220),text:narrative,playerAction:chosenMode==='Direct'?'':action,playerActionMode:chosenMode,
        directorInstruction:chosenMode==='Direct'?action:'',
        playerSpace:stableSpace,nfArtRevision:1,wardrobeChanges:Array.isArray(data.wardrobeChanges)?data.wardrobeChanges.slice(0,8):[],
        visualPrompt:visualPlan||
          ('Illustrate the immediate consequence of the player action: '+action+'. '+generated.slice(0,500)),
        dialogue:replies,
        itemEvents:Array.isArray(data.itemEvents)?data.itemEvents.slice(0,12).map(e=>({
          type:String(e?.type||'transfer').slice(0,20),
          item:String(e?.item||'').slice(0,100),
          from:String(e?.from||'world').slice(0,65),
          to:String(e?.to||'world').slice(0,65),
          quantity:Math.max(1,Math.min(99,Number(e?.quantity)||1)),
          location:String(e?.location||'').slice(0,25)})):[],
        mood:String(data.mood||previous?.mood||world().tone).slice(0,60),nfCanContinue:!showChoices,
        choices:labels.map((label,i)=>[String(i+1),label,nextId])};
      window.NightFallCharacter?.recordWardrobe?.(world(),p,nextScene);
      if(visualPlan&&cloud)window.TLSVisuals?.prefetchForAction?.({sceneId:nextId,
        visualPrompt:visualPlan,finalScene:nextScene,playerSpace:stableSpace,action,actionStartedAt});
      // Persistent, per-save dialogue history. Claims remain the PLAYER'S
      // claims, not verified world facts; speakers are never reassigned.
      const intent=dialoguePlan(action,chosenMode,previous,p);
      p.nfDialogueTurns=Array.isArray(p.nfDialogueTurns)?p.nfDialogueTurns:[];
      p.nfDialogueTurns.push({scene:nextId,at:Date.now(),mode:chosenMode,target:intent.target,
        explicit:intent.explicit,player:action,
        responses:replies.slice(0,4).map(r=>({speaker:r.speaker,text:r.text}))});
      p.nfDialogueTurns=p.nfDialogueTurns.slice(-65);
      p.nfQuietBeats=showChoices?0:quietBeats;
      if(chosenMode==='Direct'){
        p.nfDirectorFacts=Array.isArray(p.nfDirectorFacts)?p.nfDirectorFacts:[];
        if(!p.nfDirectorFacts.includes(action))p.nfDirectorFacts.push(action);
        p.nfDirectorFacts=p.nfDirectorFacts.slice(-40);
        p.nfDirectorNote='';
      }
      if(nextScene.playerSpace)p.nfPlayerSpace=nextScene.playerSpace;
      if(typeof data.resolvedConflict==='string'&&data.resolvedConflict.trim()){
        p.nfResolvedConflicts=Array.isArray(p.nfResolvedConflicts)?p.nfResolvedConflicts:[];
        if(!p.nfResolvedConflicts.includes(data.resolvedConflict))p.nfResolvedConflicts.push(data.resolvedConflict);
        p.nfResolvedConflicts=p.nfResolvedConflicts.slice(-15);
      }
      p.aiScenes=p.aiScenes||{};p.aiScenes[nextId]=nextScene;
      p.path=Array.isArray(p.path)?p.path:[];
      p.path.push({from:originalScene,to:nextId,choice:chosenMode+': '+action,authoredTarget:choiceMeta?.target||null});p.path=p.path.slice(-80);
      p.nfMemories=Array.isArray(p.nfMemories)?p.nfMemories:[];
      p.nfMemories.push({action:chosenMode+': '+action,result:narrative.slice(0,340),dialogue:nextScene.dialogue.map(d=>d.speaker+': '+d.text).join(' | ').slice(0,640),scene:nextId,location:nextScene.label});
      // This is only a recent-context cache; the complete private history is
      // archived separately by saveProgress(), without an age/turn cutoff.
      p.nfMemories=p.nfMemories.slice(-30);
      p.aiHistory=Array.isArray(p.aiHistory)?p.aiHistory:[];
      p.aiHistory.push({scene:nextId,at:Date.now(),line:nextScene.line});p.aiHistory=p.aiHistory.slice(-35);
      p.lastDecision={from:originalScene,to:nextId,choice:action,at:Date.now()};p.lastTransition='';
      p.scene=nextId;p.count=(Number(p.count)||0)+1;
      try{addLog(chosenMode+': '+action)}catch(_){}
      try{render()}catch(e){p.scene=originalScene;throw e}
      if(world()?.id==='nightfall-hollow-vault'){
        if(roll&&!roll.blocked)window.TLSRPG55?.engine?.exp?.(window.TLSRPG55.rpg(),roll.pass?12:4,roll.pass?'Successful dungeon check':'Learned from a failed check');
        window.TLSRPG55?.syncHero?.();
        if(typeof syncInventory==='function')syncInventory();
        if(typeof saveProgress==='function')saveProgress();
      }
      input.value='';toggleReader(false);
      if(chosenMode==='Direct')setMode('Do');
      showStatus(roll?(roll.blocked?'Blocked: '+roll.reason:roll.skill+' '+roll.total+'/'+roll.dc+' · '+roll.outcome+(typeof roll.damage==='number'?' · '+roll.damage+' damage':'')+(roll.enemy?' · '+roll.enemy+' HP '+roll.enemyHp+'/'+roll.enemyMaxHp:'')):'');
    }catch(e){window.TLSVisuals?.cancelPrefetch?.(nextId);
      if(chosenMode==='Direct'&&p.nfDirectorNote===action)p.nfDirectorNote='';
      if(dungeonSnapshot&&progress()===p){rollbackDungeon();if(typeof saveProgress==='function')saveProgress();}
      if(!active()||storyEpoch!==epoch)return;
      console.warn('NightFall action did not advance:',e);showStatus(String(e?.message||e).slice(0,180),true);}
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
    send=makeButton('➤','send',()=>actionTurn(input.value,mode));send.setAttribute('aria-label','Generate next story scene');
    modeRow.append(modeButton,input,send);
    growButton=makeButton('⏳ Age +1','grow',()=>{
      if(findLegacyAction()&&legacyGrow&&!legacyGrow.disabled){legacyGrow.click();showStatus('One year passes in your current story…')}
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
      makeButton('✎ Direct','director',()=>{setMode('Direct');input.focus();showStatus('Describe the change to the world. It will happen in the next scene and remain canon.');}),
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
      const p=progress();if(!button||button.disabled||!p)return;
      // All visible story choices should cause an immediate reaction to THAT
      // choice, including authored opening scenes. Keep its planned destination
      // as private continuity rather than jumping to an unrelated canned frame.
      const localReady=window.TLSOfflineAI?.modelStatus?.()?.ready===true;
      if(navigator.onLine===false&&!localReady)return; // keep authored offline play
      event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
      const chosen=textFromChoice(button);
      const source=current();
      const authored=Array.isArray(source?.choices)?source.choices.find(c=>Array.isArray(c)&&String(c[1]).trim()===chosen):null;
       const target=authored?.[2]&&authored[2]!==p.scene?authored[2]:null;
      const targetScene=target?(progress()?.aiScenes?.[target]||world()?.scenes?.[target]):null;
      const choiceMeta=target?{target,consequence:authored?.[3]||'',
        nextSceneContext:targetScene?{label:targetScene.label,title:targetScene.title,text:String(targetScene.text||'').slice(0,550)}:null}:null;
      actionTurn(chosen,'Do',choiceMeta);
    },true);
    const ai=$('aiBtn');if(ai)ai.onclick=()=>actionTurn('Let the next story beat happen naturally, respecting the last choice.','Do');
    const actionEcho=el('p','nf-action-echo');actionEcho.id='nfCinemaActionEcho';actionEcho.hidden=true;
    const dialogueHost=el('div','nf-cinema-dialogue');dialogueHost.id='nfCinemaDialogue';dialogueHost.hidden=true;
    overlay.insertBefore(actionEcho,choices);
    overlay.insertBefore(dialogueHost,choices);
    const narrative=$('narrative');if(narrative)new MutationObserver(updateSceneUI).observe(narrative,{childList:true,subtree:true,characterData:true});
    new MutationObserver(findLegacyAction).observe(stage,{childList:true,subtree:true});
    // Observe *entering/leaving* the story, not every body class write.
    // Previously toggleReader(false) wrote body classes inside this observer,
    // triggering the same observer again in a microtask loop when Back was hit.
    let wasPlaying=active();
    new MutationObserver(()=>{
      const nowPlaying=active();
      if(nowPlaying===wasPlaying)return;
      wasPlaying=nowPlaying;
      if(!nowPlaying){
        storyEpoch++;
        for(const controller of pendingControllers)controller.abort();
        stopVoice();reader=false;imageOnly=false;
        if(readerSheet)readerSheet.hidden=true;
        if(document.body.classList.contains('nf-reader-mode'))document.body.classList.remove('nf-reader-mode');
        if(document.body.classList.contains('nf-image-only'))document.body.classList.remove('nf-image-only');
        lastScene='';
      }else updateSceneUI();
    }).observe(document.body,{attributes:true,attributeFilter:['class']});
    window.NightFallCinema={generate:actionTurn,showReader:toggleReader,toggleImage,speakCharacter,stopVoice,version:'1.1'};
    updateSceneUI();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})();

