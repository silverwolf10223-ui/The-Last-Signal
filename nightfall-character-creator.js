/* NightFall v6.8 — persistent character creator and appearance continuity.
 * Runs after one-time age entry, before the home menu. Never resets story saves.
 */
(()=>{'use strict';
if(window.NightFallCharacter)return;
const KEY='nightfall_player_character_v1',CAST='nightfall_cast_bible_v1',PROFILE='tls_player_profile_v1';
const $=id=>document.getElementById(id);
const trim=(value,max)=>String(value||'').trim().replace(/\s+/g,' ').slice(0,max);
function profile(){try{return JSON.parse(localStorage.getItem(PROFILE)||'{}')||{}}catch(_){return {}}}
function saved(){try{const p=JSON.parse(localStorage.getItem(KEY)||'null');return p&&p.name&&p.gender?p:null}catch(_){return null}}
function appearance(p){
 if(!p)return '';
 return [p.gender+' character named '+p.name,
  p.skin+' complexion',p.build+' build',p.hairColor+' '+p.hairStyle+' hair',
  p.eyeColor+' eyes',p.outfit+' outfit',p.detail?'distinctive feature: '+p.detail:''].filter(Boolean).join(', ');
}
function hash(text){let x=2166136261;for(const c of String(text))x=Math.imul(x^c.charCodeAt(0),16777619);return x>>>0}
const choose=(items,n,shift=0)=>items[(n+shift)%items.length];
function stableCast(name,world){
 const story=trim(world?.id||'story',90),id=story+'|'+name.toLowerCase();
 let map={};try{map=JSON.parse(localStorage.getItem(CAST)||'{}')||{}}catch(_){}
 if(map[id])return map[id];
 const n=hash(id);
 const item={name,appearance:[choose(['deep brown','chestnut','black','silver','auburn','dark blond'],n),
  choose(['short layered','long straight','curly','wavy shoulder-length','tied-back','messy'],n,5)+' hair',
  choose(['brown','blue','green','gray','amber','hazel'],n,9)+' eyes',
  choose(['lean','average','athletic','slender','broad-shouldered'],n,13)+' build'].join(', ')};
 map[id]=item;
 const entries=Object.keys(map);if(entries.length>140)for(const key of entries.slice(0,entries.length-140))delete map[key];
 try{localStorage.setItem(CAST,JSON.stringify(map))}catch(_){}
 return item;
}
function nameOnly(value){
 const name=trim(value,80).split(/\s[·|—]\s/)[0].replace(/\s+(?:speaks|says)$/i,'').trim();
 return /^(narrator|you|player|system|unknown|narration|story|inner voice)$/i.test(name)?'':name;
}
function bible({world,scene,state}={}){
 const character=saved(),all=[],seen=new Set(),story=world||{};
 function add(name,description){
  name=nameOnly(name);if(!name||seen.has(name.toLowerCase()))return;
  seen.add(name.toLowerCase());all.push(name+': '+description);
 }
 const playerRelevant=character&&(story.id==='nightfall-my-life'||story.id?.startsWith('custom-')||
  String(story.hero||'').toLowerCase().includes(character.name.toLowerCase()));
 if(playerRelevant){
  let desc=appearance(character);
  if(Number.isFinite(Number(state?.nfLife?.age)))desc+='; age in this specific scene: '+state.nfLife.age;
  add(character.name,desc);
 }
 for(const raw of [story.hero,scene?.speaker]){
  const name=nameOnly(raw);
  if(!name)continue;
  if(character&&name.toLowerCase()===character.name.toLowerCase()){add(name,appearance(character));continue}
  const record=stableCast(name,story);add(name,record.appearance);
 }
 return ('LOCKED CAST APPEARANCE (retain the same hair, eye colors, face and distinguishing traits in every future image): '+
  all.slice(0,5).join(' | ')+'. Show a person only when this scene actually places them on camera. '+
  'Other names in narration are not permission to replace the established identities.').slice(0,1300);
}
const stylesheet=document.createElement('style');stylesheet.textContent=
 '#nfCreatorScreen{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;'+
 'background:linear-gradient(165deg,#061021f4,#120c2df5),url(/art/live/v34-hero.webp) center/cover;'+
 'padding:max(16px,env(safe-area-inset-top)) 15px max(16px,env(safe-area-inset-bottom));overflow:auto;box-sizing:border-box;}'+
 '#nfCreatorScreen[hidden]{display:none!important}body.nf-character-open{overflow:hidden!important}'+
 '.nf-creator-card{width:min(100%,620px);max-height:94dvh;overflow:auto;box-sizing:border-box;'+
 'background:linear-gradient(145deg,#151a38eb,#0a172beb);border:1px solid #a68bf5a0;'+
 'border-radius:22px;box-shadow:0 25px 70px #000b;color:#f3f0ff;padding:22px;font:14px/1.5 system-ui,sans-serif}'+
 '.nf-creator-card h2{margin:4px 0 8px;font-size:25px;color:#f0d5ff}.nf-creator-kicker{font-size:11px;'+
 'letter-spacing:.14em;color:#a9b9ff;font-weight:850}.nf-creator-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}'+
 '.nf-creator-card label{display:block;color:#dce5ff;font-size:12px;font-weight:700;margin-top:12px}'+
 '.nf-creator-card input,.nf-creator-card select{display:block;width:100%;min-width:0;box-sizing:border-box;'+
 'margin-top:5px;padding:12px;border:1px solid #7c7aaf;border-radius:11px;color:#fff;background:#101a34;font:inherit}'+
 '.nf-creator-preview{border-radius:14px;padding:14px;margin:13px 0;color:#d8eeff;border:1px solid #6a7bba;'+
 'background:linear-gradient(130deg,#43348180,#0b394b80);min-height:50px}'+
 '.nf-creator-btn{width:100%;margin-top:16px;padding:14px;border-radius:12px;border:1px solid #dfb3ff;'+
 'background:linear-gradient(110deg,#7441ca,#325fbc);color:white;font-weight:800;font-size:15px}'+
 '.nf-creator-note{font-size:12px;color:#bfcbe7;margin:8px 0}'+
 '@media(max-width:430px){.nf-creator-grid{grid-template-columns:1fr}.nf-creator-card{padding:17px}}';
let overlay=null,form=null;
const pick=(id,list)=>'<label for="'+id+'">'+list[0]+'<select id="'+id+'">'+
 list.slice(1).map(item=>'<option value="'+item+'">'+item+'</option>').join('')+'</select></label>';
function build(){
 if(overlay)return;
 document.head.appendChild(stylesheet);
 overlay=document.createElement('section');overlay.id='nfCreatorScreen';overlay.hidden=true;
 overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
 overlay.setAttribute('aria-labelledby','nfCreatorTitle');
 overlay.innerHTML='<form class="nf-creator-card" id="nfCreatorForm">'+
 '<div class="nf-creator-kicker">NIGHTFALL / STEP 2 OF 2</div>'+
 '<h2 id="nfCreatorTitle">Create your character</h2>'+
 '<p class="nf-creator-note">Your appearance will be remembered in new story scenes so your character does not change from picture to picture.</p>'+
 '<label for="nfName">Character name<input id="nfName" type="text" maxlength="40" required placeholder="Choose a name" autocomplete="off"></label>'+
 '<div class="nf-creator-grid">'+
 pick('nfGender',['Gender','Female','Male'])+
 pick('nfSkin',['Complexion','fair','light','medium','tan','deep','dark'])+
 pick('nfBuild',['Build','average','slender','athletic','broad','petite'])+
 pick('nfHairStyle',['Hair style','short layered','long straight','shoulder-length wavy','curly','braided','tied back'])+
 pick('nfHairColor',['Hair color','black','dark brown','auburn','blond','silver','red','blue'])+
 pick('nfEyeColor',['Eye color','brown','blue','green','hazel','gray','amber','violet'])+
 pick('nfOutfit',['Signature outfit','casual jacket','hoodie and jeans','school uniform','adventurer outfit','dark coat','fantasy robes','streetwear'])+
 pick('nfLookFor',['See more of','Balanced mix','Female characters','Male characters'])+
 '</div>'+
 '<label for="nfDetail">Distinctive feature (optional)<input id="nfDetail" type="text" maxlength="90" placeholder="Scar, glasses, freckles, necklace…"></label>'+
 '<div class="nf-creator-preview" id="nfCreatorPreview" aria-live="polite"></div>'+
 '<p class="nf-creator-note">Your character can grow older during the story while keeping recognizable features. You can edit the appearance later in Settings.</p>'+
 '<button type="submit" class="nf-creator-btn">✦ Save character & enter NightFall</button>'+
 '<p id="nfCreatorError" role="status" class="nf-creator-note"></p></form>';
 document.body.append(overlay);form=$('nfCreatorForm');
 form.addEventListener('input',preview);
 form.addEventListener('change',preview);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const name=trim($('nfName').value,40);
  if(name.length<2){$('nfCreatorError').textContent='Give your character a name of at least 2 characters.';return}
  const gender=$('nfGender').value.toLowerCase(),record={
   name,gender,skin:$('nfSkin').value,build:$('nfBuild').value,
   hairStyle:$('nfHairStyle').value,hairColor:$('nfHairColor').value,
   eyeColor:$('nfEyeColor').value,outfit:$('nfOutfit').value,
   detail:trim($('nfDetail').value,90),createdAt:saved()?.createdAt||Date.now()
  };
  try{
   localStorage.setItem(KEY,JSON.stringify(record));
   const current=profile();current.gender=gender;
   current.lookFor=$('nfLookFor').value==='Female characters'?'female':$('nfLookFor').value==='Male characters'?'male':'balanced';
   localStorage.setItem(PROFILE,JSON.stringify(current));
  }catch(_){$('nfCreatorError').textContent='Could not save character. Free storage and try again.';return}
  overlay.hidden=true;document.body.classList.remove('nf-character-open');
  document.body.classList.add('tls-home-screen');$('entryOptions')?.classList.remove('hide');
  if(typeof renderLibrary==='function')try{renderLibrary()}catch(_){}
  window.dispatchEvent(new Event('nightfall:character-ready'));
 });
}
function preview(){
 const p={name:$('nfName').value||'Your hero',gender:$('nfGender').value.toLowerCase(),
 skin:$('nfSkin').value,build:$('nfBuild').value,hairStyle:$('nfHairStyle').value,
 hairColor:$('nfHairColor').value,eyeColor:$('nfEyeColor').value,outfit:$('nfOutfit').value,
 detail:trim($('nfDetail').value,90)};
 $('nfCreatorPreview').textContent='✦ '+appearance(p);
}
function open(required=false){
 if(!profile().age)return false;
 build();const p=saved();const f=profile();
 $('nfName').value=p?.name||'';
 $('nfGender').value=p?.gender==='male'?'Male':f.gender==='male'?'Male':'Female';
 for(const [id,key] of [['nfSkin','skin'],['nfBuild','build'],['nfHairStyle','hairStyle'],
  ['nfHairColor','hairColor'],['nfEyeColor','eyeColor'],['nfOutfit','outfit']]){
  if(p?.[key])$(id).value=p[key];
 }
 $('nfDetail').value=p?.detail||'';
 $('nfLookFor').value=f.lookFor==='male'?'Male characters':f.lookFor==='female'?'Female characters':'Balanced mix';
 $('nfCreatorError').textContent='';
 overlay.hidden=false;document.body.classList.add('nf-character-open');preview();
 $('nfName').focus();return true;
}
function ensure(){if(!saved()&&profile().age&&!document.body.classList.contains('playing'))open(true)}
window.NightFallCharacter={version:'6.8',get:saved,appearance:()=>appearance(saved()),bible,open,ensure};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ensure,{once:true});else ensure();
})();