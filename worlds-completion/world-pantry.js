(function(root){'use strict';
const node=typeof module!=='undefined',C=node?require('./catalog.js'):root.Catalog,V=node?require('./survival.js'):root.Survival;
const canned={canBeans:'openedBeans',canTuna:'openedTuna',canPeaches:'openedPeaches'};
const recipes={
 vegetableSoup:{name:'Vegetable soup',tool:'cookingPot',ingredients:{potato:1,carrot:1,water:1},result:'vegetableSoup'},
 meatStew:{name:'Hearty meat stew',tool:'cookingPot',ingredients:{rawMeat:1,potato:1,carrot:1,water:1},result:'meatStew'},
 tunaPasta:{name:'Tuna pasta',tool:'cookingPot',ingredients:{dryPasta:1,openedTuna:1,water:1},result:'tunaPasta'},
 riceBeans:{name:'Rice and beans',tool:'cookingPot',ingredients:{dryRice:1,openedBeans:1,water:1},result:'riceBeans'},
 scrambledEggs:{name:'Scrambled eggs',tool:'fryingPan',ingredients:{egg:2},result:'scrambledEggs'},
 friedFish:{name:'Pan-fried fish',tool:'fryingPan',ingredients:{fish:1,potato:1},result:'friedFish'}
};
const chilled=['potato','carrot','apple','bread','milk','openedBeans','openedTuna','openedPeaches','vegetableSoup','meatStew','tunaPasta','riceBeans','scrambledEggs','friedFish','egg'];
const dry=['canBeans','canTuna','canPeaches','crackers','dryRice','dryPasta'],fresh=['potato','carrot','apple','bread','milk'];
const hash=(seed,key)=>{let n=seed|0;for(const c of String(key))n=Math.imul(n,31)+c.charCodeAt(0)|0;return n>>>0;};
const valid=s=>!s.dead&&s.world.genre==='apocalypse';
function available(s,cost){return Object.entries(cost).every(([id,n])=>s.inventory[id]>=n&&(V.fresh(s,id)??1)>0);}
function canOpen(s,id){return valid(s)&&!!canned[id]&&s.inventory.canOpener>0&&available(s,{[id]:1});}
function openCan(s,id){if(!canOpen(s,id))return false;V.sync(s);if(!C.grant(s,canned[id]))return false;C.drop(s,id);V.sync(s);return true;}
function canCook(s,id){const q=recipes[id];return valid(s)&&!!q&&V.safe(s)&&V.cooking(s)&&s.inventory[q.tool]>0&&available(s,q.ingredients);}
function cook(s,id){if(!canCook(s,id))return false;const q=recipes[id];V.sync(s);if(!C.grant(s,q.result))return false;for(const [k,n] of Object.entries(q.ingredients))C.drop(s,k,n);V.sync(s);root.WorldOverhaul?.skill(s,'cooking',5);root.Progression?.event(s,'crafted');return true;}
function loot(s,key,facility,kind,items){
 if(s.world.genre!=='apocalypse'||!['home','store','mall','gas'].includes(facility))return items;
 const n=hash(s.world.seed,key),cold=kind==='fridge',kitchen=['cupboard','toolrack','counter','primary'].includes(kind)&&facility==='home',list=cold?fresh:facility==='gas'?dry.slice(0,4):[...dry,...fresh],out=items.map(x=>[...x]);
 const old=out.findIndex(([k,v])=>k==='food'&&v>0);if(old>=0){if(--out[old][1]===0)out.splice(old,1);out.push([list[n%list.length],1]);}
 else if((cold||kind==='cupboard')&&n%3===0)out.push([list[n%list.length],1]);
 if(kitchen&&n%4!==0)out.push([['canOpener','cookingPot','fryingPan'][n%3],1]);
 return out;
}
function harvest(s,plot){return hash(s.world.seed,plot.id+':'+plot.x+':'+plot.z)%2?'carrot':'potato';}
const api={canned,recipes,chilled,canOpen,openCan,canCook,cook,loot,harvest};if(node)module.exports=api;else root.WorldPantry=api;
})(globalThis);
