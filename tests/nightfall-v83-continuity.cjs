const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const state = {
  scene:'beat-1',count:1,character:{name:'Ana'},items:[
    {name:'detention notice folder',qty:1,location:'hand'},
    {name:'detention notice folder',qty:1,location:'pocket'},
    {name:'Intruder Leader',qty:1},
    {name:"Claire's hand",qty:1},
    {name:'silver handgun',qty:1,location:'hand'}
  ],
  inventory:[],npcInventory:{Pocket:[{name:'the note',qty:1}], 'intruder leader':[{name:'rope',qty:1}]},
  worldItems:[],relationships:[],
  nfDialogueTurns:[{target:'Claire',player:'I help Claire',responses:[{speaker:'Claire',text:'You are my friend.'}]}],
  aiScenes:{'beat-1':{
    speaker:'Claire',line:'You are my friend.',text:'Claire offers Ana a grateful smile.',
    title:'After the rescue',playerAction:'I help Claire',dialogue:[{speaker:'Claire',text:'You are my friend.'}]
  }},
  path:[{from:'start',to:'beat-1',choice:'I help Claire'}]
};
const selected={id:'custom-testing',scenes:{},title:'Test story'};
const sandbox={window:{},document:{readyState:'loading',addEventListener(){}},
  state,selected,activeSlotId:'save-one',Date,console};
sandbox.window.window=sandbox.window;
const source=fs.existsSync('nightfall-continuity.js')?'nightfall-continuity.js':'nightfall-release/web/nightfall-continuity.js';
vm.runInNewContext(fs.readFileSync(source,'utf8'),sandbox);
const continuity=sandbox.window.NightFallContinuity;
continuity.sync();
assert.equal(state.items.filter(i=>/detention notice folder/i.test(i.name)).length,1);
assert.equal(state.items.filter(i=>/intruder leader|claire's hand/i.test(i.name)).length,0);
assert.ok(state.items.some(i=>i.name==='the note'),'Pocket migration should keep the note in player inventory');
assert.ok(state.npcInventory['intruder leader'].some(i=>i.name==='rope'));
assert.deepEqual(Array.from(state.relationships[0].revealedTerms),['friendship']);
assert.ok(state.relationships[0].friendship>0);

const before=state.relationships[0].trust;
state.scene='beat-2';state.count++;
state.aiScenes['beat-2']={speaker:'Claire',line:'Hello.',text:'Claire waits quietly.',title:'A pause',playerAction:''};
state.path.push({from:'beat-1',to:'beat-2',choice:'Continue'});
state.nfDialogueTurns.push({target:'',player:'Continue',responses:[{speaker:'Claire',text:'Hello.'}]});
continuity.sync();
assert.equal(state.relationships[0].trust,before,'neutral beats must not award automatic trust');

assert.ok(continuity.transferItem(state,{type:'give',item:'silver handgun',from:'player',to:'Claire'}));
assert.equal(state.items.some(i=>i.name==='silver handgun'&&i.qty>0),false);
assert.ok(state.npcInventory.claire.some(i=>i.name==='silver handgun'));
assert.equal(continuity.transferItem(state,{type:'pickup',item:'Claire',from:'world',to:'player'}),false);
console.log('NightFall continuity migration, hidden relation and ownership tests passed');
