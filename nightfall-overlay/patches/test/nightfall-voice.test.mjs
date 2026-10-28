import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

test('built-in neural voices are wired into the native app and web dialogue',()=>{
 const android=read('android/app/src/main/java/com/lastsignal/story/MainActivity.java');
 const engine=read('android/app/src/main/java/com/lastsignal/story/NightFallTts.kt');
 const html=read('index.html');
 const project=read('android/build.gradle');
 const app=read('android/app/build.gradle');
 assert.match(android,/new NightFallTts\(MainActivity\.this\)/);
 assert.match(android,/@JavascriptInterface public void speakCharacter\(/);
 assert.match(android,/neuralTts\.stop\(\)/);
 assert.match(engine,/OfflineTts\(assetManager = activity\.assets, config = config\)/);
 assert.match(engine,/model\.generate\(line, sid = sid/);
 assert.match(engine,/characterVariant \* 2 \+ if \(isFemale\) 1 else 0/);
 assert.match(engine,/lexicon-en-us\.txt/);
 assert.match(html,/TLSVoiceNative\.speakCharacter\(/);
 assert.match(html,/speakNaturally\(s\.line,s\.mood\|\|selected\.genre,s\.speaker/);
 assert.match(html,/id="currentSpeakerGender"/);
 assert.match(html,/nightfall_character_voice_genders_v1/);
 assert.match(html,/speakerGenderOverrides\[speakerGenderKey\(character\)\]/);
 assert.match(project,/org\.jetbrains\.kotlin\.android/);
 assert.match(app,/id 'org\.jetbrains\.kotlin\.android'/);
});

test('neural dialogue remains offline and falls back to an installed Android voice',()=>{
 const engine=read('android/app/src/main/java/com/lastsignal/story/NightFallTts.kt');
 assert.doesNotMatch(engine,/HttpURLConnection|https?:\/\/|fetch\(/);
 assert.match(engine,/activity\.speakDevice\(line, rate, pitch\)/);
 assert.match(engine,/request\.incrementAndGet\(\)/);
 assert.match(engine,/if \(id != request\.get\(\)\)/);
});
