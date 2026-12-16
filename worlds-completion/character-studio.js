'use strict';
(()=>{
const A=WorldAppearance,avatars=['ethan','emma','hannah','andre','carlos','mei','priya','leo','mia','noah'],titleCase=x=>x[0].toUpperCase()+x.slice(1);
const legacy=window.NFCreator;
function pending(){return s.world.characterSetupComplete===false;}
function studio(){
 if(!pending()){toast('Character setup is already complete for this adventure.');return;}
 const p=panel('Character studio'),c=NFOptions.character(),draftSlot=s,skin=A.get(s);p.classList.add('nf-studio');
 const cleanup=()=>p.classList.remove('nf-studio');const exit=fn=>{cleanup();fn();};
 const shell=document.createElement('div');shell.className='nf-studio-shell';p.append(shell);
 const stage=document.createElement('div');stage.className='nf-studio-stage';const image=document.createElement('img');image.alt='Character model preview';image.src='visual/portraits/'+c.avatar+'.webp';stage.append(image);
 const toolbar=document.createElement('div');toolbar.className='nf-studio-turn';stage.append(toolbar);const note=para(stage,'Preview uses the installed 3D character model.');
 const controls=document.createElement('div');controls.className='nf-studio-controls';shell.append(stage,controls);
 let angle=0,framing='body',running=false,again=false,revision=0;
 async function preview(){
  const request=++revision;if(running){again=true;return;}running=true;
  note.textContent='Rendering local 3D model…';
  try{const current=NFOptions.character(),id=current.avatar;const data=await NFRealistic.preview(id,document.createElement('canvas'),{...current,appearance:A.preset(s),morphs:A.morphValues(s,id),variants:A.variants(s,id),hairShape:A.hairShape(s,id),facialHair:A.facialHair(s,id),marks:A.marks(s,id),condition:A.condition(s),wardrobe:A.wardrobe(s),wardrobeColor:A.wardrobeColor(s),angle,framing});
  if(stage.isConnected&&s===draftSlot&&request===revision){image.src=data;note.textContent='Actual installed model • '+(framing==='face'?'Face':angle===0?'Front':angle===Math.PI?'Back':'Side');}}
  catch(e){if(stage.isConnected)note.textContent='3D preview unavailable; saved portrait retained.';}
  finally{running=false;if(again&&stage.isConnected&&s===draftSlot){again=false;preview();}}
 }
 function action(parent,label,fn){const b=btn(label,fn);parent.append(b);return b;}
 for(const [name,a] of [['Front',0],['Side',Math.PI/2],['Back',Math.PI]])action(toolbar,name,()=>{angle=a;framing='body';preview();});
 action(toolbar,'Face',()=>{angle=0;framing='face';preview();});
 const tabs=document.createElement('div');tabs.className='nf-studio-tabs';controls.append(tabs);const body=document.createElement('div');controls.append(body);
 let tab='Character',caps=null,capGeneration=0;
 function save(){if(!persist()){note.textContent='Save failed; check save management.';return false;}return true;}
 function change(fn){fn();save();preview();}
 function select(parent,label,options,value,fn){const l=document.createElement('label');l.className='nf-setting';l.textContent=label;const el=document.createElement('select');el.setAttribute('aria-label',label);for(const [v,t] of options){const o=document.createElement('option');o.value=v;o.textContent=t;el.append(o);}el.value=value;el.onchange=()=>fn(el.value);l.append(el);parent.append(l);return el;}
 function slider(label,value,fn){const l=document.createElement('label');l.className='nf-setting';l.textContent=label;const el=document.createElement('input');el.type='range';el.min=.85;el.max=1.15;el.step=.01;el.value=value;el.setAttribute('aria-label',label);const out=document.createElement('span');out.textContent=Number(value).toFixed(2);el.oninput=()=>out.textContent=Number(el.value).toFixed(2);el.onchange=()=>change(()=>fn(Number(el.value)));l.append(el,out);body.append(l);}
 async function inspect(){const id=c.avatar,g=++capGeneration;caps=null;try{const q=await NFRealistic.inspectCapabilities(id);if(stage.isConnected&&g===capGeneration){caps=q;if(!q.outfits.includes(c.outfit)){c.outfit='original';save();}if(tab==='Outfit'||tab==='Appearance')renderTab();}}catch{if(stage.isConnected&&g===capGeneration){caps={outfits:['original'],irisColor:false};renderTab();}}}
 function renderTab(){
  body.replaceChildren();for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.textContent===tab));
  if(tab==='Character'){const nm=document.createElement('input');nm.setAttribute('aria-label','Character name');nm.maxLength=32;nm.value=c.name;nm.onchange=()=>{c.name=nm.value.trim()||'Survivor';save();};body.append(nm);const grid=document.createElement('div');grid.className='nf-studio-avatars';for(const id of avatars){const b=action(grid,titleCase(id),()=>{c.avatar=id;s.world.visualAvatar=id;c.outfit='original';save();image.src='visual/portraits/'+id+'.webp';renderTab();inspect();preview();});b.setAttribute('aria-pressed',String(id===c.avatar));const pic=document.createElement('img');pic.src='visual/portraits/'+id+'.webp';pic.alt='';b.prepend(pic);}body.append(grid);}
  else if(tab==='Body'){slider('Height',c.height,v=>c.height=v);slider('Body build',c.build,v=>c.build=v);for(const [k,label] of [['shoulders','Shoulder width'],['waist','Waist width'],['legs','Upper leg proportions'],['muscle','Upper arm build']])slider(label,A.get(s)[k],v=>A.set(s,k,v));para(body,'Adjustments use the installed model’s skeletal proportions.');}
  else if(tab==='Outfit'){
   const styles=caps?.outfits||['original'];select(body,'Clothing style',styles.map(v=>[v,({original:'Original outfit',shirt:'Shirt and trousers',tee:'T-shirt and trousers'})[v]||v]),c.outfit,v=>change(()=>c.outfit=v));
   select(body,'Clothing color',[['#ffffff','Original'],['#687a52','Olive'],['#71523f','Brown'],['#415671','Blue'],['#4c4d50','Charcoal']],c.tint,v=>change(()=>c.tint=v));
   select(body,'Outer garment',A.wardrobeLayers.map(v=>[v,({none:'None','utility-wrap':'Utility wrap','pleated-skirt':'Pleated skirt','weathered-skirt':'Weathered skirt','field-skirt':'Field skirt','long-skirt':'Long skirt','asymmetric-skirt':'Asymmetric skirt'})[v]]),A.wardrobe(s),v=>change(()=>A.setWardrobe(s,v)));select(body,'Outer garment color',A.wardrobeColors.map(v=>[v,({original:'Original','#343b3b':'Charcoal','#6b5141':'Leather brown','#64704e':'Olive','#445c75':'Slate blue','#75484c':'Burgundy','#b1a28c':'Sand'})[v]]),A.wardrobeColor(s),v=>change(()=>A.setWardrobeColor(s,v)));const row=document.createElement('div');row.className='nf-studio-conditions';for(const v of A.conditions){const b=action(row,titleCase(v),()=>{change(()=>A.setCondition(s,v));renderTab();});b.setAttribute('aria-pressed',String(v===A.condition(s)));}body.append(row);para(body,'Condition changes existing garment materials. Skirts and wraps are layered over the base clothing; fit is dependent on the installed rig.');
  }
  else if(tab==='Appearance'){for(const k of ['skin','hair','eyes']){if(k==='eyes'&&!caps?.irisColor&&!caps?.materials?.eyes)continue;const row=document.createElement('div');row.className='nf-studio-conditions';para(body,titleCase(k)+' color');for(const v of A.colors[k]){const b=action(row,v==='#ffffff'?'Original':v,()=>{change(()=>A.set(s,k,v));renderTab();});b.style.borderBottomColor=v;b.setAttribute('aria-pressed',String(A.get(s)[k]===v));}body.append(row);}action(body,'Advanced appearance',()=>exit(()=>window.NFAdvancedAppearance()));}
  else if(tab==='Hair & marks'){for(const style of A.hairShapes)action(body,titleCase(style),()=>change(()=>A.setHairShape(s,c.avatar,style)));for(const k of A.markTypes){const l=document.createElement('label');l.className='nf-setting';l.textContent=titleCase(k);const e=document.createElement('input');e.type='checkbox';e.checked=!!A.marks(s,c.avatar)[k];e.onchange=()=>change(()=>A.setMark(s,c.avatar,k,e.checked));l.append(e);body.append(l);}action(body,'Advanced appearance',()=>exit(()=>window.NFAdvancedAppearance()));}
  else if(tab==='Presets'){const key='nightfall.worlds.studio.preset.v1';action(body,'Save studio preset',()=>{try{localStorage.setItem(key,JSON.stringify({character:A.characterPreset(c),appearance:A.preset(s),condition:A.condition(s),wardrobe:A.wardrobe(s),wardrobeColor:A.wardrobeColor(s)}));note.textContent='Studio preset saved.';}catch{note.textContent='Preset not saved.';}});action(body,'Load studio preset',()=>{try{const x=JSON.parse(localStorage.getItem(key));if(!A.characterPreset(x.character)||!A.valid({world:{appearance:x.appearance,clothingCondition:x.condition,wardrobeLayer:x.wardrobe,wardrobeColor:x.wardrobeColor}}))throw Error();A.applyCharacterPreset(s,x.character);A.applyPreset(s,x.appearance);A.setCondition(s,x.condition);A.setWardrobe(s,x.wardrobe||'none');A.setWardrobeColor(s,x.wardrobeColor||'original');save();exit(studio);}catch{note.textContent='No compatible studio preset.';}});action(body,'Reset proportions and weathering',()=>{change(()=>{c.height=c.build=1;A.applyPreset(s,A.defaults);A.setCondition(s,'clean');A.setWardrobe(s,'none');A.setWardrobeColor(s,'original');});renderTab();});}
 }
 for(const name of ['Character','Body','Outfit','Appearance','Hair & marks','Presets'])action(tabs,name,()=>{tab=name;renderTab();});
 // The initial studio can return to the menu, but only its confirmation enters gameplay.
 const close=p.querySelector('h2+button');if(close&&close.textContent==='Close'){close.textContent='Return to menu';close.onclick=()=>exit(()=>hub(true));}
 const footer=document.createElement('div');footer.className='nf-studio-footer';p.append(footer);action(footer,'Advanced appearance',()=>exit(()=>window.NFAdvancedAppearance()));action(footer,'Classic creator',()=>exit(legacy));action(footer,'Return to menu',()=>exit(()=>hub(true)));const start=action(footer,'Apply and enter world',()=>{s.world.characterSetupComplete=true;if(save())exit(closePanel);else s.world.characterSetupComplete=false;});start.className='primary';
 renderTab();inspect();preview();
}
window.NFCharacterStudio=studio;
// Keep the classic creator accessible for existing workflows.
const oldHub=hub;hub=function(main=false){oldHub(main);const grid=$('panel').querySelector('.hub-grid');if(grid&&pending())grid.prepend(cardButton('Character studio','Complete initial character setup',studio));prune();};
const oldPanel=panel;panel=function(title){const p=oldPanel(title);p.classList.remove('nf-studio');return p;};

// All normal entry routes go through the initial studio. Legacy unmarked saves are already established.
window.NFCharacterSetupPending=pending;
const oldClose=closePanel;
closePanel=function(){
 if(pending()&&!saveBlocked&&!s.dead){if(!$('panel').classList.contains('nf-studio'))studio();return;}
 oldClose();
};
const advanced=window.NFAdvancedAppearance;
window.NFAdvancedAppearance=function(){if(pending())advanced();else toast('Character setup is already complete.');};
window.NFCreator=function(){if(pending())legacy();else toast('Character setup is already complete.');};
function prune(){
 if(pending())return;
 const p=$('panel');for(const b of p.querySelectorAll('button')){
  const label=(b.querySelector('strong,h3,h4')?.textContent||b.textContent).trim();
  if(/^(Character studio|Character creator|Advanced appearance|Classic creator|Create your character)(?:$|Complete initial|Choose and customize|Customize supported|3D preview)/i.test(label))b.remove();
 }
}
new MutationObserver(prune).observe($('panel'),{childList:true,subtree:true});
hub(true);
})();
