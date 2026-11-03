/* NightFall · continuity 8.3
 * Existing playthroughs are migrated in-place, never reset.
 * Kept separate so Android ZIP updates can replace this file independently.
 */
(() => {
  'use strict';
  if (window.NightFallContinuity) return;
  const $ = id => document.getElementById(id);
  const clamp = n => Math.max(0, Math.min(100, Number(n) || 0));
  const clip = (s, n = 240) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const node = (tag, className, content) => {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (content !== undefined) e.textContent = String(content);
    return e;
  };
  const context = () => {
    try {
      return typeof state !== 'undefined' && state && typeof selected !== 'undefined' && selected
        ? {run:state, world:selected, slot:typeof activeSlotId !== 'undefined' ? activeSlotId : null}
        : null;
    } catch (_) { return null; }
  };
  const sceneFor = (ctx, id) => ctx?.run.aiScenes?.[id] || ctx?.world.scenes?.[id] || null;
  const player = () => window.NightFallCharacter?.get?.() || null;
  const personalWorld = world => world?.id === 'nightfall-my-life' || String(world?.id || '').startsWith('custom-');
  const validPerson = value => {
    const name = clip(value, 65).split(/\s+[·|—]\s+/)[0].replace(/^(?:Mr\.?|Mrs\.?|Ms\.?)\s+/,'');
    return /^(?:[A-Z][a-z'-]{1,24})(?:\s+[A-Z][a-z'-]{1,24}){0,2}$/.test(name) &&
      !/^(?:Narrator|You|Your|Player|Unknown|System|Someone|Everyone|Voice|Story|Character)$/i.test(name)
      ? name : '';
  };
  function ensure(ctx) {
    if (!ctx) return null;
    const s = ctx.run;
    if (!s.nfContinuity || typeof s.nfContinuity !== 'object') {
      s.nfContinuity = {version:2,seen:[],memories:[],forks:[],chatSeen:[],processedScene:''};
    }
    const c = s.nfContinuity;
    for (const field of ['seen','memories','forks','chatSeen'])
      if (!Array.isArray(c[field])) c[field] = [];
    c.version = 3;
    s.character ||= {};
    const name = clip(player()?.name, 40);
    if (name && personalWorld(ctx.world)) {
      if (!s.character.name || /^(you|your hero|the protagonist|traveler)$/i.test(s.character.name))
        s.character.name = name;
      s.playerName = s.character.name;
      if (s.rpg55?.hero && (!s.rpg55.hero.name || /^(you|your hero|the protagonist|traveler)$/i.test(s.rpg55.hero.name)))
        s.rpg55.hero.name = s.character.name;
    }
    ensureLedger(s);
    if (!Array.isArray(s.relationships)) s.relationships = [];
    return c;
  }
  // One per-save ownership ledger. Holding an object never creates a second
  // inventory or an extra object. Body parts and people are not equipment.
  const itemKey = value => clip(value,100).toLowerCase().replace(/^(?:the|a|an)\s+/,'').replace(/\s+/g,' ');
  function invalidItem(s,name) {
    const value=clip(name,100),canonical=itemKey(value);
    if (!canonical || /^(?:someone|everybody|nobody|him|her|them|me|you|myself|yourself|intruder leader|intruder\s*\d*|teacher|principal|classmate|tied man)$/i.test(canonical)) return true;
    if (/\b(?:his|her|their|[a-z]+['’]s)\s+(?:hand|hands|arm|arms|face|shoulder|head|hair|waist|body)\b/i.test(value)) return true;
    if (/^(?:holding|hugging|kissing|touching|following)\b/i.test(value)) return true;
    const known=[...(s.relationships||[]).map(p=>p?.name),...Object.keys(s.npcInventory||{})];
    return known.some(person=>person&&itemKey(person)===canonical);
  }
  function cleanList(s,list) {
    if(!Array.isArray(list))return [];
    const unique=new Map();
    for(const item of list){
      if(!item||Number(item.qty)<=0||invalidItem(s,item.name))continue;
      const key=itemKey(item.name),old=unique.get(key);
      if(old){
        // A repeated model extraction is not a second physical object.
        old.qty=Math.max(Number(old.qty)||0,Number(item.qty)||0);
        if(!old.description&&item.description)old.description=item.description;
      }else unique.set(key,{...item,qty:Math.min(999,Math.max(1,Number(item.qty)||1))});
    }
    return [...unique.values()];
  }
  function actorKey(s, value) {
    const raw=clip(value,65).replace(/^(?:the|my|our)\s+/i,'').trim();
    if (!raw || /^(?:world|ground|floor|environment|unowned|scene|discarded|nowhere)$/i.test(raw)) return 'world';
    const hero=clip(s.character?.name||s.playerName,65);
    if (/^(?:player|protagonist|hero|you|me|myself|i|hand|pocket|bag|worn|stored|inventory)$/i.test(raw) || (hero&&raw.toLowerCase()===hero.toLowerCase())) return 'player';
    return raw.toLowerCase();
  }
  function ensureLedger(s) {
    if (!Array.isArray(s.items)) s.items=[];
    if (!s.npcInventory || typeof s.npcInventory!=='object' || Array.isArray(s.npcInventory)) s.npcInventory={};
    if (!Array.isArray(s.worldItems)) s.worldItems=[];
    if(!s.nfInventoryMigrated83){
      // Earlier generators accidentally used "Pocket" and "Hand" as NPCs.
      for(const key of Object.keys(s.npcInventory)){
        if(/^(?:hand|pocket|bag|worn|stored|inventory)$/i.test(key)){
          s.items.push(...(Array.isArray(s.npcInventory[key])?s.npcInventory[key]:[]));
          delete s.npcInventory[key];
        }
      }
      s.nfInventoryMigrated83=true;
    }
    s.items.splice(0,s.items.length,...cleanList(s,s.items));
    s.worldItems.splice(0,s.worldItems.length,...cleanList(s,s.worldItems));
    for(const [person,bag] of Object.entries(s.npcInventory)){
      if(Array.isArray(bag))bag.splice(0,bag.length,...cleanList(s,bag));
      else s.npcInventory[person]=[];
    }
  }
  function ownerList(s, owner) {
    ensureLedger(s);
    if (owner==='player') return s.items;
    if (owner==='world') return s.worldItems;
    if (!Array.isArray(s.npcInventory[owner])) s.npcInventory[owner]=[];
    return s.npcInventory[owner];
  }
  function itemIn(list, name) {
    return list.find(x=>x&&Number(x.qty)>0&&itemKey(x.name)===itemKey(name));
  }
  function refreshItems(s) {
    ensureLedger(s);
    s.inventory=s.items.filter(x=>x&&Number(x.qty)>0).map(x=>x.name);
  }
  function transferItem(s, rawEvent) {
    if (!rawEvent || typeof rawEvent!=='object') return false;
    const name=clip(rawEvent.item,100),amount=Math.min(99,Math.max(1,Math.floor(Number(rawEvent.quantity)||1)));
    if (name.length<2 || !/[a-z0-9]/i.test(name) || invalidItem(s,name)) return false;
    const from=actorKey(s,rawEvent.from),to=actorKey(s,rawEvent.to);
    if (from===to && from==='world') return false;
    const source=ownerList(s,from);
    const target=ownerList(s,to);
    const owned=itemIn(source,name);
    if (from!=='world' && !owned) {
      // An unrecorded NPC can hand over an object already present in the
      // scene. Never invent an object the PLAYER supposedly gave away.
      if (from==='player') return false;
    }
    let count=owned?Math.min(amount,Number(owned.qty)):amount;
    if (!count) return false;
    const location=to==='player'?'inventory':to==='world'?'ground':'held';
    if (from===to) {
      if (!owned) return false;
      owned.location=location;refreshItems(s);return true;
    }
    if (owned) {
      owned.qty=Math.max(0,Number(owned.qty)-count);
      if (!owned.qty) owned.location='transferred';
    }
    const existing=itemIn(target,name);
    if (existing) {
      existing.qty=Math.min(999,Number(existing.qty)+count);
      existing.location=location;
    } else {
      target.push({id:'nf-item-'+Date.now().toString(36)+'-'+target.length,
        name:owned?.name||name,category:owned?.category||'Story items',
        description:owned?.description||'Acquired during this story.',
        qty:count,equipped:false,rarity:owned?.rarity||'Found',location});
    }
    refreshItems(s);
    return true;
  }
  function applyItemEvents(s, events) {
    ensureLedger(s);
    if (!Array.isArray(events)) return 0;
    let applied=0;
    for (const event of events.slice(0,12)) {
      if (!event || !/^(?:transfer|pickup|take|give|drop|discard|move|equip|store)$/i.test(String(event.type||'transfer'))) continue;
      if (transferItem(s,event)) applied++;
    }
    return applied;
  }
  function trackInventory(s, action, narrative, scene) {
    ensureLedger(s);
    const events=Array.isArray(scene?.itemEvents)?scene.itemEvents:[];
    const applied=applyItemEvents(s,events);
    // Offline/older generators can omit structured inventory updates. Cover
    // explicit PLAYER pickups, regardless of the type of item, without
    // interpreting spoken orders as actions performed by the player.
    const spoken=String(scene?.playerActionMode||'').toLowerCase()==='say'||/^\s*say\s*:/i.test(action);
    if (!applied && !spoken) {
      const match=String(action||'').match(/^\s*(?:(?:i|ana|you)\s+)?(?:pick(?:ed)?\s+up|grab|take|took|collect|retrieve|pocket|snatch)\s+(?:the|an?|my)?\s*([a-z0-9][^.!?;,]{1,85})/i);
      if (match && !/\b(?:aim|breath|cover|shelter|look|chance|shot|time)\b/i.test(match[1])) {
        const name=clip(match[1].replace(/\s+(?:from|off|out of|with|while|and|then|before|after|to)\b.*$/i,'').trim(),100);
        if (name.length>1 && !/\b(?:fail|couldn't|cannot|unable|slips? away|out of reach)\b/i.test(narrative)) {
      if (!itemIn(s.items,name)) transferItem(s,{type:'pickup',item:name,from:'world',to:'player'});
        }
      }
    }
    refreshItems(s);
  }
  function statusFor(p) {
    if (p.anger >= 55) return 'Angry';
    if (p.trust <= 23) return 'Wary';
    if (p.romance >= 60) return 'Romance';
    if (p.romance >= 25) return 'Growing feelings';
    if (p.friendship >= 60) return 'Close friend';
    if (p.friendship >= 20) return 'Friend';
    if (p.trust >= 72) return 'Trusted ally';
    return 'Acquaintance';
  }
  function revealedBySpeech(value) {
    const said=clip(value,400).toLowerCase();
    const terms=[];
    if(/\b(?:we(?:'re| are) friends|you(?:'re| are) my friend|my (?:best |close )?friend|our friendship|consider you a friend)\b/.test(said))terms.push('friendship');
    if(/\b(?:i (?:trust|believe in) you|you(?:'ve| have) earned my trust|i can count on you|i don't trust you)\b/.test(said))terms.push('trust');
    if(/\b(?:i (?:love|have feelings for) you|we(?:'re| are) dating|you(?:'re| are) my (?:partner|girlfriend|boyfriend)|our relationship|i want to be with you|i have a crush on you)\b/.test(said))terms.push('romance');
    if(/\b(?:i(?:'m| am) (?:angry|furious|mad) (?:at|with) you|you make me (?:angry|furious)|i hate you|i(?:'ll| will) never forgive you)\b/.test(said))terms.push('anger');
    return terms;
  }
  function changeRelation(s, rawName, action, reply, eventKey,spokenByCharacter='') {
    const name=validPerson(rawName);
    if (!name) return;
    let row=s.relationships.find(p=>p?.name?.toLowerCase()===name.toLowerCase());
    if (!row) {
      row={name,trust:50,friendship:0,romance:0,anger:0,status:'Acquaintance',conversations:0,history:[],revealedTerms:[]};
      s.relationships.push(row);
    }
    row.trust=Number.isFinite(Number(row.trust))?clamp(row.trust):50;
    row.friendship=clamp(row.friendship);
    row.romance=clamp(row.romance);
    row.anger=clamp(row.anger);
    row.revealedTerms=Array.isArray(row.revealedTerms)?row.revealedTerms:[];
    row.history=Array.isArray(row.history)?row.history:[];
    if (row.history.some(e=>e.key===eventKey)) return;
    const addressed=(s.nfDialogueTurns||[]).at(-1)?.target?.toLowerCase()===name.toLowerCase();
    const namedInAction=String(action).toLowerCase().includes(name.toLowerCase());
    const words=((addressed||namedInAction?action:'')+' '+spokenByCharacter).toLowerCase();
    const hostile=/\b(?:betray|threaten|attack|insult|abandon|mock|lie to|hurt|hate|furious|angry)\b/.test(words);
    const caring=/\b(?:help|protect|save|comfort|support|apologize|promise|defend|care for|trust)\b/.test(words);
    const romantic=/\b(?:flirt|blush|kiss|crush|date|romantic|confess feelings|hold hands|fall in love)\b/.test(words);
    // A neutral appearance in the scene must not award automatic friendship.
    const delta=hostile||caring||romantic;
    row.trust=clamp(row.trust+(hostile?-7:caring?5:0));
    row.friendship=clamp(row.friendship+(hostile?-4:caring?5:0));
    row.romance=clamp(row.romance+(hostile?-4:romantic?8:0));
    row.anger=clamp(row.anger+(hostile?11:caring?-5:0));
    for(const term of revealedBySpeech(spokenByCharacter))if(!row.revealedTerms.includes(term))row.revealedTerms.push(term);
    row.status=statusFor(row);
    row.history.unshift({key:eventKey,at:Date.now(),note:clip(action||reply,140),changed:!!delta});
    row.history=row.history.slice(0,35);
    if (s.rpg55?.npcs?.[name.toLowerCase()]) {
      const npc=s.rpg55.npcs[name.toLowerCase()];
      npc.trust=row.trust;npc.friendship=row.friendship;
    }
  }
  function memoryEvent(ctx, c) {
    const s=ctx.run, scene=sceneFor(ctx,s.scene);
    if (!scene) return;
    const last=Array.isArray(s.path)?s.path.at(-1):null;
    const action=clip(scene.playerAction||s.lastDecision?.choice||last?.choice||'',210);
    const key=[ctx.slot||'unsaved',ctx.world.id,s.scene,s.count||0].join('|');
    if (c.seen.includes(key)) return;
    c.seen.push(key);c.seen=c.seen.slice(-160);
    if ((s.count||0)<1 && !action) return;
    const narrative=clip(scene.text,440),title=clip(scene.title||scene.label||'Story moment',100);
    const row={key,at:Date.now(),title,action,narrative,age:Number.isFinite(+s.nfLife?.age)?+s.nfLife.age:null};
    c.memories.unshift(row);c.memories=c.memories.slice(0,120);
    trackInventory(s,action,narrative,scene);
    const actor=validPerson(scene.speaker);
    if (actor){
      const utterances=[scene.line,...(Array.isArray(scene.dialogue)?scene.dialogue:[])
        .filter(d=>validPerson(d?.speaker)===actor).map(d=>d.text)];
      changeRelation(s,actor,action,narrative,key,utterances.join(' '));
    }
    if (Array.isArray(scene.dialogue)) for (const d of scene.dialogue.slice(0,4))
      if (validPerson(d?.speaker) && validPerson(d.speaker)!==actor)
        changeRelation(s,d.speaker,action,d.text||'',key,d.text||'');
  }
  function chatEvents(ctx,c) {
    const s=ctx.run;
    for (const chat of (s.chatTurns||[]).slice(-16)) {
      if (chat?.role!=='assistant') continue;
      const key=['chat',chat.at,chat.speaker,clip(chat.text,50)].join('|');
      if(c.chatSeen.includes(key))continue;
      c.chatSeen.push(key);c.chatSeen=c.chatSeen.slice(-120);
      const turns=(s.chatTurns||[]).filter(t=>t.speaker===chat.speaker&&t.at<=chat.at);
      const said=turns.slice().reverse().find(t=>t.role==='user')?.text||'';
      changeRelation(s,chat.speaker,said,chat.text,key,chat.text);
      const note=clip(chat.speaker+': '+chat.text,350);
      c.memories.unshift({key,at:chat.at,title:'Conversation with '+chat.speaker,action:clip(said,140),narrative:note});
      c.memories=c.memories.slice(0,120);
    }
  }
  function sync() {
    const ctx=context();if(!ctx)return;
    const c=ensure(ctx);
    if (!c) return;
    memoryEvent(ctx,c);chatEvents(ctx,c);
  }
  function memoryPanel(area) {
    const ctx=context(),c=ensure(ctx);if(!c)return;
    const facts=Array.isArray(ctx.run.nfDirectorFacts)?ctx.run.nfDirectorFacts:[];
    area.replaceChildren();
    area.append(node('h3','','Story Memories'),node('p','tls-section-note','Events stay in this save. Lock a verified important fact to require the story AI to preserve it in future scenes.'));
    const pinned=node('section','nf-locked-facts');
    pinned.append(node('h4','','Locked Important Facts'));
    if(!facts.length)pinned.append(node('p','tls-section-note','No facts locked yet. Choose a memory below to pin a specific event, person, item or promise.'));
    for(const fact of facts.slice(-40)){
      const row=node('article','nf-memory-card');
      const unlock=node('button','btn','Unlock');
      unlock.type='button';unlock.setAttribute('aria-label','Unlock fact: '+String(fact).slice(0,80));
      unlock.onclick=()=>{
        ctx.run.nfDirectorFacts=facts.filter(value=>value!==fact);
        if(typeof saveProgress==='function')saveProgress();
        memoryPanel(area);
      };
      row.append(node('p','',fact),unlock);pinned.append(row);
    }
    area.append(pinned);
    if(!c.memories.length)area.append(node('p','tls-card','The first new story moment will appear here.'));
    for(const m of c.memories.slice(0,45)){
      const card=node('article','nf-memory-card');
      card.append(node('strong','',m.title),node('small','',m.action||'Story progressed'),node('p','',m.narrative));
      const lock=node('button','btn','Lock important fact');
      lock.type='button';
      lock.onclick=()=>{
        const suggestion=String(m.narrative||m.action||m.title||'').replace(/\s+/g,' ').trim().slice(0,200);
        const raw=window.prompt('State one true, permanent fact from this memory. It will be enforced in future scenes of this save.',suggestion);
        if(raw===null)return;
        const fact=clip(raw,210);
        if(fact.length<12){window.alert('Enter a clear fact of at least 12 characters.');return}
        const latest=Array.isArray(ctx.run.nfDirectorFacts)?ctx.run.nfDirectorFacts:[];
        if(!latest.some(value=>String(value).toLowerCase()===fact.toLowerCase())){
          ctx.run.nfDirectorFacts=[...latest,fact].slice(-40);
          if(typeof saveProgress==='function')saveProgress();
        }
        memoryPanel(area);
      };
      card.append(lock);area.append(card);
    }
  }
  function peoplePanel(area) {
    const ctx=context();if(!ctx)return;
    area.replaceChildren();
    area.append(node('h3','','People & Relationships'),node('p','tls-section-note','Relationship titles stay private until the characters reveal them through their words and actions.'));
    const people=(ctx.run.relationships||[]).filter(p=>p&&validPerson(p.name));
    if(!people.length)area.append(node('p','tls-card','Meet a named character to begin a relationship.'));
    for(const p of people) {
      const card=node('article','nf-person-card');
      card.append(node('strong','',p.name));
      const known=Array.isArray(p.revealedTerms)?p.revealedTerms:[];
      const titles={friendship:clamp(p.friendship)>=60?'Close friend':'Friendship',
        trust:clamp(p.trust)>=72?'Trusted ally':'Trust',romance:clamp(p.romance)>=60?'Relationship':'Romantic feelings',
        anger:clamp(p.anger)>=55?'Hostility':'Anger'};
      if(!known.length)card.append(node('span','nf-status nf-status-hidden','Relationship not yet revealed'));
      else{
        card.append(node('span','nf-status',known.map(t=>titles[t]).filter(Boolean).join(' · ')));
        const values=known.map(t=>({friendship:'Bond',trust:'Trust',romance:'Romance',anger:'Anger'}[t]||t)+' '+clamp(t==='friendship'?p.friendship:t==='trust'?p.trust:t==='romance'?p.romance:p.anger));
        card.append(node('p','',values.join(' · ')));
      }
      if(p.history?.[0])card.append(node('small','',p.history[0].note));
      const btn=node('button','btn','Chat');
      btn.type='button';btn.onclick=()=>{
        ctx.run.chatTarget=p.name;
        if (typeof closeDrawer==='function') closeDrawer();
        window.TLSV64Conversation?.setMode?.('chat');
      };
      card.append(btn);area.append(card);
    }
  }
  function inventoryPanel(area) {
    const ctx=context();if(!ctx)return;
    // The legacy renderer and the DOM observer may both request this section.
    // Replace the previous NPC subsection instead of stacking duplicates.
    for(const previous of area.querySelectorAll(':scope > .nf-items-locations'))previous.remove();
    const panel=node('section','nf-items-locations');
    panel.append(node('h3','','Other characters’ belongings'));
    const held=Object.entries(ctx.run.npcInventory||{}).filter(([,bag])=>Array.isArray(bag)&&bag.some(i=>Number(i.qty)>0));
    if (held.length) {
      panel.append(node('p','tls-section-note','Items given to someone else stay with that character until transferred.'));
      for (const [person,bag] of held) {
        const label=person.replace(/\b\w/g,m=>m.toUpperCase());
        const card=node('div','nf-item-owner');
        card.append(node('strong','',label));
        for(const item of bag.filter(i=>Number(i.qty)>0))
          card.append(node('span','',item.name+(item.qty>1?' ×'+item.qty:'')));
        panel.append(card);
      }
    }else panel.append(node('p','tls-section-note','No belongings currently assigned to other characters.'));
    area.append(panel);
  }
  function branchPanel(area) {
    const ctx=context();if(!ctx)return;
    area.replaceChildren();area.append(node('h3','','Your Branch Map'),node('p','tls-section-note','A visual trail of decisions. Choice labels are shown instead of internal codes. Your original save stays intact.'));
    const path=(ctx.run.path||[]).slice(-24);
    const route=node('div','nf-branch-route');
    if (!path.length)route.append(node('p','tls-card','Make your first decision to begin the map.'));
    path.forEach((p,i)=>{
      const target=sceneFor(ctx,p.to);
      const card=node('article','nf-branch-node');
      card.append(node('small','','STEP '+(Math.max(0,(ctx.run.path||[]).length-path.length)+i+1)),
        node('strong','',clip(target?.title||target?.label||p.from||'Story event',105)),
        node('p','',clip(p.choice||'Continue story',220)));
      route.append(card);
    });
    const current=node('article','nf-branch-node nf-branch-current');
    current.append(node('small','','CURRENT SCENE'),node('strong','',clip(sceneFor(ctx,ctx.run.scene)?.title||'Where you are now',100)));
    const options=sceneFor(ctx,ctx.run.scene)?.choices||[];
    if(options.length){
      current.append(node('p','','Available choices'));
      options.filter(Array.isArray).slice(0,6).forEach(choice=>{
        const b=node('button','btn nf-branch-choice',clip(choice[1],140));
        b.type='button';
        b.onclick=()=>{
          if(typeof closeDrawer==='function')closeDrawer();
          if(choice[2]===ctx.run.scene&&window.NightFallCinema?.generate)
            window.NightFallCinema.generate(choice[1],'Do');
          else if(typeof choose==='function')choose(choice[2],choice[1],choice[3],choice[4]);
        };
        current.append(b);
      });
    } else current.append(node('p','','Use the story action box to continue from here.'));
    route.append(current);area.append(route);
  }
  function install() {
    const css=node('style');
    css.textContent=`
      .nf-items-locations,.nf-memory-card,.nf-person-card,.nf-branch-node{
        background:linear-gradient(135deg,#24447577,#171a385c);border:1px solid #87b7fa55;
        border-radius:15px;padding:14px;margin:10px 0;color:#ecf4ff;
      }
      .nf-memory-card strong,.nf-person-card strong,.nf-branch-node strong{display:block;font-size:15px}
      .nf-memory-card small,.nf-person-card small,.nf-branch-node small{display:block;color:#a6cbff;font-size:12px;margin:5px 0}
      .nf-memory-card p,.nf-person-card p,.nf-branch-node p{margin:7px 0;line-height:1.4}
      .nf-person-card .nf-status{display:inline-block;border-radius:30px;color:#f4dbff;
        background:#77499d77;border:1px solid #ba8fdc88;padding:4px 10px;margin:6px 0}
      .nf-item-line{display:flex;align-items:center;justify-content:space-between;gap:9px;
        padding:9px 0;border-bottom:1px solid #94b3ff2a}
      .nf-item-line strong{font-size:13px;flex:1}
      .nf-item-line select{color:#fff;background:#1b3157;border:1px solid #89a5e2;
        border-radius:8px;padding:8px;max-width:53%;font-size:13px}
      .nf-item-owner{display:grid;gap:5px;margin:9px 0;padding:10px;border:1px solid #94b3ff2a;border-radius:9px}
      .nf-item-owner span{font-size:13px;color:#cbdcff}
      #tls55Quick,#tls55HUD,#tls55StorySetup,#tls55Modal,.tls55-open{display:none!important}
      #nfCinemaToolbar{display:flex;flex-wrap:wrap;justify-content:center;gap:5px}
      #nfCinemaToolbar [data-role="director"]{border-color:#af89e8;color:#f2dbff}
      .nf-branch-route{position:relative;padding-left:28px}
      .nf-branch-route:before{content:'';position:absolute;left:12px;top:20px;bottom:34px;
        width:2px;background:linear-gradient(#5cc1ff,#a17fff,#ffc5d9);border-radius:3px}
      .nf-branch-node{position:relative;margin:12px 0}
      .nf-branch-node:before{content:'';position:absolute;left:-24px;top:18px;width:13px;height:13px;
        border:2px solid #cbb6ff;border-radius:50%;background:#233e79;box-shadow:0 0 0 4px #24385288}
      .nf-branch-current{border-color:#e6aaffaa;background:linear-gradient(125deg,#54397688,#1a355488)}
      .nf-branch-choice{width:100%;min-height:40px;margin:5px 0;text-align:left;white-space:normal}
      @media(max-width:400px){.nf-items-locations,.nf-branch-node{padding:11px}}
    `;
    document.head.append(css);
    const nav=$('gameNav');
    const pruneOldMenus=()=>{
      const buttons=Array.from(nav?.querySelectorAll('button')||[]);
      let gallerySeen=false;
      for(const b of buttons){
        const label=clip(b.textContent,100).toLowerCase();
        if(/rpg checks|dice and skills/i.test(label)){b.remove();continue}
        // Keep the new full Branch Map and Gallery panels, removing the
        // duplicate shortcuts contributed by the legacy menu extension.
        if(b.classList.contains('tls26-nav-item')&&/branch map|gallery/i.test(label)){
          b.remove();continue;
        }
        if(/gallery/i.test(label)){
          if(gallerySeen)b.remove();
          else gallerySeen=true;
        }
      }
    };
    pruneOldMenus();
    if(nav)new MutationObserver(pruneOldMenus).observe(nav,{childList:true});
    if(nav&&!nav.querySelector('[data-panel="memories"]')){
      for(const [id,label] of [['memories','✦ Memories'],['branches','⌁ Branch Map']]){
        const b=node('button','btn');
        b.append(node('span','tls-nav-icon',id==='memories'?'✦':'⌁'),
          node('span','',label.replace(/^[^ ]+ /,'')));
        b.querySelector('span:last-child').append(node('small','',id==='memories'?'Saved story events':'Visual decisions & paths'));
        b.type='button';b.dataset.panel=id;
        b.addEventListener('click',()=>{if(typeof openDrawer==='function')openDrawer(id)});
        nav.append(b);
      }
    }
    const formerSave=window.saveProgress;
    if(typeof formerSave==='function')window.saveProgress=function(...args){sync();return formerSave.apply(this,args)};
    const formerRender=window.render;
    if(typeof formerRender==='function')window.render=function(...args){
      const result=formerRender.apply(this,args);sync();return result;
    };
    const formerDrawer=window.renderDrawer;
    if(typeof formerDrawer==='function')window.renderDrawer=function(...args){
      formerDrawer.apply(this,args);
      const area=$('drawerBody');
      if(!area)return;
      if(activeDrawerPanel==='memories')memoryPanel(area);
      else if(activeDrawerPanel==='branches')branchPanel(area);
      else if(activeDrawerPanel==='relationships')peoplePanel(area);
      else if(activeDrawerPanel==='inventory')inventoryPanel(area);
    };
    // Legacy menu handlers sometimes retain their original renderer instead
    // of calling window.renderDrawer. Enhance the rendered DOM as the final
    // step, so the obsolete Trust/Bond and hand/pocket screens cannot persist.
    const drawerArea=$('drawerBody');
    const enhancePanel=()=>{
      if(!drawerArea||!nav)return;
      const panel=nav.querySelector('button.active[data-panel]')?.dataset.panel;
      const renderers={memories:memoryPanel,branches:branchPanel,
        relationships:peoplePanel,inventory:inventoryPanel};
      const draw=renderers[panel];
      if(!draw||drawerArea.querySelector('[data-nf-enhanced="'+panel+'"]'))return;
      draw(drawerArea);
      const marker=node('span');marker.hidden=true;marker.dataset.nfEnhanced=panel;
      drawerArea.append(marker);
    };
    if(drawerArea){
      new MutationObserver(enhancePanel).observe(drawerArea,{childList:true});
      nav?.addEventListener('click',()=>queueMicrotask(enhancePanel));
      enhancePanel();
    }
    window.addEventListener('nightfall:character-ready',()=>{
      const ctx=context();if(!ctx||!personalWorld(ctx.world))return;
      const name=clip(player()?.name,40);if(!name)return;
      ctx.run.character ||= {};ctx.run.character.name=name;ctx.run.playerName=name;
      if(ctx.run.rpg55?.hero)ctx.run.rpg55.hero.name=name;
      if(typeof saveProgress==='function')saveProgress();
    });
    sync();console.info('NightFall continuity 8.3 active');
  }
  window.NightFallContinuity={sync,version:'8.3',validPerson,applyItemEvents,transferItem};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
