'use strict';
(()=>{
const D=DeathRecovery;
let recorded=null;
function show(){if(!D.fallen(s))return;D.normalize(s);if(recorded!==s){recorded=s;persist();}
window.NFReleaseInputs?.();swing=0;attackCooldown=0;dodgeTime=0;dodgeCooldown=0;hitFlash=0;
const p=panel(D.permadeath(s)?'Your adventure has ended':'You were defeated');
const close=p.querySelector('button');if(close)close.remove();
para(p,'Health reached zero. Movement and combat are paused.');
if(!D.permadeath(s)){
para(p,'Recover at your recorded safehouse checkpoint (or local refuge if unavailable) with 35 health. Your inventory, skills, relationships and mission progress stay intact. Recovery fatigue improves over game time.');
p.append(btn('Recover at safehouse',()=>{const old=s,copy=JSON.parse(JSON.stringify(s));if(!D.recover(copy)){toast('Recovery unavailable.');return;}s=copy;if(!persist()){s=old;show();para($('panel'),'Could not save recovery. Your original save was retained. Use Administrator to export your saves.');return;}recorded=null;closePanel();toast('Recovered at safehouse. Rest and prepare before leaving.');}));
}else para(p,'Permadeath was enabled for this campaign. Recovery is disabled. You can load another campaign or explicitly restart this one.');
p.append(btn('Campaigns',()=>campaigns()),btn('Administrator & save management',()=>admin()));
}
window.NFDeathPanel=show;
const oldHub=hub;hub=function(main=false){oldHub(main);if(D.fallen(s)){const p=$('panel'),resume=p.querySelector('.hero-menu button.primary');if(resume){resume.textContent='View defeat & recovery';resume.onclick=show;}para(p,'Character defeated · '+(D.permadeath(s)?'Permadeath enabled':'Safehouse recovery available'));}};
$('pauseMenu').onclick=()=>hub();
hub(true);
})();