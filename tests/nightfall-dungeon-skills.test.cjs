const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const engineScope={module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('tls-v55-engine.js','utf8'),engineScope);
const E=engineScope.module.exports;
const make=()=>E.make('The Hollow Vault');

const a=make(),b=make(),gear=[];
assert.equal(E.seedDungeon(a,gear),true);
assert.equal(E.seedDungeon(a,gear),false);
assert.deepEqual(gear.map(x=>x.name),['Training Sword','Healing Potion']);
assert.equal(b.hero.level,1);
assert.equal(b.dungeon,undefined,'separate saves cannot inherit dungeon progress');

let r=E.resolveAttempt(a,'I try to swing the sword at an enemy',{mode:'Do',inventory:gear});
assert.equal(r.skill,'agility','sword swings require agility');
assert.ok(r.die>=1&&r.die<=20);
assert.equal(r.pass,r.total>=r.dc);
assert.equal(E.resolveAttempt(a,'Tell her to shoot!',{mode:'Say',inventory:gear}),null,'orders do not roll player attacks');
assert.equal(E.resolveAttempt(a,'I wait and listen',{mode:'Do',inventory:gear}),null,'ordinary beats do not roll');
r=E.resolveAttempt(a,'I shoot the gun',{mode:'Do',inventory:gear});
assert.equal(r.pass,false);
assert.equal(r.blocked,true,'unowned weapons are unavailable');
assert.match(r.reason,/No gun/);
assert.equal(E.resolveAttempt(a,'I disarm the trap',{mode:'Do',inventory:gear}).skill,'intellect');
assert.equal(E.resolveAttempt(a,'I cast a spell',{mode:'Do',inventory:gear}).skill,'magic');

assert.equal(E.skillAvailability(a,'blade_training').allowed,false,'skill prerequisites matter');
assert.throws(()=>E.unlockSkill(a,'blade_training'),/Requires/);
E.exp(a,100,'test level');
assert.equal(a.hero.level,2);
assert.equal(a.hero.skillPoints,2);
assert.equal(E.skillAvailability(a,'nimble_steps').allowed,true);
E.unlockSkill(a,'nimble_steps');
assert.equal(E.skillBonus(a,'agility'),1);
E.unlockSkill(a,'blade_training');
assert.equal(E.skillBonus(a,'agility'),3);
assert.equal(a.hero.skillPoints,0);
assert.throws(()=>E.unlockSkill(a,'blade_training'),/Already unlocked/);
const damagedSave=make();damagedSave.hero.level=0;damagedSave.hero.stats={agility:0};
damagedSave.dungeon={floor:1};E.ensure(damagedSave);
assert.equal(damagedSave.hero.level,1,'legacy level must recover');
assert.equal(damagedSave.hero.stats.agility,1,'legacy stats must recover');
assert.ok(damagedSave.dungeon.seed&&Array.isArray(damagedSave.dungeon.rooms));
const saved=JSON.parse(JSON.stringify(a));
const resumed=E.ensure(saved,'The Hollow Vault');
assert.equal(resumed.hero.skills.blade_training,true);
assert.equal(resumed.dungeon.floor,0);
assert.equal(E.descendDungeon(resumed),1);
assert.match(resumed.dungeon.currentRoom.name,/Hollow Vault · Floor 1/);
assert.ok(resumed.dungeon.currentRoom.hazard);
assert.ok(resumed.dungeon.currentRoom.enemy);
assert.equal(E.ensure(JSON.parse(JSON.stringify(resumed))).dungeon.currentRoom.enemy,resumed.dungeon.currentRoom.enemy,'monster identity survives reload');
assert.equal(b.dungeon,undefined,'no cross-story contamination');


