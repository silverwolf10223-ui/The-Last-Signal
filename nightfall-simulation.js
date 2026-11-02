/* NightFall — persistent simulation kernel. No network dependency.
 * The model narrates events; this kernel owns the facts behind each save.
 */
(function (root) {
  'use strict';
  if (root.NightFallSimulation) return;

  const clean = (value, max = 140) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const number = (value, fallback, min, max) => {
    const n = Number(value);
    return Math.max(min, Math.min(max, Number.isFinite(n) ? n : fallback));
  };
  const key = value => clean(value, 80).toLowerCase().replace(/^(?:the|an?|my|his|her|their)\s+/, '');
  const worldId = world => clean(typeof world === 'string' ? world : world?.id, 100);
  const personName = value => clean(value, 65).split(/\s+[·—|]\s+/)[0];
  const personId = value => key(personName(value));
  const itemName = value => clean(value, 100).replace(/^(?:the|an?)\s+/i, '');
  const itemKind = name => {
    const t = key(name);
    if (/\b(?:handgun|pistol|revolver|sidearm|firearm|gun)\b/.test(t)) return 'handgun';
    if (/\b(?:pepper spray|mace canister)\b/.test(t)) return 'pepper-spray';
    if (/\b(?:rifle|shotgun)\b/.test(t)) return 'long-gun';
    if (/\b(?:knife|dagger|blade)\b/.test(t)) return 'knife';
    if (/\b(?:sword|sabre|katana)\b/.test(t)) return 'sword';
    if (/\b(?:flashlight|torch)\b/.test(t)) return 'flashlight';
    if (/\b(?:phone|smartphone|cellphone)\b/.test(t)) return 'phone';
    if (/\b(?:first.aid kit|medical kit|medkit)\b/.test(t)) return 'first-aid';
    if (/\b(?:keys?|keyring)\b/.test(t)) return 'keys';
    if (/\b(?:radio|walkie.talkie)\b/.test(t)) return 'radio';
    return '';
  };
  const nowStamp = () => Date.now();

  function ensure(state, world) {
    if (!state || typeof state !== 'object') throw Error('Missing save state');
    const id = worldId(world) || clean(state.nfSim?.worldId, 100) || 'unknown-world';
    if (!state.nfSim || typeof state.nfSim !== 'object' || state.nfSim.worldId !== id) {
      state.nfSim = {
        version: 1, worldId: id, mode: id === 'nightfall-my-life' ? 'life' : id === 'nightfall-dungeon' ? 'dungeon' : 'side',
        clock: {year:2026, month:9, day:1, hour:15, minute:0},
        location:id==='nightfall-dungeon'?'Rain Gate':id==='nightfall-my-life'?'School':'Unknown',
        people:{}, places:id==='nightfall-dungeon'?{'rain gate':{name:'Rain Gate',discovered:true}}:id==='nightfall-my-life'?{school:{name:'School',discovered:true}}:{},
        player:{money:0,job:null,home:null,vehicle:null,energy:85,hunger:15,stress:10,injuries:[]},
        facts:[], events:[], summaries:[], storyCards:[],plotEssentials:'',authorNote:'',tick:0
      };
    }
    const sim = state.nfSim;
    sim.version = 1;
    sim.clock ||= {year:2026,month:9,day:1,hour:15,minute:0};
    sim.people ||= {};sim.places ||= {};sim.player ||= {};
    for (const field of ['facts','events','summaries']) if (!Array.isArray(sim[field])) sim[field] = [];
    if(!Array.isArray(sim.storyCards))sim.storyCards=[];
    sim.plotEssentials=clean(sim.plotEssentials,1800);
    sim.authorNote=clean(sim.authorNote,500);
    for (const [field,initial] of Object.entries({money:0,energy:85,hunger:15,stress:10}))
      sim.player[field] = number(sim.player[field],initial,field==='money'?0:0,field==='money'?100000000:100);
    if (!Array.isArray(sim.player.injuries)) sim.player.injuries=[];
    if (!Array.isArray(sim.player.transactions)) sim.player.transactions=[];
    state.items = Array.isArray(state.items) ? state.items : [];
    state.npcInventory = state.npcInventory && typeof state.npcInventory==='object' && !Array.isArray(state.npcInventory) ? state.npcInventory : {};
    state.worldItems = Array.isArray(state.worldItems) ? state.worldItems : [];
    for (const rel of Array.isArray(state.relationships) ? state.relationships : [])
      if (rel?.name) person(sim,rel.name,{trust:rel.trust,friendship:rel.friendship,romance:rel.romance});
    return sim;
  }

  function person(sim,name,props={}) {
    const id = personId(name);
    if (!id || /^(?:you|player|narrator|someone|unknown|story|character|system)$/.test(id)) return null;
    const old = sim.people[id];
    if (!old) sim.people[id] = {
      name:personName(name), location:'unknown', role:'unknown',
      goals:[], knownFacts:[], schedule:[], lastActiveTick:sim.tick||0,
      goalProgress:{}, witnessed:[],approachHistory:[],lastApproach:'neutral',
      trust:50,friendship:0,romance:0,anger:0,mood:'neutral',
      energy:85,injuries:[],status:'known'
    };
    const p=sim.people[id];
    p.goalProgress ||= {};p.witnessed=Array.isArray(p.witnessed)?p.witnessed:[];
    p.approachHistory=Array.isArray(p.approachHistory)?p.approachHistory:[];
    p.goals=Array.isArray(p.goals)?p.goals:[];
    p.knownFacts=Array.isArray(p.knownFacts)?p.knownFacts:[];
    p.schedule=Array.isArray(p.schedule)?p.schedule:[];
    p.injuries=Array.isArray(p.injuries)?p.injuries:[];
    for(const field of ['trust','friendship','romance']) if(props[field]!==undefined)
      p[field]=number(props[field],p[field],0,100);
    return p;
  }

  function ownerKey(state,name) {
    const raw = personId(name);
    const hero = personId(state.character?.name || state.playerName);
    if (!raw || /^(?:ground|floor|world|environment|unowned|scene)$/.test(raw)) return 'world';
    if (/^(?:player|protagonist|hero|you|me|myself|i|inventory|pocket|hand)$/.test(raw) || raw===hero) return 'player';
    return raw;
  }
  function bag(state,owner) {
    if(owner==='player') return state.items;
    if(owner==='world') return state.worldItems;
    state.npcInventory[owner] ||= [];
    return state.npcInventory[owner];
  }
  function ownedItem(list,name) {
    const exact = list.find(i => Number(i?.qty)>0 && key(i.name)===key(name));
    if (exact) return exact;
    const kind=itemKind(name);
    const same=kind?list.filter(i=>Number(i?.qty)>0&&itemKind(i.name)===kind):[];
    return same.length===1?same[0]:null;
  }
  function hasItem(state,owner,name) {ensure(state);return !!ownedItem(bag(state,ownerKey(state,owner)),name);}
  function giveItem(state,from,to,name,quantity=1,{worldAcquired=false}={}) {
    const source=ownerKey(state,from),target=ownerKey(state,to);
    if(source===target) return false;
    const item=itemName(name),n=Math.floor(number(quantity,1,1,99));
    if(!item||!itemKind(item)&&item.length<2)return false;
    const sourceBag=bag(state,source),targetBag=bag(state,target);
    const existing=ownedItem(sourceBag,item);
    // An AI request is never proof that an item exists. World acquisitions
    // require a witnessed pickup/purchase/find or a previously stored object.
    if(!existing && (source!=='world'||!worldAcquired))return false;
    const count=existing?Math.min(existing.qty,n):n;
    if(existing)existing.qty-=count;
    const prior=ownedItem(targetBag,item);
    if(prior)prior.qty+=count;
    else targetBag.push({id:'nf-'+nowStamp().toString(36)+'-'+targetBag.length,
      name:existing?.name||item,qty:count,location:target==='world'?'ground':target==='player'?'inventory':'held',
      category:existing?.category||'Personal belongings',description:existing?.description||'Recorded in this story.'});
    state.inventory=state.items.filter(i=>Number(i.qty)>0).map(i=>i.name);
    return true;
  }

  function witnessedAcquisition(action,narrative,item,owner,mode) {
    const combined=clean([action,narrative].join(' '),3500);
    const t=itemName(item).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    if(!t||!new RegExp('\\b'+t+'\\b','i').test(combined))return false;
    const actionIsPhysical=mode!=='Say';
    const playerAction=actionIsPhysical&&new RegExp('\\b(?:pick(?:ed)? up|grab(?:bed)?|take|took|buy|bought|receive|received|collect|retrieve|find|found)\\b.{0,85}\\b'+t+'\\b','i').test(action)
      &&new RegExp('\\b(?:pick(?:s|ed)? up|grab(?:s|bed)?|take(?:s)?|took|buy(?:s)?|bought|receiv(?:e|es|ed)|retriev(?:e|es|ed)|find(?:s)?|found|now (?:have|has))\\b.{0,100}\\b'+t+'\\b','i').test(narrative)
      &&!new RegExp('\\b(?:fail(?:ed|s)? to|couldn.t|cannot|unable to|no|not)\\b.{0,60}\\b'+t+'\\b','i').test(narrative);
    const blocked=new RegExp('\\b(?:fail(?:ed|s)? to|tried to|tries to|try to|attempt(?:s|ed)? to|couldn.t|cannot|unable to|never|did not|does not)\\b.{0,75}\\b(?:pick|grab|take|buy|receive|retrieve|find)\\b.{0,100}\\b'+t+'\\b','i').test(narrative)
      ||new RegExp('\\b'+t+'\\b.{0,60}\\b(?:but failed|but couldn.t|but cannot|but does not|without success)\\b','i').test(narrative);
    const narration=!blocked&&new RegExp('\\b(?:pick(?:s|ed)? up|grab(?:s|bed)?|take(?:s)?|took|buy(?:s)?|bought|receiv(?:e|es|ed)|retriev(?:e|es|ed)|find(?:s)?|found)\\b.{0,100}\\b'+t+'\\b.{0,80}\\b(?:from|on|inside|under|at|in|off)\\b','i').test(narrative);
    // Mere location words such as “pointed AT the door” never prove an item
    // was acquired. Require a real acquisition verb and identifiable source.
    return (owner==='player'&&playerAction)||narration;
  }

  function itemEvents(state,world,events,{action='',narrative='',mode='Do'}={}) {
    const sim=ensure(state,world),accepted=[],seen=new Set();
    for(const event of Array.isArray(events)?events.slice(0,18):[]) {
      if(!event||typeof event!=='object')continue;
      const from=ownerKey(state,event.from),to=ownerKey(state,event.to),name=itemName(event.item);
      const id=[from,to,key(name)].join('|');if(seen.has(id))continue;seen.add(id);
      const evidence=from==='world'&&witnessedAcquisition(action,narrative,name,to,mode);
      // A model describing an NPC finding a random weapon, phone or tool is
      // not a real inventory source. Autonomous pickups require the object to
      // exist in the saved world first. The player can intentionally discover
      // an item by a confirmed physical action; narration alone cannot mint it.
      if(from==='world'&&!evidence)continue;
      const known=from==='world'&&!!ownedItem(bag(state,'world'),name);
      const explicitPlayerDiscovery=mode==='Do'&&to==='player'&&
        /\b(?:pick(?:ed)? up|grab(?:bed)?|take|took|buy|bought|receive|received|collect|retrieve|find|found)\b/i.test(String(action))&&
        String(action).toLowerCase().includes(name.toLowerCase());
      const worldAcquired=from==='world'&&evidence&&(known||explicitPlayerDiscovery);
      if(giveItem(state,from,to,name,event.quantity,{worldAcquired})) {
        accepted.push({type:'item',item:name,from,to,quantity:Math.floor(number(event.quantity,1,1,99))});
        if(to!=='player'&&to!=='world') person(sim,to);
      }
    }
    return accepted;
  }

  function advanceClock(clock,minutes) {
    const date=new Date(Date.UTC(clock.year,clock.month-1,clock.day,clock.hour,clock.minute));
    date.setUTCMinutes(date.getUTCMinutes()+minutes);
    return {year:date.getUTCFullYear(),month:date.getUTCMonth()+1,day:date.getUTCDate(),hour:date.getUTCHours(),minute:date.getUTCMinutes()};
  }
  function offscreenLives(sim,peopleInScene=[]) {
    const present=new Set(peopleInScene.map(personId));
    for(const [id,p] of Object.entries(sim.people)) {
      if(p.status==='deceased'||present.has(id))continue;
      // Established off-screen routines progress without teleporting a person
      // currently interacting with the player.
      if(Array.isArray(p.schedule)&&p.schedule.length) {
        const slot=p.schedule.find(s=>s?.hour===sim.clock.hour);
        if(slot){p.currentActivity=clean(slot.activity,120);p.location=clean(slot.location,120)||p.location;}
      }
      for(const goal of (Array.isArray(p.goals)?p.goals:[]).slice(0,3)){
        const k=key(goal),old=number(p.goalProgress?.[k],0,0,100);
        // Small autonomous progression does not imply instant achievement.
        if(p.currentActivity&&old<100)p.goalProgress[k]=number(old+0.3,0,0,100);
      }
      p.lastActiveTick=sim.tick;
    }
  }
  function remember(sim,event) {
    sim.events.push(event);
    for(const transfer of event.items||[])sim.facts.push(clean(`${transfer.from} transferred ${transfer.quantity} ${transfer.item} to ${transfer.to} at ${sim.location}.`,200));
    for(const change of event.worldEvents||[])sim.facts.push(clean(`${change.type}: ${change.name||'confirmed life event'} at ${sim.location}.`,200));
    if(sim.facts.length>1500)sim.facts=sim.facts.slice(-1500);
    // Do not discard history: compact older turns while preserving an indexed
    // fact trail and accessible summaries for retrieval.
    if(sim.events.length>180){
      const old=sim.events.splice(0,30);
      sim.summaries.push({from:old[0]?.tick,to:old.at(-1)?.tick,text:old.map(e=>clean(e.note,130)).filter(Boolean).join(' | ').slice(0,2500)});
    }
    if(sim.summaries.length>400)sim.summaries=sim.summaries.slice(-400);
  }
  function worldEvent(state,world,event,{action='',narrative='',present=[]}={}) {
    const sim=ensure(state,world),p=sim.player;
    if(!event||typeof event!=='object')return false;
    const type=clean(event.type,32).toLowerCase();
    const confirmed=String(narrative).toLowerCase();
    const time=sim.clock;
    const amount=number(event.amount,0,0,100000);
    const name=clean(event.name||event.item||event.location,100);
    const duration=number(event.hours,1,0,16);
    if(type==='travel') {
      if(!name||!/(?:arriv|reached|entered|walked into|pulled into|made it to)/i.test(confirmed))return false;
      const source=key(sim.location),id=key(name);
      const existing=sim.places[id]||Object.values(sim.places).find(p=>key(p.displayName)===id);
      const target=existing?.name||name,targetId=key(target);
      if(source&&source!==targetId){
        sim.places[source] ||= {name:sim.location,discovered:true};
        sim.places[source].links=Array.isArray(sim.places[source].links)?sim.places[source].links:[];
        if(!sim.places[source].links.includes(targetId))sim.places[source].links.push(targetId);
      }
      sim.location=target;
      sim.places[targetId] ||= {name:target,discovered:true};sim.places[targetId].discovered=true;
      sim.places[targetId].links=Array.isArray(sim.places[targetId].links)?sim.places[targetId].links:[];
      if(source&&source!==targetId&&!sim.places[targetId].links.includes(source))sim.places[targetId].links.push(source);
      return true;
    }
    if(type==='place') {
      if(!name||!String(action+' '+narrative).toLowerCase().includes(name.toLowerCase()))return false;
      const id=key(name);sim.places[id] ||= {name,discovered:false};
      if(/\b(?:found|discovered|entered|arrived|visited|reached)\b/i.test(confirmed))sim.places[id].discovered=true;
      return true;
    }
    if(type==='job') {
      if(!name||!/(?:hired|accepted the job|offered the position|started working)/i.test(confirmed))return false;
      p.job={title:name,hourlyRate:number(event.hourlyRate,15,0,1000),employer:clean(event.employer,90)};
      return true;
    }
    if(type==='earn') {
      if(!p.job||!/(?:finish(?:ed|es)? (?:the |a )?shift|paid|earned|received (?:my|a|the) wages)/i.test(confirmed))return false;
      const maximum=p.job.hourlyRate*duration;
      const wages=Math.min(maximum,amount||maximum);
      if(wages<=0)return false;
      p.money=number(p.money+wages,0,0,100000000);
      p.transactions.push({kind:'income',amount:wages,description:p.job.title,time:{...time}});
      p.transactions=p.transactions.slice(-250);return true;
    }
    if(type==='spend') {
      if(amount<=0||p.money<amount||!/(?:bought|purchased|paid|rented|checkout|transaction)/i.test(confirmed))return false;
      p.money=number(p.money-amount,0,0,100000000);
      p.transactions.push({kind:'expense',amount,description:name||'Purchase',time:{...time}});
      p.transactions=p.transactions.slice(-250);return true;
    }
    if(type==='eat') {
      if(!/(?:ate|eaten|finished (?:the|a|my) (?:meal|food)|had (?:breakfast|lunch|dinner))/i.test(confirmed))return false;
      p.hunger=number(p.hunger-35,0,0,100);return true;
    }
    if(type==='sleep') {
      if(!/(?:woke|awoke|slept|rested for|after a night)/i.test(confirmed))return false;
      p.energy=number(p.energy+duration*9,85,0,100);p.stress=number(p.stress-duration*2,10,0,100);
      sim.clock=advanceClock(time,Math.round(duration*60));return true;
    }
    if(type==='injury') {
      if(!name||!/(?:injur|wound|cut|bruise|sprain|broke|fractur|bleed|burn)/i.test(confirmed))return false;
      if(!p.injuries.some(i=>key(i.name)===key(name)))p.injuries.push({name,at:{...time},severity:clean(event.severity,25)||'minor',healed:false});
      p.energy=number(p.energy-10,0,0,100);return true;
    }
    if(type==='heal') {
      const injury=p.injuries.find(i=>key(i.name)===key(name)&&!i.healed);
      if(!injury||!/(?:treated|healed|recovered|doctor|hospital)/i.test(confirmed))return false;
      // Recovery follows explicit treatment or realistic elapsed time; never
      // silently erase physical consequences in the next generated scene.
      injury.healed=true;injury.healedAt={...time};return true;
    }
    if(type==='home') {
      if(!name||!/(?:signed the lease|moved into|bought (?:the|a) house|rented (?:the|an?) apartment)/i.test(confirmed))return false;
      p.home=name;sim.places[key(name)]={name,discovered:true,ownedBy:'player'};return true;
    }
    if(type==='vehicle') {
      if(!name||!/(?:bought|purchased|received (?:the|a) vehicle|registered the car)/i.test(confirmed))return false;
      p.vehicle=name;return true;
    }
    if(type==='npc-goal') {
      const npc=person(sim,event.actor);if(!npc||!name)return false;
      if(!npc.goals.includes(name))npc.goals.push(name);
      npc.goals=npc.goals.slice(-8);return true;
    }
    if(type==='npc-schedule') {
      const npc=person(sim,event.actor),hour=Number(event.hour);
      if(!npc||!name||!Number.isInteger(hour)||hour<0||hour>23)return false;
      const activity=clean(event.activity,110);
      if(!activity)return false;
      npc.schedule=npc.schedule.filter(e=>e.hour!==hour).concat({hour,location:name,activity}).sort((a,b)=>a.hour-b.hour).slice(0,24);
      return true;
    }
    if(type==='npc-relationship') {
      const npc=person(sim,event.actor),metric=clean(event.metric,25);
      if(!npc||!['trust','friendship','romance','anger'].includes(metric))return false;
      if(!/(?:trust|friend|care|angry|kiss|hug|apolog|betray|argu|reconcil|comfort|support)/i.test(confirmed))return false;
      const change=number(event.amount,0,-8,8);
      if(!change)return false;
      npc[metric]=number(npc[metric]+change,npc[metric],0,100);return true;
    }
    if(type==='npc-know') {
      const npc=person(sim,event.actor);
      if(!npc||!name||!present.map(personId).includes(personId(event.actor)))return false;
      // Knowledge must have been witnessed during this turn, not a private
      // thought or some off-screen event invented by a language model.
      if(!String(action+' '+narrative).toLowerCase().includes(name.toLowerCase()))return false;
      if(!npc.knownFacts.includes(name))npc.knownFacts.push(name);
      npc.knownFacts=npc.knownFacts.slice(-60);return true;
    }
    if(type==='npc-move') {
      const npc=person(sim,event.actor);if(!npc||!name||present.map(personId).includes(personId(event.actor)))return false;
      if(!/(?:left|departed|went to|arrived|reached|headed to)/i.test(confirmed))return false;
      npc.location=name;return true;
    }
    return false;
  }
  function inferLifeEvents(action,narrative,mode='Do') {
    const a=String(action),n=String(narrative);
    if(mode==='Say')return [];
    const found=[];
    if(/\b(?:go to sleep|go to bed|sleep|rest for the night)\b/i.test(a)&&/\b(?:woke|awoke|slept|after a night)\b/i.test(n))
      found.push({type:'sleep',hours:8});
    if(/\b(?:eat|have (?:lunch|breakfast|dinner)|finish my meal)\b/i.test(a)&&/\b(?:ate|eaten|had (?:breakfast|lunch|dinner))\b/i.test(n))
      found.push({type:'eat'});
    if(/\b(?:work my shift|finish my shift|go to work)\b/i.test(a)&&/\b(?:finished? (?:the |my )?shift|paid|earned|received (?:my|the) wages)\b/i.test(n))
      found.push({type:'earn',hours:8});
    return found;
  }
  function socialApproach(action,mode){
    const t=clean(action,500);
    if(mode!=='Say'&&!/^\s*(?:I\s+)?(?:tell|ask|warn|threaten|apologize|beg|thank|greet|shout)\b/i.test(t))return null;
    if(/\b(?:or else|you will regret|i(?:'ll| will) (?:hurt|kill|shoot|attack)|threaten|intimidate|blackmail)\b/i.test(t))return 'threatening';
    if(/\b(?:please|thank(?:s| you)?|appreciate|sorry|apologize|can i help|are you okay|i trust you|i care)\b/i.test(t))return 'friendly';
    return 'neutral';
  }
  function noteSocialApproach(sim,peopleInScene,action,mode){
    const tone=socialApproach(action,mode);if(!tone)return null;
    const participants=[...new Set(peopleInScene.map(personName).filter(Boolean))];
    const named=participants.filter(name=>new RegExp('\\b'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(action));
    // Multiple people listening does not imply a private statement addresses
    // all of them. Apply the tone to an explicit addressee or one listener.
    const target=named.length===1?named[0]:participants.length===1?participants[0]:null;
    if(!target)return null;
    const p=person(sim,target);if(!p)return null;
    p.lastApproach=tone;
    p.approachHistory.push({tick:sim.tick,place:sim.location,tone,words:clean(action,160)});
    p.approachHistory=p.approachHistory.slice(-35);
    p.trust=number(p.trust+(tone==='friendly'?1:tone==='threatening'?-2:0),p.trust,0,100);
    p.anger=number(p.anger+(tone==='threatening'?3:tone==='friendly'?-1:0),p.anger,0,100);
    return {target,tone};
  }
  function advance(state,world,{action='',narrative='',peopleInScene=[],events=[],worldEvents=[],mode='Do',minutes=5}={}) {
    const sim=ensure(state,world);
    const accepted=itemEvents(state,world,events,{action,narrative,mode});
    const worldApplied=[];
    const candidates=[...(Array.isArray(worldEvents)?worldEvents.slice(0,14):[]),...inferLifeEvents(action,narrative,mode)];
    if(mode==='Do'&&/\b(?:arriv(?:ed|es|ing|al)?|reached|entered|made it to)\b/i.test(narrative)){
      const named=Object.values(sim.places).find(place=>{
        const title=String(place.displayName||place.name||'');
        return title.length>=4&&String(action).toLowerCase().includes(title.toLowerCase())&&key(place.name)!==key(sim.location);
      });
      if(named)candidates.push({type:'travel',name:named.name});
    }
    const seenTypes=new Set();
    for(const event of candidates){
      // The narrator and the local inference can identify the same paid
      // shift/meal/sleep. Never charge or award the same effect twice.
      const id=['sleep','eat','earn','spend','travel','injury','heal','home','vehicle','job'].includes(event?.type)?String(event.type):[event?.type,key(event?.actor),key(event?.name||event?.location)].join('|');
      if(seenTypes.has(id))continue;seenTypes.add(id);
      if(worldEvent(state,world,event,{action,narrative,present:peopleInScene}))
        worldApplied.push({type:clean(event.type,32),name:clean(event.name||event.item||event.location,90)});
    }
    sim.tick++;
    noteSocialApproach(sim,peopleInScene,action,mode);
    sim.clock=advanceClock(sim.clock,Math.floor(number(minutes,5,0,1440)));
    sim.player.energy=number(sim.player.energy-0.25,85,0,100);
    sim.player.hunger=number(sim.player.hunger+0.4,15,0,100);
    for(const name of peopleInScene){const npc=person(sim,name);if(npc){if(!npc.location||npc.location==='unknown')npc.location=sim.location;npc.status='present';npc.lastActiveTick=sim.tick;
      npc.witnessed.push({tick:sim.tick,action:clean(action,240),place:sim.location,time:{...sim.clock}});
      npc.witnessed=npc.witnessed.slice(-55);
    }}
    offscreenLives(sim,peopleInScene);
    remember(sim,{tick:sim.tick,at:nowStamp(),time:{...sim.clock},note:clean(action+' → '+narrative,400),items:accepted,worldEvents:worldApplied});
    return {clock:sim.clock,items:accepted,worldEvents:worldApplied,tick:sim.tick};
  }
  function advanceYear(state,world) {
    const sim=ensure(state,world);
    sim.clock={...sim.clock,year:sim.clock.year+1};
    for(const person of Object.values(sim.people)) if(Number.isFinite(Number(person.age)))person.age++;
    remember(sim,{tick:sim.tick,at:nowStamp(),time:{...sim.clock},note:'One year passed; jobs, relationships, places and possessions remain part of this world.'});
    return sim.clock;
  }

  function relevantMemories(sim,query,limit=8) {
    const terms=new Set(clean(query,400).toLowerCase().match(/[a-z]{3,}/g)||[]);
    const candidates=[...sim.summaries.map(s=>s.text),...sim.facts,...sim.events.map(e=>e.note)];
    return candidates.map((note,i)=>({note,i,score:(clean(note,2500).toLowerCase().match(/[a-z]{3,}/g)||[]).filter(t=>terms.has(t)).length}))
      .sort((a,b)=>b.score-a.score||b.i-a.i).slice(0,limit).map(x=>clean(x.note,550));
  }
  function matchingCards(sim,query,limit=6){
    const request=clean(query,800).toLowerCase();
    const tokens=new Set(request.match(/[a-z]{3,}/g)||[]);
    return sim.storyCards.map((card,index)=>{
      const keywords=clean(card.keywords,200).toLowerCase().split(/[\s,;]+/).filter(Boolean);
      const title=clean(card.title,90).toLowerCase();
      const score=keywords.reduce((n,keyword)=>n+(request.includes(keyword)?3:0),0)+
        (title&&request.includes(title)?4:0)+
        (clean(card.body,800).toLowerCase().match(/[a-z]{3,}/g)||[]).filter(word=>tokens.has(word)).length;
      return{card,index,score};
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||b.index-a.index)
      .slice(0,limit).map(({card})=>({id:card.id,type:card.type,title:card.title,body:clean(card.body,650),keywords:card.keywords}));
  }
  function setPlotEssentials(state,world,value){
    const sim=ensure(state,world);sim.plotEssentials=clean(value,1800);return sim.plotEssentials;
  }
  function setAuthorNote(state,world,value){
    const sim=ensure(state,world);sim.authorNote=clean(value,500);return sim.authorNote;
  }
  function addStoryCard(state,world,fields={}){
    const sim=ensure(state,world),title=clean(fields.title,90),body=clean(fields.body,1000);
    if(!title||!body||sim.storyCards.length>=120)return null;
    const card={id:'nf-card-'+nowStamp().toString(36)+'-'+sim.storyCards.length,
      type:['character','place','lore','event'].includes(fields.type)?fields.type:'lore',
      title,body,keywords:clean(fields.keywords||title,220),created:nowStamp()};
    sim.storyCards.push(card);return card.id;
  }
  function updateStoryCard(state,world,id,patch={}){
    const sim=ensure(state,world),card=sim.storyCards.find(c=>c.id===id);
    if(!card)return false;
    const title=clean(patch.title??card.title,90),body=clean(patch.body??card.body,1000);
    if(!title||!body)return false;
    card.title=title;card.body=body;
    card.keywords=clean(patch.keywords??card.keywords,220);
    card.type=['character','place','lore','event'].includes(patch.type)?patch.type:card.type;
    return true;
  }
  function removeStoryCard(state,world,id){
    const sim=ensure(state,world),position=sim.storyCards.findIndex(c=>c.id===id);
    if(position<0)return false;
    sim.storyCards.splice(position,1);return true;
  }
  function context(state,world,query='') {
    const sim=ensure(state,world);
    const place=sim.places[key(sim.location)];
    const dungeon=sim.mode==='dungeon'?root.NightFallDungeon?.display?.(state,world):null;
    return {
      mode:sim.mode,worldId:sim.worldId,clock:sim.clock,location:place?.displayName||sim.location,
      dungeon:dungeon?{class:dungeon.classId||'Unchosen',level:dungeon.level,stats:dungeon.stats,hp:dungeon.hp,maxHp:dungeon.maxHp,
        mana:dungeon.mana,maxMana:dungeon.maxMana,equipment:dungeon.equipment,skills:dungeon.skills,
        stance:dungeon.stance,target:dungeon.target,party:dungeon.party,quests:dungeon.quests,reputation:dungeon.reputation,
        room:dungeon.room.name,enemy:dungeon.enemy,fallen:dungeon.fallen,completed:dungeon.completed}:null,
      plotEssentials:sim.plotEssentials,authorNote:sim.authorNote,
      storyCards:matchingCards(sim,query+' '+(place?.displayName||sim.location),6),
      places:Object.values(sim.places).filter(p=>p.discovered).slice(0,45).map(p=>({name:p.displayName||p.name,originalName:p.name,links:p.links||[]})),
      player:{...sim.player,injuries:sim.player.injuries.slice(0,12)},
      characters:Object.values(sim.people).slice(0,30).map(p=>({name:p.name,location:p.location,mood:p.mood,lastApproach:p.lastApproach,approachHistory:(p.approachHistory||[]).slice(-4),goals:p.goals.slice(0,4),goalProgress:p.goalProgress||{},currentActivity:p.currentActivity,injuries:p.injuries.slice(0,6),knownFacts:(p.knownFacts||[]).slice(-8),witnessed:(p.witnessed||[]).slice(-5),items:bag(state,personId(p.name)).filter(i=>Number(i.qty)>0).map(i=>i.name)})),
      playerItems:state.items.filter(i=>Number(i.qty)>0).map(i=>i.name),
      groundItems:state.worldItems.filter(i=>Number(i.qty)>0).map(i=>i.name),
      facts:sim.facts.slice(-40),recentEvents:sim.events.slice(-12).map(e=>e.note),
      relevantMemories:relevantMemories(sim,query),
      rules:'Physical objects have one owner and location; unowned equipment cannot appear in hands. User-authored Story Cards describe lore and cannot grant unrecorded equipment, money, successes or dice results. Characters do not teleport, recover instantly, forget injuries, or know unwitnessed events. '+(sim.mode==='life'?'This is a grounded life simulator: no automatic RPG loot, dice, or magical powers unless expressly chosen as a supernatural premise.':sim.mode==='dungeon'?'This is a separate fantasy dungeon. The mechanical d20 referee, map, enemies and inventory are authoritative; damage, progression and treasure only follow recorded dice rolls.':'Respect the established genre and the saved world facts.')+' Resolve actions according to established facts, plausible time and cause and effect.'
    };
  }

  const gearWords=/\b(?:pepper spray|mace canister|silver handgun|black handgun|handgun|revolver|pistol|rifle|shotgun|gun|knife|dagger|sword|flashlight|first.aid kit|medical kit|medkit|radio|walkie.talkie|taser)\b/gi;
  const useWords=/\b(?:holds?|holding|grips?|gripping|tightens?|keeps?|keeping|points?|pointed|aims?|aimed|draws?|drawing|pulls?|wields?|fires?|shoots?|sprays?|readies?|produces?|clutches?|clutching|swings?|swinging)\b/i;
  function actorFromScene(state,scene) {
    const candidate=personName(scene?.speaker);
    if(candidate&&!/^(?:narrator|you|player|unknown|character)$/i.test(candidate))return candidate;
    const story=String(scene?.text||'');
    for(const relation of state.relationships||[]){
      const name=personName(relation?.name);
      if(name&&new RegExp('^'+name.replace(/[^a-z -]/gi,'')+'\\b','i').test(story))return name;
    }
    return '';
  }
  function recoverPriorEquipment(state,world,previous) {
    ensure(state,world);
    if(!previous||previous.nfEquipmentRecovered)return;
    const actor=actorFromScene(state,previous);
    if(!actor)return;
    const text=String(previous.text||'');
    // Save migration: a clearly held firearm in an existing scene is evidence
    // that it was already carried. If pepper spray and a handgun appear in the
    // same scene, prefer the explicitly aimed handgun rather than inventing
    // both weapons. Do not seed gear from unrelated genre prompts.
    const explicit=text.match(/\b((?:silver|black|steel|compact|old)\s+)?(handgun|pistol|revolver)\b/i);
    if(!explicit||!useWords.test(text))return;
    const owner=ownerKey(state,actor);
    if(owner==='player'||owner==='world'||ownedItem(bag(state,owner),explicit[0]))return;
    bag(state,owner).push({id:'nf-recovered-'+nowStamp().toString(36),
      name:explicit[0],qty:1,location:'held',category:'Personal belongings',
      description:'Recovered from an established scene in this saved story.',nfRecovered:true});
    previous.nfEquipmentRecovered=true;
    const sim=ensure(state,world);person(sim,actor);
  }
  function equippedWeapon(state,actor) {
    const own=bag(state,ownerKey(state,actor));
    return own.find(i=>Number(i.qty)>0&&/^(?:handgun|long-gun|knife|sword|pepper-spray)$/.test(itemKind(i.name)))||null;
  }
  function repairSentence(sentence,offending,replacement,actor) {
    const t=String(sentence),item=offending.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const ref=new RegExp('\\b'+item+'\\b','ig');
    if(replacement){
      // Remove the invented first weapon from “grips X while keeping Y
      // pointed”, preserving the weapon actually present in the inventory.
      if(new RegExp('\\bwhile\\b.{0,90}\\b'+replacement.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(t)) {
        const split=t.split(/\bwhile\b/i);
        const later=split.slice(1).join(' while ').trim();
        if(later&&new RegExp(replacement.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i').test(later)) {
          const pronoun=/\b(she|her)\b/i.test(t)?'She':/\b(he|his)\b/i.test(t)?'He':personName(actor)||'The character';
          return pronoun+' '+later.replace(/^keeping\b/i,'keeps').replace(/^holding\b/i,'holds').replace(/^aiming\b/i,'aims');
        }
      }
      return t.replace(ref,replacement.name);
    }
    // Unowned equipment cannot be conjured. Preserve the rest of the scene,
    // replacing only the impossible equipment action with a grounded beat.
    return (personName(actor)||'The character')+' stays alert, keeping track of the immediate situation.';
  }
  function guardScene(state,world,previous,draft,{action='',mode='Do'}={}) {
    const sim=ensure(state,world);
    recoverPriorEquipment(state,world,previous);
    const actor=actorFromScene(state,draft)||actorFromScene(state,previous);
    const owner=ownerKey(state,actor);
    const changed=[];
    let narrative=String(draft?.narrative||draft?.text||'');
    const sentences=narrative.split(/(?<=[.!?])\s+/);
    const corrected=sentences.map(sentence=>{
      if(!actor||!useWords.test(sentence))return sentence;
      const mentions=[...sentence.matchAll(gearWords)];
      let current=sentence;
      for(const match of mentions){
        const name=match[0];
        if(ownedItem(bag(state,owner),name))continue;
        if(witnessedAcquisition(action,sentence,name,owner,mode))continue;
        const replacement=equippedWeapon(state,actor);
        current=repairSentence(current,name,replacement,actor);
        changed.push({actor,unowned:name,replacement:replacement?.name||null});
        break;
      }
      return current;
    });
    narrative=corrected.join(' ').replace(/\s+/g,' ').trim();
    const premise=String(world?.genre||'')+' '+String(state.nfStoryGenre||'')+' '+String(world?.storyIdea||'');
    const realistic=sim.mode==='life'||/\b(?:realistic|modern drama|slice.of.life|life simulator|contemporary thriller|noir)\b/i.test(premise);
    if(realistic && !/\b(?:superhero|magic|fantasy|supernatural)\b/i.test(premise)) {
      // Do not turn a modern life story into a fantasy episode without an
      // explicitly selected supernatural premise.
      narrative=narrative.split(/(?<=[.!?])\s+/).filter(sentence=>!/(?:\bcasts? a spell\b|\bmagic portal\b|\bteleports?\b|\bdragon breath\b)/i.test(sentence)).join(' ');
    }
    if(narrative.length<25)narrative='The situation continues from the previous moment. The people present respond according to what they know and can actually do.';
    let visualPrompt=String(draft?.visualPrompt||'');
    for(const issue of changed){
      const escaped=issue.unowned.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      visualPrompt=visualPrompt.replace(new RegExp('\\b'+escaped+'\\b','ig'),issue.replacement||'empty hand');
    }
    return {narrative,visualPrompt,corrections:changed};
  }
  function renderDashboard(area,state,world){
    if(!area||!root.document)return;
    const sim=ensure(state,world),d=root.document;
    const el=(tag,content,cls='')=>{const n=d.createElement(tag);n.textContent=String(content??'');if(cls)n.className=cls;return n;};
    const section=(title)=>{const n=el('section','', 'nf-memory-card');n.append(el('h3',title));area.append(n);return n;};
    const makeButton=(title,fn)=>{const b=d.createElement('button');b.type='button';b.className='btn';b.textContent=title;b.addEventListener('click',fn);return b;};
    area.replaceChildren();area.append(el('h2','Your Living World'));
    area.append(el('p','These are saved facts for this playthrough, not details that the narrator can silently rewrite.','tls-section-note'));
    const date=sim.clock;
    const general=section('Time & Place');
    const currentName=sim.places[key(sim.location)]?.displayName||sim.location;
    general.append(el('p',`${date.year}-${String(date.month).padStart(2,'0')}-${String(date.day).padStart(2,'0')} · ${String(date.hour).padStart(2,'0')}:${String(date.minute).padStart(2,'0')} · ${currentName}`));
    const daily=section('Everyday Life');
    daily.append(el('p',`Money: $${sim.player.money.toFixed(2)} · Job: ${sim.player.job?.title||'None'} · Home: ${sim.player.home||'Not established'} · Vehicle: ${sim.player.vehicle||'None'}`));
    daily.append(el('p',`Energy ${Math.round(sim.player.energy)}% · Hunger ${Math.round(sim.player.hunger)}% · Stress ${Math.round(sim.player.stress)}%`));
    for(const transaction of sim.player.transactions.slice(-4).reverse())daily.append(el('p',`${transaction.kind==='income'?'+':'−'}$${transaction.amount.toFixed(2)} · ${transaction.description}`));
    const injuries=sim.player.injuries.filter(i=>!i.healed).map(i=>i.name);
    daily.append(el('p',injuries.length?'Injuries: '+injuries.join(', '):'No ongoing injuries recorded.'));
    const people=section('Independent People');
    const entries=Object.values(sim.people).filter(p=>p.status!=='deceased');
    if(!entries.length)people.append(el('p','People you meet will be recorded here.'));
    for(const p of entries.slice(0,30)){
      const belongings=bag(state,personId(p.name)).filter(i=>Number(i.qty)>0).map(i=>i.name);
      const div=el('div','', 'nf-item-owner');
      div.append(el('strong',p.name));
      div.append(el('span',`Location: ${p.location||'Unknown'} · Activity: ${p.currentActivity||'Not yet established'}`));
      div.append(el('span',`Goals: ${p.goals.join(', ')||'Not yet revealed'}`));
      div.append(el('span',`Last approach: ${p.lastApproach||'neutral'} · Trust ${p.trust} · Anger ${p.anger}`));
      div.append(el('span',`Remembers: ${p.knownFacts.slice(-3).join(' · ')||'Only witnessed events so far'}`));
      div.append(el('span',`Belongings: ${belongings.join(', ')||'None recorded'}`));people.append(div);
    }
    const lore=section('Story Cards & Plot Essentials');
    lore.append(el('p','Your editable long-term memory. These descriptions influence narration, but cannot create items or override recorded outcomes.'));
    const memoryField=(name,value,maxLength,save)=>{
      const wrap=d.createElement('label');wrap.style.cssText='display:block;margin:8px 0';
      wrap.append(el('strong',name));
      const input=d.createElement('textarea');input.value=value;input.maxLength=maxLength;input.rows=name==='Plot Essentials'?4:2;
      input.style.cssText='width:100%;box-sizing:border-box;margin:4px 0';
      wrap.append(input,makeButton('Save '+name,()=>{save(input.value);root.saveProgress?.();loreStatus.textContent=name+' saved in this playthrough.';}));
      lore.append(wrap);
    };
    const loreStatus=el('p','');
    memoryField('Plot Essentials',sim.plotEssentials,1800,value=>setPlotEssentials(state,world,value));
    memoryField('Author Note',sim.authorNote,500,value=>setAuthorNote(state,world,value));
    lore.append(loreStatus,el('h3','Character, Place & Lore Cards'));
    const form=d.createElement('div');form.style.cssText='display:flex;flex-direction:column;gap:5px;margin-bottom:10px';
    const type=d.createElement('select');type.setAttribute('aria-label','Story card type');
    for(const choice of ['character','place','lore','event']){const option=d.createElement('option');option.value=choice;option.textContent=choice;type.append(option);}
    const title=d.createElement('input');title.type='text';title.maxLength=90;title.placeholder='Name (e.g. Claire or Hotel Room)';
    const keywords=d.createElement('input');keywords.type='text';keywords.maxLength=220;keywords.placeholder='Recall keywords, separated by commas';
    const body=d.createElement('textarea');body.maxLength=1000;body.rows=3;body.placeholder='Established facts, personality, appearance, location and relationships';
    let editing=null;
    const saveCard=makeButton('Add Story Card',()=>{
      const data={type:type.value,title:title.value,body:body.value,keywords:keywords.value};
      const worked=editing?updateStoryCard(state,world,editing,data):addStoryCard(state,world,data);
      if(!worked){loreStatus.textContent='Enter a card name and facts (maximum 120 cards).';return;}
      root.saveProgress?.();renderDashboard(area,state,world);
    });
    form.append(type,title,keywords,body,saveCard);lore.append(form);
    const shown=sim.storyCards.slice(-30).reverse();
    if(!shown.length)lore.append(el('p','No story cards yet. Save a person or place to make its facts retrievable later.'));
    for(const card of shown){
      const entry=d.createElement('article');entry.className='nf-item-owner';
      entry.append(el('strong',card.title+' · '+card.type),el('span',card.body.slice(0,280)));
      entry.append(makeButton('Edit',()=>{editing=card.id;type.value=card.type;title.value=card.title;keywords.value=card.keywords;body.value=card.body;saveCard.textContent='Save Story Card';title.focus();}));
      entry.append(makeButton('Remove',()=>{if(removeStoryCard(state,world,card.id)){root.saveProgress?.();renderDashboard(area,state,world);}}));
      lore.append(entry);
    }
    const places=section('Interactive Place Map');
    const controls=d.createElement('div');controls.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 12px';
    const map=d.createElement('div');map.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:9px';
    const mapHeld=state.items.some(i=>Number(i.qty)>0&&/\bmap\b/i.test(i.name));
    let mapMode='local';
    const localButton=makeButton('Local routes',()=>{mapMode='local';drawMap();});
    const worldButton=makeButton('World map',()=>{mapMode='world';drawMap();});
    controls.append(localButton,worldButton);places.append(controls,map);
    const drawMap=()=>{
      map.replaceChildren();
      const here=key(sim.location),adjacent=new Set([here,...(sim.places[here]?.links||[])]);
      const entries=Object.entries(sim.places).filter(([id,p])=>(mapMode==='world'||adjacent.has(id))&&(p.discovered||mapHeld)).slice(0,45);
      localButton.setAttribute('aria-pressed',String(mapMode==='local'));worldButton.setAttribute('aria-pressed',String(mapMode==='world'));
      if(!entries.length)map.append(el('p','No known locations yet. Places become visible as you actually discover them.'));
      for(const [id,p] of entries){
        const card=d.createElement('article');card.className='nf-memory-card';
        card.style.cssText='margin:0;padding:10px;display:flex;flex-direction:column;gap:6px';
        const label=p.discovered?(p.displayName||p.name):'Unexplored place';
        card.append(el('strong',(id===here?'● ':'○ ')+label));
        const linked=(p.links||[]).map(link=>sim.places[link]?.displayName||sim.places[link]?.name).filter(Boolean);
        card.append(el('small',id===here?'You are here':linked.length?'Routes: '+linked.slice(0,3).join(', '):'Route not yet established'));
        if(p.discovered&&id!==here){
          const travel=makeButton('Travel here',()=>{
            const generate=root.NightFallCinema?.generate;
            if(!generate)return;
            root.closeDrawer?.();generate('Travel to '+(p.displayName||p.name),'Do');
          });travel.disabled=!root.NightFallCinema?.generate;card.append(travel);
        }
        if(p.discovered){
          const rename=makeButton('Rename',()=>{
            if(card.querySelector('input'))return;
            const input=d.createElement('input');input.type='text';input.maxLength=60;input.value=p.displayName||p.name;
            input.setAttribute('aria-label','New place name');
            const save=makeButton('Save name',()=>{const value=clean(input.value,60);
              if(!value)return;
              p.displayName=value;root.saveProgress?.();drawMap();
            });card.append(input,save);input.focus();
          });card.append(rename);
        }
        map.append(card);
      }
    };
    drawMap();
    places.append(el('p',mapHeld?'Your collected map reveals known routes. Unvisited sites remain marked unexplored.':'Uncharted places stay hidden until discovered or revealed by a map item.'));
    const history=section('Life Events');
    for(const event of sim.events.slice(-10).reverse())history.append(el('p',event.note));
  }
  const api={version:'1.2',ensure,context,advance,advanceYear,person,hasItem,giveItem,itemEvents,worldEvent,inferLifeEvents,socialApproach,ownedItem,itemKind,ownerKey,witnessedAcquisition,relevantMemories,matchingCards,setPlotEssentials,setAuthorNote,addStoryCard,updateStoryCard,removeStoryCard,recoverPriorEquipment,guardScene,renderDashboard};
  root.NightFallSimulation=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
