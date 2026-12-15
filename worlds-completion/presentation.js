(function(root){'use strict';
const defaults={hudOpacity:100,joystickSize:100,joystickSide:'left',showMap:true,showObjective:true,effects:65,ambient:30,weather:25,music:0,voice:70,voiceName:'',personality:'Balanced'};
const traits=['Balanced','Empathetic','Pragmatic','Reserved'];
function settings(s){const a=s.world.presentation??={...defaults};return a;}
function set(s,k,v){if(!Object.hasOwn(defaults,k))return false;const a=settings(s);if(['hudOpacity','joystickSize','effects','ambient','weather','music','voice'].includes(k)){const min=k==='hudOpacity'?35:k==='joystickSize'?75:0,max=k==='joystickSize'?140:100;if(!Number.isInteger(v)||v<min||v>max)return false;}else if(k==='joystickSide'&&!['left','right'].includes(v)||['showMap','showObjective'].includes(k)&&typeof v!=='boolean'||k==='personality'&&!traits.includes(v)||k==='voiceName'&&(typeof v!=='string'||v.length>160))return false;a[k]=v;return true;}
function valid(s){if(s.world.presentation===undefined)return true;const a=s.world.presentation;if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!Object.hasOwn(defaults,k)))return false;for(const [k,v] of Object.entries(a)){if(!set({world:{presentation:{...defaults}}},k,v))return false;}return Object.keys(defaults).every(k=>Object.hasOwn(a,k));}
const api={defaults,traits,settings,set,valid};if(typeof module!=='undefined')module.exports=api;else root.WorldPresentation=api;
})(globalThis);
