(function(root){'use strict';
const key='nightfall.worlds.diagnostics.v1',max=30;
function read(storage){try{const a=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.type==='string'&&typeof x.message==='string'&&Number.isFinite(x.time)&&Number.isSafeInteger(x.count)&&x.count>0).slice(-max):[];}catch{return [];}}
function record(storage,type,message,time=Date.now()){const a=read(storage),t=String(type).slice(0,60),m=String(message||'Unknown error').replace(/\s+/g,' ').slice(0,350);if(!Number.isFinite(time))return false;const previous=a.at(-1);if(previous?.type===t&&previous?.message===m&&time-previous.time>=0&&time-previous.time<60000){previous.count=Math.min(100000,previous.count+1);previous.time=time;}else a.push({type:t,message:m,time,count:1});try{storage.setItem(key,JSON.stringify(a.slice(-max)));return true;}catch{return false;}}
function clear(storage){try{storage.removeItem(key);return true;}catch{return false;}}
const api={key,read,record,clear};if(typeof module!=='undefined')module.exports=api;else root.WorldDiagnostics=api;
})(globalThis);
