(function(root){'use strict';
const node=typeof module!=='undefined',S=node?require('./simulation.js'):root.Simulation,M=node?require('./map-scenery.js'):root.WorldMapScenery,W=node?require('./world-chunks.js'):root.WorldChunks;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),day=s=>Math.floor(S.init(s.world).hour/24);
function stage(s){const d=day(s);return d>=180?4:d>=90?3:d>=30?2:d>=7?1:0;}
function initial(s,key,owned=false){if(owned)return {wall:100,window:100};const d=day(s);if(d<=30)return {wall:100,window:100};let n=s.world.seed|0;for(const c of key)n=Math.imul(n,31)+c.charCodeAt(0)|0;const wear=clamp((d-30)/3,0,48),r=W.hash(n,37,s.world.seed),v=W.hash(n,91,s.world.seed);return {wall:Math.max(45,100-Math.floor(wear*(.35+r*.6))),window:Math.max(18,100-Math.floor(wear*(.65+v*.95)))};}
function samples(s,map,i,j){const level=stage(s);if(!level||s.world.genre!=='apocalypse'||!Number.isInteger(i)||!Number.isInteger(j))return [];const seed=(s.world.seed^(map+3)*7169^(map<0?s.world.zone*949:0))|0,span=W.SIZE,width=map<0?1.5:M.roadWidth(map),out=[];
 for(let k=0;k<96;k++){let x=i*span+W.hash(i*113+k,j,seed+951)*span,z=j*span+W.hash(i,j*87+k,seed-331)*span;if(map<0&&(Math.abs(x)>45||Math.abs(z)>45)||Math.max(Math.abs(x),Math.abs(z))>4998)continue;
 const road=map<0?Math.min(Math.abs(x),Math.abs(z+4)):M.road(x,z,map,s.world.seed);if(road>width+.16||road<width*(level===1?.72:level===2?.47:level===3?.25:.14))continue;
 const roll=W.hash(i+13*k,j-7*k,seed+41),density=(level===1?.30:level===2?.52:level===3?.72:.90)*(map===1?.48:1);if(roll>density)continue;
 const growth=W.hash(i+j,k,seed-79);out.push({x,z,height:(.10+level*.045)*(.65+growth*.7),width:.15+growth*.18,angle:growth*Math.PI*2,shade:map===1?2:Math.floor(growth*2)});
 }return out;}
const api={day,stage,initial,samples};if(node)module.exports=api;else root.WorldDecay=api;
})(globalThis);