const combatRun=make(),combatGear=[];E.seedDungeon(combatRun,combatGear);E.descendDungeon(combatRun);
assert.equal(combatRun.combat.enemy,combatRun.dungeon.currentRoom.enemy,'floor enemy remains consistent');
const oldHP=combatRun.combat.hp;const bareGear=combatGear.filter(x=>!x.name.includes('Sword'));
assert.equal(E.resolveAttempt(combatRun,'I swing the sword at the enemy',{mode:'Do',inventory:bareGear}).blocked,true);
assert.equal(combatRun.combat.hp,oldHP,'unowned sword cannot inflict damage');
combatRun.combat.hp=1;combatRun.hero.stats.agility=40;
const winningHit=E.resolveAttempt(combatRun,'I swing the sword at the enemy',{mode:'Do',inventory:combatGear});
assert.equal(winningHit.pass,true);assert.equal(winningHit.victory,true);
assert.equal(combatRun.combat,null);assert.equal(combatRun.dungeon.currentRoom.cleared,true);
const healRun=make(),healing=[{name:'Healing Potion',qty:1},{name:'Training Sword',qty:1,equipped:true}];
E.startBattle(healRun,'Skeleton',1);
E.battle(healRun,'heal',healing);
assert.equal(healing[0].qty,0,'healing must consume a real inventory item');
assert.throws(()=>E.battle(healRun,'heal',healing),/No Healing Potion/);
assert.equal(E.resolveAttempt(a,'I shoot the gun',{mode:'Do',inventory:gear}).skill,'agility');

const progressRun=make(),progressItems=[];E.seedDungeon(progressRun,progressItems);
assert.equal(progressRun.quests.filter(q=>q.status==='open').length,2,'vault entry and final boss have persistent quests');
E.descendDungeon(progressRun);
assert.equal(progressRun.quests.find(q=>q.name==='Enter the Hollow Vault').status,'completed',
 'entering the first floor completes its quest');
progressRun.combat.hp=1;progressRun.hero.stats.agility=40;
E.resolveAttempt(progressRun,'I swing the sword at the enemy',{mode:'Do',inventory:progressItems});
assert.equal(progressItems.find(i=>i.name==='Vault Relic Shard').qty,1,'winning awards a real inventory shard');
assert.equal(progressRun.dungeon.currentRoom.lootClaimed,true,'floor reward can only be collected once');
const third=make(),thirdItems=[];E.seedDungeon(third,thirdItems);E.descendDungeon(third);
third.combat=null;E.descendDungeon(third);third.combat=null;E.descendDungeon(third);
third.combat.hp=1;third.hero.stats.agility=40;
E.resolveAttempt(third,'I swing the sword',{mode:'Do',inventory:thirdItems});
assert.equal(thirdItems.find(i=>i.name==='Healing Potion').qty,2,'every third cleared floor rewards a healing potion');
const boss=make(),bossItems=[];E.seedDungeon(boss,bossItems);boss.dungeon.floor=98;
E.descendDungeon(boss);boss.combat.hp=1;boss.hero.stats.agility=40;
E.resolveAttempt(boss,'I swing the sword',{mode:'Do',inventory:bossItems});
assert.equal(boss.quests.find(q=>q.name==='Defeat the Hollow Monarch').status,'completed','boss victory finishes campaign quest');
assert.ok(boss.canon.some(f=>/Hollow Monarch fell/.test(f.text)),'boss defeat becomes a locked world fact');

const cinematic=fs.readFileSync('tls-v34.js','utf8');
const followStart=cinematic.indexOf('function followActionUnresolved(');
const followEnd=cinematic.indexOf('function parseLocal(',followStart);
assert.ok(followStart>0&&followEnd>followStart,'follow guard exists');
const follow=vm.runInNewContext(cinematic.slice(followStart,followEnd)+
 '\n({check:followActionUnresolved,complete:completeFollowBeat})');
