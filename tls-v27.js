/* The Last Signal 2.7: background presets + integrated character conversation UI. */
(()=>{'use strict';
  const by=id=>document.getElementById(id);
  const showStatus=text=>{const el=by('tlsSceneryStatus');if(el)el.textContent=text};
  const redraw=()=>{if(typeof render==='function' && document.body.classList.contains('playing'))render()};
  const mode=by('tlsSceneSource'),tone=by('tlsSceneTheme'),frame=by('tlsSceneFrame');
  if(mode){mode.value=typeof tlsSceneMode==='function'?tlsSceneMode():'live';mode.addEventListener('change',()=>{localStorage.setItem('tls_scene_source_v27',mode.value);localStorage.setItem('tls_online_scene_art_v1',String(mode.value==='online'));redraw();showStatus(mode.value==='online'?'Online AI scenes enabled. New scene pictures use API credits.':'Preset scenery applied. No image generation or credits required.')})}
  if(tone){tone.value=typeof tlsSceneTone==='function'?tlsSceneTone():'auto';tone.addEventListener('change',()=>{localStorage.setItem('tls_scene_theme_v27',tone.value);redraw()})}
  if(frame){const saved=typeof tlsSceneFrame==='function'?tlsSceneFrame():null;frame.value=saved===null?'auto':String(saved);frame.addEventListener('change',()=>{localStorage.setItem('tls_scene_frame_v27',frame.value);redraw()})}
  by('tlsApplyScenery')?.addEventListener('click',()=>{redraw();showStatus('Scenery saved. This background setting will apply to the next story scene too.')});
  // This is a local conversation UI. Actual free-form responses require the embedded native model,
  // which is installed once by the player. Otherwise the legacy scripted fallback is labeled.
  const open=document.createElement('button');open.type='button';open.id='tlsV27TalkOpen';open.textContent='☷ Talk';open.setAttribute('aria-label','Talk to a story character');
  const panel=document.createElement('section');panel.id='tlsV27Talk';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Character conversation');
  panel.innerHTML='<div class="tlsv27-card"><div class="tlsv27-head"><h3>☷ Character conversation</h3><button type="button" id="tlsV27TalkClose">✕ Close</button></div><p class="tlsv27-hint" id="tlsV27Speaker">Talk freely to the character in your current scene.</p><div class="tlsv27-thread" id="tlsV27Thread" role="log" aria-live="polite"></div><div class="tlsv27-compose"><input id="tlsV27ChatText" maxlength="900" placeholder="Ask anything about the story…" aria-label="Your message"><button id="tlsV27ChatSend" type="button">Send</button></div><p class="tlsv27-hint" id="tlsV27ModeHint">Offline conversations require the on-device model in Settings.</p><button type="button" id="tlsV27ModelSettings">⚙ Conversation AI settings</button></div>';
  document.body.append(open,panel);
  const $=id=>panel.querySelector('#'+id);
  const saveKey='tls_v27_conversation_v1';
  let messages=[];
  const currentStory=()=>String(window.TLSGameConversation?.getContext?.().story||'unknown');
  const getHistory=()=>{try{return JSON.parse(localStorage.getItem(saveKey)||'{}')}catch(_){return {}}};
  const load=()=>{const records=getHistory();messages=Array.isArray(records[currentStory()])?records[currentStory()].slice(-35):[];paint()};
  function save(){try{const r=getHistory();r[currentStory()]=messages.slice(-35);localStorage.setItem(saveKey,JSON.stringify(r))}catch(_){/* Storage full: do not break gameplay. */}}
  function paint(){const thread=$('tlsV27Thread');thread.replaceChildren();for(const m of messages){const div=document.createElement('div');div.className='tlsv27-message'+(m.role==='player'?' mine':'');const label=document.createElement('small');label.textContent=m.speaker||'Character';const text=document.createElement('span');text.textContent=m.text||'';div.append(label,text);thread.append(div)}thread.scrollTop=thread.scrollHeight;}
  function refreshHint(){const c=window.TLSGameConversation?.getContext?.();$('tlsV27Speaker').textContent=c?.speaker?`Talking to ${c.speaker} · in your current scene`:'Start a story to talk to a character.';
    const online=typeof tlsOnlineAI==='function'?tlsOnlineAI():true;
    const status=window.TLSOfflineAI?.modelStatus?.();
    $('tlsV27ModeHint').textContent=online?'Online character dialogue — uses the hosted AI text service.':status?.ready?'On-device conversation AI ready — no text API charges.':'Offline conversation model not ready. Install the model in Settings for real on-device AI; otherwise replies are scripted.';}
  open.onclick=()=>{panel.hidden=false;refreshHint();load();$('tlsV27ChatText').focus()};
  $('tlsV27TalkClose').onclick=()=>panel.hidden=true;
  panel.addEventListener('click',e=>{if(e.target===panel)panel.hidden=true});
  const send=async()=>{const text=$('tlsV27ChatText').value.trim();if(!text)return;$('tlsV27ChatText').value='';const btn=$('tlsV27ChatSend');btn.disabled=true;try{
    if(!document.body.classList.contains('playing'))throw Error('Start a story before chatting.');
    if(typeof window.TLSGameConversation?.send!=='function')throw Error('Conversation engine is not loaded.');
    await window.TLSGameConversation.send(text);
  }catch(e){$('tlsV27ModeHint').textContent=e.message}finally{btn.disabled=false;refreshHint()}};
  $('tlsV27ChatSend').onclick=send;
  $('tlsV27ChatText').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}});
  $('tlsV27ModelSettings').onclick=()=>{panel.hidden=true;by('settingsBtn')?.click()};
  window.addEventListener('tls-v27-chat',e=>{const d=e.detail||{};if(!panel.hidden && String(d.story||'')===currentStory()){
    messages.push({role:d.role,speaker:d.speaker,text:d.text,scene:d.scene});messages=messages.slice(-35);save();paint();
  }else if(String(d.story||'')===currentStory()){
    const saved=getHistory();const list=Array.isArray(saved[currentStory()])?saved[currentStory()]:[];list.push({role:d.role,speaker:d.speaker,text:d.text,scene:d.scene});saved[currentStory()]=list.slice(-35);try{localStorage.setItem(saveKey,JSON.stringify(saved))}catch(_){}}
  });
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)panel.hidden=true});
  console.info('TLS v2.7: preset live scenery and in-game on-device character conversation loaded');
})();
