(function(root){'use strict';
const specs={apocalypse:{name:'Armored raider',wind:.90,recovery:1.55,reach:2.0,damage:1.35,armor:.65,heavy:.95,phase:.50,phaseDamage:1.15,phaseWind:.75,tip:'Heavy attacks break through armor. Watch for the slow heavy strike.'},fantasy:{name:'Vault guardian',wind:1.2,recovery:1.8,reach:2.9,damage:1.25,armor:.9,heavy:1,phase:.45,phaseDamage:1.3,phaseWind:.82,tip:'Move out of the guardian’s wide attack radius during its wind-up.'},modern:{name:'Depot enforcer',wind:.56,recovery:1.05,reach:1.8,damage:1.12,armor:.9,heavy:1,phase:.40,phaseDamage:1.1,phaseWind:.75,tip:'Guard or dodge quick strikes, then counter during recovery.'}};
function spec(s,e){return e?.sideQuest==='expedition'&&e.sideStage===2?specs[s.world.genre]||null:null;}
function phase(s,e){const q=spec(s,e);return q&&Number.isFinite(e.maxHp)&&e.maxHp>0&&e.hp/e.maxHp<=q.phase?2:1;}
function attack(s,e){const q=spec(s,e);if(!q)return null;const second=phase(s,e)===2;return {name:q.name,wind:q.wind*(second?q.phaseWind:1),recovery:q.recovery,reach:q.reach,damage:q.damage*(second?q.phaseDamage:1),phase:second?2:1,tip:q.tip};}
function incoming(s,e,damage,heavy){const q=spec(s,e);return q?Math.max(1,Math.round(damage*(heavy?q.heavy:q.armor))):damage;}
function health(s,stage){const z=Math.max(0,Math.min(20,s.world.zone||0)),level=Math.max(1,Math.min(20,s.level||1)),diff={relaxed:.80,normal:1,hard:1.10,hardcore:1.18}[s.world.settings?.difficulty]||1;return Math.round((stage===2?Math.min(175,85+z*2+level*3):Math.min(90,30+z+level*2))*diff);}
const api={spec,phase,attack,incoming,health};if(typeof module!=='undefined')module.exports=api;else root.WorldBosses=api;
})(globalThis);
