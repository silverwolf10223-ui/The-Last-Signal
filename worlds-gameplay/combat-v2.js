(function(root){'use strict';
const G=typeof module==='undefined'?root.Game:require('./game.js'),C=typeof module==='undefined'?root.Catalog:require('./catalog.js'),I=typeof module==='undefined'?root.Immersion:require('./immersion.js');
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const ranged={crossbow:'boltAmmo',lastLight:'boltAmmo',longbow:'arrowAmmo'};
function data(s){const w=s.world;return w.combatV2??={schema:1,loaded:{},stats:{light:0,heavy:0,parries:0,blocks:0,shots:0}}}
const transient=new WeakMap();
function live(s){let t=transient.get(s);if(!t){t={clock:0,guard:false,guardAt:-1,zone:s.world.zone,stagger:new WeakMap(),assist:0};transient.set(s,t)}if(t.zone!==s.world.zone){t.zone=s.world.zone;t.guard=false;t.stagger=new WeakMap();t.assist=0}return t}
function weapon(s){const c=C.state(s),id=c.equipped.weapon,a=C.items[id];return a&&c.durability[id]>0?a:null}
function valid(s){return !s.dead&&!I.room(s)}
function los(s,e){const d=G.dist(s,e),steps=Math.ceil(d/.25);for(let i=1;i<steps;i++){const f=i/steps,p={x:s.x+(e.x-s.x)*f,z:s.z+(e.z-s.z)*f};if(I.blocked(s,p.x,p.z)||s.walls.some(w=>G.dist(w,p)<.48))return false}return true}
function facing(s,e,f,arc){const d=G.dist(s,e),n=Math.hypot(f.x,f.z);return d<.6||n>.001&&((e.x-s.x)*f.x+(e.z-s.z)*f.z)/(d*n)>=arc}
function guard(s,on){const t=live(s);if(!on){t.guard=false;return true}if(!valid(s)||I.data(s).stamina<8)return false;if(!t.guard){t.guard=true;t.guardAt=t.clock}return true}
function reload(s){const a=weapon(s),d=data(s);if(!valid(s)||!a||!ranged[a.id])return 'Equip a ranged weapon first.';if(d.loaded[a.id])return 'Weapon is already loaded.';if(!C.drop(s,ranged[a.id],1))return 'No ammunition. Craft or find '+C.items[ranged[a.id]].name+'.';d.loaded[a.id]=1;return 'Weapon loaded.'}
function status(s){const a=weapon(s);return {guarding:live(s).guard,ranged:!!ranged[a?.id],loaded:data(s).loaded[a?.id]===1,ammo:s.inventory[ranged[a?.id]]||0}}
function hit(s,e,amount){const before=e.hp;e.hp=Math.max(0,before-amount);if(before>0&&e.hp===0){s.xp+=25;s.level=1+Math.floor(s.xp/50);return true}return false}
function attack(s,f={x:0,z:-1},heavy=false){if(!valid(s))return {performed:false,text:'Cannot attack here.'};const t=live(s),a=weapon(s),c=C.state(s),d=data(s),st=I.data(s),isRanged=!!ranged[a?.id],cost=isRanged?7:heavy?20:9;if(t.guard)return {performed:false,text:'Release guard before attacking.'};if(st.stamina<cost)return {performed:false,text:'Catch your breath.'};if(isRanged&&!d.loaded[a.id])return {performed:false,text:'Reload first.'};st.stamina-=cost;const reach=a?.range||1.9,damage=Math.round((a?.damage||12)*(heavy&&!isRanged?1.55:1)),e=s.enemies.filter(e=>e.hp>0&&G.dist(s,e)<=reach&&facing(s,e,f,heavy?.32:.12)&&los(s,e)).sort((a,b)=>G.dist(s,a)-G.dist(s,b))[0];
 if(isRanged){d.loaded[a.id]=0;d.stats.shots++}else d.stats[heavy?'heavy':'light']++;
 if(a)c.durability[a.id]=Math.max(0,c.durability[a.id]-(heavy&&!isRanged?4:2));
 if(!e)return {performed:true,hit:false,text:isRanged?'Shot missed.':'Attack missed.'};
 const killed=hit(s,e,damage);if(!killed){t.stagger.set(e,t.clock+(heavy?.7:.18));const i=s.enemies.indexOf(e),q=st.combat[s.world.zone+':'+i];if(q&&heavy){q.wind=0;q.cd=Math.max(q.cd,.7)}}
 return {performed:true,hit:true,target:e,killed,text:killed?'Threat defeated · +25 XP':(heavy&&!isRanged?'Heavy hit · ':'Hit · ')+damage+' HP'};
}
function tick(s,dt,evading=false,f={x:0,z:-1},onKill=()=>{}){if(s.dead)return '';dt=clamp(dt,0,.15);const t=live(s),a=I.data(s),d=data(s);t.clock+=dt;if(!valid(s)){guard(s,false);return ''}if(t.guard){a.stamina=clamp(a.stamina-dt*4,0,100);if(a.stamina<1)t.guard=false}else a.stamina=clamp(a.stamina+dt*13,0,100);
 let notice='';for(const [i,e] of s.enemies.entries()){if(e.hp<=0)continue;const key=s.world.zone+':'+i,q=a.combat[key]??={wind:0,cd:0};q.cd=Math.max(0,q.cd-dt);if((t.stagger.get(e)||0)>t.clock){q.wind=0;continue}const distance=G.dist(s,e);
 if(q.wind>0){q.wind=Math.max(0,q.wind-dt);if(q.wind===0){q.cd=1.15;if(evading||distance>=1.8||!los(s,e))continue;const diff=s.world.settings.difficulty,damage={relaxed:5,normal:8,hard:11,hardcore:14}[diff]||8;if(t.guard&&facing(s,e,f,.25)&&a.stamina>=8){a.stamina-=8;if(t.clock-t.guardAt<=.28){d.stats.parries++;t.stagger.set(e,t.clock+1.2);notice='Perfect parry · enemy staggered';continue}d.stats.blocks++;s.hp-=damage*.3;notice='Blocked attack';}else{s.hp-=damage;notice='Enemy hit';}}}
 else if(distance<1.55&&q.cd===0&&los(s,e))q.wind=.48;
 else if(distance<8&&distance>1.3){const nx=e.x+(s.x-e.x)/distance*1.45*dt,nz=e.z+(s.z-e.z)/distance*1.45*dt;if(!I.blocked(s,nx,nz)&&!s.walls.some(w=>G.dist(w,{x:nx,z:nz})<.6)){e.x=nx;e.z=nz}}}
 if(s.hp<=0){s.hp=0;s.dead=true;guard(s,false);return notice}
 // Recruited companion support is deliberately bounded and only acts in the current fight.
 const sim=s.world.sim, companion=s.npc.following||s.world.hidden.some(n=>n.found&&sim?.companion===n.id&&sim.people?.some(p=>p.id===n.id&&p.alive));
 if(companion&&t.clock>=t.assist){const e=s.enemies.find(e=>e.hp>0&&G.dist(s,e)<2.6&&los(s,e));if(e){t.assist=t.clock+3;if(hit(s,e,7))onKill(e);notice=notice||'Companion assisted in combat';}}
 return notice;
}
const api={data,status,guard,reload,attack,tick,los};if(typeof module!=='undefined')module.exports=api;else root.CombatV2=api;
})(globalThis);
