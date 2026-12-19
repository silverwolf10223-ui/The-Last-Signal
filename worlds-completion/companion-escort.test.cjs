const {test}=require('node:test'),assert=require('node:assert/strict');
const P='../android/app/src/main/assets/',G=require(P+'game'),Worlds=require(P+'worlds'),S=require(P+'simulation'),C=require(P+'catalog'),M=require(P+'map-scenery'),W=require(P+'world-chunks'),E=require(P+'map-expedition'),I=require(P+'expedition-interior'),A=require(P+'expedition-content'),O=require(P+'world-overhaul'),N=require(P+'npc-life'),F=require(P+'world-escort');
Object.assign(globalThis,{WorldExpedition:E,WorldExpeditionInterior:I,WorldMapScenery:M,WorldChunks:W,WorldExpeditionContent:A,WorldOverhaul:O,Simulation:S,Catalog:C,NPCLife:N,WorldEscort:F});
function fresh(){const s=G.initial();s.world=Worlds.newWorld('apocalypse',42);s.world.sandbox=true;s.world.mapRoadVersion=2;s.regions={};M.configure(s.world.seed,2);S.init(s.world);assert(E.begin(s,2));s.enemies=[];const n=s.world.hidden[0];n.found=true;n.age=25;n.trust=10;const p=S.person(s.world,n.id);p.age=25;S.init(s.world).companion=n.id;return {s,n};}
function walk(s,target){assert(E.relocate(s,target));s.enemies=[];}
test('companion has real persistent distinct coordinates and follows movement rather than teleporting beside player',()=>{
 const {s,n}=fresh(),a=F.followers(s)[0];assert(a&&a.id===n.id&&Math.hypot(a.x-s.x,a.z-s.z)>.6);let q;
 for(let i=0;i<16;i++){const p={x:s.x+Math.sin(i*Math.PI/8)*9,z:s.z+Math.cos(i*Math.PI/8)*9};if(!E.blocked(s,p.x,p.z)&&F.line(s,s,p)){q=p;break;}}assert(q);walk(s,q);
 const before=F.followers(s)[0];assert.deepEqual({x:before.x,z:before.z},{x:a.x,z:a.z});assert(!N.near(s,n.id));assert(!O.flirt(s,n.id));F.tick(s,.1);
 const after=F.followers(s)[0];assert(Math.hypot(after.x-before.x,after.z-before.z)<.5);for(let i=0;i<100;i++)F.tick(s,.1);assert(N.near(s,n.id));assert(O.flirt(s,n.id));assert(!O.flirt(s,n.id));assert(F.valid(s));
 const copy=JSON.parse(JSON.stringify(s));assert(E.prepare(copy));const restored=F.followers(copy)[0];assert.deepEqual({x:restored.x,z:restored.z},{x:F.followers(s)[0].x,z:F.followers(s)[0].z});assert(F.valid(copy));
});
test('companion uses same physical building floor, cannot interact through a wall, and disappears if deceased',()=>{
 const {s,n}=fresh(),b=M.landmarks(2).find(b=>b.kind==='hospital');walk(s,b.door);assert(I.enter(s,b.id));s.enemies=[];const a=F.followers(s)[0];assert(a&&!I.blocked(s,a.x,a.z));assert(F.valid(s));assert(!O.eligible(s,n.id));const c=I.current(s);assert(c);S.person(s.world,n.id).alive=false;assert.deepEqual(F.followers(s),[]);assert(!O.flirt(s,n.id));
});
test('companion support requires actual local range, spends NPC health and can be withdrawn when injured',()=>{
 const {s,n}=fresh(),q=F.followers(s)[0],e={x:q.x+.1,z:q.z,hp:60,nfInside:null};const before=N.entry(s,n.id).a.hp;assert(N.support(s,e)>0);assert(N.entry(s,n.id).a.hp<before);assert.equal(N.support(s,{x:s.x+20,z:s.z+20,hp:60}),0);N.entry(s,n.id).a.hp=0;assert.deepEqual(F.followers(s),[]);
});
test('escort history validation rejects impossible coordinates and preserves old saves',()=>{const {s,n}=fresh();assert(F.valid(s));F.followers(s);assert(F.valid(s));s.world.escort.people[n.id].x=9999;assert(!F.valid(s));});
