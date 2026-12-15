(function(root){'use strict';
const node=typeof module!=='undefined',I=node?require('./immersion.js'):root.Immersion,S=node?require('./simulation.js'):root.Simulation,E=node?require('./expansion.js'):root.Expansion,W=node?require('./worlds.js'):root.Worlds;
function fallen(s){return !!s.dead||s.hp<=0;}
function permadeath(s){return E.init(s.world).settings.permadeath===true;}
function normalize(s){if(!fallen(s))return false;s.hp=0;s.dead=true;return true;}
function recover(s){if(!fallen(s)||permadeath(s))return false;
const home=I.layout(s).buildings.find(b=>b.kind==='home'&&!b.owned)||I.layout(s).buildings.find(b=>b.kind==='home');if(!home)return false;
const m=S.init(s.world),a=I.data(s);S.leave(s.world);W.endStoryVehicle(s.world);a.interior=home.id;s.x=home.x;s.z=home.z+home.d/2-.6;
s.dead=false;s.hp=35;s.hunger=Math.max(20,s.hunger);s.thirst=Math.max(20,s.thirst);a.stamina=50;a.combat={};m.needs.energy=25;m.needs.temperature=37;m.injuries.bleed=0;m.injuries.fracture=0;m.injuries.infection=Math.min(m.injuries.infection,5);m.stealth.active=false;m.swim.oxygen=100;
E.log(s.world,'Recovered from defeat at '+home.name+'. Inventory, character progression and story progress preserved.');return true;}
const api={fallen,permadeath,normalize,recover};if(node)module.exports=api;else root.DeathRecovery=api;
})(globalThis);