import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const server=fs.readFileSync(new URL('../server.mjs',import.meta.url),'utf8');
const phone=fs.readFileSync(new URL('../tls-v34.js',import.meta.url),'utf8');
function excerpt(text,start,end){
 const a=text.indexOf(start),b=text.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a,'continuity functions found');
 return text.slice(a,b);
}
const s=vm.runInNewContext("const clean=(value,limit)=>typeof value==='string'?value.trim().slice(0,limit):'';\n"+
 excerpt(server,'function inferPlayerSpace(','function spatialDrift(')+
 '\n;({recoverPhysicalDetails,cleanPlayerSpace,unearnedRelocation})');
const p=vm.runInNewContext(excerpt(phone,'function locationChanged(','function ongoingEncounterPressure(')+'\n;({physicalTableau})');
const bedroom={scene:'1',location:'Bedroom',result:'The two are cuddling under a blanket.'};
const rooftop={label:'Academy Rooftop Garden',text:'Mira watches the rain from the railing.',speaker:'Mira'};
test('server never restores bedding or contact from another room or untagged old memories',()=>{
 const current=s.cleanPlayerSpace({location:rooftop.label});
 for(const old of [bedroom,{result:bedroom.result}]){
  const result=s.recoverPhysicalDetails(current,rooftop,[old]);
  assert.equal(result.covering,'unknown');assert.equal(result.contact,'unknown');
 }
 const sameRoom=s.recoverPhysicalDetails(s.cleanPlayerSpace({location:'Bedroom'}),{label:'Bedroom',text:'Mira asks a question.',speaker:'Mira'},[bedroom]);
 assert.match(sameRoom.covering,/blanket/);
});
test('phone discards stale pose from previous location and does not re-infer it from history',()=>{
 const state={nfPlayerSpace:{location:'Bedroom',surface:'bed',covering:'one shared blanket over both people',contact:'cuddling closely',wardrobe:'school uniform'},nfMemories:[bedroom],aiScenes:{}};
 const result=p.physicalTableau(state,rooftop);
 assert.equal(result.location,rooftop.label);assert.notEqual(result.surface,'bed');
 assert.equal(result.covering,'none');assert.notEqual(result.contact,'cuddling closely');
 assert.equal(result.wardrobe,'school uniform');
});
test('talking about another room or an NPC leaving does not relocate the player',()=>{
 const source={current:{label:'Bedroom'},protagonist:'Kolt',isSpokenTurn:true,latestAction:'Can you walk to the kitchen?'};
 assert.equal(s.unearnedRelocation({label:'Kitchen',narrative:'Mira walks to the kitchen.'},source),true);
 assert.equal(s.unearnedRelocation({label:'Bedroom',narrative:'Mira walks to the kitchen.'},source),false);
 assert.equal(s.unearnedRelocation({label:'Bedroom',playerSpace:{location:'Kitchen'}},source),true);
 assert.equal(s.unearnedRelocation({label:'Kitchen',narrative:'Kolt walks into the kitchen.'},{...source,isSpokenTurn:false,latestAction:'Walk to the kitchen'}),false);
 assert.equal(s.unearnedRelocation({label:'Kitchen',narrative:'The scene changes.'},{...source,isDirectorTurn:true}),false);
});
