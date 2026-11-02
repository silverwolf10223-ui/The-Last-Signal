'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const site=path.resolve(__dirname,'..');
const native=path.resolve(__dirname,'../android/app/src/main/java/com/lastsignal/story/MainActivity.java');
let checks=0;
const check=(name,fn)=>{fn();checks++;console.log('PASS '+name)};
check('Android source working copy exists and all gameplay patches were overlaid',()=>{
  assert.ok(fs.existsSync(native));
  for(const file of ['index.html','nightfall-dungeon.js','nightfall-simulation.js','nightfall-life-mode.js','tls-v34.js','nightfall-continuity.js','sw.js'])
    assert.ok(fs.existsSync(path.join(site,file)),file+' is missing');
});
check('all inline HTML and external JavaScript files have valid syntax',()=>{
  const html=fs.readFileSync(path.join(site,'index.html'),'utf8');
  let count=0;
  for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(match[1].trim()){
    new vm.Script(match[1],{filename:'index.html inline script'});count++;
  }
  assert.ok(count>=5);
  for(const filename of ['sw.js','nightfall-dungeon.js','nightfall-simulation.js','nightfall-life-mode.js','tls-v34.js','tls-v35-visuals.js','nightfall-continuity.js'])
    new vm.Script(fs.readFileSync(path.join(site,filename),'utf8'),{filename});
});
check('no local script or stylesheet referenced by index.html is missing',()=>{
  const html=fs.readFileSync(path.join(site,'index.html'),'utf8');
  const refs=[...html.matchAll(/<(?:script|link)[^>]+(?:src|href)=["']([^"']+)["']/g)]
    .map(x=>x[1].split('?')[0]).filter(x=>!/^https?:/.test(x));
  for(const url of refs)assert.ok(fs.existsSync(path.join(site,url.replace(/^\//,''))),url+' is missing');
  assert.ok(refs.length>35);
});
check('offline precache never references absent assets',()=>{
  const sw=fs.readFileSync(path.join(site,'sw.js'),'utf8');
  const literals=sw.match(/const APP_FILES = (\[[^;]*\]);/);
  assert.ok(literals);const files=JSON.parse(literals[1].replaceAll("'",'"'));
  for(const file of files)if(file!=='/')assert.ok(fs.existsSync(path.join(site,file.replace(/^\//,''))),file+' is missing');
  assert.ok(files.includes('/nightfall-dungeon.js'));
  assert.ok(files.includes('/nightfall-simulation.js'));
});
check('native importer supports the update manifest without permitting arbitrary root JSON',()=>{
  const java=fs.readFileSync(native,'utf8');
  assert.match(java, /!"nightfall-update\.json"\.equals\(name\)/);
  assert.match(java,/!name\.matches\("\(\?:index/);
  assert.match(java,/if\(entry\.getSize\(\)>4_000_000\)/);
  assert.match(java,/total\+count>32_000_000/);
});
check('every dungeon choice runs through the referee instead of silently looping to the start',()=>{
  const html=fs.readFileSync(path.join(site,'index.html'),'utf8');
  const start=html.indexOf('async function choose(next,label,authoredConsequence,choiceEffect){');
  const end=html.indexOf('const voicePrefs=',start);
  assert.ok(start>=0&&end>start);
  const observed=[];
  const scope={selected:{id:'nightfall-dungeon'},window:{NightFallCinema:{generate:(text,mode)=>{observed.push({text,mode});return true}}},$:(id)=>({textContent:''})};
  vm.createContext(scope);
  vm.runInContext(html.slice(start,end),scope);
  scope.choose('start','Draw your sword and swing at the raider');
  scope.choose('start','Call out and ask the raider what they want');
  assert.deepEqual(JSON.parse(JSON.stringify(observed)),[
    {text:'Draw your sword and swing at the raider',mode:'Do'},
    {text:'Call out and ask the raider what they want',mode:'Say'}]);
});
check('the menu includes a dungeon and exactly one adult side story',()=>{
  const src=fs.readFileSync(path.join(site,'nightfall-life-mode.js'),'utf8');
  const ids=src.match(/const SIDE_IDS = \[([^\]]+)\]/)?.[1]||'';
  assert.match(ids,/nightfall-dungeon/);assert.match(ids,/velvet-roommates/);
  assert.doesNotMatch(ids,/silk-and-starlight/);
});
console.log(`${checks} Android/web integrity checks passed. Browser and signed APK execution remain unverified.`);
