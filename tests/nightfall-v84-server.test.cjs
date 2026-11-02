'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../server.mjs','utf8');
const slice=(a,b)=>{const begin=src.indexOf(a),end=src.indexOf(b,begin+1);assert.ok(begin>=0&&end>begin);return src.slice(begin,end)};
const clean=(value,max=500)=>String(value??'').trim().slice(0,max);
const space={location:'Hotel room',surface:'bed',posture:'lying',consciousness:'unconscious',orientation:'side by side',contact:'cuddling',covering:'shared blanket',companion:'Claire',wardrobe:'sleepwear'};
const context={clean,cleanPlayerSpace:(a,b)=>({...b,...a}),recoverPhysicalDetails:p=>p,inferPlayerSpace:()=>space,
  encounterOverstayed:()=>'',isWeaponWarning:()=>false,console,process:{env:{}}};
vm.createContext(context);
vm.runInContext(slice('function directedNpcOrder','function normalizeStory')+slice('function normalizeStory','function commandMisassignedToPlayer')+slice('function sceneImagePrompt',"app.post('/api/scene-image-stream'"),context);
let count=0;
const test=(name,fn)=>{fn();console.log('PASS '+name);count++};
const base={story:'The Hollow Keep',genre:'Fantasy dungeon',hero:'Ana',scene:'start',current:{speaker:'Narrator',label:'Rain Gate',text:'A raider waits.'},
  continuity:{playerName:'Ana',carried:[{name:'Steel sword',quantity:1}],npcHeld:[]},availableScenes:['start'],recentMemory:[],
  action:'I swing the steel sword at the cave raider',actionMode:'Do',simulation:{mode:'dungeon',worldId:'nightfall-dungeon',location:'Rain Gate',playerItems:['Steel sword'],characters:[]},
  dungeonRoll:{stat:'agility',type:'attack',die:2,bonus:1,total:3,difficulty:13,success:false,damage:0,enemy:'Cave raider'}};
test('dungeon instructions lock the exact failed agility attack',()=>{
  const r=context.storyGenerationRequest(base);
  assert.match(r.payload.instructions,/LOCKED DICE RESULT/);assert.match(r.payload.instructions,/MISSES completely/);
  assert.match(r.payload.input,/Rain Gate/);assert.equal(r.lockedRoll.success,false);
});
test('life prompt disallows dungeon dice and carries authoritative possessions',()=>{
  const r=context.storyGenerationRequest({...base,genre:'Modern realism',simulation:{mode:'life',location:'Hotel Room',playerItems:[],characters:[{name:'Claire',items:['Silver handgun']}]},dungeonRoll:base.dungeonRoll});
  assert.equal(r.lockedRoll,null);assert.match(r.payload.instructions,/realistic life story/);
  assert.match(r.payload.input,/Silver handgun/);
});
test('failed attack cannot become a generated hit, and world events are normalized',()=>{
  const source=context.storyGenerationRequest(base);
  const raw=JSON.stringify({speaker:'Cave raider',line:'That hurt!',narrative:'The sword hits the cave raider across his shoulder, and he stumbles backward.',
    visualPrompt:'The blade cuts into the raider.',dialogue:[{speaker:'Cave raider',text:'Your blade struck me!'}],worldEvents:[
      {type:'earn',amount:99999999,hours:8},{type:'unknown-cheat',amount:5000}]});
  const story=context.normalizeStory(raw,source);
  assert.match(story.narrative,/misses|passes harmlessly/i);assert.equal(story.dialogue.length,0);
  assert.equal(story.worldEvents.length,1);assert.equal(story.worldEvents[0].amount,100000);
});
test('scene images include canonical object ownership',()=>{
  const prompt=context.sceneImagePrompt({story:'My Life',hero:'Ana',label:'Hotel room',narrative:'Claire watches the door.',playerSpace:space,
    worldState:{location:'Hotel room',playerItems:[],groundItems:[],characters:[{name:'Claire',location:'Hotel room',items:['silver handgun']}]} });
  assert.match(prompt,/silver handgun/);assert.match(prompt,/Claire/);
  assert.match(prompt,/AUTHORITATIVE OWNERSHIP/);
});
test('long visual continuity state cannot push the actual scene out of the image prompt',()=>{
  const prompt=context.sceneImagePrompt({story:'My Life',hero:'Ana',label:'Hotel room',narrative:'Claire carefully opens the locked steel door.',
    visualDirection:'The handgun stays in Claire’s right hand, never pepper spray.',castBible:'Blue eyes and brown hair. '.repeat(100),playerSpace:space,
    worldState:{location:'Hotel room',playerItems:[],groundItems:[],characters:Array.from({length:10},(_,i)=>({name:'NPC'+i,items:['silver handgun','mobile phone','car keys']}))}});
  assert.match(prompt,/SCENE MOMENT: Claire carefully opens the locked steel door/);
  assert.match(prompt,/handgun stays in Claire/);
  assert.ok(prompt.length<=3200);
});
test('server receives exact dungeon class, skills, equipment and quest facts',()=>{
  const input={...base,simulation:{...base.simulation,dungeon:{class:'rogue',level:2,hp:8,mana:4,
    equipment:{weapon:'Steel sword',shield:null},skills:['Precise Strike'],stance:'defensive',
    target:'arms',party:[{name:'Mira the Scout'}],quests:[{title:'Clear the Hollow Keep',progress:1,total:5}]}}};
  const source=context.storyGenerationRequest(input);
  assert.match(source.payload.input,/Precise Strike/);
  assert.match(source.payload.input,/Steel sword/);
  assert.match(source.payload.input,/Mira the Scout/);
  assert.match(source.payload.instructions,/skill branch/);
});
test('an enemy counterattack is locked to its own d20 and cannot be overwritten',()=>{
  const source=context.storyGenerationRequest({...base,dungeonRoll:{...base.dungeonRoll,
    enemyDie:17,enemyHit:true,counter:4,stance:'aggressive',target:'head'}});
  assert.match(source.payload.instructions,/ENEMY COUNTERATTACK: d20 17 HITS for 4 HP/);
});
test('server includes relevant story cards and never treats them as new inventory',()=>{
  const source=context.storyGenerationRequest({...base,genre:'Modern realism',simulation:{mode:'life',location:'Hotel Room',playerItems:[],characters:[],
    plotEssentials:'Claire works nights at Riverside Hospital.',authorNote:'Write practical realistic drama.',
    storyCards:[{type:'character',title:'Claire',body:'Claire has blue eyes and often speaks quietly.'}]}});
  assert.match(source.payload.input,/Claire works nights/);
  assert.match(source.payload.input,/Claire has blue eyes/);
  assert.match(source.payload.instructions,/cannot create physical items/);
});
console.log(`${count} server-rule tests passed.`);
