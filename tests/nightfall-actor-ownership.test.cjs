const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const server=fs.readFileSync('server.mjs','utf8');
const a=server.indexOf('function isWeaponWarning(');
const b=server.indexOf('function firstVisualPrompt(',a);
assert.ok(a>=0&&b>a,'NightFall story block was not found');
const scope={process:{env:{}},clean:(v,n=300)=>String(v??'').trim().slice(0,n),console};
vm.runInNewContext(server.slice(a,b)+
  '\nthis.generate=storyGenerationRequest;this.commandMisassigned=commandMisassignedToPlayer;this.driverMisassigned=driverMisassigned;',scope);
const base={story:'NightFall',genre:'Apocalypse',hero:'Kolt',scene:'224',
  current:{label:'Outside the passage building',speaker:'Claire',text:'The car races down the street while intruders follow.'},
  continuity:{playerName:'Kolt',carried:[],npcHeld:[]},roleState:{driver:'Kolt'},
  conversationIntent:{target:'Claire',explicit:true},recentMemory:[]};
function scene(action,actionMode='Do',extra={}){
  return scope.generate({...base,action,actionMode,...extra});
}
const command=scene('I told her to shoot');
assert.equal(command.isSpokenTurn,true,'Do-mode reported order must be speech');
assert.equal(command.delegatedCommand,true);
assert.equal(command.spokenRecipient,'Claire');
assert.equal(command.roleDriver,'Kolt');
assert.match(command.payload.instructions,/DELEGATED ORDER/);
const mixed=scene('I keep driving and tell Claire to shoot');
assert.equal(mixed.delegatedCommand,true);
assert.equal(mixed.isSpokenTurn,false,'mixed driving and order must preserve both actions');
assert.match(mixed.payload.instructions,/DELEGATED ORDER ROLE LOCK/);
const mixedReload=scene('I keep driving and tell Claire to reload');
assert.equal(mixedReload.reloadingOnly,undefined,'only request fields are exposed');
assert.doesNotMatch(mixedReload.payload.instructions,/The player physically attempts to RELOAD their own weapon/);
const shoot=scene('I shoot the intruder');
assert.equal(shoot.delegatedCommand,false);
assert.equal(shoot.isSpokenTurn,false);
const spoken=scene('Claire, shoot!','Say');
assert.equal(spoken.isSpokenTurn,true);
assert.match(spoken.payload.instructions,/SPEECH TURN ROLE LOCK/);
const oldClient=scene('I told her to shoot','Do',{
  roleState:undefined,
  conversationIntent:{target:'',explicit:false},
  recentMemory:[{action:'Do: I drove the car away'}]
});
assert.equal(oldClient.roleDriver,'Kolt','old APK recovers driver from recent player actions');
assert.equal(oldClient.spokenRecipient,'the addressed female companion','pronoun does not target prior male speaker');
const guardSource={commandOwnerLocked:true,delegatedCommand:true,isSpokenTurn:true,
  latestAction:'I told Claire to shoot',protagonist:'Kolt',spokenRecipient:'Claire',roleDriver:'Kolt'};
function generated(narrative){return {narrative,visualPrompt:''};}
assert.equal(scope.commandMisassigned(generated('Kolt shoots at the intruders.'),guardSource),true);
assert.equal(scope.commandMisassigned(generated('Kolt keeps driving as Claire shoots at the intruders.'),guardSource),false);
assert.equal(scope.driverMisassigned(generated('Claire accelerates smoothly.'),guardSource),true);
assert.equal(scope.driverMisassigned(generated('Claire fires as Kolt drives the car.'),guardSource),false);
const client=fs.readFileSync('tls-v34.js','utf8');
const x=client.indexOf('function sceneRolesFor('),y=client.indexOf('function contextFor(',x);
assert.ok(x>=0&&y>x,'saved-scene role extractor not found');
const cs={};
vm.runInNewContext(client.slice(x,y)+'\nthis.role=sceneRolesFor;',cs);
const save={nfMemories:[{action:'Do: I was driving'}],nfSceneRoles:{}};
const context={label:'Passage',text:'The car speeds along the street.'};
assert.equal(cs.role(save,'I tell Claire to shoot','Do','Kolt',context).driver,'Kolt');
assert.equal(cs.role({...save,nfSceneRoles:{driver:'Kolt'}},'I told Claire to drive','Do','Kolt',context).driver,'Kolt','order is not completed handoff');
assert.equal(cs.role({...save,nfSceneRoles:{driver:'Kolt'}},'I get out of the car','Do','Kolt',context).driver,'');
console.log('NightFall delegated-command and driver-continuity regression tests passed');