const ana={character:{name:'Ana'}};
assert.equal(follow.check({narrative:'The Classmate tells Ana to follow her.'},'*follow classmate*','Do',ana),true);
assert.equal(follow.check({narrative:'Ana follows the Classmate into the stairwell.'},'*follow classmate*','Do',ana),false);
assert.equal(follow.check({narrative:'Ana tries to follow, but a collapsed wall blocks her.'},'*follow classmate*','Do',ana),false);
const resolved=follow.complete({narrative:'The Classmate keeps telling Ana to follow'},'*follow classmate*',ana,
 {label:'School corridor',text:'The two girls duck beneath a falling wall as the gap closes.'});
assert.match(resolved.narrative,/Ana follows the Classmate through the narrow opening/);
assert.match(resolved.visualPrompt,/Both characters are GIRLS/);
assert.match(cinematic,/data=completeFollowBeat\(data,action,p,previous\)/);


const index=fs.readFileSync('index.html','utf8');
const nameStart=index.indexOf('function playerNameForWorld(');
const nameEnd=index.indexOf('function makeDefaultState(',nameStart);
assert.ok(nameStart>0&&nameEnd>nameStart,'player name resolver is present');
const nameResolver=vm.runInNewContext(index.slice(nameStart,nameEnd)+'\nplayerNameForWorld',{
 window:{NightFallCharacter:{get:()=>({name:'Koltan'})}}
});
assert.equal(nameResolver({id:'nightfall-hollow-vault',hero:'You'}),'Koltan','dungeon must use chosen player name');
assert.equal(nameResolver({id:'nightfall-koneko-vain',hero:'Koneko'}),'Koneko','fixed-character side stories retain their cast');
assert.match(index,/fresh\.nfLife=\{age:18/,'new Life saves must start at the agreed adult age');
assert.match(index,/Number\(saved\.nfLife\?\.age\)===17/,'legacy Life age-17 saves are upgraded without resetting progress');
for(const asset of ['/tls-v55-engine.js?v=562','/tls-v55-rpg.js?v=562','/tls-v34.js?v=nf-dungeon-2','/nightfall-life-mode.js?v=nf-boot-2'])
 assert.ok(index.includes(asset),'cache version is updated for '+asset);
const serviceWorker=fs.readFileSync('sw.js','utf8');
const currentWebVersion=JSON.parse(fs.readFileSync('releases/web-content-version.json','utf8')).version;
assert.ok(serviceWorker.includes('nightfall-v'+currentWebVersion+'-'),'service-worker cache must match current web release');
assert.match(serviceWorker,/\/tls-v55-engine\.js/);
assert.match(serviceWorker,/\/tls-v55-rpg\.js/);

const ui=fs.readFileSync('tls-v55-rpg.js','utf8');
assert.match(ui,/NightFallCinema\.generate\('Descend the stairs into the Hollow Vault','Do'\)/,'dungeon tab must advance the actual cinematic story');
assert.doesNotMatch(ui,/const floor=E\.descendDungeon\(a\)/,'dungeon tab cannot silently change the floor without a scene');

const progression={world:{id:'nightfall-hollow-vault'},run:{character:{name:'Koltan',level:1,experience:0}}};
const heroSyncStart=ui.indexOf('const syncHero=()=>');
const heroSyncEnd=ui.indexOf('const persist=()=>',heroSyncStart);
assert.ok(heroSyncStart>0&&heroSyncEnd>heroSyncStart,'RPG level sync exists');
const syncHero=vm.runInNewContext(ui.slice(heroSyncStart,heroSyncEnd)+'\nsyncHero',{
 current:()=>progression,
 rpg:()=>({hero:{level:3,xp:47}})
});
syncHero();
assert.equal(progression.run.character.level,3,'level appears in game character state');
assert.equal(progression.run.character.experience,47,'XP appears in game character state');
assert.match(ui,/E\.seedDungeon\(a,c\.run\.items\)&&typeof syncInventory/,'starter equipment refreshes inventory');
assert.match(ui,/E\.battle\(a,key,ctx\.run\.items\|\|\[\]\);if\(typeof syncInventory/,'used potion refreshes inventory');

const life=fs.readFileSync('nightfall-life-mode.js','utf8');
const client=fs.readFileSync('tls-v34.js','utf8');
const server=fs.readFileSync('server.mjs','utf8');
assert.match(ui,/view==='skills'/);
assert.match(ui,/view==='dungeon'/);
assert.doesNotMatch(ui,/id='tls55Quick'/,'duplicate player action composer removed');
assert.match(life,/nightfall-hollow-vault/);
const sideLine=life.match(/const SIDE_IDS = ([^\n]+)/)?.[1]||'';
assert.equal((sideLine.match(/silk-and-starlight|velvet-roommates/g)||[]).length,1,'only one ecchi side story remains listed');
assert.match(client,/engine\.resolveAttempt\(rpg,action/,'real story input must roll');
assert.match(client,/verifiedRoll:c\.roll/,'offline model must receive check');
assert.match(client,/DUNGEON STATE VERIFIED BY GAME ENGINE/,'AI receives saved dungeon world state');
assert.match(client,/TLSRPG55\?\.syncHero\?\.\(\)/,'AI story turn refreshes hero stats');
assert.match(client,/locked facts/,'AI prompt includes dungeon canon');
assert.match(client,/wantsDungeonDescent/,'free-text descent enters the next floor');
assert.match(client,/p\.rpg55=JSON\.parse\(dungeonSnapshot\)/,'failed AI turn restores the RPG state');

const preCommit=client.slice(client.indexOf('const wantsDungeonDescent='),client.indexOf('// Story outcomes come from the authoritative roll'));
assert.doesNotMatch(preCommit,/saveProgress\(/,'dungeon floors and dice rolls must not save before a completed AI scene');
assert.match(client,/if\(!active\(\)\|\|storyEpoch!==epoch\)\{rollbackDungeon\(\);return;\}/,
 'switching stories during generation discards uncommitted dungeon state and loot');
assert.match(client,/p\.items=JSON\.parse\(dungeonItemsSnapshot\)/,
 'failed story generation also rolls back any dropped dungeon loot');
assert.match(client,/if\(typeof syncInventory==='function'\)syncInventory\(\)/,
 'successful dungeon turn refreshes the game inventory');

assert.match(server,/AUTHORITATIVE DUNGEON CHECK/,'online model must honor check');
assert.match(server,/enemyHp:.*Number/,'AI receives canonical enemy HP');

const driftStart=server.indexOf('function dungeonOutcomeDrift(');
const driftEnd=server.indexOf('function commandMisassignedToPlayer(',driftStart);
assert.ok(driftStart>0&&driftEnd>driftStart,'server validates authoritative dungeon outcomes');
const outcomeDrift=vm.runInNewContext(server.slice(driftStart,driftEnd)+'\ndungeonOutcomeDrift');
const failed={protagonist:'Koltan',latestAction:'I swing the sword at the Skeleton Sentry',
 verifiedDungeonRoll:{pass:false,blocked:false,enemy:'Skeleton Sentry',enemyHp:24,damage:0,victory:false}};
const scene=(narrative,visualPrompt='',itemEvents=[])=>({narrative,visualPrompt,itemEvents,dialogue:[]});
assert.equal(outcomeDrift(scene('Koltan hits the Skeleton Sentry with the sword.'),failed),true,'miss cannot become a hit');
assert.equal(outcomeDrift(scene('Koltan swings, but the Skeleton Sentry dodges away.'),failed),false,'real miss is valid');
assert.equal(outcomeDrift(scene('The Skeleton Sentry takes 8 damage from the blow.'),failed),true,'miss cannot inflict damage');
assert.equal(outcomeDrift(scene('The Skeleton Sentry dies and falls lifeless.'),failed),true,'living enemy cannot die');
assert.equal(outcomeDrift(scene('The Skeleton Sentry still stands beneath the torchlight.'),failed),false,'living enemy may remain standing');
const victory={...failed,verifiedDungeonRoll:{...failed.verifiedDungeonRoll,pass:true,victory:true,enemyHp:0}};
assert.equal(outcomeDrift(scene('The Skeleton Sentry continues fighting after the hit.'),victory),true,'defeated enemy cannot continue attacking');
assert.equal(outcomeDrift(scene('The Skeleton Sentry collapses into an inert pile of bones.'),victory),false,'defeated enemy stays down');
const blocked={...failed,verifiedDungeonRoll:{pass:false,blocked:true,enemy:'',reason:'No rifle in inventory'}};
assert.equal(outcomeDrift(scene('Koltan fires the rifle into the corridor.'),blocked),true,'unowned weapon cannot fire');
assert.equal(outcomeDrift(scene('Koltan tries to fire, but has no rifle.'),blocked),false,'blocked weapon attempt can be narrated');
assert.equal(outcomeDrift(scene('No shot is fired.', '',[{type:'pickup',item:'Iron Rifle'}]),blocked),true,'blocked weapon cannot arrive via item event');
assert.match(server,/previousWeaponWarning,verifiedDungeonRoll,isSpokenTurn/,'server retains the verified roll for output checks');
assert.match(server,/dungeonOutcome:dungeonOutcomeDrift\(corrected,source\)/,'the corrected AI scene is checked again');


const localGuardStart=client.indexOf('function enforceDungeonBeat(');
const localGuardEnd=client.indexOf('async function requestBeat(',localGuardStart);
assert.ok(localGuardStart>0&&localGuardEnd>localGuardStart,'on-device dungeon validation is installed');
const enforceLocal=vm.runInNewContext(client.slice(localGuardStart,localGuardEnd)+'\nenforceDungeonBeat',
 {console:{warn:()=>{}}});
const localScene=(narrative,itemEvents=[])=>({narrative,line:'',dialogue:[],itemEvents});
const missed={skill:'agility',pass:false,blocked:false,enemy:'Skeleton Sentry',enemyHp:24,enemyMaxHp:32,
 damage:0,counterDamage:4,total:8,dc:12};
const badHit=localScene('Koltan hits the Skeleton Sentry with his sword.');
const safeMiss=enforceLocal(badHit,missed,'I swing the sword at the Skeleton Sentry','Koltan');
assert.match(safeMiss.narrative,/misses completely/,'offline hit is replaced by a canonical miss');
assert.match(safeMiss.narrative,/24\/32 HP/,'repaired narration displays real enemy HP');
assert.equal(safeMiss.dialogue.length,0,'contradictory generated NPC dialogue is not retained');
const goodMiss=localScene('Koltan swings and the Skeleton Sentry dodges the sword.');
assert.equal(enforceLocal(goodMiss,missed,'I swing the sword','Koltan'),goodMiss,'consistent narration stays intact');
const blockedLocal={...missed,enemy:'',blocked:true,reason:'No rifle in inventory'};
assert.match(enforceLocal(localScene('Koltan fires a rifle.'),blockedLocal,'I fire the rifle','Koltan').narrative,/cannot use the missing equipment/);
assert.equal(enforceLocal(localScene('Koltan tries to fire, but has no rifle.'),blockedLocal,'I fire the rifle','Koltan').narrative,
 'Koltan tries to fire, but has no rifle.','legitimate blocked attempt remains natural');
const wonLocal={...missed,pass:true,victory:true,enemyHp:0,damage:28};
assert.match(enforceLocal(localScene('The Skeleton Sentry continues fighting.'),wonLocal,'I swing the sword','Koltan').narrative,
 /enemy is defeated/,'victory cannot keep enemy alive');
assert.match(client,/VERIFIED ACTION AND DICE \(NEVER OVERRIDE\)/,'verified roll has priority in offline prompt');
assert.match(client,/const localContext=required\+supporting/,'verified roll cannot be lost to prompt clipping');
assert.match(client,/if\(roll\)data=enforceDungeonBeat/,'all AI story paths pass client rule audit');

console.log('NightFall dungeon skill-tree regression tests passed');
