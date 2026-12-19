const {test}=require('node:test'),assert=require('node:assert/strict');
const P='../android/app/src/main/assets/',G=require(P+'game'),Worlds=require(P+'worlds'),S=require(P+'simulation'),M=require(P+'map-scenery'),D=require(P+'world-decay');
function fresh(day){const s=G.initial();s.world=Worlds.newWorld('apocalypse',42);s.world.mapRoadVersion=2;M.configure(s.world.seed,2);S.init(s.world).hour=day*24;return s;}
test('road vegetation increases with real elapsed game days, remains deterministic and only develops on the road shoulders',()=>{
 const s=fresh(0);assert.equal(D.stage(s),0);assert.deepEqual(D.samples(s,2,8,8),[]);
 S.init(s.world).hour=7*24;const early=[];for(let i=5;i<11;i++)for(let j=5;j<11;j++)early.push(...D.samples(s,2,i,j));
 S.init(s.world).hour=180*24;const late=[];for(let i=5;i<11;i++)for(let j=5;j<11;j++)late.push(...D.samples(s,2,i,j));assert(late.length>early.length);assert(late.length>15);assert(late.every(q=>M.road(q.x,q.z,2,s.world.seed)<=M.roadWidth(2)+.16));assert.deepEqual(D.samples(s,2,8,8),D.samples(JSON.parse(JSON.stringify(s)),2,8,8));
});
test('unvisited structures deteriorate gradually; a player-built cabin is not degraded before it is constructed',()=>{const s=fresh(0);assert.deepEqual(D.initial(s,'old'),{wall:100,window:100});S.init(s.world).hour=180*24;const q=D.initial(s,'old');assert(q.wall<100&&q.window<100);assert(q.wall>=45&&q.window>=18);assert.deepEqual(D.initial(s,'old',true),{wall:100,window:100});});
test('entering an old untouched medical facility creates aging wall and window conditions in the real saved utility system',()=>{
 const E=require(P+'map-expedition'),I=require(P+'expedition-interior'),O=require(P+'world-overhaul'),W=require(P+'world-chunks');const s=fresh(120);s.world.sandbox=true;s.regions={};Object.assign(globalThis,{WorldExpedition:E,WorldExpeditionInterior:I,WorldOverhaul:O,WorldDecay:D,WorldMapScenery:M,WorldChunks:W,Simulation:S});
 try{assert(E.begin(s,2));s.enemies=[];const b=M.landmarks(2).find(b=>b.kind==='hospital');assert(E.relocate(s,b.door));assert(I.enter(s,b.id));const p=O.place(s).p;assert(p.window<100&&p.wall<100);const q=JSON.parse(JSON.stringify(s));assert(E.prepare(q));assert.equal(O.place(q).p.wall,p.wall);}
 finally{for(const k of ['WorldExpedition','WorldExpeditionInterior','WorldOverhaul','WorldDecay','WorldMapScenery','WorldChunks','Simulation'])delete globalThis[k];}
});
