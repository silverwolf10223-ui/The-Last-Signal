import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildSceneImagePrompt} from '../nightfall-image-plan.mjs';
test('escape scene includes both participants and the actual motion before generic style',()=>{
 const prompt=buildSceneImagePrompt({hero:'Kolt',heroGender:'male',speaker:'Classmate',storyAge:18,
 label:'ADULTHOOD · AGE 18',narrative:"Kolt grabs Classmate's arm and pulls her briskly away from the immobilized man. She hesitates, then runs with him down the alley.",
 visualDirection:'Medium-wide side view of Kolt and the female classmate running down a narrow alley together.',
 castBible:'PLAYER Kolt: blond hair, gray hoodie | Classmate: brown hair, academy uniform',previousNarrative:'An old bedroom with a blue blanket',previousLabel:'Bedroom'});
 assert.match(prompt,/CURRENT ACTION: Kolt grabs Classmate/);
 assert.match(prompt,/VISIBLE ACTORS: Kolt \(male\) and Classmate/);
 assert.match(prompt,/No single-person portrait/);
 assert.match(prompt,/female classmate running down a narrow alley together/);
 assert.doesNotMatch(prompt,/blue blanket/);
 assert.match(prompt,/not the age\/chapter title/);
 assert.ok(prompt.length<=2900);
});
test('prefetch uses the final saved scene, not its predecessor',()=>{
 const browser=fs.readFileSync(new URL('../tls-v35-visuals.js',import.meta.url),'utf8');
 const story=fs.readFileSync(new URL('../tls-v34.js',import.meta.url),'utf8');
 const prefetch=browser.slice(browser.indexOf('function prefetchForAction('),browser.indexOf('const canShow=',browser.indexOf('function prefetchForAction(')));
 assert.match(prefetch,/label:finalScene\.location\|\|finalScene\.label/);
 assert.match(prefetch,/speaker:finalScene\.speaker/);
 assert.match(prefetch,/narrative:finalScene\.text/);
 assert.match(story,/visualPrompt:visualPlan,finalScene:nextScene/);
});
