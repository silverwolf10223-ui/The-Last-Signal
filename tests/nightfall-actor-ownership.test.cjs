const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

// Regression: Ana is driving, orders Claire to shoot, and the story must not
// make Ana fire or have Claire turn her weapon on Ana without established cause.
const server=fs.readFileSync('server.mjs','utf8');
const client=fs.readFileSync('tls-v34.js','utf8');
const requestStart=server.indexOf('function isWeaponWarning(');
const requestEnd=server.indexOf('function normalizeStory(',requestStart);
assert.ok(requestStart>0&&requestEnd>requestStart,'story request functions present');
const reqScope={process:{env:{}},console,clean:(v,n=500)=>String(v??'').trim().slice(0,n)};
vm.runInNewContext(server.slice(requestStart,requestEnd)+'\nthis.make=storyGenerationRequest;',reqScope);
const base={story:'NightFall',genre:'Apocalypse',hero:'Ana',scene:'highway',
  current:{speaker:'Claire',label:'Highway',text:'Ana drives the car while Claire holds the rifle in the passenger seat. Intruders pursue behind.'},
  continuity:{playerName:'Ana',carried:[],npcHeld:[]},recentMemory:[]};
function check(mode,action,speech,order,recipient='Claire'){
  const request=reqScope.make({...base,actionMode:mode,action});
  assert.equal(request.isSpokenTurn,speech,action+' speech classification');
  assert.equal(request.isNpcOrder,order,action+' directed order classification');
  if(speech||order)assert.equal(request.spokenRecipient,recipient,action+' recipient');
  return request;
}
const shoot=check('Say','Shoot!',true,false);
assert.match(shoot.payload.instructions,/SPEECH TURN ROLE LOCK/);
const told=check('Do','Tell her to shoot the intruders',true,true);
assert.match(told.payload.input,/"playerMode":"SPEECH ONLY"/);
const mixed=check('Do','I was driving and told her to shoot the intruders',false,true);
assert.match(mixed.payload.instructions,/MIXED ACTOR ROLE LOCK/);
assert.match(mixed.payload.input,/"playerMode":"MIXED PHYSICAL \+ NPC ORDER"/);
check('Say','I was driving and told her to shoot the intruders',false,true);
check('Do','Claire, shoot!',true,true);
check('Do','I shoot the intruders',false,false,'');
check('Say','*I fire the gun*',false,false,'');

const modeStart=client.indexOf('function inferredActionMode(');
const modeEnd=client.indexOf('async function actionTurn(',modeStart);
assert.ok(modeStart>0&&modeEnd>modeStart,'client mode classifier present');
const modeScope={};
vm.runInNewContext(client.slice(modeStart,modeEnd)+'\nthis.infer=inferredActionMode;',modeScope);
assert.equal(modeScope.infer('Shoot!','Say'),'Say','spoken shoot stays speech');
assert.equal(modeScope.infer('*sneak*','Say'),'Do','starred physical action remains Do');
assert.equal(modeScope.infer('tell her to shoot','Do'),'Say','Do composer auto-corrects spoken order');
assert.equal(modeScope.infer('Claire, shoot!','Do'),'Say','named imperative is speech');
assert.equal(modeScope.infer('I was driving and told her to shoot','Say'),'Do','mixed physical+spoken action remains mixed');
assert.equal(modeScope.infer('I shoot the intruders','Do'),'Do','actual player shoot remains physical');

const guardStart=server.indexOf('function commandMisassignedToPlayer(');
const guardEnd=server.indexOf('function firstVisualPrompt(',guardStart);
assert.ok(guardStart>0&&guardEnd>guardStart,'server actor guard present');
const guardScope={};
vm.runInNewContext(server.slice(guardStart,guardEnd)+
  '\nthis.wrongActor=commandMisassignedToPlayer;this.friendlyFire=orderedNpcTurnsWeaponOnPlayer;',guardScope);
const result=narrative=>({narrative,visualPrompt:''});
assert.equal(guardScope.wrongActor(result('Ana fires her rifle at the intruders.'),mixed),true);
assert.equal(guardScope.wrongActor(result('Claire fires at the intruders as Ana keeps driving.'),mixed),false);
assert.equal(guardScope.friendlyFire(result('Claire points her gun at Ana and says, "Make it count."'),mixed),true);
assert.equal(guardScope.friendlyFire(result('She directs it at Ana.'),mixed),true);
assert.equal(guardScope.friendlyFire(result('Claire points her rifle toward the pursuing intruders.'),mixed),false);
assert.match(server,/!source\.isSpokenTurn&&!source\.isNpcOrder&&!source\.aimingOnly/,
  'stream must wait for role validation before showing image on NPC orders');
console.log('NightFall NPC command, driver, actor ownership and friendly-fire regressions passed');
