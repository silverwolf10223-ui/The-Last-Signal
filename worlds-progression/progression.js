(function(root){'use strict';
const node=typeof module!=='undefined',C=node?require('./catalog.js'):root.Catalog,S=node?require('./simulation.js'):root.Simulation,E=node?require('./expansion.js'):root.Expansion;
const attributes={strength:'Strength',agility:'Agility',endurance:'Endurance',intelligence:'Intelligence',survival:'Survival',crafting:'Crafting'};
const backgrounds={Traveler:{label:'Traveler',attribute:'agility'},Medic:{label:'Medic',attribute:'survival'},Scout:{label:'Scout',attribute:'endurance'},Artisan:{label:'Artisan',attribute:'crafting'}};
const perks={brawler:{name:'Power strike',requires:{strength:3},description:'15% more melee damage.'},marksman:{name:'Marksman',requires:{agility:3},description:'15% more ranged damage.'},secondWind:{name:'Second wind',requires:{endurance:3},description:'25% faster stamina recovery.'},fieldMedic:{name:'Field medic',requires:{survival:3},description:'25% stronger medical treatment.'},maintenance:{name:'Careful maintenance',requires:{crafting:3},description:'25% less weapon wear.'},supplyRunner:{name:'Supply runner',requires:{strength:2,survival:2},description:'5 kg additional comfortable pack capacity.'},arcanist:{name:'Arcanist',requires:{intelligence:3},genre:'fantasy',description:'15% lower spell mana cost.'}};
const awards={firstKill:{name:'First victory',target:1,counter:'kills',reward:'bandage'},veteran:{name:'Veteran',target:25,counter:'kills',reward:'ration'},forager:{name:'Forager',target:20,counter:'gathered',reward:'water'},maker:{name:'Maker',target:10,counter:'crafted',reward:'cloth'},builder:{name:'Homesteader',target:3,counter:'built',reward:'iron'},investigator:{name:'Investigator',target:3,counter:'expeditions',reward:'ration'},collector:{name:'Rare finds',target:3,counter:'rare',reward:'bandage'}};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function state(s){return s.world.progression??={schema:1,background:null,levels:Object.fromEntries(Object.keys(attributes).map(k=>[k,0])),perks:[],spells:{},counters:{kills:0,gathered:0,crafted:0,built:0,expeditions:0,rare:0},claimed:[]};}
function points(s){const p=state(s);return Math.max(0,Math.floor(s.xp/50)-Object.values(p.levels).reduce((n,v)=>n+v,0)-p.perks.length*2);}
function chooseBackground(s,id){const p=state(s);if(s.dead||p.background||!backgrounds[id])return false;p.background=id;if(s.world.character)s.world.character.background=id;return true;}
function rank(s,k){const p=state(s);return (p.levels[k]||0)+(backgrounds[p.background]?.attribute===k?1:0);}
function train(s,k){const p=state(s);if(s.dead||!(k in attributes)||p.levels[k]>=5||points(s)<1)return false;p.levels[k]++;return true;}
function has(s,k){return state(s).perks.includes(k);}
function eligible(s,k){const p=perks[k];return !!p&&!has(s,k)&&(!p.genre||p.genre===s.world.genre)&&Object.entries(p.requires).every(([a,n])=>rank(s,a)>=n);}
function unlock(s,k){if(s.dead||points(s)<2||!eligible(s,k))return false;state(s).perks.push(k);return true;}
function damage(s,ranged=false){return (1+.05*rank(s,ranged?'agility':'strength'))*(has(s,ranged?'marksman':'brawler')?1.15:1);}
function staminaCost(s){return 1-.06*rank(s,'endurance');}
function recovery(s){return (1+.04*rank(s,'endurance'))*(has(s,'secondWind')?1.25:1);}
function speed(s){return 1+.025*rank(s,'agility');}
function capacity(s){return rank(s,'strength')*2+(has(s,'supplyRunner')?5:0);}
function medical(s){return (1+.04*rank(s,'survival'))*(has(s,'fieldMedic')?1.25:1);}
function wear(s){return (1-.05*rank(s,'crafting'))*(has(s,'maintenance')?.75:1);}
function consumption(s){return 1-.035*rank(s,'survival');}
function repairBonus(s){return 3*rank(s,'crafting');}
function spellRank(s,id){return state(s).spells[id]||1;}
function upgradeSpell(s,id){const p=state(s),sp=C.spells[id],r=spellRank(s,id);if(s.dead||s.world.genre!=='fantasy'||!sp||!C.state(s).learned.includes(id)||r>=3||rank(s,'intelligence')<r||!(s.inventory.crystal>=r*2)||!C.drop(s,'crystal',r*2))return false;p.spells[id]=r+1;return true;}
function spell(s,id){const a=C.spells[id];if(!a||s.world.genre!=='fantasy')return null;const r=spellRank(s,id);return {...a,amount:Math.round(a.amount*(1+.18*(r-1)+.04*rank(s,'intelligence'))),cost:Math.max(1,Math.ceil(a.cost*(has(s,'arcanist')?.85:1)*(1-.025*rank(s,'intelligence')))),rank:r};}
function event(s,k,n=1){if(!s.world||!Number.isSafeInteger(n)||n<1||!(k in state(s).counters))return;const c=state(s).counters;c[k]=Math.min(Number.MAX_SAFE_INTEGER,c[k]+n);}
function reached(s,k){const a=awards[k];return !!a&&state(s).counters[a.counter]>=a.target;}
function claim(s,k){const p=state(s),a=awards[k];if(s.dead||!reached(s,k)||p.claimed.includes(k)||!C.grant(s,a.reward))return false;p.claimed.push(k);E.unlock(s.world,a.name);return true;}
function valid(s){const p=s.world.progression;if(!p)return true;
if(p.schema!==1||p.background!==null&&!backgrounds[p.background]||!p.levels||Object.keys(p.levels).length!==Object.keys(attributes).length||!Object.keys(attributes).every(k=>Number.isInteger(p.levels[k])&&p.levels[k]>=0&&p.levels[k]<=5)||!Array.isArray(p.perks)||new Set(p.perks).size!==p.perks.length||Object.values(p.levels).reduce((n,v)=>n+v,0)+p.perks.length*2>Math.floor(s.xp/50))return false;
const effective=k=>p.levels[k]+(backgrounds[p.background]?.attribute===k?1:0);
return p.perks.every(k=>perks[k]&&(!perks[k].genre||perks[k].genre===s.world.genre)&&Object.entries(perks[k].requires).every(([a,n])=>effective(a)>=n))&&p.spells&&Object.entries(p.spells).every(([k,v])=>s.world.genre==='fantasy'&&C.spells[k]&&Number.isInteger(v)&&v>=2&&v<=3&&effective('intelligence')>=v-1)&&p.counters&&Object.keys(p.counters).length===6&&Object.keys({kills:0,gathered:0,crafted:0,built:0,expeditions:0,rare:0}).every(k=>Number.isSafeInteger(p.counters[k])&&p.counters[k]>=0)&&Array.isArray(p.claimed)&&new Set(p.claimed).size===p.claimed.length&&p.claimed.every(k=>awards[k]&&p.counters[awards[k].counter]>=awards[k].target);}
const api={attributes,backgrounds,perks,awards,state,points,chooseBackground,rank,train,has,eligible,unlock,damage,staminaCost,recovery,speed,capacity,medical,wear,consumption,repairBonus,spellRank,upgradeSpell,spell,event,reached,claim,valid};if(node)module.exports=api;else root.Progression=api;
})(globalThis);