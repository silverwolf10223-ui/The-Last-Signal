import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {buildSceneImagePrompt} from '../nightfall-image-plan.mjs';
test('real physical location takes precedence over life age label',()=>{
 const prompt=buildSceneImagePrompt({label:'ADULTHOOD · AGE 18',playerSpace:{location:'Apartment kitchen'},narrative:'Amara smiles at Kolt.',hero:'Kolt',speaker:'Amara',castBible:'Kolt: CURRENT OUTFIT (locked): blue hoodie | Amara: CURRENT OUTFIT (locked): red jacket'});
 assert.match(prompt,/LOCATION: Apartment kitchen/);
 assert.match(prompt,/blue hoodie/);assert.match(prompt,/red jacket/);
 assert.match(prompt,/Keep these outfits unchanged/);
});
test('wardrobe survives ordinary conversation and changes only with supported completed action',()=>{
 const js=fs.readFileSync(new URL('../nightfall-character-creator.js',import.meta.url),'utf8');
 const from=js.indexOf('function recordWardrobe('),to=js.indexOf('function bible(',from);
 const ctx=vm.createContext({characterForRun:()=>({name:'Kolt',look:'blue hoodie, black jeans'}),nameOnly:v=>String(v||''),trim:(v,n)=>String(v||'').slice(0,n),hash:()=>1});
 vm.runInContext(js.slice(from,to),ctx);
 const state={character:{name:'Kolt'}},world={id:'life'};
 const first={speaker:'Amara',text:'Amara wears a red jacket and black jeans.'};
 const a=ctx.recordWardrobe(world,state,first);
 assert.match(a.amara,/red jacket/);
 const b=ctx.recordWardrobe(world,state,{speaker:'Amara',text:'Amara wears a green jacket.',wardrobeChanges:[{name:'Amara',outfit:'green jacket',evidence:'Amara wears a green jacket.'}]});
 assert.equal(a.amara,b.amara);
 const third={speaker:'Amara',text:'Amara puts on a blue coat.',wardrobeChanges:[{name:'Amara',outfit:'blue coat and black jeans',evidence:'Amara puts on a blue coat.'}]};
 assert.match(ctx.recordWardrobe(world,state,third).amara,/blue coat/);
 assert.match(first.nfWardrobe.amara,/red jacket/);
});
