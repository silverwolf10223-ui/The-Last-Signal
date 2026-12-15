(function(root){'use strict';
const node=typeof module!=='undefined',I=node?require('./immersion.js'):root.Immersion,G=node?require('./game.js'):root.Game;
const cache=new WeakMap(),N=73,lo=-18,step=.5,idx=(x,z)=>z*N+x,xy=(i)=>({x:lo+(i%N)*step,z:lo+Math.floor(i/N)*step});
function geometry(s){const l=I.layout(s),parts=root.Settlement?.parts(s)||[];return {wet:l.wet,buildings:l.buildings,parts:parts.filter(p=>!p.room&&['fence','gate','bench','bed'].includes(p.kind)&&!(p.kind==='gate'&&p.open)),walls:s.walls};}
function open(g,p){return Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=18&&Math.abs(p.z)<=18&&!(g.wet&&p.x>6)&&!g.buildings.some(b=>Math.abs(p.x-b.x)<b.w/2+.38&&Math.abs(p.z-b.z)<b.d/2+.38)&&!g.parts.some(b=>Math.abs(p.x-b.x)<b.w/2+.38&&Math.abs(p.z-b.z)<b.d/2+.38)&&!g.walls.some(w=>G.dist(p,w)<.9);}
function nearest(grid,target){let best=null,d=Infinity;for(const i of grid){const p=xy(i),v=G.dist(p,target);if(v<d){best=p;d=v;}}return best;}
function graph(s){const g=geometry(s),key=[s.world.genre,s.world.zone,g.walls.map(p=>p.x+','+p.z).join(';'),root.Settlement?.key(s)||0].join(':');const old=cache.get(s);if(old?.key===key)return old;const available=new Uint8Array(N*N),all=[];for(let i=0;i<available.length;i++)if(open(g,xy(i))){available[i]=1;all.push(i);}
const start=nearest(all,g.buildings.find(b=>b.kind==='home')?.door||{x:0,z:0}),seen=new Uint8Array(N*N),walk=[];if(start){const j=idx(Math.round((start.x-lo)/step),Math.round((start.z-lo)/step));seen[j]=1;walk.push(j);for(let k=0;k<walk.length;k++){const a=walk[k],x=a%N,z=Math.floor(a/N);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=x+dx,v=z+dz;if(u<0||u>=N||v<0||v>=N)continue;const j=idx(u,v);if(seen[j]||!available[j])continue;const p=xy(a),q=xy(j);if(!open(g,{x:(p.x+q.x)/2,z:(p.z+q.z)/2}))continue;seen[j]=1;walk.push(j);}}}const result={key,g,walk,seen};cache.set(s,result);return result;}
function reachable(s,p){const a=graph(s),x=Math.round((p.x-lo)/step),z=Math.round((p.z-lo)/step);return x>=0&&z>=0&&x<N&&z<N&&!!a.seen[idx(x,z)]&&open(a.g,p);}
function point(s,p){if(reachable(s,p))return {x:p.x,z:p.z};return nearest(graph(s).walk,p)||{x:p.x,z:p.z};}
function contact(s){return point(s,{x:-2,z:-2});}
function mission(s){return point(s,{x:s.world.zone%2?8:-8,z:s.world.zone%3===0?7:-7});}
function protectedPoints(s){const out=[contact(s),mission(s),...I.layout(s).buildings.map(b=>b.door)];const local=s.world.living?.regions?.[s.world.zone];if(local)out.push(...local.sites,local.person);return out;}
function protectedPlacement(s,p){if(p.room)return false;return protectedPoints(s).some(a=>Math.abs(a.x-p.x)<p.w/2+1.35&&Math.abs(a.z-p.z)<p.d/2+1.35);}
function repair(s){if(I.room(s))return;for(const e of s.enemies)if(e.hp>0&&!reachable(s,e))Object.assign(e,point(s,e));for(const o of s.objects)if(!reachable(s,o))Object.assign(o,point(s,o));const l=s.world.living?.regions?.[s.world.zone];if(l){for(const a of [...l.sites,l.person])if(!reachable(s,a))Object.assign(a,point(s,a));}if(!reachable(s,s))Object.assign(s,point(s,s));}
const api={reachable,point,contact,mission,protectedPlacement,repair};if(node)module.exports=api;else root.WorldAccess=api;
})(globalThis);