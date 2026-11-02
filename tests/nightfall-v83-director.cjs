const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.existsSync('server.mjs')?'server.mjs':'nightfall-release/web/server.mjs';
const code=fs.readFileSync(source,'utf8');
const helpersStart=code.indexOf('function inferPlayerSpace(');
const helpersEnd=code.indexOf('// Built-in Conversation Generator',helpersStart);
assert.ok(helpersStart>0&&helpersEnd>helpersStart,'server physical state helpers present');
const start=code.indexOf('function isWeaponWarning(');
const end=code.indexOf('function normalizeStory(',start);
assert.ok(start>0&&end>start,'server story request block not found');
const scope={process:{env:{}},clean:(value,n)=>typeof value==='string'?value.trim().slice(0,n):'',console};
const answerQuality=fs.readFileSync('nightfall-answer-quality.mjs','utf8').replace(/^export\s+/gm,'');
vm.runInNewContext(answerQuality+'\nconst classifyStoryQuestion=questionKind;\n'+code.slice(helpersStart,helpersEnd)+'\n'+code.slice(start,end)+'\nthis.generate=storyGenerationRequest;',scope);
const base={story:'NightFall',genre:'Apocalypse',hero:'Ana',scene:'wave-70',
  current:{text:'Intruders keep calling in reinforcements.',speaker:'Claire',label:'School hall'},
  continuity:{playerName:'Ana',carried:[{name:'silver handgun',quantity:1}],npcHeld:[]},recentMemory:[]};
const directed=scope.generate({...base,action:'The intruders have no remaining forces; end the attack.',
  actionMode:'Direct',direction:'The intruders have no remaining forces; end the attack.',
  directorFacts:['The bridge is destroyed.']});
assert.match(directed.payload.instructions,/DIRECTOR MODE IS NOT A PLAYER ACTION/);
assert.match(directed.payload.input,/DIRECTOR COMMAND, IMMEDIATE AND PERMANENT/);
assert.match(directed.payload.input,/bridge is destroyed/);
assert.match(directed.payload.input,/"playerMode":"DIRECTOR CHANGE"/);
const spoken=scope.generate({...base,action:'Claire, unload the rifle',actionMode:'Say'});
assert.equal(spoken.isSpokenTurn,true);
assert.match(spoken.payload.instructions,/SPEECH TURN ROLE LOCK/);
const physical=scope.generate({...base,action:'*I aim the rifle*',actionMode:'Do'});
assert.equal(physical.isSpokenTurn,false);
assert.match(physical.payload.instructions,/A weapon being aimed is not a shot/);
console.log('NightFall Director, Say and Do request contracts passed');
