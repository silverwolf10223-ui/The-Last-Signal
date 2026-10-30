/**
 * Rebuild the complete offline NightFall library from the verified v4.7 archives.
 * Preserve newer 6.4 worlds. Older missing worlds are loaded only when launched,
 * avoiding a 20 MiB story JSON parse during Android WebView startup.
 *
 * Run: node tools/restore_offline_library.mjs ../nightfall_legacy_reconstructed/project
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const legacy = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !fs.existsSync(path.join(legacy, 'story-packs'))) {
  throw new Error('Pass a previously verified offline archive project directory');
}

function readGlobals(root, files) {
  const sandbox = {window:{}};
  for (const file of files) {
    vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),sandbox,{filename:file,timeout:30000});
  }
  return JSON.parse(JSON.stringify(sandbox.window));
}
const sourceFiles=['tls-v28-shared.js','age-story-packs.js','tls35-pack-map.js','tls47-offline-index.js'];
const old=readGlobals(legacy,sourceFiles),now=readGlobals(project,sourceFiles);
const safeId=id=>typeof id==='string'&&/^[a-z0-9_-]{1,90}$/i.test(id);
const ensureWorld=w=>{
  if(!w||!safeId(w.id)||!w.scenes?.[w.start||'start'])throw Error('Invalid legacy world '+w?.id);
  return w;
};
const current = new Map([
  ...(now.TLS_V28_SHARED_WORLDS || []),
  ...Object.values(now.TLS_STORY_PACKS || {}).flat()
].map(w=>[w.id,w]));
const dir=path.join(project,'content','story-data');
fs.mkdirSync(dir,{recursive:true});
let archived=0;
const meta=w=>{
  ensureWorld(w);
  const currentWorld=current.get(w.id);
  if(currentWorld)return currentWorld; // Newer complete stories always win.
  const storyPath=path.join(dir,w.id+'.json');
  fs.writeFileSync(storyPath,JSON.stringify(w)+'\n');
  archived++;
  const start=w.start||'start',scene=w.scenes[start];
  return {
    id:w.id,title:w.title,genre:w.genre,tone:w.tone,desc:w.desc,
    tags:w.tags,hero:w.hero,stats:w.stats,start,audience:w.audience,
    librarySynopsis:w.librarySynopsis,storyVersion:w.storyVersion,
    scenes:{[start]:{label:scene.label||'Opening scene',title:scene.title||w.title}},
    _nightfallLazy:true
  };
};

const shared=(old.TLS_V28_SHARED_WORLDS||[]).map(meta);
const hero=(old.TLS_STORY_PACKS?.hero||[]).map(meta);
const adult=(old.TLS_STORY_PACKS?.adult||[]).map(meta);
for(const part of [shared,hero,adult]){
  if(new Set(part.map(w=>w.id)).size!==part.length)throw Error('Duplicate story ID in offline library');
}
if(shared.length!==100||hero.length!==67||adult.length!==68) {
  throw Error('Expected 100 shared, 67 youth and 68 adult stories; got '+[shared.length,hero.length,adult.length]);
}
// Keep current worlds that were introduced after the archived collection.
const sharedIds=new Set(shared.map(w=>w.id)),heroIds=new Set(hero.map(w=>w.id)),adultIds=new Set(adult.map(w=>w.id));
for(const w of now.TLS_V28_SHARED_WORLDS||[])if(!sharedIds.has(w.id))shared.push(w);
for(const w of now.TLS_STORY_PACKS?.hero||[])if(!heroIds.has(w.id))hero.push(w);
for(const w of now.TLS_STORY_PACKS?.adult||[])if(!adultIds.has(w.id))adult.push(w);

const index={...old.TLS35PackIndex,...now.TLS35PackIndex};
const covers={...old.TLS47OfflineCovers,...now.TLS47OfflineCovers};
for(const id of Object.keys(index)){
  if(!safeId(id)||!fs.existsSync(path.join(project,'story-packs',id+'.zip'))){
    throw Error('Missing offline story artwork pack for '+id);
  }
}
for(const [id,asset] of Object.entries(covers)){
  if(!safeId(id)||typeof asset!=='string'||!asset.startsWith('/artwork/offline-covers/')||
     !fs.existsSync(path.join(project,asset.slice(1))))throw Error('Missing offline cover for '+id);
}

const header='/* Generated from the existing offline archives; do not hand-edit story IDs. */\n';
const catalog=header+`(() => {\n'use strict';\n`+
  `window.TLS_V28_SHARED_WORLDS=${JSON.stringify(shared)};\n`+
  `window.TLS_STORY_PACKS={hero:${JSON.stringify(hero)},adult:${JSON.stringify(adult)}};\n`+
  `const safe=id=>typeof id==='string'&&/^[a-z0-9_-]{1,90}$/i.test(id);\n`+
  `const pending=new Map();\n`+
  `window.NightFallStoryLibrary={count:${shared.length+hero.length+adult.length},async hydrate(world){\n`+
  `if(!world?._nightfallLazy)return world;\n`+
  `const id=world.id;if(!safe(id))throw Error('Invalid story identifier');\n`+
  `if(pending.has(id))return pending.get(id);\n`+
  `const task=(async()=>{const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);try{\n`+
  `const res=await fetch('/content/story-data/'+encodeURIComponent(id)+'.json',{cache:'force-cache',signal:controller.signal});\n`+
  `if(!res.ok)throw Error('Story file unavailable ('+res.status+')');\n`+
  `const data=await res.json();if(data?.id!==id||!data.scenes?.[data.start||'start'])throw Error('Damaged story data for '+id);\n`+
  `Object.assign(world,data);delete world._nightfallLazy;return world;\n`+
  `}finally{clearTimeout(timer)}})();pending.set(id,task);try{return await task}finally{pending.delete(id)}\n`+
  `}};\n})();\n`;
fs.writeFileSync(path.join(project,'nightfall-offline-library.js'),catalog);
fs.writeFileSync(path.join(project,'nightfall-offline-index.js'),header+
  `window.TLS35PackIndex={...${JSON.stringify(index)},...(window.TLS35PackIndex||{})};\n`+
  `window.TLS47OfflineCovers={...${JSON.stringify(covers)},...(window.TLS47OfflineCovers||{})};\n`);
console.log(JSON.stringify({shared:shared.length,under18:hero.length,adult:adult.length,lazy:archived,artPacks:Object.keys(index).length,offlineCovers:Object.keys(covers).length}));
