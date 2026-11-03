const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

// Regression: Ana is driving, orders Claire to shoot, and the story must not
// make Ana fire or have Claire turn her weapon on Ana without established cause.
const server=fs.readFileSync('server.mjs','utf8');
const client=fs.readFileSync('tls-v34.js','utf8');
const helperStart=server.indexOf('function inferPlayerSpace(');
const helperEnd=server.indexOf('// Built-in Conversation Generator',helperStart);
assert.ok(helperStart>0&&helperEnd>helperStart,'physical state helper functions present');
const requestStart=server.indexOf('function isWeaponWarning(');
const requestEnd=server.indexOf('function normalizeStory(',requestStart);
assert.ok(requestStart>0&&requestEnd>requestStart,'story request functions present');
const reqScope={process:{env:{}},console,clean:(v,n=500)=>String(v??'').trim().slice(0,n)};
// The production server imports this pure classifier; load the same helper into
// the isolated VM so the regression exercises real question handling.
const questionHelpers=fs.readFileSync('nightfall-answer-quality.mjs','utf8').replace(/^export /gm,'');
vm.runInNewContext(questionHelpers+'\nthis.classifyStoryQuestion=questionKind;',reqScope);
vm.runInNewContext(server.slice(helperStart,helperEnd)+'\n'+server.slice(requestStart,requestEnd)+'\nthis.make=storyGenerationRequest;this.tableau=tableauDrift;',reqScope);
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
const guardEnd=server.indexOf('async function enforceCommandOwnership(',guardStart);
assert.ok(guardStart>0&&guardEnd>guardStart,'server actor guard present');
const guardScope={};
vm.runInNewContext(server.slice(guardStart,guardEnd)+
  '\nthis.wrongActor=commandMisassignedToPlayer;this.friendlyFire=orderedNpcTurnsWeaponOnPlayer;this.whyMissing=whyResponseMissing;',guardScope);
const result=narrative=>({narrative,visualPrompt:''});
assert.equal(guardScope.wrongActor(result('Ana fires her rifle at the intruders.'),mixed),true);
assert.equal(guardScope.wrongActor(result('Claire fires at the intruders as Ana keeps driving.'),mixed),false);
assert.equal(guardScope.friendlyFire(result('Claire points her gun at Ana and says, "Make it count."'),mixed),true);
assert.equal(guardScope.friendlyFire(result('She directs it at Ana.'),mixed),true);
assert.equal(guardScope.friendlyFire(result('Claire points her rifle toward the pursuing intruders.'),mixed),false);
const bedQuestion=check('Do','Why are you in bed with me?',true,false);
assert.equal(bedQuestion.whyQuestion,true);
assert.equal(guardScope.whyMissing({
  line:'Stay still, Kolt. We might have a visitor soon, so I’m not moving until I know it’s safe.',
  dialogue:[]},bedQuestion),true,'an unrelated safety warning is not an answer to why she is in bed');
assert.equal(guardScope.whyMissing({
  line:'You passed out earlier, so I climbed into bed to keep you warm.',dialogue:[]},bedQuestion),
  false,'a concrete shared-bed explanation is accepted');
assert.equal(guardScope.whyMissing({line:'I do not know why I ended up here.',dialogue:[]},bedQuestion),
  false,'honest uncertainty is acceptable');
const prolonged=reqScope.make({...base,action:'Continue story',actionMode:'Do',
  current:{speaker:'Claire',label:'Hotel Room',text:'A scrape echoes in the hallway.'},
  ongoingEncounters:{intruders:{mentions:45,lastMentionAgo:1}}});
assert.equal(prolonged.exhaustedEncounter,'intruders','long conflicts survive the short context window');
assert.equal(prolonged.forceEncounterEnd,true,'a stalled conflict must end on the next story beat');
const postponed=reqScope.make({...base,action:'Why are you in bed with me?',actionMode:'Say',
  ongoingEncounters:{intruders:{mentions:45,lastMentionAgo:1}}});
