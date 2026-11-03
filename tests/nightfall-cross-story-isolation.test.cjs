const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const client=fs.readFileSync('tls-v34.js','utf8');
const server=fs.readFileSync('server.mjs','utf8');
const memory=fs.readFileSync('nightfall-memory.js','utf8');
const visuals=fs.readFileSync('tls-v35-visuals.js','utf8');
const index=fs.readFileSync('index.html','utf8');

const start=client.indexOf('  function locationChanged(');
const end=client.indexOf('  function ongoingEncounterPressure(',start);
assert.ok(start>0&&end>start,'physical-state helpers must be present');
const scope={};
vm.runInNewContext(client.slice(start,end)+
  '\nthis.physical=physicalTableau;this.merge=mergePhysicalTableau;'+
  'this.authorized=blanketAuthorized;this.changed=locationChanged;',scope);

const hotel={label:'Hotel Room',speaker:'Claire',text:'Claire and Kolt share the hotel blanket.'};
const rooftop={label:'Rooftop Garden, Downtown Ruins',speaker:'Claire',playerAction:'Do you know what happened to our principal?',
 text:'Claire scans the city skyline.'};
const highschool={
 nfPlayerSpace:{location:'Hotel Room',surface:'bed',covering:'one shared blanket over both people',
   companion:'Claire',contact:'sharing blanket'},
 aiScenes:{hotel,roof:rooftop},path:[{from:'hotel',to:'roof'}],
 nfMemories:[{action:'Do: *gets in bed under blanket*',result:'Claire joins Kolt under the hotel blanket.'},
   {action:'Say: Do you know what happened to our principal?',result:'Claire looks at the skyline.'}],
 items:[]
};
const highschoolBefore=JSON.stringify(highschool);
const highschoolResult=scope.physical(highschool,rooftop);
assert.equal(highschoolResult.covering,'none','hotel blanket must be removed on rooftop transition');
assert.equal(highschoolResult.companion,'Claire','fix must not erase the correct companion');
assert.equal(scope.authorized(highschool,rooftop),false,'old hotel blanket action is not portable ownership');
assert.equal(JSON.stringify(highschool),highschoolBefore,'normalizing must not mutate the saved run');

const alley={label:'Academy Entrance - Rainy Alley',speaker:'Classmate',text:'The Classmate laughs at Kolt.'};
const romance={
 nfPlayerSpace:{location:alley.label,covering:'one shared blanket over both people',companion:'Classmate'},
 aiScenes:{alley},path:[{from:'alley',to:'alley'}],
 nfMemories:[{action:'Do: *puts hands on her hips*',result:'The Classmate smiles.'}],
 items:[]
};
assert.equal(scope.physical(romance,alley).covering,'none','a shared blanket invented in a rainy alley must not persist');
assert.equal(scope.authorized(romance,alley),false,'unowned outside bedding must be rejected');
assert.equal(romance.nfPlayerSpace.companion,'Classmate','romance state must retain its own NPC');
assert.equal(highschool.nfPlayerSpace.companion,'Claire','highschool state must remain separate');

const legitimate={...highschool,path:[],nfPlayerSpace:{covering:'one shared blanket over both people'},
 nfMemories:[{action:'Do: *pulls blanket over us*',result:'They share a blanket.'}]};
assert.match(scope.physical(legitimate,hotel).covering,/blanket/,'hotel bedding intentionally established by player persists');
const owned={...romance,items:[{name:'Travel Blanket',qty:1}]};
assert.equal(scope.authorized(owned,alley),true,'an owned blanket remains available outdoors');
const merged=scope.merge(highschool.nfPlayerSpace,{location:rooftop.label,covering:'one shared blanket over both people'},{
 fromLabel:hotel.label,toLabel:rooftop.label,action:'Walk upstairs',allowBlanket:false
});
assert.equal(merged.covering,'none','the new scene must not inherit blankets without a transport action');
assert.equal(merged.surface,'unknown','the hotel bed must not become rooftop furniture');
assert.equal(merged.location,rooftop.label);
const carried=scope.merge(highschool.nfPlayerSpace,{location:rooftop.label,covering:'one shared blanket over both people'},{
 fromLabel:hotel.label,toLabel:rooftop.label,action:'Carry the blanket up the stairs',allowBlanket:true
});
assert.match(carried.covering,/blanket/,'explicit carry action permits a genuine portable blanket');

