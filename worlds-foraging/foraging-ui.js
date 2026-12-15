'use strict';
(()=>{
const F=Foraging;
function resources(){const p=panel('Water, fishing & foraging');para(p,'Blue markers on the minimap identify water and fishing spots; green markers identify plants. Approach within 2.5 meters. Supplies regenerate over game time; fishing requires a rod. Untreated water and fish must be prepared at a safehouse or lit campfire.');
for(const n of F.nodes(s)){const a=F.stock(s,n.id),d=Game.dist(s,n),dx=n.x-s.x,dz=n.z-s.z;const dir=[Math.abs(dz)>1?(dz<0?'north':'south'):'',Math.abs(dx)>1?(dx<0?'west':'east'):''].filter(Boolean).join('-');sectionTitle(p,n.label);para(p,Math.round(d)+' m '+dir+' · '+a.remaining+'/'+n.capacity+' available'+(n.tool?' · requires '+Catalog.items[n.tool].name:''));const b=btn('Collect '+Catalog.items[n.item].name,()=>{if(F.collect(s,n.id)){persist();toast('Collected '+Catalog.items[n.item].name);}else toast('Move closer, equip supplies or clear nearby threats.');resources();});b.disabled=!F.eligible(s,n.id);p.append(b);}
p.append(btn('Survival & shelter',()=>NFSurvivalPanel()),btn('Return to world',closePanel));}
window.NFForaging=resources;
const oldLife=life;life=function(){oldLife();$('panel').prepend(btn('Water, fishing & foraging',resources));};$('life').onclick=life;
const old=window.NFSurvivalPanel;window.NFSurvivalPanel=function(){old();$('panel').append(btn('Find renewable supplies',resources));};
const interact=$('gather').onclick;$('gather').onclick=()=>{if(!paused&&!s.dead&&!Immersion.room(s)&&!Polish.interaction(s)&&!Living.nearby(s)&&F.nodes(s).some(n=>Game.dist(s,n)<2.5)){resources();return;}interact();};
const hud=updateHUD;let last=0;updateHUD=function(now){hud(now);if(paused||s.dead||Immersion.room(s)||now-last<150)return;last=now;const c=$('minimap').getContext('2d');for(const n of F.nodes(s)){const x=60+n.x*2.8,z=60+n.z*2.8;c.fillStyle=n.id==='water'||n.id==='fish'?'#56c2db':'#8bd670';c.fillRect(x-2,z-2,4,4);}if(!Polish.interaction(s)&&!Living.nearby(s)&&F.nodes(s).some(n=>Game.dist(s,n)<2.5)){$('hint').textContent='Interact · renewable supplies';$('hint').style.display='block';}};
hub(true);
})();