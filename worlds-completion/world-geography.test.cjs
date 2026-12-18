const {test}=require('node:test'),assert=require('node:assert/strict');
const P='../android/app/src/main/assets/',M=require(P+'map-scenery'),W=require(P+'world-chunks'),T=require(P+'expedition-threats'),J=require(P+'map-journey'),G=require(P+'game'),Worlds=require(P+'worlds'),E=require(P+'map-expedition'),I=require(P+'expedition-interior');
test('new sparse roads curve smoothly and preserve legacy world geography',()=>{
 const seed=991;M.configure(seed,1);const original=M.generate(0,32,17,seed);assert.equal(M.road(576,96,0,seed),0);
 M.configure(992,2);assert.deepEqual(M.generate(0,32,17,seed),original);assert(M.roadLine(0,true,384,992));assert(!M.roadLine(0,true,576,992));
 const center=M.roadCenter(0,true,192,96,992);assert(Math.abs(center-192)>10);assert.equal(M.roadCenter(0,true,192,0,992),192);assert.equal(M.roadCenter(0,true,192,192,992),192);
 assert(M.road(center,96,0,992)<1e-9);assert(M.road(576,96,0,992)>64);assert(Math.abs(M.roadCenter(0,true,192,191.9,992)-M.roadCenter(0,true,192,192.1,992))<.01);
});
test('city clusters have materially more buildings and zombies than rural outskirts',()=>{
 const seed=993;M.configure(seed,2);let urban=0,rural=0;for(let i=5;i<=11;i++)for(let j=5;j<=11;j++)urban+=M.generate(2,i,j,seed).buildings.length;for(let i=50;i<=56;i++)for(let j=50;j<=56;j++)rural+=M.generate(2,i,j,seed).buildings.length;
 assert(urban>rural*4&&urban>=25);assert(['forest','farm','village','hill'].includes(M.theme(2,50,50,seed)));
 assert.equal(T.kindAt(2,8,8,seed,.98),'runner');assert.notEqual(T.kindAt(2,50,50,seed,.98),'runner');
 let core=0,outer=0;for(let i=4;i<=12;i++)for(let j=4;j<=12;j++)core+=T.defs(2,i,j,seed).length;for(let i=50;i<=58;i++)for(let j=50;j<=58;j++)outer+=T.defs(2,i,j,seed).length;assert(core>outer*1.5);
});
test('long highways have rare stable fuel stops, clear roads and accessible entrances',()=>{
 const seed=994;M.configure(seed,2);let stations=0;
 for(let map=0;map<=1;map++){for(let i=16;i<112;i++)for(let j=16;j<112;j++){if(!M.roadLine(map,true,i*W.SIZE,seed)||!M.roadLine(map,false,j*W.SIZE,seed))continue;
  const q=M.generate(map,i,j,seed);for(const b of q.buildings.filter(b=>b.kind==='gas'&&!b.landmark)){assert(M.road(b.x,b.z,map,seed)>b.w/2+M.roadWidth(map));assert.deepEqual(q,M.generate(map,i,j,seed));assert(J.arrival(map,seed,b.door));stations++;}
 }}
 assert(stations>1);
 for(let i=8;i<18;i++)for(let j=0;j<12;j++)for(const p of M.roadPaint(0,i,j,seed))assert(M.road(p.x,p.z,0,seed)<=M.roadWidth(0)+.001);
});
test('new saved worlds retain their geography when restoring a different world',()=>{
 const s=G.initial();s.world=Worlds.newWorld('apocalypse',995);s.world.sandbox=true;s.world.mapRoadVersion=2;s.regions={};assert(E.begin(s,2));
 assert.equal(M.version(s.world.mapJourney.seed),2);const copy=JSON.parse(JSON.stringify(s));M.configure(996,1);assert(E.prepare(copy));assert.equal(M.version(copy.world.mapJourney.seed),2);
 assert(!M.roadLine(2,true,4*M.roadPeriod(2),copy.world.mapJourney.seed));const b=M.landmarks(2).find(b=>b.kind==='hospital');assert(I.lookup(2,copy.world.mapJourney.seed,b.id));
});
