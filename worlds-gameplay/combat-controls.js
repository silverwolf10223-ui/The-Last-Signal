'use strict';
(()=>{
 const row=document.createElement('div');row.className='actionrow';row.id='combat-controls';
 const heavy=btn('Heavy',()=>attackNow(true)),block=btn('Guard',()=>{}),reload=btn('Reload',()=>{if(!paused){toast(CombatV2.reload(s));persist();refreshCombat()}});
 heavy.setAttribute('aria-label','Heavy attack');block.setAttribute('aria-label','Hold guard to block');reload.setAttribute('aria-label','Reload ranged weapon');
 row.append(heavy,block,reload);document.querySelector('.actions').append(row);
 const begin=e=>{e.preventDefault();if(paused||!CombatV2.guard(s,true))return;try{block.setPointerCapture(e.pointerId)}catch{}block.classList.add('primary')};
 const end=()=>{CombatV2.guard(s,false);block.classList.remove('primary')};
 block.addEventListener('pointerdown',begin);for(const evt of ['pointerup','pointercancel','lostpointercapture'])block.addEventListener(evt,end);
 window.addEventListener('blur',end);document.addEventListener('visibilitychange',()=>{if(document.hidden)end()});
 window.addEventListener('keydown',e=>{if(paused||/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return;if(e.key==='Shift'&&!e.repeat){e.preventDefault();CombatV2.guard(s,true);block.classList.add('primary')}if(e.key==='r'&&!e.repeat&&CombatV2.status(s).ranged){toast(CombatV2.reload(s));persist()}if(e.key==='f'&&!e.repeat)attackNow(true)});
 window.addEventListener('keyup',e=>{if(e.key==='Shift')end()});
 const oldPanel=panel;panel=function(...args){end();return oldPanel(...args)};
 function refreshCombat(){const st=CombatV2.status(s);row.hidden=paused||s.dead||!!Immersion.room(s);heavy.hidden=st.ranged;reload.hidden=!st.ranged;reload.textContent=st.loaded?'Loaded · '+st.ammo:'Reload · '+st.ammo;reload.disabled=st.loaded;block.classList.toggle('primary',st.guarding);}
 const oldUpdate=updateHUD;updateHUD=function(now){oldUpdate(now);refreshCombat()};refreshCombat();
})();
