const {test}=require('node:test'),assert=require('node:assert/strict');
const P='../android/app/src/main/assets/',G=require(P+'game'),W=require(P+'worlds'),I=require(P+'immersion'),C=require(P+'catalog'),S=require(P+'simulation'),B=require(P+'combat-v2'),M=require(P+'movement'),V=require(P+'visual-gear');
function fresh(){const s=G.initial();s.world=W.newWorld('apocalypse',42);s.enemies=[];s.walls=[];s.x=0;s.z=0;S.init(s.world);return s;}
test('firearms use matching ammunition, conserve rounds, make realistic larger noise and preserve round count in saves',()=>{
 const s=fresh();Object.assign(globalThis,{WorldMovement:M,Simulation:S,Catalog:C});
 try{assert(C.grant(s,'servicePistol'));assert(C.equip(s,'servicePistol'));assert(C.grant(s,'carbineAmmo',4));assert.match(B.reload(s),/No matching/);
 assert(C.grant(s,'pistolAmmo',10));assert.match(B.reload(s),/8 \/ 8/);assert.equal(s.inventory.pistolAmmo,2);assert.equal(B.status(s).rounds,8);
 const shot=B.attack(s,{x:0,z:1},false,true);assert(shot.performed);assert(!shot.hit);assert.equal(B.status(s).rounds,7);
 const q=M.heard(s,{x:20,z:0});assert.equal(q.kind,'gunshot');assert(q.radius>24);assert.equal(M.heard(s,{x:40,z:0}),null);
 assert(B.validSave(s));const copy=JSON.parse(JSON.stringify(s));assert.equal(B.status(copy).rounds,7);assert(B.validSave(copy));
 assert.match(B.reload(s),/8 \/ 8/);assert.equal(s.inventory.pistolAmmo,1);assert(C.drop(s,'servicePistol'));assert.equal(s.inventory.pistolAmmo,9);assert.equal(B.data(s).loaded.servicePistol,0);
 }finally{delete globalThis.WorldMovement;delete globalThis.Simulation;delete globalThis.Catalog;}
});
test('bow and crossbow behavior stays unchanged, broken firearms cannot silently turn into fist attacks',()=>{
 const s=fresh();C.grant(s,'crossbow');C.equip(s,'crossbow');C.grant(s,'boltAmmo',3);assert.equal(B.reload(s),'Weapon loaded.');assert.equal(B.status(s).rounds,1);assert(B.attack(s,{x:0,z:1}).performed);assert.equal(B.status(s).rounds,0);assert.equal(s.inventory.boltAmmo,2);C.grant(s,'fieldCarbine');C.equip(s,'fieldCarbine');C.state(s).durability.fieldCarbine=0;assert.match(B.attack(s).text,/repair/);
});
test('save validation rejects impossible loaded rounds and unknown weapons',()=>{const s=fresh();B.data(s).loaded.servicePistol=9;assert(!B.validSave(s));B.data(s).loaded.servicePistol=8;assert(B.validSave(s));B.data(s).loaded.fake=1;assert(!B.validSave(s));});
test('firearm ammunition cannot be crafted from arbitrary materials or supplied in fantasy story worlds',()=>{const s=fresh();assert(!C.craft(s,'pistolAmmo'));s.world=W.newWorld('fantasy',99);assert(!C.grant(s,'servicePistol'));assert(!C.grant(s,'pistolAmmo'));});
test('animated contact and windup differ across weapon families and start/end cleanly',()=>{
 const ids=['knife','axe','spear',null,'servicePistol','fieldCarbine','longbow','crossbow'];
 const poses=ids.map(id=>V.strikePose(id,.62));assert.equal(new Set(poses.map(q=>q.family)).size,8);
 for(const id of ids){const a=V.strikePose(id,1),b=V.strikePose(id,.62),c=V.strikePose(id,0);assert.equal(a.blend,0);assert.equal(c.blend,0);assert(b.blend>.6);assert.equal(b.dirs.length,4);assert(b.dirs.flat().every(Number.isFinite));assert.notDeepEqual(V.strikePose(id,.83).dirs,b.dirs);}
 assert(V.strikePose('axe',.56,true).stance>V.strikePose('axe',.56,false).stance);assert(V.reloadPose('fieldCarbine',.5).blend>.9);assert(V.enemyPose(.5).pitch>0);assert.equal(V.enemyPose(.62,true).mode,'crawl');
});
test('real apocalypse rooms permit quiet crouching, swinging and attenuated footstep noise',()=>{
 const s=fresh(),O=require(P+'world-overhaul'),U=require(P+'world-playability');Object.assign(globalThis,{WorldOverhaul:O,WorldMovement:M,Immersion:I,Simulation:S,Catalog:C});
 try{const b=I.layout(s).buildings.find(b=>b.kind==='home');Object.assign(s,b.door);assert(I.enter(s,b));assert(O.location(s));assert(U.readyForCombat(s));assert(M.crouch(s));assert(S.init(s.world).stealth.active);M.movementNoise(s,.7);assert.equal(M.heard(s,s).kind,'crouch');assert(M.heard(s,s).radius<1.4);assert(B.attack(s).performed);}
 finally{for(const id of ['WorldOverhaul','WorldMovement','Immersion','Simulation','Catalog'])delete globalThis[id];}
});
