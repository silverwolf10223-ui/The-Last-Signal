const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const server=fs.readFileSync('server.mjs','utf8');
const client=fs.readFileSync('tls-v34.js','utf8');
const css=fs.readFileSync('tls-v34.css','utf8');
const scope={process:{env:{}},console,clean:(v,n=500)=>String(v??'').trim().slice(0,n)};
const helperStart=server.indexOf('function inferPlayerSpace(');
const helperEnd=server.indexOf('// Built-in Conversation Generator',helperStart);
const reqStart=server.indexOf('function isWeaponWarning(');
const reqEnd=server.indexOf('function normalizeStory(',reqStart);
const classifier=fs.readFileSync('nightfall-answer-quality.mjs','utf8').replace(/^export /gm,'');
vm.runInNewContext(classifier+'\nthis.classifyStoryQuestion=questionKind;',scope);
vm.runInNewContext(server.slice(helperStart,helperEnd)+'\n'+server.slice(reqStart,reqEnd)+'\nthis.make=storyGenerationRequest;',scope);

const action='Who goes there? Answer or your head gets blown off *aiming at person trying to get in the room*';
const request=scope.make({
  story:'My Life · Eighteen',genre:'Life simulation',hero:'Kolt',scene:'hotel',
  current:{speaker:'Claire',label:'Hotel Room',text:'Claire braces the door.'},
  priorScene:{speaker:'Claire',label:'Hotel Room',text:'Claire braces the door.'},
  action,actionMode:'Do',recentMemory:[],
  playerSpace:{location:'Hotel Room',surface:'bed',posture:'half-reclining',consciousness:'unconscious'},
  continuity:{playerName:'Kolt',carried:[],npcHeld:[]}
});
assert.equal(request.playerRecoveredNow,true);
assert.equal(request.playerSpace.consciousness,'awake');
assert.equal(request.mixedRoleplay,true);
assert.match(request.payload.instructions,/PLAYER RECOVERY/);
assert.match(request.payload.input,/Who goes there/);

const normStart=server.indexOf('function normalizeStory(');
const normEnd=server.indexOf('function dungeonOutcomeDrift(',normStart);
const guardStart=server.indexOf('function contradictoryPlayerState(');
const guardEnd=server.indexOf('async function enforceCommandOwnership(',guardStart);
const normalizeScope={clean:(v,n=500)=>String(v??'').trim().slice(0,n),
  isWeaponWarning:()=>false,removeRepeatedWeaponWarning:v=>v,encounterEnded:()=>false};
vm.runInNewContext(server.slice(helperStart,helperEnd)+'\n'+server.slice(normStart,normEnd)+'\n'+server.slice(guardStart,guardEnd)+
  '\nthis.normalize=normalizeStory;this.contradiction=contradictoryPlayerState;',normalizeScope);
const result=normalizeScope.normalize(JSON.stringify({
  narrative:'Claire braces her shoulder harder against the door.',
  line:'Enough games!',speaker:'Claire',
  dialogue:[{speaker:'Claire',text:'Kolt’s out cold—this one’s on me.'}],
  visualPrompt:'Claire holds a spray near the door.',
  playerSpace:{consciousness:'unconscious'}
}),{...request,allowed:[],recentUtterances:[],current:{speaker:'Claire'}});
assert.match(result.narrative,/Kolt says, “Who goes there/);
assert.match(result.narrative,/Kolt steadies their aim/);
assert.equal(normalizeScope.contradiction(result,request),true);

const physicalStart=client.indexOf('function locationChanged(');
const physicalEnd=client.indexOf('function mergePhysicalTableau(',physicalStart);
const shortStart=client.indexOf('function shortNarration(');
const shortEnd=client.indexOf('function playerActionLabel(',shortStart);
const clientScope={};
vm.runInNewContext(client.slice(physicalStart,physicalEnd)+'\n'+client.slice(shortStart,shortEnd)+
 '\nthis.physical=physicalTableau;this.short=shortNarration;',clientScope);
const state={nfPlayerSpace:{location:'Hotel Room',surface:'bed',consciousness:'unconscious'},
  nfMemories:[{action:'Do: *passes out*'},{action:'Do: *aiming p90 at the door*'}],relationships:[]};
assert.equal(clientScope.physical(state,{speaker:'Claire',text:'Kolt aims.'}).consciousness,'awake');
const compact=clientScope.short('Kolt says, “Who goes there? Answer or your head gets blown off” Kolt aims the P90. Claire moves aside and answers.');
assert.match(compact,/Claire moves aside/);
assert.match(css,/#nfActionComposer\{display:none!important\}/);

console.log('NightFall scene 270 mixed action, saved consciousness, and UI regression passed');