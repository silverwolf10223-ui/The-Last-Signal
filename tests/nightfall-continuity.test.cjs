const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const scene = {
  title:'The Key in the Hall',
  speaker:'Mira',
  text:'Mira smiles and hands you a silver key. You tuck your personal journal in your bag.',
  choices:[],playerAction:'I grab the silver key and thank Mira.'
};
const game = {
  scene:'generated-123',count:1,
  character:{name:'You'},
  aiScenes:{'generated-123':scene},
  items:[{id:'journal',name:'Personal journal',qty:1}],
  relationships:[],
  path:[{from:'start',to:'generated-123',choice:scene.playerAction}]
};
const sandbox={
  state:game,selected:{id:'nightfall-my-life',hero:'You',scenes:{start:{title:'Opening',text:'Start',choices:[]}}},
  activeSlotId:'test-slot',console,
  document:{readyState:'loading',addEventListener(){}},
  window:{NightFallCharacter:{get:()=>({name:'Koltan'})}}
};
vm.runInNewContext(fs.readFileSync('nightfall-continuity.js','utf8'),sandbox);
const sync=sandbox.window.NightFallContinuity.sync;
sync();
assert.equal(game.character.name,'Koltan');
assert.ok(game.items.some(x=>x.name==='Personal journal'&&x.qty>0),
  'an existing journal stays in the one player inventory regardless of where it is held');
assert.equal(game.items.find(x=>/silver key/i.test(x.name)).location,'inventory',
  'new pickups enter the single inventory, not a separate hand or pocket list');
assert.ok(game.inventory.includes('Personal journal')&&game.inventory.some(x=>/silver key/i.test(x)),
  'the visible inventory mirrors the single ownership ledger');
assert.equal(game.nfContinuity.memories.length,1);
assert.equal(game.relationships.find(p=>p.name==='Mira').status,'Acquaintance');
sync();sync();
assert.equal(game.nfContinuity.memories.length,1,'re-render must not duplicate memories');
assert.equal(game.relationships.find(p=>p.name==='Mira').history.length,1,'re-render must not change relation');
game.chatTurns=[
  {role:'user',speaker:'Mira',text:'Thank you for helping me.',at:11},
  {role:'assistant',speaker:'Mira',text:'Of course, my friend.',at:12}
];
sync();
assert.equal(game.nfContinuity.memories.length,2);
assert.equal(game.relationships.find(p=>p.name==='Mira').history.length,2);
assert.equal(sandbox.window.NightFallContinuity.validPerson('Your classmates whisper'), '');
console.log('NightFall continuity regression checks passed');
