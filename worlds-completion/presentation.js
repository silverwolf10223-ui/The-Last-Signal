(function(root){'use strict';
const defaults={hudOpacity:100,joystickSize:100,joystickSide:'left',showMap:true,showObjective:true,effects:65,ambient:30,weather:25,music:0,voice:70,voiceName:'',personality:'Balanced'};
const traits=['Balanced','Empathetic','Pragmatic','Reserved'];
function settings(s){const a=s.world.presentation??={...defaults};return a;}
function set(s,k,v){if(!Object.hasOwn(defaults,k))return false;const a=settings(s);if(['hudOpacity','joystickSize','effects','ambient','weather','music','voice'].includes(k)){const min=k==='hudOpacity'?35:k==='joystickSize'?75:0,max=k==='joystickSize'?140:100;if(!Number.isInteger(v)||v<min||v>max)return false;}else if(k==='joystickSide'&&!['left','right'].includes(v)||['showMap','showObjective'].includes(k)&&typeof v!=='boolean'||k==='personality'&&!traits.includes(v)||k==='voiceName'&&(typeof v!=='string'||v.length>160))return false;a[k]=v;return true;}
function valid(s){if(s.world.presentation===undefined)return true;const a=s.world.presentation;if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!Object.hasOwn(defaults,k)))return false;for(const [k,v] of Object.entries(a)){if(!set({world:{presentation:{...defaults}}},k,v))return false;}return Object.keys(defaults).every(k=>Object.hasOwn(a,k));}
// Bounded, offline synthesis profiles: distinguish terrain, weather and equipped weapon.
const steps={interior:[.10,420,105,.72],road:[.09,1500,115,.6],forest:[.17,1050,75,.7],snow:[.20,2300,65,.8],wet:[.18,550,60,.9],soil:[.13,720,90,.65]};
function footstep({indoors=false,swimming=false,theme='',x=0,z=0}={}){if(indoors)return steps.interior;if(swimming||theme==='wetland'&&x>7)return steps.wet;if(Math.abs(x)<2||Math.abs(z+4)<2)return steps.road;if(theme==='snow')return steps.snow;if(['forest','grove'].includes(theme))return steps.forest;return steps.soil;}
const weatherProfiles={Rain:[.8,2200,.035],Storm:[.8,1250,.075],Snow:[.6,400,.025],Fog:[.45,260,.018]};
function weatherSound(weather,indoors=false){const p=weatherProfiles[weather];return p?[p[0],indoors?Math.min(650,p[1]):p[1],p[2]*(indoors?.35:1)]:null;}
function weaponSound(id,kind){if(['crossbow','longbow','lastLight'].includes(id))return [.11,2500,420,.42];if(/sword|blade|knife|dagger/i.test(id||''))return [.1,2800,250,.55];if(/axe|hammer|mace|club/i.test(id||''))return [.16,650,80,.48];return [.11,kind==='hit'?900:1300,125,.42];}
const api={defaults,traits,settings,set,valid,footstep,weatherSound,weaponSound};if(typeof module!=='undefined')module.exports=api;else root.WorldPresentation=api;
})(globalThis);
