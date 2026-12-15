'use strict';
(()=>{
const panelEl=document.createElement('div');panelEl.className='nf-combat-status';panelEl.hidden=true;const label=document.createElement('strong'),bar=document.createElement('div'),fill=document.createElement('i'),detail=document.createElement('div');bar.className='nf-combat-health';bar.append(fill);panelEl.append(label,bar,detail);document.body.append(panelEl);
let pointer=null,holdAt=0,lastRepeat=0;const attack=$('attack');
function stop(){pointer=null;holdAt=0;lastRepeat=0}
attack.addEventListener('pointerdown',e=>{if(paused||s.dead)return;e.preventDefault();if(pointer!==null)return;pointer=e.pointerId;holdAt=performance.now();lastRepeat=holdAt;try{attack.setPointerCapture(pointer)}catch{}attackNow(false)});
for(const evt of ['pointerup','pointercancel','lostpointercapture'])attack.addEventListener(evt,stop);
attack.onclick=e=>{if(e.detail===0)attackNow(false)};
window.addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
const old=updateHUD;updateHUD=function(now){old(now);if(paused||s.dead||Immersion.room(s)){panelEl.hidden=true;stop();return}const target=CombatV2.target(s,facing,false,true)||s.enemies.filter(e=>e.hp>0&&Game.dist(s,e)<5).sort((a,b)=>Game.dist(s,a)-Game.dist(s,b))[0];if(pointer!==null&&now-holdAt>350&&now-lastRepeat>120&&attackCooldown<=0&&CombatV2.target(s,facing,false,true)){lastRepeat=now;attackNow(false)}if(!target){panelEl.hidden=true;return}panelEl.hidden=false;target.maxHp=Math.max(target.maxHp||0,target.hp,50+s.world.zone*5);const v=CombatV2.visual(s,target,s.enemies.indexOf(target)),inRange=CombatV2.target(s,facing,false,true)===target;label.textContent=(s.world.genre==='apocalypse'?'Infected':s.world.genre==='fantasy'?'Hostile creature':'Hostile attacker')+' · '+Math.ceil(target.hp)+' HP';fill.style.width=Math.min(100,target.hp/target.maxHp*100)+'%';detail.textContent=v.wind>0?'Incoming attack — guard or dodge':v.stagger>0?'Staggered — opportunity to strike':!inRange?'Move into range / clear obstacles':attackCooldown>0?'Recovering':'In range · tap or hold Attack';};
})();
