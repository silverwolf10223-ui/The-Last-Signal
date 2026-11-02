/* The Last Signal 5.5 — save-contained RPG rules. Offline, dependency-free.
   Rule/state changes originate here, not from unvalidated AI narration. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TLSRPGEngine=api;})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:null,function(){'use strict';
const LIMITS={journal:160,memories:80,events:180,quests:40,combatLog:45,npcs:65,places:120};
const SKILL_TREE=Object.freeze([
 {id:'nimble_steps',branch:'Agility',name:'Nimble Steps',stat:'agility',bonus:1,level:1,cost:1,requires:[],description:'Move and dodge with better balance.'},
 {id:'blade_training',branch:'Agility',name:'Blade Training',stat:'agility',bonus:2,level:2,cost:1,requires:['nimble_steps'],description:'Improve sword and dagger attack checks.'},
 {id:'shadow_stride',branch:'Agility',name:'Shadow Stride',stat:'agility',bonus:2,level:4,cost:2,requires:['blade_training'],description:'Master stealth and evasive movement.'},
 {id:'iron_grip',branch:'Might',name:'Iron Grip',stat:'strength',bonus:1,level:1,cost:1,requires:[],description:'Hold fast, lift, grapple and strike.'},
 {id:'shield_wall',branch:'Might',name:'Shield Wall',stat:'strength',bonus:2,level:2,cost:1,requires:['iron_grip'],description:'Brace against powerful attacks.'},
 {id:'titan_force',branch:'Might',name:'Titan Force',stat:'strength',bonus:2,level:4,cost:2,requires:['shield_wall'],description:'Overcome heavy barriers and enemies.'},
 {id:'arcane_sense',branch:'Arcana',name:'Arcane Sense',stat:'magic',bonus:1,level:1,cost:1,requires:[],description:'Sense magic, runes and hidden energy.'},
 {id:'spellweaver',branch:'Arcana',name:'Spellweaver',stat:'magic',bonus:2,level:2,cost:1,requires:['arcane_sense'],description:'Gain control over casting checks.'},
 {id:'ward_master',branch:'Arcana',name:'Ward Master',stat:'magic',bonus:2,level:4,cost:2,requires:['spellweaver'],description:'Shape protective magical wards.'},
 {id:'quick_wits',branch:'Insight',name:'Quick Wits',stat:'intellect',bonus:1,level:1,cost:1,requires:[],description:'Notice traps and solve simple puzzles.'},
 {id:'trap_scholar',branch:'Insight',name:'Trap Scholar',stat:'intellect',bonus:2,level:2,cost:1,requires:['quick_wits'],description:'Disarm traps and decipher devices.'},
 {id:'silver_tongue',branch:'Insight',name:'Silver Tongue',stat:'charisma',bonus:2,level:3,cost:1,requires:['quick_wits'],description:'Negotiate, deceive or persuade with skill.'}
]);
function skillAvailability(s,id){s=ensure(s);const node=SKILL_TREE.find(x=>x.id===id);if(!node)return {allowed:false,reason:'Unknown skill'};
 if(s.hero.skills[id])return {allowed:false,reason:'Already unlocked'};
 if(s.hero.level<node.level)return {allowed:false,reason:'Requires level '+node.level};
 if(!node.requires.every(key=>!!s.hero.skills[key]))return {allowed:false,reason:'Requires '+node.requires.filter(key=>!s.hero.skills[key]).map(key=>SKILL_TREE.find(x=>x.id===key)?.name||key).join(', ')};
 if(s.hero.skillPoints<node.cost)return {allowed:false,reason:'Needs '+node.cost+' skill point'+(node.cost===1?'':'s')};
 return {allowed:true,reason:'Ready to unlock'};}
function unlockSkill(s,id){const available=skillAvailability(s,id);if(!available.allowed)throw Error(available.reason);
 const node=SKILL_TREE.find(x=>x.id===id);s.hero.skillPoints-=node.cost;s.hero.skills[id]=true;log(s,'skill','Unlocked '+node.name);return node;}
function skillBonus(s,stat){s=ensure(s);return SKILL_TREE.filter(n=>n.stat===stat&&s.hero.skills[n.id]===true).reduce((sum,n)=>sum+n.bonus,0);}
function seedDungeon(s,inventory){s=ensure(s);if(!Array.isArray(inventory))throw Error('Dungeon inventory is unavailable');
 if(s.dungeonSeeded)return false;s.dungeonSeeded=true;s.dungeon={floor:0,visited:['Guild Academy'],cleared:[],rooms:[],currentRoom:null,seed:randomInt(999999)+1};
 const existing=inventory.some(item=>item&&/training sword/i.test(String(item.name||''))&&Number(item.qty)>0);
 if(!existing)inventory.push({id:'dungeon-starter-sword',name:'Training Sword',category:'Weapons',description:'A steel practice sword issued by the Guild Academy.',qty:1,equipped:true,rarity:'Starter',location:'held'});
 const potion=inventory.some(item=>item&&/healing potion/i.test(String(item.name||''))&&Number(item.qty)>0);
 if(!potion)inventory.push({id:'dungeon-starter-potion',name:'Healing Potion',category:'Consumables',description:'A single-use restorative from the Academy.',qty:1,equipped:false,rarity:'Starter',location:'bag'});
 quest(s,'Enter the Hollow Vault','Reach the sealed vault below the academy',40);
 quest(s,'Defeat the Hollow Monarch','Reach the Vault Heart on floor 99 and defeat its guardian',150);
 fact(s,'Dungeon starting equipment: one Training Sword and one Healing Potion. No unearned weapons may appear.',true);
 log(s,'dungeon','Guild Academy issued starting supplies');return true;}
function descendDungeon(s){s=ensure(s);if(!s.dungeon)throw Error('This is not a dungeon playthrough');if(s.combat)throw Error('Resolve combat before descending');
 const d=s.dungeon;if(Number(d.floor)>=99)throw Error('The deepest floor is already reached');d.floor=clamp(Number(d.floor)+1,1,99);
 if(d.floor===1){const opening=s.quests.find(q=>q.name==='Enter the Hollow Vault'&&q.status==='open');if(opening)completeQuest(s,opening.id);}
 const types=[
  {name:'Bone Gallery',hazard:'Loose stones conceal a pressure-plate trap',enemy:'Skeleton Sentry'},
  {name:'Mirrored Well',hazard:'False reflections disguise the safe bridge',enemy:'Glass Wraith'},
  {name:'Clockwork Archive',hazard:'A locked mechanism blocks the exit',enemy:'Clockwork Custodian'},
  {name:'Drowned Stair',hazard:'Rising water threatens the lower passage',enemy:'Mire Stalker'},
  {name:'Ember Ward',hazard:'Heat vents flare in a repeating pattern',enemy:'Ash Sentinel'}
 ];
 const archetype=d.floor===99?{name:'Vault Heart',hazard:'Ancient wards pulse around the heart of the dungeon',enemy:'The Hollow Monarch'}:types[(Number(d.seed)+d.floor*7)%types.length];
 const room={floor:d.floor,name:'Hollow Vault · Floor '+d.floor+' — '+archetype.name,
  hazard:archetype.hazard,enemy:archetype.enemy,cleared:false};
 d.currentRoom=room;d.rooms=Array.isArray(d.rooms)?d.rooms:[];d.rooms.push(room);d.rooms=d.rooms.slice(-99);
 if(!d.visited.includes(room.name))d.visited.push(room.name);d.visited=d.visited.slice(-100);
 place(s,room.name,1);change(s,'Explored '+room.name+'. Hazard: '+room.hazard+'. Enemy identity: '+room.enemy+'.');
 const enemy=startBattle(s,room.enemy,Math.min(8,Math.ceil(d.floor/6)),d.floor===99);if(!enemy.boss){enemy.maxHp=26+Math.min(70,d.floor*3);enemy.hp=enemy.maxHp;}
 return d.floor;}
function resolveAttempt(s,action,options={}){s=ensure(s);const mode=String(options.mode||'Do');
 if(mode!=='Do')return null;const text=trim(action,500).replace(/^\*+|\*+$/g,'').trim();
 if(!/(?:\b(?:try|attempt|swing|slash|stab|strike|attack|punch|kick|shoot|fire|dodge|sneak|hide|climb|jump|pick|disarm|unlock|persuade|convince|cast|spell|break|smash|lift|push|force|escape|parry|block|search|investigate)\b)/i.test(text))return null;
 let stat='intellect';
 if(/\b(?:swing|slash|stab|sword|dagger|blade|dodge|sneak|hide|climb|jump|escape|parry|bow|aim|shoot|fire|rifle|pistol|gun)\b/i.test(text))stat='agility';
 else if(/\b(?:break|smash|lift|push|force|punch|grapple|shield|axe|hammer)\b/i.test(text))stat='strength';
 else if(/\b(?:cast|spell|magic|mana|rune|enchant)\b/i.test(text))stat='magic';
 else if(/\b(?:persuade|convince|negotiate|charm|intimidate|deceive)\b/i.test(text))stat='charisma';
 else if(/\b(?:attack|strike|fight)\b/i.test(text))stat='strength';
 const weapon=/\b(sword|dagger|bow|gun|rifle|pistol|axe|spear|hammer)\b/i.exec(text);
 if(weapon&&Array.isArray(options.inventory)){
  const owned=options.inventory.some(item=>Number(item?.qty)>0&&new RegExp('\\b'+weapon[1]+'\\b','i').test(String(item?.name||'')));
  if(!owned){const blocked={skill:stat,die:0,bonus:0,total:0,dc:clamp(options.difficulty??s.rules.difficulty,2,30),pass:false,blocked:true,reason:'No '+weapon[1]+' in inventory',outcome:'failure',action:text,at:Date.now()};
   s.checks.unshift(blocked);s.checks=s.checks.slice(0,45);log(s,'dice','Action blocked: '+blocked.reason);return blocked;}
 }
 const combatAttack=/\b(?:swing|slash|stab|strike|attack|shoot|fire|hit|punch|kick)\b/i.test(text);
 const result=roll(s,stat,s.combat&&combatAttack?9+s.combat.level:options.difficulty);
 result.outcome=result.pass?'success':'failure';result.action=text;
 if(s.dungeon&&s.combat&&combatAttack){
   const effect=battle(s,'attack',options.inventory||[],result);
   result.damage=effect.damage;result.counterDamage=effect.counterDamage;
   result.enemy=effect.enemy;result.enemyHp=effect.enemyHp;result.enemyMaxHp=effect.enemyMaxHp;result.victory=effect.finished;
 }
 return result;}

const trim=(x,n=200)=>String(x??'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number(n)||0));
const pick=(arr)=>arr[randomInt(arr.length)];
function randomInt(max){if(!Number.isSafeInteger(max)||max<1)throw Error('Invalid random bound');try{if(typeof crypto!=='undefined'&&crypto.getRandomValues){const a=new Uint32Array(1);const maxUnbiased=Math.floor(4294967296/max)*max;do{crypto.getRandomValues(a)}while(a[0]>=maxUnbiased);return a[0]%max;}}catch(_){}return Math.floor(Math.random()*max)}
function make(story='Unknown world'){
 return {schema:1,story:trim(story,110),mode:'campaign',style:'novel',rules:{checks:'roll',difficulty:12,combat:'turn',damage:'normal'},
 hero:{name:'',species:'Human',className:'Wanderer',identity:'',personality:'',outfit:'Travel clothes',backstory:'',powers:[],abilities:[],level:1,xp:0,skillPoints:0,stats:{strength:10,agility:10,intellect:10,magic:10,charisma:10},hp:100,maxHp:100,energy:50,maxEnergy:50,coins:40,titles:[],skills:{}},
 canon:[],journal:[],threads:[],quests:[],npcs:{},relationships:{},map:[{id:'origin',name:'Starting location',discovered:true,travel:0}],location:'origin',world:{day:1,hour:9,weather:'Clear',factions:{},changes:[],rumors:[],home:null},combat:null,checks:[],gear:[],crafting:[],chat:[],milestones:[],updatedAt:Date.now()};
}
function ensure(obj,story){const fallback=make(story);if(!obj||typeof obj!=='object'||Array.isArray(obj))return fallback;
 for(const k of ['hero','world','rules'])if(!obj[k]||typeof obj[k]!=='object'||Array.isArray(obj[k]))obj[k]=fallback[k];
 for(const k of ['canon','journal','threads','quests','map','checks','gear','crafting','chat','milestones'])if(!Array.isArray(obj[k]))obj[k]=[];
 for(const k of ['npcs','relationships'])if(!obj[k]||typeof obj[k]!=='object'||Array.isArray(obj[k]))obj[k]={};
 for(const k of ['stats','skills'])if(!obj.hero[k]||typeof obj.hero[k]!=='object'||Array.isArray(obj.hero[k]))obj.hero[k]={...fallback.hero[k]};
 for(const k of ['powers','abilities','titles'])if(!Array.isArray(obj.hero[k]))obj.hero[k]=[];
 for(const k of ['factions'])if(!obj.world[k]||typeof obj.world[k]!=='object')obj.world[k]={};
 for(const k of ['changes','rumors'])if(!Array.isArray(obj.world[k]))obj.world[k]=[];
 for(const k of ['hp','maxHp','energy','maxEnergy','coins','xp','level','skillPoints'])obj.hero[k]=clamp(obj.hero[k]??fallback.hero[k],0,999999);
 obj.mode=['campaign','endless','character','group','free','gm','observer','challenge'].includes(obj.mode)?obj.mode:'campaign';
 obj.style=['novel','visual','webtoon','messages','jrpg'].includes(obj.style)?obj.style:'novel';
 obj.hero.level=clamp(obj.hero.level||1,1,99);
 for(const [stat,base] of Object.entries(fallback.hero.stats))obj.hero.stats[stat]=clamp(obj.hero.stats[stat]??base,1,40);
 if(obj.dungeon&&typeof obj.dungeon==='object'){
  obj.dungeon.floor=clamp(obj.dungeon.floor,0,99);
  if(!Array.isArray(obj.dungeon.visited))obj.dungeon.visited=['Guild Academy'];
  if(!Array.isArray(obj.dungeon.rooms))obj.dungeon.rooms=[];
  if(!Array.isArray(obj.dungeon.cleared))obj.dungeon.cleared=[];
  if(!Number.isSafeInteger(obj.dungeon.seed)||obj.dungeon.seed<1)obj.dungeon.seed=randomInt(999999)+1;
  if(!obj.dungeon.currentRoom||typeof obj.dungeon.currentRoom!=='object')obj.dungeon.currentRoom=null;
 }
 return obj;}
function log(s,type,message,extra){s=ensure(s);const row={type:trim(type,28),text:trim(message,500),at:Date.now(),...extra};s.journal.unshift(row);s.journal.length=Math.min(s.journal.length,LIMITS.journal);s.updatedAt=row.at;return row;}
function fact(s,description,locked=true){s=ensure(s);const value=trim(description,450);if(value.length<3)throw Error('Write a fact with at least three characters');
 if(s.canon.some(x=>x.text.toLowerCase()===value.toLowerCase()))return false;s.canon.unshift({text:value,locked:!!locked,at:Date.now()});s.canon.length=Math.min(s.canon.length,LIMITS.memories);log(s,'canon',value);return true;}
function deleteFact(s,index){const row=s.canon[index];if(!row)return false;s.canon.splice(index,1);log(s,'canon','Removed a previous fact: '+row.text);return true;}
function thread(s,text){const value=trim(text,260);if(value.length<3)throw Error('Enter a plot thread');if(s.threads.some(t=>t.title.toLowerCase()===value.toLowerCase()))return;
 s.threads.unshift({id:'thread-'+Date.now()+'-'+randomInt(99999),title:value,status:'open',createdAt:Date.now()});s.threads=s.threads.slice(0,45);log(s,'thread','New open thread: '+value);}
function resolveThread(s,id){const q=s.threads.find(t=>t.id===id);if(q){q.status='resolved';log(s,'thread','Resolved: '+q.title)}return !!q;}
function npc(s,name,options={}){s=ensure(s);const label=trim(name,65);if(!label)return null;const id=label.toLowerCase();if(!s.npcs[id]&&Object.keys(s.npcs).length>=LIMITS.npcs)return null;
 const row=s.npcs[id]||(s.npcs[id]={name:label,trust:50,friendship:0,personality:'',goal:'',secret:'',schedule:'',memories:[],lastSeen:null,independentActions:0});
 for(const [k,v] of Object.entries(options))if(['personality','goal','secret','schedule'].includes(k))row[k]=trim(v,200);
 return row;}
function rememberNPC(s,name,message,delta=0){const p=npc(s,name);if(!p)return null;p.trust=clamp(p.trust+Number(delta||0),0,100);p.friendship=clamp(p.friendship+Math.max(-4,Math.min(4,delta)),0,100);p.memories.unshift({text:trim(message,300),at:Date.now()});p.memories=p.memories.slice(0,16);p.lastSeen={day:s.world.day,hour:s.world.hour};log(s,'relationship',p.name+': '+trim(message,140));return p;}
function exp(s,amount,reason='Experience earned'){const h=s.hero;const old=h.level;h.xp+=clamp(amount,0,10000);let levels=0;while(h.xp>=h.level*100&&levels<40){h.xp-=h.level*100;h.level++;h.skillPoints+=2;h.maxHp+=6;h.hp=Math.min(h.maxHp,h.hp+6);levels++;}log(s,'xp',reason+' +'+amount+' XP'+(h.level>old?` · Level ${h.level}!`:''));return h.level-old;}
function train(s,stat){const h=s.hero;if(!['strength','agility','intellect','magic','charisma'].includes(stat))throw Error('Unknown attribute');
 if(h.skillPoints>0){h.skillPoints--;h.stats[stat]=clamp((Number(h.stats[stat])||10)+1,1,40);log(s,'training',stat+' increased to '+h.stats[stat]);return 'Increased '+stat+' to '+h.stats[stat]}
 if(h.coins<10)throw Error('Training requires 10 coins or 1 skill point');h.coins-=10;exp(s,8,'Trained '+stat);return 'Training completed: +8 XP for 10 coins';}
function advance(s,hours){const w=s.world;hours=clamp(Math.round(hours),1,168);w.hour=(Number(w.hour)||0)+hours;while(w.hour>=24){w.hour-=24;w.day++;}
 const cycle=['Clear','Cloudy','Rain','Windy','Fog','Clear','Storm'];if(w.hour%6<3||hours>=6)w.weather=pick(cycle);
 const names=Object.keys(s.npcs);for(const key of names.slice(0,20)){const person=s.npcs[key];if(person.goal&&randomInt(4)===0){person.independentActions++;const action='Continued pursuing '+person.goal+' (day '+w.day+')';person.memories.unshift({text:action,at:Date.now()});person.memories=person.memories.slice(0,16);}}
 log(s,'world',`Time advanced ${hours}h · Day ${w.day}, ${String(w.hour).padStart(2,'0')}:00 · ${w.weather}`);return w;}
function place(s,name,travel=1){const label=trim(name,90);if(!label)throw Error('Enter a place');let row=s.map.find(p=>p.name.toLowerCase()===label.toLowerCase());if(!row){if(s.map.length>=LIMITS.places)throw Error('Map is full');row={id:'place-'+Date.now()+'-'+randomInt(9999),name:label,discovered:true,travel:clamp(travel,1,72)};s.map.push(row);log(s,'map','Discovered '+row.name)}return row;}
function travel(s,id){const row=s.map.find(p=>p.id===id);if(!row)throw Error('Place is not on the map');if(s.combat)throw Error('Resolve or escape combat before traveling');s.location=id;advance(s,Math.max(1,row.travel||1));log(s,'travel','Arrived at '+row.name);return row;}
function faction(s,name,delta){const n=trim(name,70);if(!n)throw Error('Enter a faction');s.world.factions[n]=clamp((s.world.factions[n]||0)+Number(delta||0),-100,100);log(s,'faction',n+' reputation: '+s.world.factions[n]);return s.world.factions[n];}
function change(s,description){const text=trim(description,320);if(text.length<3)throw Error('Enter a world change');s.world.changes.unshift({text,at:Date.now()});s.world.changes=s.world.changes.slice(0,70);log(s,'world',text);}
function quest(s,title,objective='Complete the objective',reward=25){const name=trim(title,120);if(!name)throw Error('Quest needs a name');const q={id:'quest-'+Date.now()+'-'+randomInt(9999),name,objective:trim(objective,220),reward:clamp(reward,0,500),status:'open',at:Date.now()};s.quests.unshift(q);s.quests=s.quests.slice(0,LIMITS.quests);log(s,'quest','Quest accepted: '+q.name);return q;}
function completeQuest(s,id){const q=s.quests.find(q=>q.id===id);if(!q||q.status!=='open')return false;q.status='completed';exp(s,q.reward,'Completed quest '+q.name);s.hero.coins+=Math.ceil(q.reward/2);log(s,'quest','Completed '+q.name);return true;}
function roll(s,skill='agility',difficulty=null){if(!s.hero.stats[skill])throw Error('Unknown skill');const dc=clamp(difficulty??s.rules.difficulty,2,30);
 const die=randomInt(20)+1,training=skillBonus(s,skill),bonus=Math.floor((Number(s.hero.stats[skill])-10)/2)+training,total=die+bonus,pass=s.rules.checks==='success'?true:total>=dc;
 const row={skill,die,bonus,training,total,dc,pass,at:Date.now()};s.checks.unshift(row);s.checks=s.checks.slice(0,45);log(s,'dice',`${skill} d20 ${die} ${bonus>=0?'+':''}${bonus} = ${total} / ${dc} · ${pass?'SUCCESS':'FAILURE'}`);return row;}
function startBattle(s,name='Unknown enemy',difficulty=1,boss=false){if(s.combat)throw Error('A battle is already active');const tier=clamp(Math.round(difficulty),1,20),maxHp=(boss?75:38)+tier*16;
 s.combat={enemy:trim(name,80)||'Unknown enemy',level:tier,boss:!!boss,maxHp,hp:maxHp,phase:1,turn:1,guard:false,ended:false,log:[],at:Date.now()};log(s,'battle','Battle started against '+s.combat.enemy);return s.combat;}
function battle(s,action,inventory=[],preRolled=null){const b=s.combat;if(!b)throw Error('Start a battle first');if(s.hero.hp<=0)throw Error('Rest before fighting');const h=s.hero;let note='',won=false,playerDamage=0,counterDamage=0;
 if(action==='escape'){const r=roll(s,'agility',10+b.level);if(r.pass){s.combat=null;log(s,'battle','Escaped from '+b.enemy);return {finished:true,text:'You escaped the encounter.'}}note='Escape failed. ';}
 else if(action==='talk'){const r=roll(s,'charisma',11+b.level);if(r.pass){s.combat=null;log(s,'battle','Resolved fight peacefully with '+b.enemy);exp(s,15+b.level*4,'Negotiation');return {finished:true,text:'You resolved the encounter without violence.'}}note='Negotiation failed. ';}
 else if(action==='heal'){const potion=inventory.find(i=>i&&Number(i.qty)>0&&/healing potion/i.test(String(i.name)));if(!potion)throw Error('No Healing Potion in inventory');potion.qty--;h.hp=clamp(h.hp+25,0,h.maxHp);note='Used a Healing Potion and recovered 25 HP. ';}
 else if(action==='defend'){b.guard=true;note='You brace for the next attack. ';}
 else if(action==='skill'){if(h.energy<10)throw Error('Not enough energy (requires 10)');h.energy-=10;const r=roll(s,'magic',11+b.level);const dmg=r.pass?Math.max(4,12+randomInt(12)+Math.floor(h.stats.magic/2)):3;b.hp=Math.max(0,b.hp-dmg);note=`Special skill inflicted ${dmg} damage. `;}
 else if(action==='attack'){const attackStat=Array.isArray(inventory)&&inventory.some(i=>i?.equipped&&Number(i.qty)>0&&/sword|dagger|blade|bow/i.test(String(i.name)))?'agility':'strength';const r=preRolled||roll(s,attackStat,9+b.level);let dmg=r.pass?6+randomInt(10)+Math.floor(h.stats.strength/3):0;if(r.die===20)dmg+=12;b.hp=Math.max(0,b.hp-dmg);playerDamage=dmg;note=r.pass?`Attack inflicted ${dmg} damage${r.die===20?' (critical hit)':''}. `:'Your attack missed. ';}
 else throw Error('Unknown battle action');
 if(b.hp<=0){s.combat=null;won=true;if(s.dungeon?.currentRoom&&s.dungeon.currentRoom.enemy===b.enemy){
  const room=s.dungeon.currentRoom;room.cleared=true;
  if(!s.dungeon.cleared.includes(room.name))s.dungeon.cleared.push(room.name);
  if(!room.lootClaimed&&Array.isArray(inventory)){
    const shard=inventory.find(i=>i?.name==='Vault Relic Shard');
    if(shard)shard.qty=Math.max(0,Number(shard.qty)||0)+1;
    else inventory.push({id:'vault-relic-shards',name:'Vault Relic Shard',category:'Materials',
      description:'A magical fragment recovered from a cleared Hollow Vault floor.',qty:1,equipped:false,rarity:'Uncommon',location:'bag'});
    if(room.floor%3===0){
      const potion=inventory.find(i=>i?.name==='Healing Potion');
      if(potion)potion.qty=Math.max(0,Number(potion.qty)||0)+1;
      else inventory.push({id:'vault-potion-'+room.floor,name:'Healing Potion',category:'Consumables',
        description:'A restorative discovered in the Hollow Vault.',qty:1,equipped:false,rarity:'Common',location:'bag'});
    }
    room.lootClaimed=true;note+=' Found Vault Relic Shard'+(room.floor%3===0?' and a Healing Potion':'')+'.';
  }
  if(room.floor===99){const finalQuest=s.quests.find(q=>q.name==='Defeat the Hollow Monarch'&&q.status==='open');
    if(finalQuest)completeQuest(s,finalQuest.id);
    fact(s,'The Hollow Monarch fell at the Vault Heart. The Hollow Vault has been conquered.',true);
  }
 }const gain=22+b.level*12;exp(s,gain,'Defeated '+b.enemy);h.coins+=6+b.level*4;note+='Victory! +'+gain+' XP.';}
 else {if(b.boss&&b.phase===1&&b.hp<=b.maxHp/2){b.phase=2;note+=' The boss entered phase two! ';}const dodge=roll(s,'agility',8+b.level+(b.phase-1)*2);const raw=5+b.level*2+(b.phase-1)*4+randomInt(7);const damage=dodge.pass?0:b.guard?Math.ceil(raw/2):raw;h.hp=Math.max(1,h.hp-damage);counterDamage=damage;note+=dodge.pass?'You dodged the counterattack. ':`Enemy struck for ${damage} HP. `;b.guard=false;b.turn++;}
 log(s,'battle',note);if(s.combat){b.log.unshift(note);b.log=b.log.slice(0,LIMITS.combatLog)}return {finished:won,text:note,damage:playerDamage,counterDamage,enemy:b.enemy,enemyHp:b.hp,enemyMaxHp:b.maxHp};}
function rest(s){if(s.combat)throw Error('You cannot rest during a battle');advance(s,8);s.hero.hp=Math.min(s.hero.maxHp,s.hero.hp+40);s.hero.energy=s.hero.maxEnergy;log(s,'rest','Restored HP and energy');}
const recipes=[{name:'Healing Potion',materials:'Herbs',cost:8,type:'Consumables'},{name:'Iron Dagger',materials:'Iron Ore',cost:15,type:'Weapons'},{name:'Mana Charm',materials:'Moon Dust',cost:18,type:'Equipment'},{name:'Traveler Cloak',materials:'Cloth',cost:10,type:'Armor'}];
function craft(s,name,inventory){const recipe=recipes.find(r=>r.name===name);if(!recipe)throw Error('Unknown recipe');const item=inventory.find(x=>x.name.toLowerCase()===recipe.materials.toLowerCase()&&x.qty>0);if(!item)throw Error('Requires '+recipe.materials);if(s.hero.coins<recipe.cost)throw Error('Requires '+recipe.cost+' coins');
 item.qty--;s.hero.coins-=recipe.cost;inventory.push({id:'crafted-'+Date.now()+'-'+randomInt(9999),name:recipe.name,category:recipe.type,description:'Crafted in your adventure',qty:1,equipped:false,rarity:'Crafted'});log(s,'craft','Created '+recipe.name);return recipe.name;}
function buy(s,inventory,name,cost,category='Supplies'){cost=clamp(cost,1,5000);if(s.hero.coins<cost)throw Error('Not enough coins');s.hero.coins-=cost;const existing=inventory.find(i=>i.name===name);if(existing)existing.qty++;else inventory.push({id:'purchased-'+Date.now()+'-'+randomInt(9999),name,category,description:'Bought in a world shop',qty:1,equipped:false,rarity:'Common'});log(s,'economy','Purchased '+name+' for '+cost+' coins');}
function context(s,legacy={}){s=ensure(s);
const instructions={campaign:'Progress through narrative milestones while respecting established choices.',endless:'Keep the world open-ended until the player chooses to stop.',character:'Focus on a direct, character-driven conversation with the named character.',group:'Allow multiple established NPCs to speak in distinct voices within the same scene.',free:'Accept player-chosen destinations and open-ended objectives; do not railroad.',gm:'Describe challenges and react to verified rule-engine results, never inventing stat changes.',observer:'Have NPCs talk and act among themselves; do not speak for the player.',challenge:'Respect tracked quests, battle outcomes and explicit goals.'};
const ooc=s.journal.filter(x=>x.type==='ooc').slice(0,3).map(x=>x.text).join('; ');
return [
 'PLAYER AGENCY: Never invent the player’s dialogue or override their chosen actions.',
 'OUT-OF-CHARACTER DIRECTOR: '+(ooc||'none'),
 'LOCKED FACTS — NEVER CONTRADICT: '+(s.canon.filter(f=>f.locked).slice(0,9).map(x=>x.text).join('; ')||'none'),
 `MODE: ${s.mode} — ${instructions[s.mode]||instructions.campaign}`,
 `Hero: ${s.hero.name||legacy.name||'Protagonist'}; ${s.hero.species} ${s.hero.className}; outfit ${s.hero.outfit}; backstory ${s.hero.backstory}; powers ${s.hero.powers.join(', ')||'none'}.`,
 `Status: level ${s.hero.level}, HP ${s.hero.hp}/${s.hero.maxHp}, coins ${s.hero.coins}; ${s.world.weather}, day ${s.world.day} ${s.world.hour}:00.`,
 'UNLOCKED SKILLS: '+(SKILL_TREE.filter(x=>s.hero.skills[x.id]).map(x=>x.name).join(', ')||'none')+'.',
 s.dungeon?'DUNGEON: Hollow Vault floor '+s.dungeon.floor+'; visited '+s.dungeon.visited.slice(-4).join(', ')+'. The Guild Academy provided the actual recorded starting gear.':'',
 'UNRESOLVED THREADS: '+(s.threads.filter(t=>t.status==='open').slice(0,5).map(x=>x.title).join('; ')||'none'),
 'CURRENT QUESTS: '+(s.quests.filter(q=>q.status==='open').slice(0,4).map(x=>x.name+': '+x.objective).join('; ')||'none'),
 'NPC MEMORIES: '+(Object.values(s.npcs).slice(-4).map(n=>n.name+' trust '+n.trust+': '+(n.memories[0]?.text||'met')).join('; ')||'none'),
 'WORLD CHANGES: '+(s.world.changes.slice(0,3).map(x=>x.text).join('; ')||'none'),
 'RECENT PLAYER EVENTS: '+(s.journal.filter(x=>['action','quest','travel','battle','relationship'].includes(x.type)).slice(0,3).map(x=>x.text).join('; ')||'none')
].join('\n').slice(0,2300);}

return {make,ensure,log,fact,deleteFact,thread,resolveThread,npc,rememberNPC,exp,train,advance,place,travel,faction,change,quest,completeQuest,roll,startBattle,battle,rest,recipes,craft,buy,context,SKILL_TREE,skillAvailability,unlockSkill,skillBonus,seedDungeon,descendDungeon,resolveAttempt};
});