const svStart=server.indexOf('function sceneLocationChanged(');
const svEnd=server.indexOf('function recoverPhysicalDetails(',svStart);
assert.ok(svStart>0&&svEnd>svStart,'server drift helpers must exist');
const serverScope={clean:(v,max=500)=>String(v??'').trim().slice(0,max)};
vm.runInNewContext(server.slice(svStart,svEnd)+'\nthis.invalid=unauthorizedBlanket;this.relocated=unearnedRelocation;',serverScope);
const source={current:hotel,playerSpace:{location:hotel.label,covering:'one shared blanket over both people'},
 latestAction:'What do you think we should do?',blanketAuthorized:true};
assert.equal(serverScope.invalid({label:rooftop.label,
 narrative:'Claire pulls the blanket closer and looks over the skyline.',visualPrompt:'Claire under a blanket'},source),true,
 'server must catch blanket after unannounced relocation');
assert.equal(serverScope.invalid({label:alley.label,narrative:'The Classmate wraps a shared blanket around Kolt.'},
 {current:alley,playerSpace:{location:alley.label,covering:'none'},latestAction:'Kiss her',blanketAuthorized:false}),true,
 'server must reject newly invented outdoor bedding');
assert.equal(serverScope.invalid({label:hotel.label,narrative:'Claire tucks the shared blanket around Kolt.'},source),false,
 'known hotel blanket remains valid while in the room');
assert.equal(serverScope.invalid({label:rooftop.label,narrative:'Kolt carries the blanket from the hotel up the stairs.'},
 {...source,latestAction:'Carry the blanket with me'}),false,
 'explicitly transporting an existing blanket must be allowed');
assert.equal(serverScope.relocated({label:rooftop.label,
 narrative:'Claire pulls the blanket closer while looking toward the distant skyline.'},source),true,
 'a spoken question must not instantly teleport the story from hotel to rooftop');
assert.equal(serverScope.relocated({label:rooftop.label,narrative:'Kolt and Claire climb the stairs to the rooftop.'},source),false,
 'an on-page physical journey can legitimately change the setting');
assert.equal(serverScope.relocated({label:rooftop.label,narrative:'Claire scans the rooftop.'},
 {...source,latestAction:'Walk upstairs with Claire'}),false,
 'player-approved travel can change the setting');
assert.match(server,/const relocationError=unearnedRelocation\(result,source\)/,
 'server must validate location jumps before committing a scene');

assert.match(server,/const coveringError=unauthorizedBlanket\(result,source\)/,
 'the provider correction path must invoke the prop guard');
assert.match(server,/CURRENT SAVE OBJECT CHECK/,'story AI receives per-save prop rules');
assert.match(client,/blanketAuthorized:blanketAuthorized\(p,s\)/,
 'online story requests must carry physical item provenance');


const imageStart=visuals.indexOf('function currentRunKey(');
const imageEnd=visuals.indexOf('function accessCode(',imageStart);
assert.ok(imageStart>0&&imageEnd>imageStart,'per-run image keys must be available');
const visualScope={activeSlotId:'run-highschool',
  getSlot:id=>({name:id==='run-highschool'?'Highschool Powerhouse':'Romance'})};
vm.runInNewContext(visuals.slice(imageStart,imageEnd)+
 '\nthis.sceneKey=sceneKey;this.title=currentRunTitle;',visualScope);
const sameWorld={id:'nightfall-my-life',title:'My Life'};
const sameOpening={title:'Age 18',label:'School',text:'The first day'};
const firstArtKey=visualScope.sceneKey(sameWorld,'start',sameOpening,{count:0});
assert.equal(visualScope.title(sameWorld),'Highschool Powerhouse');
visualScope.activeSlotId='run-romance';
assert.equal(visualScope.title(sameWorld),'Romance');
const secondArtKey=visualScope.sceneKey(sameWorld,'start',sameOpening,{count:0});
assert.notEqual(firstArtKey,secondArtKey,'two save slots with the same world and initial scene cannot share cached art');
assert.match(client,/story:selectedRunTitle\(w\)/,'story AI must receive unique save names');
assert.match(visuals,/story:currentRunTitle\(w\)/,'art AI must receive unique save names');

assert.match(memory,/idx\.getAll\(IDBKeyRange\.only\(run\)\)/,
 'long-term memory queries must filter by the precise saved run');
assert.match(memory,/capture\(world,state,slotId\)/,'event capture must identify its save slot');
assert.match(index,/SLOT_PREFIX\+activeSlotId/,'game save writes must target the selected slot');
console.log('NightFall scene/blanket state and independent-save isolation regressions passed');
