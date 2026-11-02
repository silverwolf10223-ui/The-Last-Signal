const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');

async function check(sourceName){
  const text=fs.readFileSync(sourceName,'utf8');
  const begin=text.indexOf('async function enforceCommandOwnership(');
  const end=text.indexOf("app.post('/api/story'",begin);
  assert.ok(begin>0&&end>begin,sourceName+' must contain server validation');
  const quality=fs.readFileSync('nightfall-answer-quality.mjs','utf8').replace(/^export\s+/gm,'');
  const stale={speaker:'Claire',line:"Stay close. I'm stopping whoever's out there—no matter what.",
    dialogue:[{speaker:'Claire',text:"Stay close. I'm stopping whoever's out there—no matter what."}],narrative:'Claire keeps watch on the door.'};
  const corrected={speaker:'Claire',line:"Someone is rattling the handle. I don't know who they are.",
    dialogue:[{speaker:'Claire',text:"Someone is rattling the handle. I don't know who they are."}],narrative:'Claire checks the lock without opening the door.'};
  let retries=0,receivedPrompt='';
  const scope={
    console:{warn(){}},
    client:{responses:{async create(payload){retries++;receivedPrompt=payload.instructions;
      return {output_text:JSON.stringify(corrected)};}}},
    normalizeStory:JSON.parse,
    spatialDrift:()=>false,tableauDrift:()=>false,encounterEnded:()=>true,
    commandMisassignedToPlayer:()=>false,aimingFiredByPlayer:()=>false,
    orderedNpcTurnsWeaponOnPlayer:()=>false,whyResponseMissing:()=>false,
    dungeonOutcomeDrift:()=>false
  };
  vm.runInNewContext(quality+'\n'+text.slice(begin,end)+'\nthis.validate=enforceCommandOwnership;',scope);
  const source={questionKind:'situation',spokenRecipient:'Claire',protagonist:'Kolt',
    priorScene:{text:'The hotel door handle rattles violently.'},payload:{instructions:'BASE',input:'INPUT'}};
  const result=await scope.validate(stale,source);
  assert.equal(result.line,corrected.line);
  assert.equal(retries,1,'one corrective retry only');
  assert.match(receivedPrompt,/WHAT IS GOING ON/);
  assert.deepEqual(stale.dialogue.map(d=>d.text),["Stay close. I'm stopping whoever's out there—no matter what."],
    'failed draft is never mutated into a fake answer');
  scope.client.responses.create=async()=>({output_text:JSON.stringify(stale)});
  const rescued=await scope.validate(stale,source);
  assert.match(rescued.line,/door handle/i,'an observed door clue allows a grounded answer, not another slogan');
  assert.equal(rescued.dialogue[0].speaker,'Claire');
  await assert.rejects(scope.validate(stale,{...source,priorScene:{text:'A quiet room with no observable incident.'}}),
    /AI could not respect the requested player action/,
    'when the scene has no supporting evidence, the validator must not fabricate an event');
  console.log('PASS: '+sourceName+' retries once, falls back only to observed facts, otherwise rejects');
}

(async()=>{await check('server.mjs');})()
  .catch(err=>{console.error(err);process.exitCode=1;});
