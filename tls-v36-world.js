/* The Last Signal v3.6 — web-only living-world features. No native permissions.
   All story data stays in the existing per-playthrough saved state. */
(()=>{'use strict';
 if(window.TLSLivingWorld)return;
 const $=id=>document.getElementById(id),MAX_EVENTS=36,MAX_BRANCHES=12;
 const text=(value,max=240)=>String(value??'').trim().slice(0,max);
 const h=(tag,cls='',content)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(content!==undefined)x.textContent=String(content);return x};
 const current=()=>{try{return typeof selected!=='undefined'&&typeof state!=='undefined'&&selected&&state?{world:selected,run:state}:null}catch(_){return null}};
 const persist=()=>{try{if(typeof saveProgress==='function')saveProgress()}catch(e){console.warn('Living World: could not save',e)}};
 const ensure=()=>{
  const ctx=current();if(!ctx)return null;
  const {run}=ctx;
  if(!run.livingWorld||typeof run.livingWorld!=='object')run.livingWorld={version:1,createdAt:Date.now(),events:[],people:{},places:[],branches:[],endings:[],memories:[],checks:[],player:{alias:'',style:'',role:''},rollsEnabled:true};
  const c=run.livingWorld;
  for(const key of ['events','places','branches','endings','memories','checks'])if(!Array.isArray(c[key]))c[key]=[];
  if(!c.people||typeof c.people!=='object'||Array.isArray(c.people))c.people={};
  if(!c.player||typeof c.player!=='object')c.player={};
  return c;
 };
 const getScene=()=>{const x=current();if(!x)return null;return x.run.aiScenes?.[x.run.scene]||x.world.scenes?.[x.run.scene]||x.world.scenes?.start||null};
 const skipSpeaker=name=>/^(?:unknown|narrator|transmission|system|voice|radio|you|player|none|the signal|silence)$/i.test(name)||!name;
 const speaker=scene=>text(scene?.speaker||'',65).replace(/\s+[·|—-].*$/,'');
 const record=(type,description,scene)=>{const c=ensure();if(!c)return;c.events.unshift({type,text:text(description,220),at:Date.now(),scene:text(scene||current()?.run.scene,80)});c.events=c.events.slice(0,MAX_EVENTS)};
 const rememberPlace=scene=>{const c=ensure();if(!c||!scene)return;const id=text(current()?.run.scene,80),label=text(scene.label||scene.title||id,125);if(!c.places.some(p=>p.id===id))c.places.push({id,label,at:Date.now()});c.places=c.places.slice(-65);};
 const link=(who,delta=0)=>{const c=ensure(),name=text(who,65);if(!c||skipSpeaker(name))return null;
  let row=c.people[name];if(!row)row=c.people[name]={name,trust:50,bond:0,metAt:Date.now(),events:[],notes:[]};
  row.trust=Math.min(100,Math.max(0,(Number(row.trust)||50)+delta));row.bond=Math.min(100,Math.max(0,(Number(row.bond)||0)+(delta>0?2:delta<0?1:0)));return row;
 };
 const relationDelta=label=>/betray|lie to|attack|abandon|threaten|accuse|steal from|insult/i.test(label)?-12:/protect|save|help|promise|trust|defend|support|comfort|give|befriend|listen/i.test(label)?8:/ask|talk|question|meet|greet|share/i.test(label)?2:0;
 function beforeChoice(from,label,to){const x=current(),c=ensure();if(!x||!c)return;
  // Prevent recursive snapshots. Save only a bounded state snapshot for each branch.
  const run=structuredCloneSafe(x.run);if(run.livingWorld){run.livingWorld.branches=[];run.livingWorld.events=run.livingWorld.events?.slice(0,12)||[];run.livingWorld.checks=run.livingWorld.checks?.slice(0,12)||[];}
  run.history=(run.history||[]).slice(0,12);run.aiHistory=(run.aiHistory||[]).slice(-8);
  c.branches.unshift({id:'branch-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),from:text(x.run.scene,75),location:text(from?.label||from?.title,100),choice:text(label,140),to:text(to?.title||to?.label,110),at:Date.now(),snapshot:run});
  c.branches=c.branches.slice(0,MAX_BRANCHES);
 }
 function structuredCloneSafe(v){return JSON.parse(JSON.stringify(v))}
 function afterChoice(from,label,to){const x=current(),c=ensure();if(!x||!c)return;
  const who=speaker(from),delta=relationDelta(label),person=link(who,delta);
  if(person){person.events.unshift(text(label,120));person.events=person.events.slice(0,8)}
  record('choice',label,x.run.scene);rememberPlace(to);
  const heading=text(to?.title||'',110);if(/^(ending|finale)\b/i.test(heading)||/^(ending|finale)$/i.test(x.run.scene))unlockEnding(heading||x.run.scene);
  persist();
 }
 function unlockEnding(title){const c=ensure();if(!c)return;const name=text(title,110);if(!c.endings.some(e=>e.title===name))c.endings.push({title:name,at:Date.now(),scene:current()?.run.scene});c.endings=c.endings.slice(-40);}
 function afterRender(){if(!document.body.classList.contains('playing'))return;ensure();const s=getScene();rememberPlace(s);link(speaker(s));decoratePrompts();}
 function onConversation(d){if(!d||!current()||String(d.story||'')!==String(current().world.id))return;
  const role=String(d.role||'');if(role==='player'){record('dialogue','You: '+text(d.text,165));}
  else if(role==='character'){const who=text(d.speaker,65),p=link(who,1);if(p){p.lastSaid=text(d.text,220)}record('dialogue',who+': '+text(d.text,160));}
  persist();
 }
 function pinMemory(note){const c=ensure();if(!c)return false;const s=text(note,220);if(s.length<3||c.memories.some(x=>x.text.toLowerCase()===s.toLowerCase()))return false;c.memories.unshift({text:s,at:Date.now(),pinned:true});c.memories=c.memories.slice(0,35);record('memory','Pinned: '+s);persist();return true;}
 function deleteMemory(i){const c=ensure();if(!c||!c.memories[i])return;c.memories.splice(i,1);persist();}
 function aiContext(){const x=current(),c=ensure();if(!x||!c)return '';
  const relations=Object.values(c.people).slice(-9).map(p=>`${p.name}: trust ${p.trust}/100, bond ${p.bond}/100${p.lastSaid?', recently said '+text(p.lastSaid,90):''}`).join('; ');
  const facts=c.memories.filter(m=>m.pinned).slice(0,12).map(m=>m.text).join('; ');
  const actions=c.events.filter(e=>e.type==='choice'||e.type==='action').slice(0,5).map(e=>e.text).join('; ');
  return text(`CANONICAL PLAYTHROUGH MEMORY — do not invent facts: Player ${c.player.alias||x.run.character?.name||x.world.hero||'protagonist'}; pinned facts: ${facts||'none'}; relationships: ${relations||'not yet established'}; recent choices/actions: ${actions||'none'}; current place: ${text(getScene()?.label,80)}.`,1450);
 }
 function branchFrom(i){const x=current(),c=ensure(),row=c?.branches[i];if(!x||!row||!row.snapshot)return;
  if(!confirm('Create a NEW saved adventure starting before this decision? Your current run will remain saved.'))return;
  try{
   persist();const snapshot=structuredCloneSafe(row.snapshot);if(!snapshot.livingWorld)snapshot.livingWorld={};snapshot.livingWorld.branches=[];
   createSlot(x.world,snapshot,x.world.title+' · Alternate '+new Date().toLocaleDateString());
   if(typeof closeDrawer==='function')closeDrawer();
   if(typeof render==='function')render();
   if(typeof addLog==='function')addLog('Started an alternate timeline before: '+row.choice);
   const status=$('status');if(status)status.textContent='New alternate timeline saved. Your original adventure is unchanged.';
  }catch(e){alert('Could not create alternate timeline: '+e.message)}
 }
 function roll(skill='focus',difficulty=12){const x=current(),c=ensure();if(!x||!c)return null;
  const n=Math.floor(Math.random()*20)+1,stat=skill==='power'?Number(x.run.power)||42:Number(x.run.focus)||75;
  const bonus=Math.max(-2,Math.min(5,Math.floor((stat-45)/12))),total=n+bonus,pass=total>=difficulty;
  const entry={skill,die:n,bonus,total,difficulty,pass,at:Date.now(),scene:x.run.scene};
  c.checks.unshift(entry);c.checks=c.checks.slice(0,30);record('check',`${skill.toUpperCase()} ${total} vs ${difficulty} — ${pass?'success':'setback'}`);
  if(pass){x.run.focus=Math.min(100,(Number(x.run.focus)||75)+2);x.run.character=x.run.character||{};x.run.character.experience=(Number(x.run.character.experience)||0)+3;x.run.character.level=1+Math.floor(x.run.character.experience/50)}
  else x.run.focus=Math.max(5,(Number(x.run.focus)||75)-3);
  persist();if(typeof render==='function')render();return entry;
 }
 const button=(name,fn,style='btn')=>{const b=h('button',style,name);b.type='button';b.addEventListener('click',fn);return b};
 const card=(label,detail)=>{const box=h('div','tls36-card');box.append(h('strong','',label));if(detail)box.append(h('p','tls36-small',detail));return box};
 function renderPanel(area,view){const x=current(),c=ensure();if(!x||!c||!area)return false;
  const heading=(title,subtitle)=>{area.append(h('h3','',title),h('p','tls36-muted',subtitle))};
  const empty=t=>area.append(h('p','tls36-empty',t));
  if(view==='relationships'){
   heading('People & relationships','Trust and bonds change as you interact with story characters. These values belong to this saved adventure.');
   const rows=Object.values(c.people).sort((a,b)=>b.bond-a.bond);
   if(!rows.length)empty('No characters encountered yet. Continue the story to meet them.');
   for(const p of rows){const box=card(p.name,`Trust ${p.trust}/100 · Bond ${p.bond}/100`);const bar=h('div','tls36-meter'),fill=h('i');fill.style.width=p.trust+'%';bar.append(fill);box.append(bar);if(p.lastSaid)box.append(h('p','tls36-muted','Recently: “'+text(p.lastSaid,150)+'”'));if(p.events?.length)box.append(h('p','tls36-small','Last interaction: '+p.events[0]));area.append(box)}
   return true;
  }
  if(view==='timeline'){
   heading('Branching Timeline','Each checkpoint is recorded BEFORE a decision. Branching creates another save slot; your current story remains intact.');
   if(!c.branches.length)empty('Make a story decision to create your first checkpoint.');
   c.branches.forEach((r,i)=>{const box=card(r.location||'Story checkpoint',r.choice+' → '+r.to);box.append(h('small','tls36-muted',new Date(r.at).toLocaleString()));box.append(button('↗ Play a different choice',()=>branchFrom(i)));area.append(box)});
   return true;
  }
  if(view==='world'){
   heading('World map · discovered locations','A travel journal of places you actually visited, without inventing locations or routes.');
   if(!c.places.length)empty('New locations appear as you explore.');
   c.places.slice().reverse().forEach((p,i)=>area.append(card((i===c.places.length-1?'◉ ':'○ ')+p.label,'Discovered '+new Date(p.at).toLocaleDateString())));
   return true;
  }
  if(view==='base'){
   heading('Your sanctuary','A private place for important notes, character identity and your memories.');
   area.append(card('Current hero',c.player.alias||x.run.character?.name||x.world.hero||'Protagonist'));
   area.append(button('✎ Customize hero',()=>openPanel('avatar')));
   area.append(button('✧ Memory journal',()=>openPanel('memories')));
   area.append(button('🏆 Endings & gallery',()=>openPanel('gallery')));
   return true;
  }
  if(view==='memories'){
   heading('Pinned story memory','Store the facts that characters and AI narration should remember. Memories are private to this saved adventure.');
   const input=h('textarea','tls36-note-input');input.rows=3;input.maxLength=220;input.placeholder='Example: Ren promised to meet me on the roof after sunset.';area.append(input);
   area.append(button('＋ Pin this memory',()=>{if(pinMemory(input.value)){openPanel('memories')}else alert('Enter a new memory of at least three characters.')}));
   if(!c.memories.length)empty('No pinned memories yet. Add a promise, identity detail, clue, or important fact.');
   c.memories.forEach((m,i)=>{const box=card(m.text,new Date(m.at).toLocaleString());box.append(button('Remove memory',()=>{if(confirm('Remove this memory?')){deleteMemory(i);openPanel('memories')}}));area.append(box)});
   area.append(h('h4','', 'Recent story events'));c.events.slice(0,14).forEach(e=>area.append(card(e.text, e.type+' · '+new Date(e.at).toLocaleTimeString())));
   return true;
  }
  if(view==='avatar'){
   heading('Customize your hero','Your story name and visual description are saved for this playthrough; they guide future AI conversations.');
   const f=h('div','tls36-fields');
   const makeInput=(label,value,limit)=>{const wrap=h('label','',label),input=h('input');input.value=value||'';input.maxLength=limit;wrap.append(input);f.append(wrap);return input};
   const name=makeInput('Your name or nickname',c.player.alias||'',65);
   const role=makeInput('Role or backstory',c.player.role||'',140);
   const style=makeInput('Appearance / anime visual design',c.player.style||'',180);
   area.append(f,button('Save hero profile',()=>{c.player={alias:text(name.value,65),role:text(role.value,140),style:text(style.value,180)};if(c.player.alias){x.run.character=x.run.character||{};x.run.character.name=c.player.alias}persist();openPanel('avatar')}));
   return true;
  }
  if(view==='checks'){
   heading('RPG skill checks','Optional d20 checks. Difficulty 12; your current stats affect success. These checks affect focus and experience.');
   area.append(button('🎲 Focus check',()=>{const r=roll('focus');if(r){openPanel('checks');showNote(`Focus: ${r.die}+${r.bonus}=${r.total} · ${r.pass?'Success':'Setback'}`)}}));
   area.append(button('🎲 Power check',()=>{const r=roll('power');if(r){openPanel('checks');showNote(`Power: ${r.die}+${r.bonus}=${r.total} · ${r.pass?'Success':'Setback'}`)}}));
   if(!c.checks.length)empty('No checks yet.');
   c.checks.slice(0,15).forEach(r=>area.append(card(`${r.skill}: ${r.total} / ${r.difficulty}`,`${r.pass?'Success':'Setback'} · d20 ${r.die} + ${r.bonus}`)));
   return true;
  }
  if(view==='gallery'){
   heading('Endings & scene gallery','An index of story moments you have unlocked, not a replacement for the existing anime illustrations.');
   area.append(h('h4','','Unlocked endings'));if(!c.endings.length)empty('Your ending achievements will appear after you reach a finale.');
   c.endings.forEach(e=>area.append(card('★ '+e.title,new Date(e.at).toLocaleDateString())));
   area.append(h('h4','','Visited scenes'));c.places.slice().reverse().forEach(p=>area.append(card('✧ '+p.label,'Story location')));
   return true;
  }
  return false;
 }
 function showNote(message){const el=$('tls36ActionStatus');if(el)el.textContent=message;else if($('status'))$('status').textContent=message;}
 function openPanel(panel){if(typeof openDrawer==='function')openDrawer(panel)}
 function command(raw){const m=raw.trim().match(/^\/(\w+)(?:\s+([\s\S]+))?$/);if(!m)return false;
  const op=m[1].toLowerCase(),arg=text(m[2]||'',220),x=current();if(!x)return false;
  if(op==='remember'){showNote(pinMemory(arg)?'Memory pinned.':'Enter a new fact after /remember.');return true}
  if(op==='recap'){const c=ensure();showNote((c.events.slice(0,6).map(e=>e.text).reverse().join(' · ')||'No decisions yet.').slice(0,800));return true}
  if(op==='status'){showNote(`Focus ${x.run.focus}% · Power ${x.run.power}% · Clues ${x.run.clues} · Scene ${getScene()?.title||x.run.scene}`);return true}
  if(op==='inventory'){showNote((x.run.inventory||[]).join(', ')||'Your bag is empty.');return true}
  if(op==='look'){const s=getScene();showNote([s?.label,s?.text].filter(Boolean).join(' — ').slice(0,700));return true}
  if(op==='roll'){const r=roll(/power/i.test(arg)?'power':'focus');showNote(`Rolled ${r?.die}+${r?.bonus}=${r?.total}: ${r?.pass?'success':'setback'}.`);return true}
  if(op==='map'||op==='timeline'||op==='memories'){openPanel(op==='map'?'world':op);return true}
  showNote('Commands: /recap · /status · /inventory · /look · /roll [power] · /remember fact · /map · /timeline · /memories');return true;
 }
 function decoratePrompts(){const row=$('tls36Prompts'),s=getScene(),ctx=current();if(!row||!s||!ctx)return;const key=ctx.world.id+'|'+ctx.run.scene;if(row.dataset.key===key)return;row.dataset.key=key;row.replaceChildren();
  const options=(s.choices||[]).slice(0,3);for(const choice of options){const t=text(choice[1]||'',110);if(!t)continue;row.append(button(t,()=>{const input=$('words');if(input){input.value=t;input.focus()}},'tls36-chip'))}
 }
 function init(){
  if(window.TLSLivingWorld)return;
  // Functions in the original page are intentionally left intact; wrap their public entrypoints.
  const origChoose=window.choose;
  if(typeof origChoose==='function'){window.choose=function(...args){const from=getScene(),to=current()?.world?.scenes?.[args[0]]||null;if(to)beforeChoice(from,args[1],to);const result=origChoose.apply(this,args);if(to)afterChoice(from,args[1],to);return result}}
  const origRender=window.render;
  if(typeof origRender==='function'){window.render=function(...args){const result=origRender.apply(this,args);afterRender();return result}}
  // Inject pinned canon as ephemeral context into the existing dialogue/AI calls.
  // It is removed immediately after each request is assembled, so it never appears
  // in the saved history or becomes an accidental visible "choice".
  function contextual(call,args,self){
   const x=current(),brief=aiContext();if(!x||!brief)return call.apply(self,args);
   const marker='CANON FOR THIS RUN: '+text(brief,1000);
   x.run.history=Array.isArray(x.run.history)?x.run.history:[];
   x.run.history.unshift(marker);
   try{return call.apply(self,args)}finally{
    const index=x.run.history.indexOf(marker);if(index>=0)x.run.history.splice(index,1);
    persist();
   }
  }
  const origSay=window.say;
  if(typeof origSay==='function'){
   window.say=function(...args){return contextual(origSay,args,this)};
   if(window.TLSGameConversation)window.TLSGameConversation.send=window.say;
  }
  const aiContinue=$('aiBtn');if(aiContinue){aiContinue.addEventListener('click',()=>{
   const x=current(),brief=aiContext();if(!x||!brief)return;
   const marker='CANON FOR THIS RUN: '+text(brief,1000);
   x.run.history=Array.isArray(x.run.history)?x.run.history:[];x.run.history.unshift(marker);
   queueMicrotask(()=>{const i=x.run.history.indexOf(marker);if(i>=0)x.run.history.splice(i,1);persist()});
  },true)}
  const origDrawer=window.renderDrawer;
  if(typeof origDrawer==='function'){window.renderDrawer=function(...args){const view=(typeof activeDrawerPanel!=='undefined'?activeDrawerPanel:'');const area=$('drawerBody');if(['relationships','timeline','world','base','memories','avatar','checks','gallery'].includes(view)&&area){area.replaceChildren();renderPanel(area,view);document.querySelectorAll('#gameNav [data-panel]').forEach(n=>n.classList.toggle('active',n.dataset.panel===view));return}return origDrawer.apply(this,args)}}
  const nav=$('gameNav');if(nav){
   // Older versions added the same conversation entry twice. Keep one working shortcut.
   const chatNav=[...nav.querySelectorAll('button')].filter(b=>/Conversation Generator/i.test(b.textContent||''));
   chatNav.slice(1).forEach(b=>b.remove());
   for(const [key,emoji,title,caption] of [['memories','✦','Memories','Pinned facts'],['checks','🎲','RPG Checks','Dice and skills'],['gallery','✧','Gallery','Scenes & endings']]){
   if(nav.querySelector(`[data-panel="${key}"]`))continue;const b=button('',()=>openPanel(key));b.dataset.panel=key;b.innerHTML=`<span class="tls-nav-icon">${emoji}</span><span>${title}<small>${caption}</small></span>`;nav.append(b)}
   // The game's delegated menu handler runs after this listener. Prevent duplicate renders.
   nav.addEventListener('click',e=>{const b=e.target.closest('[data-panel]');if(!b||!['memories','checks','gallery'].includes(b.dataset.panel))return;e.stopImmediatePropagation();openPanel(b.dataset.panel)},true);
  }
  const game=$('game');if(game){const talk=$('sendBtn')?.closest('section');if(talk){const hint=h('p','tls36-muted','Try /recap, /status, /inventory, /look, /roll, or /remember your fact.');const prompts=h('div','tls36-prompts');prompts.id='tls36Prompts';const action=button('✦ Do this action',()=>{
   const input=$('words');const a=text(input?.value,500);if(!a)return showNote('Describe what you want your character to do.');
   record('action',a);if(typeof addLog==='function')addLog('Player attempts: '+a);persist();
   if(input)input.value='';const ai=$('aiBtn');if(ai&&!ai.disabled){ai.click();showNote('Continuing your story using the action you described…')}else showNote('Action recorded. AI continuation is currently busy.');
  });action.id='tls36DoAction';const buttons=h('div','tls36-action-row');buttons.append(action,button('Memory Journal',()=>openPanel('memories')));const status=h('p','tls36-muted');status.id='tls36ActionStatus';talk.append(prompts,buttons,hint,status)}
  }
  const send=$('sendBtn'),input=$('words');if(send&&input){send.addEventListener('click',e=>{const v=input.value.trim();if(!v.startsWith('/'))return;e.preventDefault();e.stopImmediatePropagation();command(v);input.value=''},true)}
  // Own a single light-weight listener; never store or send private messages off device except via the existing AI request.
  window.addEventListener('tls-v27-chat',e=>onConversation(e.detail));
  // Story creation helper only assembles prompts for the EXISTING creator.
  const creator=$('customStoryPanel');if(creator){const block=h('div','tls36-creator');block.append(h('h3','','✦ Guided story outline'),h('p','tls36-muted','Fill this out to turn your idea into a consistent anime story prompt.'));
   const wrap=h('div','tls36-fields');const fields=[];
   for(const [name,placeholder] of [['World & setting','Moonlit kingdom, floating city, futuristic academy…'],['Main conflict','A missing sibling, civil war, forbidden signal…'],['Key relationship','Rivals who must cooperate, childhood friends…'],['Desired choices / ending','Consequences, secrets, rescue, reconciliation…']]){const lab=h('label','',name),i=h('input');i.placeholder=placeholder;i.maxLength=180;lab.append(i);wrap.append(lab);fields.push([name,i])}
   block.append(wrap,button('Use this outline in Create Story',()=>{const parts=fields.filter(([,i])=>i.value.trim()).map(([n,i])=>`${n}: ${text(i.value,180)}`);if(!parts.length)return alert('Fill out one or more fields.');const t=$('customIdea');if(t){t.value=[t.value,...parts].filter(Boolean).join('\n').slice(0,t.maxLength>0?t.maxLength:1500);t.focus()}}));creator.append(block)
  }
  window.TLSLivingWorld={version:'3.6.0',current,ensure,aiContext,remember:pinMemory,roll,branchFrom,renderPanel,command,afterRender};
  if(document.body.classList.contains('playing'))afterRender();
  console.info('The Last Signal: living-world systems loaded (web edition)');
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
