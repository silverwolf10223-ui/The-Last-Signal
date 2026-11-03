/* The Last Signal v5.5 — offline-safe UI integration. Uses existing playthrough save state.
   Never touches native updater, admin badge, global story catalog or current image theme. */
(()=>{'use strict';
 if(window.TLSRPG55||!window.TLSRPGEngine)return;
 const E=window.TLSRPGEngine,$=id=>document.getElementById(id);
 const modes={campaign:'Story Campaign',endless:'Endless Adventure',character:'Character Chat',group:'Group Roleplay',free:'Free-Roam World',gm:'AI Game Master',observer:'Observer Mode',challenge:'Challenge Mode'};
 const styles={novel:'Illustrated Novel',visual:'Visual Novel',webtoon:'Vertical Webtoon',messages:'Messaging Roleplay',jrpg:'JRPG Adventure'};
 const species=['Human','Elf','Demon','Vampire','Android','Dragonborn','Spirit','Custom'];
 const classes=['Wanderer','Adventurer','Mage','Assassin','Knight','Hunter','Necromancer','Healer','Engineer','Summoner','Custom'];
 const safe=(value,max=180)=>String(value??'').trim().slice(0,max);
 const html=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=String(text);return n};
 const button=(label,click,cls='btn')=>{const b=html('button',cls,label);b.type='button';b.addEventListener('click',click);return b};
 const notice=s=>{const x=$('tls55Notice');if(x)x.textContent=String(s||'');const y=$('status');if(y&&document.body.classList.contains('playing'))y.textContent=String(s||'');};
 const current=()=>{try{return typeof selected!=='undefined'&&typeof state!=='undefined'&&selected&&state?{world:selected,run:state}:null;}catch(_){return null}};
 let view='overview',modal=null,pending=null,contextMarker='',lastSeen='',lastSlot=null;
 const rpg=()=>{const c=current();if(!c)return null;if(!c.run.rpg55)c.run.rpg55=E.make(c.world.title||'New adventure');const a=E.ensure(c.run.rpg55,c.world.title);if(!a.hero.name||/^(?:you|your hero|the protagonist|traveler)$/i.test(a.hero.name))a.hero.name=safe(c.run.character?.name||c.world.hero||'Traveler',80);return a};
 const syncHero=()=>{const c=current();if(!c||c.world.id!=='nightfall-hollow-vault')return;
  const a=rpg();if(!a)return;c.run.character=c.run.character||{};
  c.run.character.level=a.hero.level;c.run.character.experience=a.hero.xp;
 };
 const persist=()=>{try{syncHero();if(typeof saveProgress==='function')saveProgress()}catch(error){console.warn('RPG55 save:',error)}};
 const done=(message,refresh=true)=>{persist();notice(message);if(refresh)renderPanel();updateHUD();};
 const field=(parent,label,value,callback,{placeholder='',multiline=false,rows=2,type='text'}={})=>{const wrap=html('label','tls55-field'),heading=html('span','',label);const input=html(multiline?'textarea':'input');if(!multiline)input.type=type;else input.rows=rows;input.value=String(value??'');input.placeholder=placeholder;input.autocomplete='off';input.maxLength=multiline?900:230;wrap.append(heading,input);parent.append(wrap);if(callback)input.addEventListener('change',()=>callback(input.value));return input;};
 const select=(parent,label,options,value,onchange)=>{const wrap=html('label','tls55-field');wrap.append(html('span','',label));const el=html('select');Object.entries(options).forEach(([value,label])=>{const opt=html('option','',label);opt.value=value;el.append(opt)});el.value=value;el.addEventListener('change',()=>onchange(el.value));wrap.append(el);parent.append(wrap);return el;};
 const row=(area,title,desc,handler,action)=>{const card=html('article','tls55-row');const copy=html('div');copy.append(html('strong','',title));if(desc)copy.append(html('small','',desc));card.append(copy);if(handler)card.append(button(action||'Open',handler,'tls55-small-btn'));area.append(card);return card};
 const paragraph=(area,text)=>area.append(html('p','tls55-muted',text));
 const heading=(area,title,subtitle)=>{area.append(html('h3','',title));if(subtitle)paragraph(area,subtitle)};
 const saveField=(obj,key,limit=200)=>value=>{obj[key]=safe(value,limit);persist();updateHUD()};
 const action=(fn)=>()=>{try{fn()}catch(err){done('Action unavailable: '+err.message,false)}};
 function updateHUD(){const c=current();const pill=$('tls55HUD');if(!pill)return;const a=c&&document.body.classList.contains('playing')?rpg():null;if(!a){pill.hidden=true;return;}pill.hidden=false;
  pill.textContent=`${modes[a.mode]} · Lv ${a.hero.level} · HP ${a.hero.hp}/${a.hero.maxHp} · ${a.hero.coins} coins · Day ${a.world.day}`;
  document.body.dataset.tls55Style=a.style;}
 function onLaunch(){const c=current();if(!c||!document.body.classList.contains('playing'))return;const a=rpg();if(c.world.id==='nightfall-hollow-vault'){c.run.items=Array.isArray(c.run.items)?c.run.items:[];if(E.seedDungeon(a,c.run.items)){a.hero.className='Adventurer';if(typeof syncInventory==='function')syncInventory();}}if(pending&&(!lastSlot||lastSlot!==String(typeof activeSlotId!=='undefined'?activeSlotId:''))){a.mode=pending.mode;a.style=pending.style;pending=null;}
  lastSlot=String(typeof activeSlotId!=='undefined'?activeSlotId:'');lastSeen='';E.log(a,'session','Opened '+c.world.title);persist();updateHUD();}
 function onScene(){const c=current();if(!c||!document.body.classList.contains('playing'))return;
  const a=rpg();if(!a)return;if(c.world.id==='nightfall-hollow-vault'&&!a.dungeonSeeded){c.run.items=Array.isArray(c.run.items)?c.run.items:[];if(E.seedDungeon(a,c.run.items)&&typeof syncInventory==='function')syncInventory();}syncHero();const scene=typeof tlsScene==='function'?tlsScene(c.run.scene):c.world.scenes?.[c.run.scene];
  const id=c.world.id+'|'+c.run.scene;if(id!==lastSeen){lastSeen=id;const label=safe(scene?.label||scene?.title||c.run.scene,90);if(label&&!a.map.some(x=>x.name===label)){
    // Discover scenes without inventing routes; travel destinations are stored separately.
    a.map.push({id:'seen-'+c.run.scene,name:label,discovered:true,travel:1});a.map=a.map.slice(-80);
   }
   const speaker=safe(scene?.speaker||'',65);if(speaker&&!/^(narrator|you|player|unknown|none)$/i.test(speaker))E.npc(a,speaker);
   if(/^(ending|finale)\b/i.test(scene?.title||'')){if(!a.milestones.some(x=>x.name===scene.title)){a.milestones.push({name:safe(scene.title,110),at:Date.now()});E.log(a,'ending','Reached '+scene.title);}}
   persist();
  }
  updateHUD();
 }
 function preAI(){const c=current(),a=rpg();if(!c||!a)return;if(contextMarker){const ix=c.run.history?.indexOf(contextMarker);if(ix>=0)c.run.history.splice(ix,1)}
  contextMarker='STORY CANON / RPG RULES (not an in-world quote): '+E.context(a,{name:c.run.character?.name});
  c.run.history=Array.isArray(c.run.history)?c.run.history:[];c.run.history.unshift(contextMarker);
  queueMicrotask(()=>{const ix=c.run.history?.indexOf(contextMarker);if(ix>=0)c.run.history.splice(ix,1);contextMarker='';});
 }
 function observeChoice(from,label){const a=rpg();if(!a)return;E.exp(a,5,'Story choice');E.log(a,'choice',label,{scene:safe(from,75)});
  const scene=typeof tlsScene==='function'?tlsScene(from):null;
  const person=safe(scene?.speaker||'',65);let delta=/protect|help|save|trust|comfort/i.test(label)?5:/betray|attack|steal|lie|threaten/i.test(label)?-7:0;
  if(person&&delta)E.rememberNPC(a,person,'Player chose: '+label,delta);
  try{if(state?.character){state.character.level=a.hero.level;state.character.experience=a.hero.xp}}catch(_){}
  persist();updateHUD();
 }
 function command(raw){const a=rpg(),c=current();if(!a||!c)return false;const text=safe(raw,700);const match=text.match(/^\/(\w+)(?:\s+([\s\S]+))?$/);if(!match)return false;
 const op=match[1].toLowerCase(),arg=safe(match[2]||'',450);
 try{if(op==='ooc'){E.log(a,'ooc',arg);done('OOC instruction recorded for the next AI continuation.');return true}
 if(op==='remember'||op==='lock'){E.fact(a,arg,true);done('Locked story fact saved.');return true}
 if(op==='quest'){E.quest(a,arg);done('Quest added.');return true}
 if(op==='recap'){done(a.journal.slice(0,6).reverse().map(x=>x.text).join(' · ')||'No journal events yet.',false);return true}
 if(op==='status'){done(E.context(a,{name:c.run.character?.name}).slice(0,600),false);return true}
 if(op==='roll'){const roll=E.roll(a,['strength','agility','intellect','magic','charisma'].includes(arg)?arg:'agility');done(`${roll.skill}: ${roll.die}+${roll.bonus} = ${roll.total} (DC ${roll.dc}) — ${roll.pass?'success':'failed'}`);return true}
 if(op==='time'){E.advance(a,parseInt(arg,10)||1);done('Time advanced.');return true}
 if(op==='go'){const place=E.place(a,arg);E.travel(a,place.id);done('Traveled to '+place.name);return true}
 if(op==='npc'){E.npc(a,arg);done('NPC added: '+arg);return true}
 if(op==='map'||op==='journal'||op==='hero'||op==='combat'||op==='world'){open(op==='map'?'world':op);return true}
 if(op==='inventory'){open('shop');return true}
 done('Commands: /ooc, /lock, /remember, /quest, /recap, /status, /roll, /time, /go, /npc, /map, /journal, /hero, /combat',false);return true;
 }catch(err){notice(err.message);return true}}
 function doAction(value){const c=current(),a=rpg();const text=safe(value,500);if(!c||!a||!text)return;
  if(text.startsWith('/')){command(text);return;}
  const directive=text.match(/^\s*(?:\[OOC\]|OOC:)(.+)/i);if(directive){E.log(a,'ooc',directive[1]);done('Director instruction saved for the next continuation.');return;}
  if(a.mode==='observer'){notice('Observer Mode: Use Continue to watch the scene or switch to another mode to act.');return;}
  const skill=/steal|sneak|hide|dodge|escape/i.test(text)?'agility':/attack|break|lift|force/i.test(text)?'strength':/persuade|charm|convince/i.test(text)?'charisma':/magic|cast|spell/i.test(text)?'magic':'intellect';
  let success=true,result='';if(a.rules.checks==='roll'&&/(attempt|try|attack|cast|sneak|persuade|pick|escape|steal|fight|dodge)/i.test(text)){
    const roll=E.roll(a,skill);success=roll.pass;result=` Skill check ${roll.total}/${roll.dc} ${success?'succeeded':'failed'}.`;
  }
  E.log(a,'action','Player attempts: '+text+result);
  const line='PLAYER CHOSEN ACTION: '+text+'.'+result+' Respect the player action and narrate its consequences; do not invent player dialogue.';
  c.run.history=c.run.history||[];c.run.history.unshift(line);c.run.history=c.run.history.slice(0,28);persist();
  const ai=$('aiBtn');if(ai&&!ai.disabled){ai.click();notice('Action saved. AI continuation requested.');}else notice('Action saved to journal. AI continue is busy or unavailable.');
 }
 function addQuickAction(){const game=$('game');if(!game||$('tls55HUD'))return;
  // NightFall already has a Do / Say / Direct composer; avoid a second action field.
  const bar=game.querySelector('.tools');if(bar){bar.append(button('⚔ RPG World',()=>open('overview'),'btn tls55-open'));const chip=html('small','tls55-hud');chip.id='tls55HUD';chip.hidden=true;bar.after(chip);}
 }
 function addStorySetup(){const target=$('storySelection'),start=$('startBtn');if(!target||!start||$('tls55StorySetup'))return;
 const block=html('section','tls55-story-options');block.id='tls55StorySetup';block.append(html('h3','','Adventure options'));
 const mode=select(block,'Play mode',modes,'campaign',()=>{});const style=select(block,'Presentation style',styles,'novel',()=>{});
 paragraph(block,'These options apply to the new playthrough. You can change them later inside RPG World.');start.before(block);
 start.addEventListener('click',()=>{pending={mode:mode.value,style:style.value}},true);
 }
 function createModal(){if($('tls55Modal'))return $('tls55Modal');modal=html('section','tls55-modal');modal.id='tls55Modal';modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','RPG World');
 const card=html('div','tls55-card');const header=html('div','tls55-header');header.append(html('div','tls55-title','✦ RPG WORLD'),button('✕ Close',close,'tls55-close'));card.append(header);
 const nav=html('div','tls55-tabs');nav.id='tls55Tabs';for(const [id,name] of Object.entries({overview:'Play',hero:'Character',skills:'Skills',dungeon:'Dungeon',canon:'Memory',npcs:'People',world:'World',combat:'Combat',shop:'Gear',journal:'Journal'})){
  const b=button(name,()=>open(id),'tls55-tab');b.dataset.tab=id;nav.append(b)}card.append(nav);
 const body=html('div','tls55-content');body.id='tls55Body';card.append(body);
 const status=html('p','tls55-notice');status.id='tls55Notice';status.setAttribute('role','status');card.append(status);
 modal.append(card);modal.addEventListener('click',e=>{if(e.target===modal)close()});document.body.append(modal);return modal;}
 function open(page='overview'){if(!document.body.classList.contains('playing'))return;view=page;createModal().hidden=false;renderPanel();}
 function close(){const m=$('tls55Modal');if(m)m.hidden=true;}
 function renderPanel(){const area=$('tls55Body');if(!area)return;area.replaceChildren();const a=rpg();if(!a)return;
 for(const tab of document.querySelectorAll('#tls55Tabs button'))tab.classList.toggle('active',tab.dataset.tab===view);
 const h=a.hero,w=a.world,ctx=current();
 if(view==='overview'){
  heading(area,'Choose your experience','Change how the AI should treat this saved playthrough. These modes share one persistent world state.');
  select(area,'Play mode',modes,a.mode,v=>{a.mode=v;done('Playing '+modes[v],false);updateHUD()});
  select(area,'Story presentation',styles,a.style,v=>{a.style=v;done('Display set to '+styles[v],false);updateHUD()});
  select(area,'Attempt outcomes',{roll:'Use dice checks',success:'Story-first (automatic success)'},a.rules.checks,v=>{a.rules.checks=v;done('Outcome rule saved.',false)});
  select(area,'Dice difficulty',{'8':'Easy (8)','12':'Standard (12)','16':'Hard (16)','20':'Extreme (20)'},String(a.rules.difficulty),v=>{a.rules.difficulty=Number(v);done('Difficulty saved.',false)});
  row(area,'AI Game Master','The game engine resolves dice, combat and resources. The AI narrates outcomes; it does not set numeric stats.',null);
  row(area,'Selected story',ctx.world.title+' · '+(ctx.world.genre||'Adventure'));
  row(area,'Quick recap',a.journal.slice(0,4).map(x=>x.text).join(' · ')||'Your adventure begins here.',()=>open('journal'),'Read journal');
  area.append(button('✦ Continue Story',()=>{close();$('aiBtn')?.click()},'btn primary full'));
 }
 if(view==='hero'){
  heading(area,'Your character',`Level ${h.level} · ${h.xp}/${h.level*100} XP to next level · ${h.skillPoints} unspent points`);
  field(area,'Character name',h.name,saveField(h,'name',70));
  select(area,'Species',Object.fromEntries(species.map(s=>[s,s])),h.species,v=>{h.species=v;done('Species saved.',false)});
  select(area,'Class',Object.fromEntries(classes.map(s=>[s,s])),h.className,v=>{h.className=v;done('Class saved.',false)});
  for(const [label,key,kind] of [['Secret identity','identity',false],['Personality','personality',false],['Backstory','backstory',true],['Current outfit','outfit',false]])field(area,label,h[key],saveField(h,key,kind?600:160),{multiline:kind});
  field(area,'Custom powers (separate with commas)',h.powers.join(', '),v=>{h.powers=v.split(',').map(x=>safe(x,70)).filter(Boolean).slice(0,12);persist()});
  heading(area,'Stats and training',`${h.hp}/${h.maxHp} HP · ${h.energy}/${h.maxEnergy} energy · ${h.coins} coins`);
  Object.entries(h.stats).forEach(([k,n])=>row(area,k.toUpperCase(),String(n),action(()=>done(E.train(a,k))),'Train'));
  area.append(button('🌿 Open Skill Tree',()=>open('skills'),'btn primary full'));
  if(h.abilities.length)paragraph(area,'Legacy abilities: '+h.abilities.join(' · '));
 }
 if(view==='skills'){
  heading(area,'Persistent skill tree',`Level ${h.level} · ${h.skillPoints} points available. Unlock prerequisites in order; skill bonuses apply automatically to real dice rolls.`);
  for(const branch of ['Agility','Might','Arcana','Insight']){
   heading(area,branch);
   for(const node of E.SKILL_TREE.filter(n=>n.branch===branch)){
    const status=E.skillAvailability(a,node.id);
    const bonus='+'+node.bonus+' '+node.stat+' checks';
    row(area,(h.skills[node.id]?'✓ ':'🔒 ')+node.name,
       node.description+' · '+bonus+' · Level '+node.level+' · '+node.cost+' point(s) · '+status.reason,
       status.allowed?action(()=>{E.unlockSkill(a,node.id);done('Unlocked '+node.name)}):null,'Unlock');
   }
  }
 }
 if(view==='dungeon'){
  if(!a.dungeon){heading(area,'Dungeon campaign','Start The Hollow Vault from Side Stories to enable floor progress and equipment checks.');}
  else{
   heading(area,'The Hollow Vault',`Floor ${a.dungeon.floor} · ${a.dungeon.visited.length} discovered locations`);
   paragraph(area,'Your Guild Academy supplies stay in the same saved inventory used by the story. Risky actions use dice checks; failed checks must have consequences.');
   row(area,'Current floor',a.dungeon.floor?'Floor '+a.dungeon.floor:'Guild Academy · vault entrance');
   if(a.dungeon.currentRoom)row(area,a.dungeon.currentRoom.name,(a.dungeon.currentRoom.cleared?'Cleared · ':'Active threat · ')+a.dungeon.currentRoom.enemy+' · Hazard: '+a.dungeon.currentRoom.hazard);
   paragraph(area,'Cleared rooms: '+a.dungeon.cleared.length+' · Vault relic shards: '+((ctx.run.items||[]).find(x=>x.name==='Vault Relic Shard')?.qty||0));
   if(a.dungeon.floor<99)area.append(button('Descend to the next floor',action(()=>{
     if(a.combat)throw Error('Finish, negotiate or escape the current encounter first');
     if(document.body.classList.contains('nf-generating'))throw Error('Wait for the current story beat');
     if(typeof window.NightFallCinema?.generate!=='function')throw Error('The story generator is not ready');
     close();window.NightFallCinema.generate('Descend the stairs into the Hollow Vault','Do');
   }),'btn primary full'));
   else paragraph(area,'The Vault Heart has been reached. Resolve the Hollow Monarch encounter to finish the campaign.');
   heading(area,'Explored places');a.dungeon.visited.slice(-20).forEach(place=>row(area,place));
  }
 }

 if(view==='canon'){
  heading(area,'Locked facts & unfinished plots','These notes are saved with the current playthrough and included as context in AI requests.');
  const f=field(area,'New locked fact','',null,{placeholder:'The queen is secretly a dragon…',multiline:true});area.append(button('＋ Lock fact',action(()=>{E.fact(a,f.value);done('Fact locked.')}),'btn primary'));
  a.canon.forEach((m,i)=>row(area,(m.locked?'🔒 ':'')+m.text,new Date(m.at).toLocaleDateString(),()=>{E.deleteFact(a,i);done('Fact removed.');},'Remove'));
  heading(area,'Unfinished plot threads');const plot=field(area,'New thread','',null,{placeholder:'The missing signal transmitter'});area.append(button('Add thread',action(()=>{E.thread(a,plot.value);done('Plot thread added.')})));
  a.threads.forEach(t=>row(area,t.title,t.status,()=>{E.resolveThread(a,t.id);done('Thread resolved.');},t.status==='open'?'Resolve':'✓'));
  heading(area,'Quests');const quest=field(area,'New quest','',null,{placeholder:'Find the hidden tower'});area.append(button('Create quest',action(()=>{E.quest(a,quest.value);done('Quest added.')})));
  a.quests.forEach(q=>row(area,q.name,q.objective+' · '+q.status+' · '+q.reward+' XP',q.status==='open'?()=>{E.completeQuest(a,q.id);done('Quest completed.');}:null,'Complete'));
 }
 if(view==='npcs'){
  heading(area,'Living characters','NPC memory, trust, goals and relationships are stored per playthrough.');
  const name=field(area,'Character name','',null,{placeholder:'Maya'});const goal=field(area,'Personal goal','',null,{placeholder:'Recover her lost diary'});
  area.append(button('Add / update character',action(()=>{E.npc(a,name.value,{goal:goal.value});done('Character saved.')}),'btn primary'));
  for(const person of Object.values(a.npcs).slice(0,35)){
   const section=row(area,person.name,`Trust ${person.trust}/100 · Goal: ${person.goal||'Not defined'} · ${person.memories.length} memories`);
   const buttons=html('div','tls55-row-actions');buttons.append(button('Talk',()=>{close();const input=$('words');if(input){input.value='(Talking to '+person.name+') ';input.focus()}}));
   buttons.append(button('Remember',()=>{const message=prompt('What should '+person.name+' remember?');if(message){E.rememberNPC(a,person.name,message);done('NPC memory saved.')}}));
   buttons.append(button('Trust +5',()=>{E.rememberNPC(a,person.name,'Trust improved after recent events',5);done('Relationship updated.')}));section.append(buttons);
  }
  if(a.mode==='group'||a.mode==='observer')paragraph(area,'For Group Roleplay, type multiple character names in the chat message; AI dialogue uses available model support. Observer Mode lets you continue without entering a player action.');
 }
 if(view==='world'){
  heading(area,'Living world',`Day ${w.day} · ${String(w.hour).padStart(2,'0')}:00 · ${w.weather}`);
  area.append(button('Advance 1 hour',()=>{E.advance(a,1);done('One hour passed.')}));area.append(button('Skip 8 hours',()=>{E.advance(a,8);done('Time advanced 8 hours.')}));
  heading(area,'Explorable map','Travel changes in-game time and records your location.');const p=field(area,'Discover location','',null,{placeholder:'Moonlit market'});area.append(button('Discover place',action(()=>{const place=E.place(a,p.value);done('Discovered '+place.name)})));
  a.map.slice(-25).forEach(place=>row(area,place.name,`${place.id===a.location?'Current location · ':''}${place.travel||1}h journey`,()=>{E.travel(a,place.id);done('Traveled to '+place.name)},'Travel'));
  heading(area,'Factions & reputation');const f=field(area,'Faction','',null,{placeholder:'Royal Guard'});const d=select(area,'Reputation change',{'5':'+5 helpful','-5':'-5 hostile','15':'+15 major help','-15':'-15 major harm'},'5',()=>{});area.append(button('Record faction event',action(()=>{E.faction(a,f.value,Number(d.value));done('Faction reputation changed.')})));
  Object.entries(w.factions).slice(0,18).forEach(([k,v])=>row(area,k,'Reputation '+v));
  heading(area,'Permanent world changes');const change=field(area,'Describe what changed','',null,{placeholder:'The bridge collapsed'});area.append(button('Record world change',action(()=>{E.change(a,change.value);done('World change saved.')})));
  w.changes.slice(0,12).forEach(x=>row(area,x.text,new Date(x.at).toLocaleString()));
  heading(area,'Home & personal base');field(area,'Your home/base',w.home||'',v=>{w.home=safe(v,150);done('Home saved.',false)},{placeholder:'A cabin near the woods'});
 }
 if(view==='combat'){
  heading(area,'Tactical combat',`Your HP ${h.hp}/${h.maxHp} · Energy ${h.energy}/${h.maxEnergy}`);
  if(!a.combat){const enemy=field(area,'Enemy name','Shadow Knight',null);const lev=select(area,'Encounter difficulty',{'1':'Level 1','2':'Level 2','3':'Level 3','5':'Level 5','8':'Level 8'},'1',()=>{});const boss=html('label','tls55-check');const box=html('input');box.type='checkbox';boss.append(box,html('span','','Boss fight with two phases'));area.append(boss);
   area.append(button('Start encounter',action(()=>{E.startBattle(a,enemy.value,Number(lev.value),box.checked);done('Combat started.')}),'btn primary'));
   if(h.hp<h.maxHp)area.append(button('Rest for 8 hours',action(()=>{E.rest(a);done('You recovered HP and energy.')})));
  }else{
   const b=a.combat;row(area,`⚔ ${b.enemy}`,`Level ${b.level} · Phase ${b.phase} · Enemy HP ${b.hp}/${b.maxHp} · Turn ${b.turn}`);
   const actions=[['Attack','attack'],['Special skill (10 energy)','skill'],['Defend','defend'],['Heal (1 potion)','heal'],['Negotiate','talk'],['Escape','escape']];
   const grid=html('div','tls55-actions');actions.forEach(([title,key])=>grid.append(button(title,action(()=>{const result=E.battle(a,key,ctx.run.items||[]);if(typeof syncInventory==='function')syncInventory();done(result.text)}))));area.append(grid);
   b.log.slice(0,10).forEach(text=>row(area,text));
  }
  heading(area,'Last dice checks');a.checks.slice(0,9).forEach(x=>row(area,`${x.skill}: ${x.total} against DC ${x.dc}`,x.pass?'Success':'Failure'));
 }
 if(view==='shop'){
  heading(area,'Shops & crafting',`${h.coins} coins available · Items come from your existing game inventory.`);
  const buyItems=[['Herbs',6,'Materials'],['Iron Ore',9,'Materials'],['Moon Dust',12,'Materials'],['Cloth',7,'Materials'],['Healing Potion',18,'Consumables'],['Camping Kit',12,'Tools']];
  for(const [name,price,cat] of buyItems)row(area,name,price+' coins',action(()=>{state.items=state.items||[];E.buy(a,state.items,name,price,cat);if(typeof syncInventory==='function')syncInventory();done('Purchased '+name)}),'Buy');
  heading(area,'Crafting');E.recipes.forEach(r=>row(area,r.name,`Requires ${r.materials} and ${r.cost} coins`,action(()=>{E.craft(a,r.name,state.items||[]);if(typeof syncInventory==='function')syncInventory();done('Crafted '+r.name)}),'Craft'));
  heading(area,'Inventory');(state.items||[]).filter(x=>x.qty>0).slice(0,60).forEach(x=>row(area,`${x.name} ×${x.qty}`,x.category||'Item',()=>{x.equipped=!x.equipped;done(x.name+(x.equipped?' equipped':' unequipped'))},x.equipped?'Unequip':'Equip'));
 }
 if(view==='journal'){
  heading(area,'AI Story Journal','Chronological record of game actions, decisions, quests, battles and locked facts.');
  paragraph(area,'Unfinished mysteries: '+(a.threads.filter(t=>t.status==='open').map(t=>t.title).join(' · ')||'none'));
  paragraph(area,'Open quests: '+(a.quests.filter(q=>q.status==='open').map(q=>q.name).join(' · ')||'none'));
  a.journal.slice(0,65).forEach(x=>row(area,x.text,x.type+' · '+new Date(x.at).toLocaleString()));
  if(!a.journal.length)paragraph(area,'Your choices and world events will appear here.');
 }
 }
 function install(){addQuickAction();addStorySetup();createModal();
  const origChoose=window.choose;if(typeof origChoose==='function')window.choose=function(...args){const from=current()?.run.scene||'';const result=origChoose.apply(this,args);if(document.body.classList.contains('playing'))observeChoice(from,safe(args[1],250));return result};
  const origRender=window.render;if(typeof origRender==='function')window.render=function(...args){const result=origRender.apply(this,args);onScene();return result};
  const origLaunch=window.launchSelectedStory;if(typeof origLaunch==='function')window.launchSelectedStory=function(...args){const result=origLaunch.apply(this,args);onLaunch();return result};
  const origRestore=window.restoreSlot;if(typeof origRestore==='function')window.restoreSlot=function(...args){const result=origRestore.apply(this,args);if(result)lastSeen='';return result};
  const ai=$('aiBtn');if(ai)ai.addEventListener('click',preAI,true);
  const send=$('sendBtn');if(send)send.addEventListener('click',e=>{const v=$('words')?.value.trim()||'';if(v.startsWith('/')){e.preventDefault();e.stopImmediatePropagation();$('words').value='';command(v);return;}if(v)preAI()},true);
  window.addEventListener('tls-v27-chat',e=>{const d=e.detail,c=current();if(!d||!c||d.story!==String(c.world.id))return;const a=rpg();if(d.role==='character')E.rememberNPC(a,d.speaker,'Said: '+safe(d.text,190),1);if(d.role==='player')E.log(a,'chat','Player: '+safe(d.text,200));persist()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal&&!modal.hidden){close();e.preventDefault()}});
  window.TLSRPG55={version:'5.6.2',current,rpg,open,close,command,doAction,engine:E,syncHero};
  if(document.body.classList.contains('playing'))onScene();console.info('The Last Signal RPG update 5.5 initialized');
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
