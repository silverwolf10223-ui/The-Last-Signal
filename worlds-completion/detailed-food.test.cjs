const {test}=require('node:test'),assert=require('node:assert/strict');
const P='../android/app/src/main/assets/',G=require(P+'game'),Worlds=require(P+'worlds'),S=require(P+'simulation'),C=require(P+'catalog'),V=require(P+'survival'),I=require(P+'immersion'),E=require(P+'map-expedition'),M=require(P+'map-scenery'),W=require(P+'world-chunks'),R=require(P+'expedition-interior'),O=require(P+'world-overhaul'),F=require(P+'world-pantry');
Object.assign(globalThis,{Simulation:S,Catalog:C,Survival:V,WorldExpedition:E,WorldExpeditionInterior:R,WorldMapScenery:M,WorldChunks:W,WorldOverhaul:O,WorldPantry:F});
function fresh(){const s=G.initial();s.world=Worlds.newWorld('apocalypse',42);s.world.sandbox=true;s.world.mapRoadVersion=2;s.regions={};S.init(s.world);s.enemies=[];return s;}
function house(s){const b=I.layout(s).buildings.find(b=>b.kind==='home');assert(b);Object.assign(s,b.door);assert(I.enter(s,b));assert(V.cooking(s));}
test('sealed cans require a real tool, opened food becomes perishable and never duplicates',()=>{
 const s=fresh();C.grant(s,'canBeans');assert(!F.openCan(s,'canBeans'));C.grant(s,'canOpener');assert(F.openCan(s,'canBeans'));assert.equal(s.inventory.canBeans,0);assert.equal(s.inventory.openedBeans,1);assert.equal(V.fresh(s,'openedBeans'),24);assert(!F.openCan(s,'canBeans'));S.init(s.world).hour+=25;V.onHour(s);assert.equal(s.inventory.openedBeans,0);assert.equal(s.inventory.spoiledFood,1);
});
test('individual recipe inputs and cookware are required, cooking consumes exact quantities and improves meal freshness',()=>{
 const s=fresh();for(const id of ['rawMeat','potato','carrot','water'])C.grant(s,id,2);assert(!F.cook(s,'meatStew'));house(s);assert(!F.cook(s,'meatStew'));C.grant(s,'cookingPot');const before=s.inventory.water;assert(F.cook(s,'meatStew'));assert.equal(s.inventory.rawMeat,1);assert.equal(s.inventory.potato,1);assert.equal(s.inventory.water,before-1);assert.equal(s.inventory.meatStew,1);assert.equal(V.fresh(s,'meatStew'),18);S.init(s.world).hour+=13;assert(!F.cook(s,'meatStew'));assert(V.valid(s));
});
test('loot changes only kitchen and store suppliers; it is deterministic, varied and does not alter military or hospital loot',()=>{
 const s=fresh(),basic=[['food',2],['water',1]];const a=F.loot(s,'kitchen1','home','cupboard',basic),b=F.loot(s,'kitchen1','home','cupboard',basic);assert.deepEqual(a,b);assert.deepEqual(basic,[['food',2],['water',1]]);assert(a.some(([id])=>!['food','water'].includes(id)));assert.deepEqual(F.loot(s,'a','military','armory',basic),basic);assert.deepEqual(F.loot(s,'a','hospital','medcabinet',basic),basic);assert(new Set(Array.from({length:25},(_,i)=>JSON.stringify(F.loot(s,'k'+i,'store','shelf',basic)))).size>5);
});
test('prepared food retains its original expiry when stored outside the pack',()=>{
 const s=fresh();C.grant(s,'tunaPasta');V.sync(s);const items={},batches={};S.init(s.world).hour+=12;assert(V.transferExternal(s,items,batches,'tunaPasta',true));S.init(s.world).hour+=2;assert(V.transferExternal(s,items,batches,'tunaPasta',false));assert.equal(V.fresh(s,'tunaPasta'),4);assert(V.valid(s));
});