assert.equal(postponed.forceEncounterEnd,false,'a direct question gets answered before pacing correction');
assert.equal(reqScope.tableau({narrative:'Claire walks to the door.',visualPrompt:'Claire stands by the door.',
  playerSpace:{}},{playerSpace:{surface:'bed',posture:'lying',covering:'one shared blanket over both people',
  contact:'cuddling closely',orientation:'lying together',companion:'Claire'},latestAction:'Continue story',
  protagonist:'Ana'}),true,'companion cannot teleport out of the shared blanket');

const loadStart=client.indexOf('function ongoingEncounterPressure(');
const loadEnd=client.indexOf('function contextFor(',loadStart);
assert.ok(loadStart>0&&loadEnd>loadStart,'persistent encounter tracker present');
const loadScope={};
vm.runInNewContext(client.slice(loadStart,loadEnd)+'\nthis.pressure=ongoingEncounterPressure;',loadScope);
const aiScenes=Object.fromEntries(Array.from({length:12},(_,i)=>['e'+i,
  {text:'The intruders are still fighting in the school hall.'}]));
const path=Object.keys(aiScenes).map(to=>({to}));
const pressure=loadScope.pressure({path,aiScenes,nfResolvedConflicts:[]},{scenes:{}});
assert.ok(pressure.intruders.mentions>=8);
assert.equal(pressure.intruders.lastMentionAgo,0);
aiScenes.end={text:'The intruders finally retreat; the attack is over.'};
path.push({to:'end'});
const ended=loadScope.pressure({path,aiScenes,nfResolvedConflicts:[]},{scenes:{}});
assert.ok(!ended.intruders||ended.intruders.mentions<8,'resolved encounters reset their pressure');
const streamRoute=server.slice(server.indexOf("app.post('/api/story-stream'"));
assert.ok(streamRoute.indexOf('await enforceCommandOwnership(')>=0&&
  streamRoute.indexOf('await enforceCommandOwnership(')<streamRoute.indexOf("kind:'visual'"),
  'the story must be validated before displaying its art');
const normalizedStart=server.indexOf('function normalizeStory(');
const normalizedEnd=server.indexOf('function dungeonOutcomeDrift(',normalizedStart);
const normalizedScope={
 clean:(v,n=500)=>String(v??'').trim().slice(0,n),
 cleanPlayerSpace:value=>value||{},
 sceneLocationChanged:()=>false,blanketTransported:()=>false,
 isWeaponWarning:()=>false,removeRepeatedWeaponWarning:value=>value,encounterEnded:()=>false
};
vm.runInNewContext(server.slice(normalizedStart,normalizedEnd)+'\nthis.normalize=normalizeStory;',normalizedScope);
const correctedAim=normalizedScope.normalize(JSON.stringify({
 narrative:"Claire braces against the hotel room door as the handle twists and wood begins to crack.",
 speaker:'Claire',line:'*grim determination* They are trying to break in.',
 dialogue:[{speaker:'Claire',text:'*grim determination* They are trying to break in.'}],
 visualPrompt:'Claire braces the door with pepper spray.'
}),{
 allowed:[],aimingOnly:true,latestAction:'*aiming at the door*',protagonist:'Kolt',
 recentUtterances:[],playerSpace:{},current:{speaker:'Claire'}
});
assert.match(correctedAim.narrative,/Kolt steadies their aim on the door/,'player aiming is acknowledged even when NPC acts');
assert.match(correctedAim.visualPrompt,/Kolt aims at the door/,'image prompt depicts player aim');
assert.equal(correctedAim.dialogue[0].text,'They are trying to break in.','NPC stage directions do not render as speech');
assert.equal(correctedAim.line,'','identical secondary NPC line is not duplicated');
assert.match(client,/actionEcho\.hidden=true/,'the app hides separate repeated player action captions');
const continuityUI=fs.readFileSync('nightfall-continuity.js','utf8');
assert.match(continuityUI,/Locked Important Facts/,'Memory drawer must support explicit fact locks');
assert.match(continuityUI,/nfDirectorFacts=\[\.\.\.latest,fact\]/,'Locked fact must persist with this save');
assert.match(client,/remembered:longTermRecall\.slice/,'Online generation receives recalled lifetime events');
assert.match(server,/rememberedEvents,playerSpace/,'Server passes recalled lifetime events to the story model');
console.log('NightFall NPC command, driver, actor ownership and friendly-fire regressions passed');
