import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const index=read('index.html');
const java=read('android/app/src/main/java/com/lastsignal/story/NightFallImageBridge.java');
const activity=read('android/app/src/main/java/com/lastsignal/story/MainActivity.java');
const cpp=read('android/app/src/main/cpp/nightfall_image.cpp');
test('NightFall identity is distinct from playable story title',()=>{
 assert.match(index,/<title>NightFall — Interactive Anime Stories<\/title>/);
 assert.match(index,/"id":"signal","title":"The Last Signal"/);
});
test('Local custom story scenes branch and survive resume',()=>{
 assert.match(index,/async function tlsGenerateNextCustomScene\(/);
 assert.match(index,/state\.aiScenes\[sceneId\]/);
 assert.match(index,/saved\.aiScenes\?\.\[saved\.scene\]/);
});
test('An offline image engine is wired with persistent cache and safe fallback',()=>{
 assert.match(activity,/new NightFallImageBridge\(this,webView,aiWorker\)/);
 assert.match(java,/nativeGenerate\(String path,String prompt,long seed\)/);
 assert.match(cpp,/generate_image\(context,&params,&result\)/);
 assert.match(index,/indexedDB\.open\('nightfall_generated_art'/);
 assert.match(index,/nightFallIllustrateScene\(s,sceneKey,art,stage\)/);
 assert.match(index,/OFFLINE ART UNAVAILABLE/);
 assert.match(index,/Generate custom cover offline/);
 assert.doesNotMatch(index,/Online AI-generated scenes — uses image credits/);
});
