'use strict';
const assert=require('node:assert/strict');
require('../nightfall-simulation.js');
require('../nightfall-dungeon.js');
const sim=globalThis.NightFallSimulation;
const dungeon=globalThis.NightFallDungeon;
let tests=0;
const test=(name,fn)=>{try{fn();tests++;process.stdout.write('PASS '+name+'\n')}catch(err){process.stderr.write('FAIL '+name+'\n');throw err}};
const life={id:'nightfall-my-life',genre:'Modern realistic life simulation'};
const dg={id:'nightfall-dungeon',genre:'Fantasy dungeon RPG'};
const fresh=()=>({character:{name:'Ana'},items:[],inventory:[],npcInventory:{},worldItems:[],relationships:[{name:'Claire',trust:55}]});

test('new life is grounded and owns no weapons',()=>{
  const s=fresh(),c=sim.context(s,life);
  assert.equal(c.mode,'life');assert.deepEqual(c.playerItems,[]);
  assert.equal(sim.hasItem(s,'Claire','pepper spray'),false);
  assert.equal(dungeon.ensure(s,life),null);
});
test('unrecorded equipment cannot be transferred out of an NPC',()=>{
  const s=fresh();sim.ensure(s,life);
  assert.equal(sim.giveItem(s,'Claire','Ana','silver handgun'),false);
  assert.equal(sim.hasItem(s,'Ana','handgun'),false);
});
test('spoken orders cannot mint objects from world inventory',()=>{
  const s=fresh();const result=sim.itemEvents(s,life,[{from:'world',to:'Claire',item:'pepper spray',type:'pickup'}],
    {action:'Tell Claire to grab pepper spray',narrative:'Claire nods.',mode:'Say'});
  assert.deepEqual(result,[]);assert.equal(sim.hasItem(s,'Claire','pepper spray'),false);
});
test('a failed pickup or director note cannot create an item',()=>{
  const s=fresh();
  const failed=sim.itemEvents(s,life,[{from:'world',to:'Ana',item:'rifle'}],
    {action:'I grab the rifle.',narrative:'Ana tries but cannot find a rifle anywhere.',mode:'Do'});
  const directed=sim.itemEvents(s,life,[{from:'world',to:'Claire',item:'pepper spray'}],
    {action:'Director note: give Claire pepper spray.',narrative:'Claire glances at the door.',mode:'Direct'});
  assert.equal(failed.length,0);assert.equal(directed.length,0);
  const failedNpc=sim.itemEvents(s,life,[{from:'world',to:'Claire',item:'rifle'}],
    {action:'Wait',narrative:'Claire tried to pick up the rifle from the table, but failed.',mode:'Do'});
  assert.equal(failedNpc.length,0);
});
test('NPC pickup works only when the source object was recorded previously',()=>{
  const s=fresh();const events=[{from:'world',to:'Claire',item:'flashlight',type:'pickup'}];
  const evidence={action:'Wait',narrative:'Claire picks up the flashlight from the nightstand.',mode:'Do'};
  assert.equal(sim.itemEvents(s,life,events,evidence).length,0);
  s.worldItems.push({name:'flashlight',qty:1,location:'nightstand'});
  const result=sim.itemEvents(s,life,events,evidence);
  assert.equal(result.length,1);assert.equal(sim.hasItem(s,'Claire','flashlight'),true);
  assert.equal(sim.hasItem(s,'world','flashlight'),false);
});
test('a hallucinated NPC handgun is not manufactured merely by narration',()=>{
  const s=fresh();const changes=sim.itemEvents(s,life,[{from:'world',to:'Claire',item:'silver handgun'}],
    {action:'Wait and listen',narrative:'Claire picks up the silver handgun from an unseen table.',mode:'Do'});
  assert.equal(changes.length,0);assert.equal(sim.hasItem(s,'Claire','handgun'),false);
});
test('player-to-NPC transfer moves one owned item and persists',()=>{
  const s=fresh();s.items.push({name:'silver handgun',qty:1,location:'inventory'});
  assert.equal(sim.giveItem(s,'Ana','Claire','handgun'),true);
  assert.equal(sim.hasItem(s,'Ana','handgun'),false);
  assert.equal(sim.hasItem(s,'Claire','handgun'),true);
  const reloaded=JSON.parse(JSON.stringify(s));
  assert.equal(sim.hasItem(reloaded,'Claire','handgun'),true);
});
test('Claire keeps her scene-established handgun, not invented pepper spray',()=>{
  const s=fresh();
  const previous={speaker:'Claire',text:'Claire stiffens as the door handle moves. She tightens her grip on the pepper spray while keeping the silver handgun pointed at the door.'};
  const response={speaker:'Claire',narrative:'She tightens her grip on the pepper spray while keeping the silver handgun pointed at the door. She tells Ana to stay down.',visualPrompt:'Claire holding pepper spray in a hotel room.'};
  const repaired=sim.guardScene(s,life,previous,response,{action:'What is happening?',mode:'Say'});
  assert.equal(sim.hasItem(s,'Claire','handgun'),true);
  assert.equal(sim.hasItem(s,'Claire','pepper spray'),false);
  assert.ok(!/pepper spray/i.test(repaired.narrative));
  assert.ok(/silver handgun/i.test(repaired.narrative));
  assert.ok(!/pepper spray/i.test(repaired.visualPrompt));
});
test('modern life rejects spontaneous fantasy spells',()=>{
  const s=fresh();const result=sim.guardScene(s,life,{speaker:'Claire',text:'We are in the kitchen.'},
    {speaker:'Claire',narrative:'Claire casts a spell and teleports away. A car approaches outside.'});
  assert.ok(!/teleport/i.test(result.narrative));assert.match(result.narrative,/car approaches/i);
});
test('an established contemporary drama side story also rejects magic by accident',()=>{
  const s=fresh(),normal={id:'user-contemporary',genre:'Modern drama'};
  const reply=sim.guardScene(s,normal,{speaker:'Claire',text:'We are in the parking lot.'},
    {speaker:'Claire',narrative:'Claire teleports through a glowing magic portal. A taxi idles across the street.'});
  assert.doesNotMatch(reply.narrative,/teleport|magic portal/i);
  assert.match(reply.narrative,/taxi idles/i);
});
test('clock, needs and NPC offscreen schedule advance without teleporting present NPC',()=>{
  const s=fresh(),world=sim.ensure(s,life),claire=sim.person(world,'Claire');
  claire.location='Hotel room';claire.schedule=[{hour:15,activity:'At work',location:'Office'}];
  sim.advance(s,life,{action:'Rest',narrative:'Claire watches over Ana.',peopleInScene:['Claire'],minutes:20});
  assert.equal(claire.location,'Hotel room');assert.equal(world.clock.minute,20);
  assert.ok(world.player.energy<85&&world.player.hunger>15);
  const year=world.clock.year;sim.advanceYear(s,life);assert.equal(world.clock.year,year+1);
});
test('characters witness only scenes where they are physically present and keep routines',()=>{
  const s=fresh(),w=sim.ensure(s,life);
  const claire=sim.person(w,'Claire');
  sim.worldEvent(s,life,{type:'npc-goal',actor:'Claire',name:'Save for a car'},{narrative:'Claire plans to save for a car.'});
  sim.worldEvent(s,life,{type:'npc-schedule',actor:'Claire',name:'Coffee shop',hour:16,activity:'Working a shift'},{narrative:'Claire works at the coffee shop.'});
  sim.advance(s,life,{action:'I mention the spare key',narrative:'Claire hears me.',peopleInScene:['Claire'],minutes:5});
  assert.equal(claire.witnessed.length,1);
  assert.match(claire.witnessed[0].action,/spare key/);
  assert.equal(sim.worldEvent(s,life,{type:'npc-know',actor:'Claire',name:'spare key'},
    {action:'I mention the spare key',present:['Claire']}),true);
  assert.equal(sim.worldEvent(s,life,{type:'npc-know',actor:'Claire',name:'secret vault'},
    {action:'I think about the secret vault',present:[]}),false);
  w.clock.hour=16;
  sim.advance(s,life,{action:'Go home',narrative:'I walk home.',peopleInScene:[],minutes:5});
  assert.equal(claire.location,'Coffee shop');assert.equal(claire.currentActivity,'Working a shift');
  assert.ok(claire.goalProgress['save for a car']>0);
});
test('NPCs remember friendly, neutral and threatening approaches addressed to them',()=>{
  const s=fresh(),w=sim.ensure(s,life);sim.person(w,'Ethan');
  const before=sim.person(w,'Claire').trust;
  sim.advance(s,life,{action:'Claire, please help me with this.',mode:'Say',peopleInScene:['Claire','Ethan'],narrative:'Claire agrees to listen.'});
  assert.equal(w.people.claire.lastApproach,'friendly');
  assert.equal(w.people.claire.trust,before+1);
  assert.equal(w.people.ethan.approachHistory.length,0);
  sim.advance(s,life,{action:'Claire, you will regret this if you refuse.',mode:'Say',peopleInScene:['Claire','Ethan'],narrative:'Claire steps away.'});
  assert.equal(w.people.claire.lastApproach,'threatening');
  assert.equal(w.people.claire.anger,3);
  assert.equal(w.people.claire.approachHistory.length,2);
  sim.advance(s,life,{action:'What a strange day.',mode:'Say',peopleInScene:['Claire','Ethan'],narrative:'Nobody answers.'});
  assert.equal(w.people.claire.approachHistory.length,2,'ambiguous speech must not rewrite every NPC relationship');
  assert.equal(sim.context(s,life,'Claire').characters.find(p=>p.name==='Claire').lastApproach,'threatening');
});
test('memory retrieval favors relevant persistent history',()=>{
  const s=fresh();sim.advance(s,life,{action:'Meet Claire',narrative:'She lends me her notebook.'});
  sim.advance(s,life,{action:'Visit school',narrative:'I see a teacher.'});
  assert.match(sim.context(s,life,'Claire notebook').relevantMemories[0],/Claire/);
});
test('old scenes remain retrievable after the live event buffer rolls over',()=>{
  const s=fresh();sim.advance(s,life,{action:'Hide the amber locket',narrative:'I place the amber locket under the floorboard.'});
  for(let i=0;i<215;i++)sim.advance(s,life,{action:'Walk',narrative:'Another ordinary day passes.'});
  const c=sim.context(s,life,'amber locket');
  assert.ok(c.relevantMemories.some(n=>/amber locket/i.test(n)));
  assert.ok(s.nfSim.summaries.length>0);
});
test('editable Story Cards and Plot Essentials persist and retrieve only relevant lore',()=>{
  const s=fresh();
  sim.setPlotEssentials(s,life,'Claire lives in Greyhaven and works at the hospital.');
  sim.setAuthorNote(s,life,'Use direct, realistic dialogue.');
  const claire=sim.addStoryCard(s,life,{type:'character',title:'Claire',keywords:'Claire,nurse,hospital',body:'Claire has blue eyes and a cautious manner.'});
  const park=sim.addStoryCard(s,life,{type:'place',title:'North Park',keywords:'park,trees',body:'A small playground beside the canal.'});
  assert.ok(claire&&park);
  assert.equal(sim.context(s,life,'Talk to Claire the nurse').storyCards[0].title,'Claire');
  assert.equal(sim.context(s,life,'Meet Claire').plotEssentials,'Claire lives in Greyhaven and works at the hospital.');
  assert.equal(sim.context(s,life,'Meet Claire').authorNote,'Use direct, realistic dialogue.');
  assert.equal(sim.updateStoryCard(s,life,claire,{body:'Claire keeps careful medical notes.'}),true);
  const copy=JSON.parse(JSON.stringify(s));
  assert.equal(sim.context(copy,life,'Claire').storyCards[0].body,'Claire keeps careful medical notes.');
  assert.equal(sim.removeStoryCard(copy,life,park),true);
  assert.equal(sim.context(copy,life,'park').storyCards.length,0);
  assert.equal(sim.context(s,life,'park').storyCards.length,1);
});
test('a lore note can describe a gun but cannot create a gun in inventory',()=>{
  const s=fresh();sim.addStoryCard(s,life,{title:'Claire',body:'Claire owns a handgun.'});
  assert.equal(sim.hasItem(s,'Claire','handgun'),false);
  assert.match(sim.context(s,life,'Claire').rules,/cannot appear in hands/);
});
test('Living World memory editor renders and saves user-entered plot facts',()=>{
  const fake=(tag,text='')=>({tag,textContent:text,children:[],style:{},listeners:{},
    append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=[...nodes]},
    addEventListener(event,fn){this.listeners[event]=fn},setAttribute(name,value){this[name]=value},focus(){}});
  const previous=global.document;
  global.document={createElement:tag=>fake(tag),createTextNode:text=>fake('#text',text)};
  try{
    const s=fresh(),area=fake('div');sim.renderDashboard(area,s,life);
    const nodes=node=>[node,...node.children.flatMap(nodes)];
    const plot=nodes(area).find(n=>n.tag==='textarea');
    const save=nodes(area).find(n=>n.tag==='button'&&n.textContent==='Save Plot Essentials');
    assert.ok(plot&&save);
    plot.value='My neighbor is Claire. She remembers the car accident.';save.listeners.click();
    assert.match(s.nfSim.plotEssentials,/car accident/);
    const title=nodes(area).find(n=>n.tag==='input'&&/Name/.test(n.placeholder||''));
    const body=nodes(area).find(n=>n.tag==='textarea'&&/Established facts/.test(n.placeholder||''));
    const add=nodes(area).find(n=>n.tag==='button'&&n.textContent==='Add Story Card');
    title.value='Claire';body.value='Claire is an experienced paramedic.';add.listeners.click();
    assert.equal(s.nfSim.storyCards.length,1);
    assert.equal(s.nfSim.storyCards[0].title,'Claire');
  }finally{global.document=previous;}
});
test('dungeon rolls stats and sword swings use agility only',()=>{
  const s=fresh();const sheet=dungeon.ensure(s,dg,()=>0.5);
  assert.equal(Object.keys(sheet.stats).length,6);
  const roll=dungeon.prepare(s,dg,'I swing my sword at the cave raider','Do',()=>0.9);
  assert.equal(roll.stat,'agility');assert.equal(roll.type,'attack');assert.equal(roll.die,19);
  assert.equal(roll.success,true);
  dungeon.commit(s,dg,roll);
  assert.equal(sheet.rollLog.length,1);assert.ok(sheet.combat.hp<12);
  assert.equal(dungeon.commit(s,dg,roll),null);
});
test('dungeon starts at the Rain Gate with persistent authored enemy equipment',()=>{
  const s=fresh(),view=dungeon.display(s,dg);
  assert.equal(view.room.name,'Rain Gate');assert.equal(view.rooms.length,5);
  assert.equal(sim.hasItem(s,'Cave raider','Rusty axe'),true);
  assert.match(sim.context(s,dg).rules,/separate fantasy dungeon/);
  assert.doesNotMatch(sim.context(s,dg).rules,/Life mode is realistic/);
});
test('dungeon cannot swing an unowned sword or get permanently stuck after defeat',()=>{
  const s=fresh(),sheet=dungeon.ensure(s,dg,()=>0.5);
  assert.equal(dungeon.validateAction(s,dg,'I swing my sword','Do').ok,false);
  assert.equal(dungeon.validateAction(s,dg,'I bow politely','Do').ok,true);
  s.items.push({name:'Steel sword',qty:1});
  assert.equal(dungeon.validateAction(s,dg,'I swing my sword','Do').ok,true);
  sheet.gold=100;sheet.hp=0;sheet.fallen=true;
  assert.equal(dungeon.validateAction(s,dg,'I swing my sword','Do').ok,false);
  assert.equal(dungeon.respawn(s,dg),true);
  assert.equal(sheet.fallen,false);assert.equal(sheet.hp,Math.ceil(sheet.maxHp/2));
  assert.equal(sheet.gold,75);assert.equal(sheet.combat.hp,12);
});
test('each cleared dungeon chamber grants only authored loot and enables a rolled transition',()=>{
  const s=fresh(),sheet=dungeon.ensure(s,dg,()=>0.95);
  for(let stage=0;stage<5;stage++){
    const enemy=sheet.combat.enemy;
    let safety=0;
    while(sheet.combat.hp>0&&safety++<12){
      let step=0;
      const roll=dungeon.prepare(s,dg,'I swing the sword at '+enemy,'Do',()=>[0.999,0.999,0.001][step++%3]);
      assert.equal(roll.success,true);dungeon.commit(s,dg,roll);
    }
    assert.ok(safety<12,'Encounter must end in a finite number of hits');
    assert.equal(sheet.combat.hp,0);
    assert.equal(sheet.defeated.length,stage+1);
    assert.equal(sheet.gold>0,true);
    assert.equal(s.items.filter(i=>i.id?.startsWith('dungeon-reward-')).length,stage+1);
    if(stage===4)break;
    const before=sheet.roomIndex;
    const fail=dungeon.prepare(s,dg,'I enter the next chamber','Do',()=>0);
    assert.equal(fail.type,'advance');assert.equal(fail.success,false);
    dungeon.commit(s,dg,fail);assert.equal(sheet.roomIndex,before);
    const success=dungeon.prepare(s,dg,'I enter the next chamber','Do',()=>0.999);
    assert.equal(success.stat,'wisdom');dungeon.commit(s,dg,success);
    assert.equal(sheet.roomIndex,before+1);
  }
  assert.equal(sheet.completed,true);assert.equal(sheet.visited.length,5);
  assert.equal(sheet.combat.hp,0);
  assert.ok(sheet.gold>=100);
  assert.equal(s.items.filter(i=>i.id?.startsWith('dungeon-reward-')).length,5);
  const copy=JSON.parse(JSON.stringify(s));
  assert.equal(dungeon.display(copy,dg).completed,true);
  assert.equal(dungeon.prepare(copy,dg,'I swing at the boss','Do',()=>0.5),null);
});
test('failed swing misses and can cause counterattack, never enemy damage',()=>{
  const s=fresh();const sheet=dungeon.ensure(s,dg,()=>0.1);
  const hp=sheet.combat.hp,heroHp=sheet.hp;
  const roll=dungeon.prepare(s,dg,'Try to swing the sword at the enemy','Do',()=>0.001);
  assert.equal(roll.stat,'agility');assert.equal(roll.success,false);assert.equal(roll.damage,0);
  dungeon.commit(s,dg,roll);assert.equal(sheet.combat.hp,hp);assert.ok(sheet.hp<=heroHp);
  assert.equal(dungeon.checkResult(roll,'The sword connects and cuts into the raider.').ok,false);
});
test('non-dungeon stories never receive dice outcomes',()=>{
  const s=fresh();assert.equal(dungeon.prepare(s,life,'Swing my sword','Do'),null);
});
test('a retry keeps the exact same dungeon die after a network failure',()=>{
  const s=fresh();s.scene='start';
  const first=dungeon.prepare(s,dg,'I swing my sword','Do',()=>0.1);
  const retry=dungeon.prepare(s,dg,'I swing my sword','Do',()=>0.99);
  assert.equal(retry.id,first.id);assert.equal(retry.die,first.die);
  dungeon.commit(s,dg,first);
  assert.equal(s.nfDungeon.pending,undefined);
});
test('income requires an established job and confirmed completed work',()=>{
  const s=fresh(),w=sim.ensure(s,life);
  assert.equal(sim.worldEvent(s,life,{type:'earn',amount:200,hours:8},{narrative:'I finished the shift.'}),false);
  assert.equal(sim.worldEvent(s,life,{type:'job',name:'Barista',hourlyRate:17},{narrative:'The manager hired Ana.'}),true);
  assert.equal(sim.worldEvent(s,life,{type:'earn',amount:10000,hours:8},{narrative:'I finished the shift and received wages.'}),true);
  assert.equal(w.player.money,136);
  assert.equal(sim.worldEvent(s,life,{type:'spend',amount:150},{narrative:'Ana paid for lunch.'}),false);
  assert.equal(sim.worldEvent(s,life,{type:'spend',amount:25},{narrative:'Ana paid for lunch.'}),true);
  assert.equal(w.player.money,111);
  assert.deepEqual(w.player.transactions.map(t=>t.amount),[136,25]);
});
test('one work shift cannot pay twice if both model and local inference report wages',()=>{
  const s=fresh(),w=sim.ensure(s,life);
  sim.worldEvent(s,life,{type:'job',name:'Cashier',hourlyRate:20},{narrative:'The owner hired Ana.'});
  const result=sim.advance(s,life,{action:'I work my shift',narrative:'I finished the shift and was paid.',
    worldEvents:[{type:'earn',amount:160,hours:8}]});
  assert.equal(result.worldEvents.filter(e=>e.type==='earn').length,1);
  assert.equal(w.player.money,160);
});
test('medical injuries persist until treatment or recovery is confirmed',()=>{
  const s=fresh(),w=sim.ensure(s,life);
  sim.worldEvent(s,life,{type:'injury',name:'Sprained ankle'},{narrative:'Ana sprained her ankle.'});
  assert.equal(w.player.injuries.filter(i=>!i.healed).length,1);
  assert.equal(sim.worldEvent(s,life,{type:'heal',name:'Sprained ankle'},{narrative:'Ana stands up.'}),false);
  assert.equal(w.player.injuries.filter(i=>!i.healed).length,1);
  assert.equal(sim.worldEvent(s,life,{type:'heal',name:'Sprained ankle'},{narrative:'The doctor treated her sprained ankle.'}),true);
  assert.equal(w.player.injuries.filter(i=>!i.healed).length,0);
});
test('travel unlocks actual places without letting NPCs teleport in front of the player',()=>{
  const s=fresh(),w=sim.ensure(s,life);
  assert.equal(sim.worldEvent(s,life,{type:'travel',name:'Riverside Hospital'},{narrative:'Ana arrived at Riverside Hospital.'}),true);
  assert.equal(w.location,'Riverside Hospital');assert.equal(w.places['riverside hospital'].discovered,true);
  const claire=sim.person(w,'Claire');claire.location='Riverside Hospital';
  assert.equal(sim.worldEvent(s,life,{type:'npc-move',actor:'Claire',name:'School'},{narrative:'Claire left for school.',present:['Claire']}),false);
  assert.equal(claire.location,'Riverside Hospital');
});
test('persistent world-map routes, place aliases and travel actions survive reload',()=>{
  const s=fresh(),w=sim.ensure(s,life);
  assert.equal(sim.worldEvent(s,life,{type:'place',name:'Old Mill'},{action:'Ask about Old Mill',narrative:'Claire mentions an old mill beyond town.'}),true);
  assert.equal(w.places['old mill'].discovered,false);
  sim.worldEvent(s,life,{type:'travel',name:'Riverside Hospital'},{narrative:'Ana arrived at Riverside Hospital.'});
  sim.worldEvent(s,life,{type:'travel',name:'Grocery Store'},{narrative:'Ana arrived at Grocery Store.'});
  assert.ok(w.places['riverside hospital'].links.includes('grocery store'));
  assert.ok(w.places['grocery store'].links.includes('riverside hospital'));
  w.places['riverside hospital'].displayName='Sanctuary';
  const moved=sim.advance(s,life,{action:'Travel to Sanctuary',narrative:'Ana arrived back at the old hospital, now called Sanctuary.'});
  assert.equal(moved.worldEvents.filter(e=>e.type==='travel').length,1);
  assert.equal(w.location,'Riverside Hospital');
  assert.equal(sim.context(s,life).location,'Sanctuary');
  const saved=JSON.parse(JSON.stringify(s));
  assert.equal(sim.context(saved,life).places.find(p=>p.name==='Sanctuary').originalName,'Riverside Hospital');
});
test('one ecchi side-story entry is configured, the other is absent',()=>{
  const fs=require('node:fs'),path=require('node:path');const src=fs.readFileSync(path.join(__dirname,'..','nightfall-life-mode.js'),'utf8');
  const row=src.match(/const SIDE_IDS = \[([^\]]+)\]/)?.[1]||'';
  assert.match(row,/velvet-roommates/);assert.doesNotMatch(row,/silk-and-starlight/);
  assert.match(row,/nightfall-dungeon/);
});

