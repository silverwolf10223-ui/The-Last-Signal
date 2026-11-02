/* NightFall Dungeon — dice and combat are restricted to the dungeon world. */
(function(root){
  'use strict';
  if(root.NightFallDungeon)return;
  const DUNGEON_ID='nightfall-dungeon';
  const STATS=['strength','agility','endurance','intelligence','wisdom','charisma'];
  const CLASSES={
    guardian:{name:'Guardian',primary:'strength',branches:{Bulwark:['Shield Wall','Iron Resolve'],Vanguard:['Opening Charge','Power Strike'],Commander:['Rallying Cry','Hold the Line']}},
    rogue:{name:'Rogue',primary:'agility',branches:{Assassin:['Precise Strike','Shadow Step'],Trickster:['Dirty Trick','Evasive Footwork'],Scout:['Keen Eye','Quick Hands']}},
    mage:{name:'Mage',primary:'intelligence',branches:{Elementalist:['Ember Bolt','Arcane Surge'],Arcanist:['Focused Casting','Mana Well'],Illusionist:['Veil Step','Mirror Image']}},
    ranger:{name:'Ranger',primary:'agility',branches:{Marksman:['Steady Aim','Piercing Shot'],Warden:['Trail Sense','Field Medic'],Beastfriend:['Companion Bond','Wild Instinct']}},
    cleric:{name:'Cleric',primary:'wisdom',branches:{Healer:['First Blessing','Restoration'],Templar:['Divine Strike','Sacred Guard'],Oracle:['Foresight','Beacon of Hope']}}
  };
  // Every available node has an actual deterministic game effect. No cosmetic
  // perks that the narrator is allowed to improvise into an unrelated power.
  const SKILL_EFFECTS={
    'Shield Wall':{defense:2,description:'+2 defense'},'Iron Resolve':{damageReduction:1,description:'−1 damage from incoming hits'},
    'Opening Charge':{attackHit:1,description:'+1 weapon accuracy'},'Power Strike':{attackDamage:2,description:'+2 weapon damage'},
    'Rallying Cry':{partyHit:2,description:'+2 party-assisted accuracy'},'Hold the Line':{defense:1,description:'+1 defense'},
    'Precise Strike':{attackHit:1,description:'+1 weapon accuracy'},'Shadow Step':{defense:2,description:'+2 defense'},
    'Dirty Trick':{disarm:1,description:'Stronger disarming arm strikes'},'Evasive Footwork':{defense:2,description:'+2 defense'},
    'Keen Eye':{wisdomCheck:1,description:'+1 perception and search checks'},'Quick Hands':{agilityCheck:1,description:'+1 agility checks'},
    'Ember Bolt':{spellDamage:2,description:'+2 offensive spell damage'},'Arcane Surge':{spellHit:1,description:'+1 spell accuracy'},
    'Focused Casting':{spellHit:2,description:'+2 spell accuracy'},'Mana Well':{manaCapacity:3,description:'+3 maximum mana'},
    'Veil Step':{defense:2,description:'+2 defense'},'Mirror Image':{defense:1,description:'+1 defense'},
    'Steady Aim':{attackHit:1,description:'+1 weapon accuracy'},'Piercing Shot':{headDamage:2,description:'+2 head-strike damage'},
    'Trail Sense':{wisdomCheck:1,description:'+1 perception and tracking checks'},'Field Medic':{healing:2,description:'+2 healing from supplies or spells'},
    'Companion Bond':{partyHit:1,description:'+1 party-assisted accuracy'},'Wild Instinct':{agilityCheck:2,description:'+2 agility checks'},
    'First Blessing':{healing:2,description:'+2 healing'},'Restoration':{healing:3,description:'+3 healing'},
    'Divine Strike':{spellDamage:2,description:'+2 offensive spell damage'},'Sacred Guard':{defense:2,description:'+2 defense'},
    'Foresight':{wisdomCheck:2,description:'+2 wisdom checks'},'Beacon of Hope':{partyHit:1,healing:1,description:'+1 party accuracy and healing'}
  };
  const EQUIP_SLOTS=['weapon','chest','shield','hands','legs','feet'];
  const SHOP={
    'Healing potion':{price:12,description:'Restores up to 8 HP',stock:3},
    'Mana tonic':{price:10,description:'Restores up to 6 mana',stock:3},
    'Bandage roll':{price:7,description:'Restores up to 4 HP',stock:3},
    'Iron shield':{price:18,description:'Wearable shield',stock:1},
    'Leather armor':{price:16,description:'Wearable chest armor',stock:1},
    'Travel boots':{price:9,description:'Wearable boots',stock:1}
  };
  const COMPANIONS={
    mira:{id:'mira',name:'Mira the Scout',role:'Ranger',trust:55,goal:'Find her missing sister beyond the Keep',hp:12,maxHp:12,weapon:'Shortbow',minDepth:0},
    dorian:{id:'dorian',name:'Dorian the Healer',role:'Cleric',trust:60,goal:'Recover the lost warding prayers',hp:10,maxHp:10,weapon:'Travel staff',minDepth:1}
  };
  const ROOMS=[
    {id:'gate',name:'Rain Gate',enemy:'Cave raider',weapon:'Rusty axe',hp:12,defense:13,attack:3,xp:20,gold:6,loot:'Raider key',description:'A narrow guard hall beneath the old stone arch.'},
    {id:'crypt',name:'Whispering Crypt',enemy:'Grave sentinel',weapon:'Funeral spear',hp:16,defense:14,attack:4,xp:30,gold:10,loot:'Bandage roll',description:'Dust-covered tombs and a cracked iron portcullis.'},
    {id:'vault',name:'Flooded Vault',enemy:'Keep marauder',weapon:'Iron mace',hp:21,defense:15,attack:5,xp:45,gold:18,loot:'Healing potion',description:'Waist-high water surrounding an ancient lockbox.'},
    {id:'tower',name:'Ash Tower',enemy:'Armored warden',weapon:'Longsword',hp:27,defense:16,attack:6,xp:65,gold:30,loot:'Warden insignia',description:'A spiral stair and a chamber lit by red coals.'},
    {id:'sanctum',name:'Hollow Sanctum',enemy:'Keeper of the Hollow',weapon:'Obsidian blade',hp:34,defense:17,attack:7,xp:100,gold:60,loot:'Hollow Keep seal',description:'The sealed heart of the fortress, beyond the highest tower.'}
  ];
  const encounter=i=>{
    const r=ROOMS[i];return r?{enemy:r.enemy,hp:r.hp,maxHp:r.hp,defense:r.defense,attack:r.attack,room:r.id}:null;
  };
  const label=s=>s[0].toUpperCase()+s.slice(1);
  const mod=score=>Math.floor((Number(score)-10)/2);
  const classInfo=choice=>CLASSES[choice]||null;
  const slotForItem=name=>{
    const t=String(name||'').toLowerCase();
    if(/\b(?:sword|sabre|katana|dagger|bow|axe|mace|spear|staff|wand)\b/.test(t))return 'weapon';
    if(/\bshield\b/.test(t))return 'shield';
    if(/\b(?:armor|armour|cuirass|robe|tunic)\b/.test(t))return 'chest';
    if(/\b(?:glove|gauntlet|bracer)\b/.test(t))return 'hands';
    if(/\b(?:trousers|leggings|greaves|pants)\b/.test(t))return 'legs';
    if(/\b(?:boots|shoes|sandals)\b/.test(t))return 'feet';
    return null;
  };
  const inventoryRow=(state,name)=>Array.isArray(state?.items)?state.items.find(i=>Number(i.qty)>0&&String(i.name).toLowerCase()===String(name).toLowerCase()):null;
  const perkPoints=(sheet,effect)=>(Array.isArray(sheet?.skills)?sheet.skills:[]).reduce((sum,skill)=>sum+(Number(SKILL_EFFECTS[skill]?.[effect])||0),0);
  const range=(n,random)=>{
    if(typeof random==='function')return 1+Math.floor(Math.max(0,Math.min(0.999999999,random()))*n);
    if(root.crypto?.getRandomValues){const bytes=new Uint32Array(1);root.crypto.getRandomValues(bytes);return 1+(bytes[0]%n);}
    return 1+Math.floor(Math.random()*n);
  };
  const roll4d6=random=>Array.from({length:4},()=>range(6,random)).sort((a,b)=>a-b).slice(1).reduce((a,b)=>a+b,0);
  const isActive=world=>String(typeof world==='string'?world:world?.id)===DUNGEON_ID;
  function ensure(state,world,random){
    if(!state||!isActive(world))return null;
    if(!state.nfDungeon||typeof state.nfDungeon!=='object'){
      const stats=Object.fromEntries(STATS.map(s=>[s,roll4d6(random)]));
      state.nfDungeon={version:3,stats,hp:12+Math.max(0,mod(stats.endurance)),maxHp:12+Math.max(0,mod(stats.endurance)),
        level:1,xp:0,gold:0,turns:0,roomIndex:0,completed:false,combat:encounter(0),
        rollLog:[],defeated:[],visited:['gate'],fallen:false,quest:'Uncover the secret of the Hollow Keep',
        classId:'',branch:'',skills:[],skillPoints:0,stance:'balanced',target:'torso',
        equipment:{weapon:null,chest:null,shield:null,hands:null,legs:null,feet:null},
        maxMana:6+Math.max(0,mod(stats.intelligence))*2,mana:6+Math.max(0,mod(stats.intelligence))*2,
        reputation:{villagers:0,wardens:0},party:[],shopStock:Object.fromEntries(Object.entries(SHOP).map(([name,item])=>[name,item.stock])),
        questLog:[{id:'hollow-keep',title:'Clear the Hollow Keep',done:false,progress:0,total:5}],permadeath:false};
    }
    const s=state.nfDungeon;
    s.version=3;s.roomIndex=Math.max(0,Math.min(ROOMS.length-1,Math.floor(Number(s.roomIndex)||0)));
    s.visited=Array.isArray(s.visited)?s.visited:[ROOMS[s.roomIndex].id];
    s.skills=Array.isArray(s.skills)?s.skills:[];s.party=Array.isArray(s.party)?s.party:[];
    s.rollSeq=Math.max(0,Math.floor(Number(s.rollSeq)||0));
    s.questLog=Array.isArray(s.questLog)?s.questLog:[{id:'hollow-keep',title:'Clear the Hollow Keep',done:!!s.completed,progress:(s.defeated||[]).length,total:5}];
    s.classId=classInfo(s.classId)?s.classId:'';
    s.branch=String(s.branch||'');s.skillPoints=Math.max(0,Math.floor(Number(s.skillPoints)||0));
    s.stance=['balanced','aggressive','defensive'].includes(s.stance)?s.stance:'balanced';
    s.target=['head','torso','arms','legs'].includes(s.target)?s.target:'torso';
    s.equipment=s.equipment&&typeof s.equipment==='object'?s.equipment:{};
    for(const slot of EQUIP_SLOTS){if(!inventoryRow(state,s.equipment[slot]))s.equipment[slot]=null;}
    if(!s.equipment.weapon){const sword=(state.items||[]).find(i=>Number(i.qty)>0&&slotForItem(i.name)==='weapon');if(sword)s.equipment.weapon=sword.name;}
    s.maxMana=Math.max(1,Number(s.maxMana)||6+Math.max(0,mod(s.stats.intelligence))*2);
    s.mana=Math.max(0,Math.min(s.maxMana,Number.isFinite(Number(s.mana))?Number(s.mana):s.maxMana));
    s.reputation ||= {villagers:0,wardens:0};
    s.shopStock ||= Object.fromEntries(Object.entries(SHOP).map(([name,item])=>[name,item.stock]));
    if(s.combat&&s.combat.room===undefined)s.combat.room=ROOMS[s.roomIndex].id;
    // An opponent's kit is established by the authored encounter, not minted
    // by arbitrary model prose. It stays with that opponent until transferred.
    const room=ROOMS[s.roomIndex];state.npcInventory ||= {};
    const enemyKey=room.enemy.toLowerCase(),kit=state.npcInventory[enemyKey] ||= [];
    if(!kit.some(i=>i.name===room.weapon))kit.push({id:'dungeon-enemy-'+room.id,name:room.weapon,qty:1,location:'held',category:'Weapons',description:'Authored equipment for '+room.enemy});
    return s;
  }
  function chooseClass(state,world,id){
    const s=ensure(state,world),chosen=classInfo(id);
    if(!s||!chosen||s.classId)return false;
    s.classId=id;
    s.maxHp+=id==='guardian'?5:id==='cleric'?2:0;
    s.hp=s.maxHp;
    s.maxMana+=id==='mage'?7:id==='cleric'?5:0;
    s.mana=s.maxMana;
    return true;
  }
  function unlockSkill(state,world,branch,skill){
    const s=ensure(state,world),choices=classInfo(s?.classId)?.branches?.[branch];
    if(!s||!choices||s.skillPoints<=0||!choices.includes(skill))return false;
    if(s.branch&&s.branch!==branch)return false; // First branch is a permanent build choice.
    const position=choices.indexOf(skill);
    if(position>0&&!s.skills.includes(choices[position-1]))return false;
    if(s.skills.includes(skill))return false;
    s.branch=branch;s.skills.push(skill);s.skillPoints--;
    if(SKILL_EFFECTS[skill]?.manaCapacity){s.maxMana+=SKILL_EFFECTS[skill].manaCapacity;s.mana+=SKILL_EFFECTS[skill].manaCapacity;}
    return true;
  }
  function setStance(state,world,stance){
    const s=ensure(state,world);
    if(!s||!['balanced','aggressive','defensive'].includes(stance)||s.fallen)return false;
    s.stance=stance;return true;
  }
  function setTarget(state,world,target){
    const s=ensure(state,world);
    if(!s||!['head','torso','arms','legs'].includes(target)||s.fallen)return false;
    s.target=target;return true;
  }
  function equipItem(state,world,slot,name){
    const s=ensure(state,world);
    if(!s||s.fallen||!EQUIP_SLOTS.includes(slot))return false;
    if(name===null){s.equipment[slot]=null;return true;}
    const item=inventoryRow(state,name);
    if(!item||slotForItem(item.name)!==slot)return false;
    s.equipment[slot]=item.name;return true;
  }
  function takeConsumable(state,world,name,record=true){
    const s=ensure(state,world),item=inventoryRow(state,name);
    if(!s||!item||s.fallen)return false;
    const t=String(item.name).toLowerCase();
    const healingBonus=perkPoints(s,'healing')+(s.party.some(p=>p.id==='dorian')?1:0);
    if(/healing potion/.test(t)){
      if(s.hp>=s.maxHp)return false;
      s.hp=Math.min(s.maxHp,s.hp+8+healingBonus);
    }else if(/mana tonic/.test(t)){
      if(s.mana>=s.maxMana)return false;
      s.mana=Math.min(s.maxMana,s.mana+6);
    }else if(/bandage roll/.test(t)){
      if(s.hp>=s.maxHp)return false;
      s.hp=Math.min(s.maxHp,s.hp+4+healingBonus);
    }else return false;
    item.qty--;
    state.inventory=state.items.filter(i=>Number(i.qty)>0).map(i=>i.name);
    if(record){s.turns++;s.rollLog.push({id:'use-'+Date.now()+'-'+s.turns,label:'Used '+item.name,type:'item',die:0,bonus:0,total:0,difficulty:0,success:true,at:Date.now(),hp:s.hp});}
    return true;
  }
  function shopAvailable(s){return s.combat?.hp===0&&!s.fallen;}
  function buyItem(state,world,name){
    const s=ensure(state,world),product=SHOP[name];
    if(!s||!product||!shopAvailable(s)||s.gold<product.price||Number(s.shopStock[name])<1)return false;
    s.gold-=product.price;s.shopStock[name]--;
    const owned=inventoryRow(state,name);
    if(owned)owned.qty++;
    else (state.items ||= []).push({id:'dungeon-shop-'+name.toLowerCase().replace(/\s+/g,'-'),name,qty:1,location:'inventory',category:'Shop Equipment',description:product.description});
    state.inventory=state.items.filter(i=>Number(i.qty)>0).map(i=>i.name);
    return true;
  }
  function recruitCompanion(state,world,choice='mira'){
    const s=ensure(state,world);
    const template=COMPANIONS[choice];
    if(!s||!template||!shopAvailable(s)||s.roomIndex<template.minDepth||s.party.length>=2||s.party.some(p=>p.id===choice))return false;
    const {weapon,minDepth,...member}=template;
    s.party.push(member);
    state.npcInventory ||= {};
    const own=state.npcInventory[member.name.toLowerCase()] ||= [];
    if(!own.some(i=>i.name===weapon))own.push({id:'dungeon-companion-'+choice,name:weapon,qty:1,location:'held',category:'Companion Equipment',description:'Belongs to '+member.name});
    const sim=root.NightFallSimulation?.ensure?.(state,world);
    const npc=sim&&root.NightFallSimulation.person(sim,member.name);
    if(npc){npc.location=ROOMS[s.roomIndex].name;npc.goals=[member.goal];npc.trust=member.trust;}
    return true;
  }
  function setPermadeath(state,world,enabled){
    const s=ensure(state,world);
    // An existing playthrough cannot remove permanent consequences after danger.
    if(!s||s.turns>0||s.fallen)return false;
    s.permadeath=!!enabled;return true;
  }
  function classify(action,mode='Do'){
    if(mode==='Say'||mode==='Direct')return null;
    const t=String(action||'').toLowerCase();
    if(/\b(?:drink|use|apply)\b.{0,40}\b(?:potion|tonic|bandage)\b/.test(t))return {stat:'endurance',type:'consumable',label:'Use supplies'};
    if(/\b(?:cast|spell|invoke|channel)\b/.test(t))return {stat:/\b(?:heal|blessing|restore)\b/.test(t)?'wisdom':'intelligence',type:'spell',label:'Cast a spell'};
    if(/\b(?:swing|slash|cut|strike|stab|attack|lunge|parry)\b/.test(t))return {stat:'agility',type:'attack',label:'Weapon strike'};
    if(/\b(?:shoot|fire|aim|loose an arrow|throw a dagger)\b/.test(t))return {stat:'agility',type:'attack',label:'Ranged attack'};
    if(/\b(?:dodge|evade|sneak|hide|leap|jump|climb|balance|pick (?:the )?lock)\b/.test(t))return {stat:'agility',type:'skill',label:'Agility check'};
    if(/\b(?:lift|force open|break|shove|wrestle|push the|pull the)\b/.test(t))return {stat:'strength',type:'skill',label:'Strength check'};
    if(/\b(?:endure|resist poison|withstand|hold my breath)\b/.test(t))return {stat:'endurance',type:'skill',label:'Endurance check'};
    if(/\b(?:cast|spell|rune|decode|study|research)\b/.test(t))return {stat:'intelligence',type:'skill',label:'Intelligence check'};
    if(/\b(?:search|notice|listen|inspect|track|perceive)\b/.test(t))return {stat:'wisdom',type:'skill',label:'Wisdom check'};
    if(/\b(?:convince|persuade|intimidate|bluff|deceive|charm|negotiate)\b/.test(t))return {stat:'charisma',type:'skill',label:'Charisma check'};
    return null;
  }
  function validateAction(state,world,action,mode='Do'){
    const sheet=ensure(state,world);
    if(!sheet)return {ok:true};
    if(sheet.fallen)return {ok:false,reason:'Your hero is down. Open Dungeon Stats and return to the checkpoint before continuing.'};
    if(mode==='Say'||mode==='Direct')return {ok:true};
    const inventory=Array.isArray(state.items)?state.items.filter(x=>Number(x.qty)>0).map(x=>String(x.name).toLowerCase()):[];
    const t=String(action||'').toLowerCase();
    if(/\b(?:cast|spell|invoke|channel)\b/.test(t)){
      if(!['mage','cleric'].includes(sheet.classId))return {ok:false,reason:'Choose Mage or Cleric to cast spells. Your dungeon class cannot create magic by narration.'};
      if(sheet.mana<3)return {ok:false,reason:'Not enough mana to cast a spell. You need at least 3 mana.'};
    }
    if(/\b(?:drink|use|apply)\b.{0,40}\b(?:potion|tonic|bandage)\b/.test(t)){
      const item=inventory.find(name=>/healing potion|mana tonic|bandage roll/.test(name)&&t.includes(name));
      if(!item)return {ok:false,reason:'You cannot use a potion or bandage you do not actually possess.'};
    }
    if(!/\b(?:swing|slash|attack|shoot|fire|draw|wield|stab|throw|strike|aim|loose|lunge)\b/.test(t))return {ok:true};
    const named=[['katana',/\bkatana\b/],['pistol',/\b(?:pistol|handgun)\b/],['bow',/\b(?:bow|arrow)\b/],['dagger',/\bdagger\b/],['sword',/\bsword\b/]];
    const selected=named.find(([,pattern])=>pattern.test(t));
    if(selected){
      const weapon=selected[0];
      if(!inventory.some(name=>weapon==='sword'?/\b(?:sword|sabre|katana)\b/.test(name):name.includes(weapon)))
        return {ok:false,reason:'You do not have a '+weapon+' in this saved dungeon inventory.'};
    }
    return {ok:true};
  }
  function respawn(state,world){
    const sheet=ensure(state,world);
    if(!sheet||!sheet.fallen||sheet.permadeath)return false;
    sheet.fallen=false;
    sheet.hp=Math.max(1,Math.ceil(sheet.maxHp/2));
    sheet.gold=Math.max(0,Math.floor(sheet.gold*0.75));
    sheet.combat=encounter(sheet.roomIndex);
    delete sheet.pending;
    sheet.rollLog.push({id:'checkpoint-'+Date.now().toString(36),label:'Returned to checkpoint',die:0,bonus:0,total:0,difficulty:0,success:true,at:Date.now(),hp:sheet.hp});
    return true;
  }
  function prepare(state,world,action,mode='Do',random){
    const sheet=ensure(state,world,random);
    if(!sheet||sheet.fallen)return null;
    let kind=classify(action,mode);
    if(kind?.type==='spell'&&(!['mage','cleric'].includes(sheet.classId)||sheet.mana<3))return null;
    const cleared=sheet.combat?.hp===0;
    if(mode!=='Say'&&mode!=='Direct'&&cleared&&/\b(?:advance|proceed|enter (?:the )?(?:next|new)|next room|next chamber|continue deeper|open (?:the )?(?:next|sealed|iron) door|climb (?:the )?stairs)\b/i.test(action))
      kind={stat:'wisdom',type:'advance',label:'Explore the next chamber'};
    if(kind?.type==='attack'&&!sheet.combat?.hp)return null;
    if(!kind)return null;
    const pending=sheet.pending;
    if(pending?.action===String(action)&&pending?.scene===state.scene&&pending?.mode===mode)return pending.roll;
    const roll=kind.type==='consumable'?0:range(20,random);
    const classBonus=classInfo(sheet.classId)?.primary===kind.stat?1:0;
    const skillBonus=kind.type==='attack'?perkPoints(sheet,'attackHit'):
      kind.type==='spell'?perkPoints(sheet,'spellHit'):
      kind.stat==='agility'?perkPoints(sheet,'agilityCheck'):
      kind.stat==='wisdom'?perkPoints(sheet,'wisdomCheck'):0;
    const stanceBonus=kind.type==='attack'?(sheet.stance==='aggressive'?2:sheet.stance==='defensive'?-2:0):0;
    const equipmentBonus=kind.type==='attack'&&sheet.equipment.weapon?1:0;
    const partyBonus=kind.type==='attack'&&sheet.party.some(p=>p.id==='mira')?1+perkPoints(sheet,'partyHit'):0;
    const bonus=kind.type==='consumable'?0:mod(sheet.stats[kind.stat])+classBonus+skillBonus+stanceBonus+equipmentBonus+partyBonus;
    const enemy=sheet.combat&&sheet.combat.hp>0?sheet.combat:null;
    const targetPenalty=sheet.target==='head'?3:sheet.target==='arms'||sheet.target==='legs'?1:0;
    const difficulty=kind.type==='attack'&&enemy?(Number(enemy.defense)||13)+targetPenalty:kind.type==='advance'?11:kind.type==='consumable'?0:kind.stat==='agility'?12:13;
    const total=roll+bonus;
    const success=kind.type==='consumable'||roll===20||(roll!==1&&total>=difficulty);
    const healingSpell=kind.type==='spell'&&/\b(?:heal|blessing|restore)\b/i.test(action);
    const spellDamage=kind.type==='spell'&&success&&!healingSpell?Math.max(2,range(6,random)+mod(sheet.stats.intelligence)+1+perkPoints(sheet,'spellDamage')):0;
    const spellHealing=kind.type==='spell'&&success&&healingSpell?Math.max(3,range(6,random)+mod(sheet.stats.wisdom)+2+perkPoints(sheet,'healing')):0;
    const damage=success&&kind.type==='attack'?Math.max(1,range(6,random)+mod(sheet.stats.strength)+(sheet.stance==='aggressive'?2:0)+(sheet.target==='head'?2+perkPoints(sheet,'headDamage'):0)+perkPoints(sheet,'attackDamage')):spellDamage;
    const consumed=kind.type==='consumable'?(state.items||[]).find(i=>Number(i.qty)>0&&/healing potion|mana tonic|bandage roll/i.test(i.name)&&String(action).toLowerCase().includes(String(i.name).toLowerCase()))?.name:null;
    if(kind.type==='consumable'&&!consumed)return null;
    const enemySurvives=enemy&&(kind.type==='attack'||kind.type==='spell')&&enemy.hp>damage;
    const enemyDie=enemySurvives?range(20,random):null;
    const heroDefense=10+mod(sheet.stats.agility)+(sheet.equipment.shield?2:0)+(sheet.equipment.chest?2:0)+
      (sheet.stance==='defensive'?2:sheet.stance==='aggressive'?-2:0)+perkPoints(sheet,'defense');
    const enemyTotal=enemyDie===null?null:enemyDie+(Number(enemy.attack)||2);
    const enemyHit=enemyDie!==null&&(enemyDie===20||(enemyDie!==1&&enemyTotal>=heroDefense));
    const counter=enemyHit?Math.max(0,range(4,random)+Math.floor((Number(enemy.attack)||2)/3)-perkPoints(sheet,'damageReduction')):0;
    const result={id:'roll-'+Date.now().toString(36)+'-'+(++sheet.rollSeq)+'-'+roll,stat:kind.stat,
      label:kind.label,type:kind.type,die:roll,bonus,difficulty,total,success,damage,counter,
      enemy:enemy?.enemy||null,stance:sheet.stance,target:sheet.target,consumed,spellHealing,
      enemyDie,enemyTotal,heroDefense,enemyHit,counter,
      instruction:`DUNGEON REFEREE RESULT — LOCKED: ${kind.type==='consumable'?'Using an owned '+consumed+' automatically succeeds.':`${label(kind.stat)} d20 ${roll} ${bonus>=0?'+':'−'} ${Math.abs(bonus)} = ${total} against DC ${difficulty}. ${success?'SUCCESS':'FAILURE'}.`} ${kind.type==='attack'?(success?'Hit '+(sheet.target||'torso')+' for '+damage+' damage.':'The attack MISSES; no hit or enemy damage.'):kind.type==='spell'?(success?'Spell succeeds and expends 3 mana.':'Spell fizzles and expends 3 mana.'):kind.type==='advance'?(success?'Successfully enter the next dungeon chamber; do not invent rewards or enemies.':'The way forward is blocked; remain in this same chamber.'):'Resolve the attempted action accordingly.'}${enemyDie!==null?` ENEMY TURN: d20 ${enemyDie} + ${Number(enemy.attack)||2} = ${enemyTotal} vs hero defense ${heroDefense}; ${enemyHit?'hits for '+counter+' damage':'misses completely'}.`:''} The narrator must not change this result or invent possessions.`};
    sheet.pending={scene:state.scene,action:String(action),mode,roll:result};
    return result;
  }
  function commit(state,world,roll){
    const sheet=ensure(state,world);if(!sheet||!roll)return null;
    if(sheet.rollLog.some(e=>e.id===roll.id))return null;
    if(sheet.pending?.roll?.id===roll.id)delete sheet.pending;
    if(roll.type==='consumable'&&roll.consumed)takeConsumable(state,world,roll.consumed,false);
    if(roll.type==='spell'){
      sheet.mana=Math.max(0,sheet.mana-3);
      if(roll.spellHealing>0)sheet.hp=Math.min(sheet.maxHp,sheet.hp+roll.spellHealing);
      if(roll.success&&sheet.combat?.hp>0)sheet.combat.hp=Math.max(0,sheet.combat.hp-roll.damage);
    }
    if(roll.type==='attack'&&sheet.combat){
      if(roll.success)sheet.combat.hp=Math.max(0,sheet.combat.hp-roll.damage);
      if(roll.success&&roll.target==='arms')sheet.combat.attack=Math.max(1,sheet.combat.attack-1-perkPoints(sheet,'disarm'));
      if(roll.success&&roll.target==='legs')sheet.combat.defense=Math.max(10,sheet.combat.defense-1);
    }
    if(['attack','spell'].includes(roll.type)&&roll.counter>0)sheet.hp=Math.max(0,sheet.hp-roll.counter);
    if(['attack','spell'].includes(roll.type)&&sheet.combat?.hp===0&&!sheet.defeated.includes(sheet.combat.enemy)){
        sheet.defeated.push(sheet.combat.enemy);
        const room=ROOMS[sheet.roomIndex];
        sheet.xp+=room.xp;sheet.gold+=room.gold;
        const inventory=Array.isArray(state.items)?state.items:(state.items=[]);
        if(!inventory.some(i=>i.name===room.loot&&Number(i.qty)>0))
          inventory.push({id:'dungeon-reward-'+room.id,name:room.loot,qty:1,location:'inventory',category:'Quest Items',description:'Earned by clearing '+room.name+'.'});
        state.inventory=inventory.filter(i=>Number(i.qty)>0).map(i=>i.name);
        if(sheet.roomIndex===ROOMS.length-1)sheet.completed=true;
        const quest=sheet.questLog.find(q=>q.id==='hollow-keep');
        if(quest){quest.progress=sheet.defeated.length;quest.done=sheet.completed;}
        sheet.reputation.villagers=Math.min(100,(sheet.reputation.villagers||0)+5);
        sheet.reputation.wardens=Math.max(-100,(sheet.reputation.wardens||0)-5);
        for(const friend of sheet.party)friend.trust=Math.min(100,friend.trust+1);
    }
    if(roll.type==='advance'&&roll.success&&sheet.combat?.hp===0&&!sheet.completed&&sheet.roomIndex<ROOMS.length-1){
      sheet.roomIndex++;
      sheet.combat=encounter(sheet.roomIndex);
      const room=ROOMS[sheet.roomIndex];
      if(!sheet.visited.includes(room.id))sheet.visited.push(room.id);
      // Travel must update the same keyed map used by the life simulation.
      // Storing a room ID as a place key orphaned the rendered current marker.
      if(state.nfSim){
        const move=root.NightFallSimulation?.worldEvent;
        if(move)move(state,world,{type:'travel',name:room.name},{narrative:'The hero arrived at '+room.name+'.'});
        else {state.nfSim.location=room.name;state.nfSim.places[room.name.toLowerCase()]={name:room.name,discovered:true};}
      }
    }
    sheet.fallen=sheet.hp<=0;
    sheet.turns++;
    sheet.rollLog.push({...roll,at:Date.now(),hp:sheet.hp,enemyHp:sheet.combat?.hp});
    if(sheet.rollLog.length>150)sheet.rollLog=sheet.rollLog.slice(-150);
    while(sheet.xp>=sheet.level*100){sheet.xp-=sheet.level*100;sheet.level++;sheet.maxHp+=3;sheet.hp=Math.min(sheet.maxHp,sheet.hp+3);sheet.maxMana+=1;sheet.mana=Math.min(sheet.maxMana,sheet.mana+1);sheet.skillPoints++;}
    return {hp:sheet.hp,enemyHp:sheet.combat?.hp,fallen:sheet.fallen};
  }
  function checkResult(roll,narrative){
    if(!roll)return {ok:true};
    const t=String(narrative||'').toLowerCase();
    if(roll.type==='attack'&&!roll.success&&/\b(?:strikes? (?:the|its|his|her) (?:enemy|opponent|foe|raider)|blade (?:bites|cuts) into|sword (?:connects|hits)|attack (?:lands|hits))\b/.test(t))
      return {ok:false,reason:'The story described a hit after a failed attack roll.'};
    if(roll.type==='attack'&&roll.success&&/\b(?:completely misses|swings? wide|misses? (?:the|its|his|her) (?:enemy|target|raider))\b/.test(t))
      return {ok:false,reason:'The story described a miss after a successful attack roll.'};
    if(roll.type==='advance'&&!roll.success&&/\b(?:arrives? in the next|enter(?:s|ed)? the next|reaches? the next chamber|crosses? into the next)\b/.test(t))
      return {ok:false,reason:'The story advanced after a failed exploration check.'};
    return {ok:true};
  }
  function display(state,world){
    const s=ensure(state,world);if(!s)return null;
    return {stats:STATS.map(name=>({name:label(name),value:s.stats[name],modifier:mod(s.stats[name])})),
      hp:s.hp,maxHp:s.maxHp,level:s.level,xp:s.xp,gold:s.gold,enemy:s.combat,fallen:s.fallen,
      mana:s.mana,maxMana:s.maxMana,classId:s.classId,branch:s.branch,skills:[...s.skills],skillPoints:s.skillPoints,
      stance:s.stance,target:s.target,equipment:{...s.equipment},party:s.party.map(member=>({...member})),
      reputation:{...s.reputation},shopOpen:shopAvailable(s),shopStock:{...s.shopStock},
      quests:s.questLog.map(q=>({...q})),permadeath:!!s.permadeath,turns:s.turns,
      room:ROOMS[s.roomIndex],roomIndex:s.roomIndex,rooms:ROOMS.map(r=>({name:r.name,id:r.id,visited:s.visited.includes(r.id)})),
      completed:s.completed,quest:s.quest,defeated:s.defeated,
      last:s.rollLog.at(-1)||null};
  }
  function renderPanel(area,state,world){
    const view=display(state,world),d=root.document;if(!view||!d||!area)return;
    area.replaceChildren();const el=(tag,content)=>{const x=d.createElement(tag);x.textContent=String(content??'');return x;};
    const section=title=>{const node=d.createElement('section');node.className='nf-memory-card';node.append(el('h3',title));area.append(node);return node;};
    const button=(parent,title,handler,disabled=false)=>{const b=d.createElement('button');b.type='button';b.className='btn';b.textContent=title;b.disabled=disabled;b.style.cssText='margin:4px 6px 4px 0';b.addEventListener('click',()=>{if(handler()){root.saveProgress?.();root.render?.();renderPanel(area,state,world);}});parent.append(b);return b;};
    area.append(el('h2','Dungeon Character Sheet'));
    const info=section('Hero & Attributes');
    info.append(el('strong',`Level ${view.level} · HP ${view.hp}/${view.maxHp} · MP ${view.mana}/${view.maxMana} · XP ${view.xp} · Gold ${view.gold}`));
    for(const stat of view.stats){
      const sign=stat.modifier>=0?'+':'';
      info.append(el('p',`${stat.name}: ${stat.value} (${sign}${stat.modifier})`));
    }
    if(!view.classId){
      info.append(el('p','Choose one class before your first adventure action. Your class is permanent.'));
      for(const [id,cls] of Object.entries(CLASSES))button(info,cls.name,()=>chooseClass(state,world,id));
    }else{
      info.append(el('p',`Class: ${CLASSES[view.classId].name} · Path: ${view.branch||'Not selected'} · Unspent skill points: ${view.skillPoints}`));
      info.append(el('p',`Learned: ${view.skills.join(', ')||'None yet'}`));
      if(view.skillPoints>0){
        const branches=CLASSES[view.classId].branches;
        for(const [branch,skills] of Object.entries(branches)){
          if(view.branch&&view.branch!==branch)continue;
          info.append(el('p',`Path: ${branch} (permanent once chosen)`));
          for(const skill of skills)button(info,'Learn '+skill+' — '+SKILL_EFFECTS[skill].description,()=>unlockSkill(state,world,branch,skill),view.skills.includes(skill)||skills.indexOf(skill)>0&&!view.skills.includes(skills[skills.indexOf(skill)-1]));
        }
      }
    }
    const equipment=section('Equipment & Combat Stance');
    for(const slot of EQUIP_SLOTS){
      const row=d.createElement('label');row.style.cssText='display:block;margin:5px 0';row.append(d.createTextNode(label(slot)+' '));
      const select=d.createElement('select');select.setAttribute('aria-label',label(slot)+' equipment');
      const options=[null,...(state.items||[]).filter(i=>Number(i.qty)>0&&slotForItem(i.name)===slot).map(i=>i.name)];
      for(const name of options){const option=d.createElement('option');option.value=name||'';option.textContent=name||'None';option.selected=(view.equipment[slot]||'')===(name||'');select.append(option);}
      select.addEventListener('change',()=>{if(equipItem(state,world,slot,select.value||null)){root.saveProgress?.();renderPanel(area,state,world);}});
      row.append(select);equipment.append(row);
    }
    for(const [field,values,handler] of [['Stance',['balanced','aggressive','defensive'],setStance],['Target',['head','torso','arms','legs'],setTarget]]){
      const row=d.createElement('label');row.style.cssText='display:block;margin:5px 0';row.append(d.createTextNode(field+' '));
      const select=d.createElement('select');select.setAttribute('aria-label',field);
      for(const name of values){const option=d.createElement('option');option.value=name;option.textContent=label(name);option.selected=view[field.toLowerCase()]===name;select.append(option);}
      select.addEventListener('change',()=>{if(handler(state,world,select.value)){root.saveProgress?.();renderPanel(area,state,world);}});
      row.append(select);equipment.append(row);
    }
    equipment.append(el('p','Aggressive: higher hit and damage, less protection. Defensive: lower hit chance, reduced counterattack. Head strikes are harder but stronger.'));
    const supplies=section('Supplies & Trade');
    const owned=(state.items||[]).filter(i=>Number(i.qty)>0&&/healing potion|mana tonic|bandage roll/i.test(i.name));
    for(const item of owned)button(supplies,'Use '+item.name+' ('+item.qty+')',()=>takeConsumable(state,world,item.name),view.fallen);
    if(!owned.length)supplies.append(el('p','No usable potions or bandages in your pack.'));
    if(view.shopOpen){
      supplies.append(el('p','Gate quartermaster: buy only when you have enough gold and stock exists.'));
      for(const [name,product] of Object.entries(SHOP))button(supplies,`Buy ${name} · ${product.price}g (${view.shopStock[name]} left)`,()=>buyItem(state,world,name),view.gold<product.price||view.shopStock[name]<1);
      for(const template of Object.values(COMPANIONS)){
        if(view.roomIndex<template.minDepth)continue;
        button(supplies,'Ask '+template.name+' to join your party',()=>recruitCompanion(state,world,template.id),view.party.some(p=>p.id===template.id)||view.party.length>=2);
      }
    }
    const journey=section('The Hollow Keep · Map & Objectives');
    journey.append(el('p',`${view.quest} · ${view.completed?'QUEST COMPLETED':view.room.name}`));
    for(const room of view.rooms)journey.append(el('p',`${room.visited?'●':'○'} ${room.name}${room.id===view.room.id?' ← Current':''}`));
    for(const q of view.quests)journey.append(el('p',`${q.done?'✓':'○'} ${q.title}: ${q.progress}/${q.total}`));
    journey.append(el('p',`Reputation · Villagers: ${view.reputation.villagers} · Wardens: ${view.reputation.wardens}`));
    journey.append(el('p','Companions: '+(view.party.map(p=>p.name+' (trust '+p.trust+')').join(', ')||'None recruited')));
    const enemy=section('Current Encounter');
    enemy.append(el('p',view.enemy?.hp>0?`${view.enemy.enemy} · HP ${view.enemy.hp}/${view.enemy.maxHp} · Defense DC ${view.enemy.defense}`:view.completed?'The Keeper has fallen. The Hollow Keep is yours to explore.':'Area cleared. Type “enter the next chamber” to attempt an exploration check.'));
    if(view.fallen){
      if(view.permadeath)enemy.append(el('p','This hero has fallen. Permadeath was enabled at creation; the chronicle remains readable but cannot continue.'));
      else button(enemy,'Return to checkpoint (lose 25% gold)',()=>respawn(state,world));
    }
    if(!view.turns){
      const choice=d.createElement('label');choice.append(d.createTextNode('One-life challenge (permadeath) '));
      const toggle=d.createElement('input');toggle.type='checkbox';toggle.checked=view.permadeath;
      toggle.addEventListener('change',()=>{if(setPermadeath(state,world,toggle.checked)){root.saveProgress?.();renderPanel(area,state,world);}});
      choice.append(toggle);enemy.append(choice);
    }
    const rolls=section('Actual Dice Rolls');
    const recent=state.nfDungeon.rollLog.slice(-15).reverse();
    if(!recent.length)rolls.append(el('p','Risky actions automatically roll d20 using the relevant stat.'));
    for(const r of recent)rolls.append(el('p',`${r.label}: d20 ${r.die} ${r.bonus>=0?'+':''}${r.bonus} = ${r.total} vs ${r.difficulty} · ${r.success?'Success':'Failure'}`));
  }
  root.NightFallDungeon={version:'2.2',id:DUNGEON_ID,STATS,CLASSES,SKILL_EFFECTS,EQUIP_SLOTS,SHOP,COMPANIONS,isActive,ensure,prepare,commit,checkResult,display,renderPanel,classify,validateAction,respawn,roll4d6,mod,chooseClass,unlockSkill,setStance,setTarget,equipItem,takeConsumable,buyItem,recruitCompanion,setPermadeath};
  if(typeof module==='object'&&module.exports)module.exports=root.NightFallDungeon;
})(typeof window==='object'?window:globalThis);
