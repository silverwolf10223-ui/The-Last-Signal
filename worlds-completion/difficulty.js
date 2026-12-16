(function(root){'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function profile(s,e){const zone=clamp(s.world.zone||0,0,20),level=clamp(s.level||1,1,25),base=Math.max(0,zone-2)/18,training=Math.max(0,level-1)/24,challenge=clamp(base*.65+training*.35,0,1),mode=s.world.settings?.difficulty||'normal',difficulty={relaxed:.70,normal:1,hard:1.15,hardcore:1.30}[mode]||1;
const tagged=!!e?.sideQuest,modifier=tagged?.65:1,t=challenge*modifier;
return {tier:zone<4?'Early':zone<10?'Established':zone<16?'Dangerous':'Late region',damage:1+.28*t*difficulty,wind:Math.max(.33,.48-.10*t*difficulty),recovery:Math.max(1.25,1.85-.35*t*difficulty),speed:1.45*(1+.16*t*difficulty),range:1.8};}
const api={profile};if(typeof module!=='undefined')module.exports=api;else root.WorldDifficulty=api;
})(globalThis);