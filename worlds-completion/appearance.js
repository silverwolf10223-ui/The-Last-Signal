(function(root){'use strict';
const colors={skin:['#ffffff','#ead1b8','#c79b78','#926749','#694b3b'],hair:['#ffffff','#35271e','#785332','#c9ab75','#322d2b','#a84d35'],eyes:['#ffffff','#725a42','#667e58','#57849a','#777675']};
const defaults={skin:'#ffffff',hair:'#ffffff',eyes:'#ffffff',shoulders:1,waist:1,legs:1,muscle:1};
function get(s){return s.world.appearance??={...defaults};}
function set(s,k,v){if(!Object.hasOwn(defaults,k))return false;if(colors[k]?!colors[k].includes(v):!Number.isFinite(v)||v<.85||v>1.15)return false;get(s)[k]=v;return true;}
function valid(s){const a=s.world.appearance;if(a===undefined)return true;return !!a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===Object.keys(defaults).length&&Object.entries(a).every(([k,v])=>set({world:{}},k,v));}
function preset(s){return {...get(s)};}
function applyPreset(s,a){if(!valid({world:{appearance:a}})||!a)return false;s.world.appearance={...a};return true;}
function meshCategory(name){const n=String(name).toLowerCase();if(/eyebrow|eyelash|beard|moustache|mustache|hair/.test(n))return 'hair';if(/iris|pupil|eyeball|eye[_ .-]?[lr]?$/.test(n))return 'eyes';if(/skin|face|head|body|hands|neck/.test(n)&&!/shirt|trousers|outfit|cloth|top|shoes/.test(n))return 'skin';return null;}
function boneCategory(name){const n=String(name).toLowerCase().replace(/[^a-z0-9]/g,'');if(/clavicle|collar|shoulder/.test(n))return 'shoulders';if(/spine1$|spine2$|waist/.test(n))return 'waist';if(/thigh|upperleg|upleg/.test(n))return 'legs';if(/upperarm|bicep|rightarm$|leftarm$/.test(n))return 'muscle';return null;}
const avatars=['ethan','emma','hannah','andre','carlos','mei','priya','leo','mia','noah'],tints=['#ffffff','#687a52','#71523f','#415671','#4c4d50'],outfits=['original','shirt','tee'];
function characterPreset(input){if(!input||typeof input!=='object'||Array.isArray(input)||!avatars.includes(input.avatar)||typeof input.name!=='string'||!input.name.trim()||input.name.trim().length>32||!Number.isFinite(input.height)||input.height<.85||input.height>1.15||!Number.isFinite(input.build)||input.build<.85||input.build>1.15||!tints.includes(input.tint)||!outfits.includes(input.outfit))return null;return {name:input.name.trim(),avatar:input.avatar,height:input.height,build:input.build,tint:input.tint,outfit:input.outfit};}
function applyCharacterPreset(s,input){const clean=characterPreset(input);if(!clean)return false;const background=s.world.progression?.background||'Traveler';const age=s.world.character?.age;s.world.character={...clean,background,...(Number.isInteger(age)&&age>=18&&age<=120?{age}:{})};s.world.visualAvatar=clean.avatar;return true;}
const api={colors,defaults,get,set,valid,preset,applyPreset,meshCategory,boneCategory,characterPreset,applyCharacterPreset};if(typeof module!=='undefined')module.exports=api;else root.WorldAppearance=api;
})(globalThis);