test('all five character classes have three permanent skill branches',()=>{
  assert.equal(Object.keys(dungeon.CLASSES).length,5);
  for(const cls of Object.values(dungeon.CLASSES)){
    assert.equal(Object.keys(cls.branches).length,3);
    for(const skills of Object.values(cls.branches)){
      assert.equal(skills.length,2);
      for(const skill of skills){
        const effect=dungeon.SKILL_EFFECTS[skill];
        assert.ok(effect&&Object.keys(effect).some(key=>key!=='description'),skill+' needs a real mechanical effect');
      }
    }
  }
  const s=fresh();dungeon.ensure(s,dg,()=>0.5);
  assert.equal(dungeon.chooseClass(s,dg,'rogue'),true);
  assert.equal(dungeon.chooseClass(s,dg,'mage'),false);
  assert.equal(s.nfDungeon.classId,'rogue');
});
test('skills are gated by level and a path cannot be changed after selection',()=>{
  const s=fresh();dungeon.ensure(s,dg,()=>0.5);dungeon.chooseClass(s,dg,'rogue');
  assert.equal(dungeon.unlockSkill(s,dg,'Assassin','Precise Strike'),false);
  s.nfDungeon.skillPoints=2;
  assert.equal(dungeon.unlockSkill(s,dg,'Assassin','Shadow Step'),false);
  assert.equal(dungeon.unlockSkill(s,dg,'Assassin','Precise Strike'),true);
  assert.equal(dungeon.unlockSkill(s,dg,'Trickster','Dirty Trick'),false);
  assert.equal(dungeon.unlockSkill(s,dg,'Assassin','Shadow Step'),true);
  assert.equal(s.nfDungeon.branch,'Assassin');
  assert.equal(s.nfDungeon.skillPoints,0);
});
test('mage Mana Well grants actual mana and cannot be stacked from duplicate clicks',()=>{
  const s=fresh();dungeon.ensure(s,dg,()=>0.5);dungeon.chooseClass(s,dg,'mage');
  s.nfDungeon.skillPoints=2;
  assert.equal(dungeon.unlockSkill(s,dg,'Arcanist','Focused Casting'),true);
  const before=s.nfDungeon.maxMana;
  assert.equal(dungeon.unlockSkill(s,dg,'Arcanist','Mana Well'),true);
  assert.equal(s.nfDungeon.maxMana,before+3);
  assert.equal(dungeon.unlockSkill(s,dg,'Arcanist','Mana Well'),false);
  assert.equal(s.nfDungeon.maxMana,before+3);
});
test('healer skills improve the number of HP restored from actual supplies',()=>{
  const s=fresh();dungeon.ensure(s,dg,()=>0.5);dungeon.chooseClass(s,dg,'cleric');
  s.nfDungeon.skillPoints=1;
  assert.equal(dungeon.unlockSkill(s,dg,'Healer','First Blessing'),true);
  s.items.push({name:'Healing potion',qty:1});s.nfDungeon.hp=1;
  assert.equal(dungeon.takeConsumable(s,dg,'Healing potion'),true);
  assert.equal(s.nfDungeon.hp,11);
});
test('equipment slots require actual owned objects and persist',()=>{
  const s=fresh();dungeon.ensure(s,dg,()=>0.5);
  assert.equal(dungeon.equipItem(s,dg,'shield','Iron shield'),false);
  s.items.push({name:'Iron shield',qty:1},{name:'Leather armor',qty:1},{name:'Steel sword',qty:1});
  assert.equal(dungeon.equipItem(s,dg,'shield','Iron shield'),true);
  assert.equal(dungeon.equipItem(s,dg,'chest','Leather armor'),true);
  assert.equal(dungeon.equipItem(s,dg,'weapon','Iron shield'),false);
  assert.equal(dungeon.equipItem(s,dg,'weapon','Steel sword'),true);
  const saved=JSON.parse(JSON.stringify(s));
  assert.equal(dungeon.display(saved,dg).equipment.shield,'Iron shield');
  saved.items.find(i=>i.name==='Iron shield').qty=0;
  assert.equal(dungeon.display(saved,dg).equipment.shield,null);
});
test('stances, hit zones and enemy defense have deterministic combat effects',()=>{
  const s=fresh();s.items.push({name:'Steel sword',qty:1});
  dungeon.ensure(s,dg,()=>0.5);dungeon.chooseClass(s,dg,'rogue');
  dungeon.setStance(s,dg,'aggressive');dungeon.setTarget(s,dg,'head');
  let calls=0;const roll=dungeon.prepare(s,dg,'I swing my sword','Do',()=>[0.6,0.5,0.001][calls++%3]);
  assert.equal(roll.target,'head');assert.equal(roll.stance,'aggressive');
  assert.equal(roll.difficulty,16);
  assert.equal(roll.bonus,dungeon.mod(s.nfDungeon.stats.agility)+4);
  assert.equal(roll.enemyHit,false);assert.equal(roll.counter,0);
  dungeon.commit(s,dg,roll);
  assert.equal(s.nfDungeon.rollLog.at(-1).enemyDie,1);
  dungeon.setStance(s,dg,'defensive');dungeon.setTarget(s,dg,'torso');
  const defensive=dungeon.prepare(s,dg,'I swing again at the raider','Do',()=>0.999);
  assert.ok(defensive.heroDefense>roll.heroDefense);
});
test('enemy has its own d20 reaction and attack cannot silently change',()=>{
  const s=fresh();s.items.push({name:'Steel sword',qty:1});
  dungeon.ensure(s,dg,()=>0.5);dungeon.chooseClass(s,dg,'guardian');
  let calls=0;const r=dungeon.prepare(s,dg,'Swing my sword at raider','Do',()=>[0.001,0.999,0.999][calls++%3]);
  assert.equal(r.success,false);assert.equal(r.enemyDie,20);assert.ok(r.counter>0);
  const hp=s.nfDungeon.hp;dungeon.commit(s,dg,r);
  assert.equal(s.nfDungeon.hp,hp-r.counter);
  assert.equal(s.nfDungeon.combat.hp,12);
  assert.match(r.instruction,/ENEMY TURN/);
});
test('mage spell costs mana and can never be cast by an untrained class',()=>{
  const s=fresh();dungeon.ensure(s,dg,()=>0.5);
  assert.equal(dungeon.validateAction(s,dg,'I cast fireball').ok,false);
  dungeon.chooseClass(s,dg,'mage');
  assert.equal(dungeon.validateAction(s,dg,'I cast fireball').ok,true);
  let calls=0;const r=dungeon.prepare(s,dg,'I cast fireball','Do',()=>[0.999,0.5,0.001][calls++%3]);
  const mp=s.nfDungeon.mana;
  assert.equal(r.type,'spell');assert.ok(r.damage>0);
  dungeon.commit(s,dg,r);assert.equal(s.nfDungeon.mana,mp-3);
  s.nfDungeon.mana=1;
  assert.equal(dungeon.validateAction(s,dg,'I cast fireball').ok,false);
  assert.equal(dungeon.prepare(s,dg,'I cast fireball','Do'),null);
});
test('potions and bandages only work when actually owned, and are consumed',()=>{
  const s=fresh();dungeon.ensure(s,dg,()=>0.5);
  assert.equal(dungeon.takeConsumable(s,dg,'Healing potion'),false);
  s.items.push({name:'Healing potion',qty:2});s.nfDungeon.hp=3;
  assert.equal(dungeon.takeConsumable(s,dg,'Healing potion'),true);
  assert.equal(s.nfDungeon.hp,11);assert.equal(s.items[0].qty,1);
  assert.equal(dungeon.takeConsumable(s,dg,'Healing potion'),true);
  assert.equal(s.nfDungeon.hp,s.nfDungeon.maxHp);assert.equal(s.items[0].qty,0);
  assert.equal(dungeon.takeConsumable(s,dg,'Healing potion'),false);
});
test('quartermaster has finite stock, never sells without gold or a cleared room',()=>{
  const s=fresh();dungeon.ensure(s,dg,()=>0.5);s.nfDungeon.gold=100;
  assert.equal(dungeon.buyItem(s,dg,'Iron shield'),false);
  s.nfDungeon.combat.hp=0;
  assert.equal(dungeon.buyItem(s,dg,'Iron shield'),true);
  assert.equal(dungeon.buyItem(s,dg,'Iron shield'),false);
  assert.equal(dungeon.display(s,dg).shopStock['Iron shield'],0);
  assert.equal(dungeon.display(s,dg).gold,82);
  assert.equal(sim.hasItem(s,'player','Iron shield'),true);
});
test('party recruitment and quest progress are persistent and never randomized',()=>{
  const s=fresh();dungeon.ensure(s,dg,()=>0.5);s.nfDungeon.combat.hp=0;
  assert.equal(dungeon.recruitCompanion(s,dg),true);
  assert.equal(dungeon.recruitCompanion(s,dg),false);
  assert.equal(dungeon.display(JSON.parse(JSON.stringify(s)),dg).party[0].name,'Mira the Scout');
  assert.equal(sim.hasItem(s,'Mira the Scout','Shortbow'),true);
  assert.equal(sim.hasItem(s,'player','Shortbow'),false);
  assert.equal(dungeon.recruitCompanion(s,dg,'dorian'),false);
  assert.equal(dungeon.display(s,dg).quests[0].progress,0);
});
test('a second companion joins only at a later cleared depth and keeps their equipment',()=>{
  const s=fresh(),sheet=dungeon.ensure(s,dg,()=>0.5);
  sheet.roomIndex=1;sheet.combat={enemy:'Grave sentinel',room:'crypt',hp:0,maxHp:16,defense:14,attack:4};
  assert.equal(dungeon.recruitCompanion(s,dg,'dorian'),true);
  assert.equal(dungeon.recruitCompanion(s,dg,'dorian'),false);
  assert.equal(sim.hasItem(s,'Dorian the Healer','Travel staff'),true);
  assert.equal(dungeon.display(JSON.parse(JSON.stringify(s)),dg).party[0].goal,'Recover the lost warding prayers');
});
test('dungeon chamber movement updates the very same persistent map as the story',()=>{
  const s=fresh(),sheet=dungeon.ensure(s,dg,()=>0.5);
  sim.ensure(s,dg);
  sheet.combat.hp=0;
  const r=dungeon.prepare(s,dg,'I enter the next chamber','Do',()=>0.9);
  assert.equal(r.type,'advance');assert.equal(r.success,true);
  dungeon.commit(s,dg,r);
  assert.equal(s.nfSim.location,'Whispering Crypt');
  assert.ok(s.nfSim.places['whispering crypt'].discovered);
  assert.ok(s.nfSim.places['rain gate'].links.includes('whispering crypt'));
  assert.ok(s.nfSim.places['whispering crypt'].links.includes('rain gate'));
});
test('permadeath is strictly opt-in and irrevocable once turns begin',()=>{
  const s=fresh();const sheet=dungeon.ensure(s,dg,()=>0.5);
  assert.equal(dungeon.setPermadeath(s,dg,true),true);
  sheet.hp=0;sheet.fallen=true;
  assert.equal(dungeon.respawn(s,dg),false);
  assert.equal(dungeon.validateAction(s,dg,'Attack raider').ok,false);
});
test('mobile dungeon character panel renders and class buttons are functional',()=>{
  const fake=(tag,text='')=>({tag,textContent:text,children:[],style:{},listeners:{},
    append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=[...nodes]},
    addEventListener(event,fn){this.listeners[event]=fn},setAttribute(name,value){this[name]=value}});
  const previous=global.document;
  global.document={createElement:tag=>fake(tag),createTextNode:content=>fake('#text',content)};
  try{
    const s=fresh(),area=fake('div');dungeon.ensure(s,dg,()=>0.5);s.items.push({name:'Steel sword',qty:1});
    dungeon.renderPanel(area,s,dg);
    const nodes=node=>[node,...node.children.flatMap(nodes)];
    const rogue=nodes(area).find(n=>n.tag==='button'&&n.textContent==='Rogue');
    assert.ok(rogue&&typeof rogue.listeners.click==='function');
    rogue.listeners.click();
    assert.equal(s.nfDungeon.classId,'rogue');
    assert.ok(nodes(area).some(n=>/Class: Rogue/.test(n.textContent)));
    const equipment=nodes(area).find(n=>n.tag==='select'&&n['aria-label']==='Weapon equipment');
    assert.ok(equipment);
    const stance=nodes(area).find(n=>n.tag==='select'&&n['aria-label']==='Stance');
    assert.ok(stance);
    stance.value='defensive';stance.listeners.change();
    assert.equal(s.nfDungeon.stance,'defensive');
  }finally{global.document=previous;}
});

console.log(`${tests} simulation and dungeon regression tests passed.`);
