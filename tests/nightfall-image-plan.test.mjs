import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSceneImagePrompt,buildSafeSceneRetryPrompt } from '../nightfall-image-plan.mjs';

const scene={
 story:'Storm Crossing',genre:'Fantasy adventure',hero:'Mara',heroGender:'female',
 label:'Old Stone Bridge',title:'The Broken Gate',speaker:'Theo',
 narrative:'Mara runs across the narrow bridge carrying the brass lantern. Theo remains at the locked gate with the iron key. A storm rises overhead.',
 visualDirection:'Wide cinematic shot shows Mara on the bridge and Theo back at the gate, heavy rain and the brass lantern lighting wet stone.',
 castBible:'Mara: long black hair, green eyes, brown cloak. Theo: silver hair, dark eyes, scar under left cheek, green traveling coat.',
 playerSpace:{surface:'bed',pose:'lying down',contact:'someone beside hero'},
 audience:{age:19}
};
const rendered=buildSceneImagePrompt(scene);
assert.ok(rendered.length<=2900,'fits Runware prompt character budget');
for(const detail of ['Mara runs across','brass lantern','Theo remains','locked gate','long black hair','silver hair','Old Stone Bridge'])
 assert.ok(rendered.includes(detail),'Current frame must preserve '+detail);
assert.ok(!rendered.includes('lying down'),'Old player pose must not override a scene with actual movement');
assert.ok(!rendered.includes('surface":"bed'),'Do not force a past bed into a bridge scene');
assert.match(rendered,/INDEPENDENT STORY SAVE: Storm Crossing/,'image plan must identify the specific saved story');
assert.ok(rendered.indexOf('RECURRING CHARACTER IDENTITY')<rendered.indexOf('CURRENT STAGE'),'Cast identity must survive prompt truncation');
const filtered=buildSafeSceneRetryPrompt(scene);
for(const detail of ['Mara runs across','brass lantern','Theo remains','locked gate','Old Stone Bridge'])
 assert.ok(filtered.includes(detail),'Provider-safe retry must preserve '+detail);
assert.ok(!/calm, expressive moment between/.test(filtered),'Never replace the scene with generic people chatting');

const stationary=buildSceneImagePrompt({
 hero:'Noah',label:'Library',narrative:'Noah looks at the map without moving.',
 playerSpace:{surface:'chair',pose:'seated',facing:'table'}
});
assert.ok(stationary.includes('UNCHANGED SPATIAL CONTEXT'),'Unchanged location may retain current body context');
const lengthy=buildSceneImagePrompt({...scene,narrative:'A complicated action. '.repeat(300),visualDirection:'Precise composition. '.repeat(140)});
assert.ok(lengthy.includes('RECURRING CHARACTER IDENTITY'),'A lengthy scene cannot trim away character memory');
assert.ok(lengthy.length<=2900);
const adultRomance=buildSceneImagePrompt({...scene,storyAge:18,genre:'adult romance',
 narrative:'Mara and Theo hold hands at a formal dinner, both wearing evening jackets.'});
assert.match(adultRomance,/adults age 18 or older/,'adult romance imagery declares all on-screen partners adult');
assert.match(adultRomance,/Do not depict sexual acts/,'opaque bedding is not a way to depict explicit acts');
const younger=buildSceneImagePrompt({...scene,storyAge:17});
assert.match(younger,/no sexualized portrayal/,'a saved minor cannot be portrayed sexually');

const filteredRomance=buildSafeSceneRetryPrompt({
 storyAge:18,label:'Academy Entrance - Rainy Alley',hero:'Kolt',speaker:'Classmate',
 genre:'adult romance',narrative:'Kolt puts his hands on her hips as she laughs breathlessly.',
 castBible:'Kolt and his classmate are adults with established clothing.'
});
assert.ok(filteredRomance.includes('Academy Entrance - Rainy Alley'),'fallback keeps precise place');
assert.ok(filteredRomance.includes('hands on her hips'),'fully clothed non-explicit contact should stay in the scene');
assert.match(filteredRomance,/visibly adult person aged 18 or older/,'adult age remains explicit');
const hotelStraddle={
 storyAge:18,hero:'Kolt',speaker:'Claire',label:'Hotel Room',genre:'adult romance',
 narrative:'Claire flips their positions, straddling Kolt playfully as they trade smiles.',
 castBible:'Kolt has short black hair and a white shirt. Claire has wavy brown hair and a black shirt.'
};
for(const [label,prompt] of [
 ['regular',buildSceneImagePrompt(hotelStraddle)],
 ['non-explicit retry',buildSafeSceneRetryPrompt(hotelStraddle)]
]){
 assert.match(prompt,/ESSENTIAL BODY POSITION/,'hotel '+label+' must depict the straddling arrangement');
 assert.match(prompt,/Claire sits astride Kolt/,'hotel '+label+' must preserve which actor straddles whom');
 assert.match(prompt,/knees to either side/,'hotel '+label+' must define the physical placement');
 assert.match(prompt,/not draw them standing, side by side or separated/,'hotel '+label+' must forbid the observed wrong pose');
 assert.match(prompt,/opaque underwear is the MINIMUM permitted coverage/,'adult '+label+' has underwear minimum');
 assert.match(prompt,/Never undress fully clothed characters without a story action/,'hotel '+label+' keeps saved outfits');
 assert.ok(prompt.length<=2900,'provider prompt limit still applies');
}
const academyFollow={
 storyAge:18,hero:'Kolt',speaker:'Classmate',label:'Academy Entrance - Rainy Alley',
 genre:'adult romance',narrative:"The Classmate laughs as Kolt's hands settle on her hips.",
 previousNarrative:"The adult classmate sits astride Kolt's lap, facing him.",
 previousLabel:'Academy Entrance - Rainy Alley'
};
assert.match(buildSceneImagePrompt(academyFollow),/CONTINUE THE IMMEDIATELY PRIOR POSE/,'same-location adult pose continues when player only changes hand position');
assert.match(buildSafeSceneRetryPrompt(academyFollow),/CONTINUE THE IMMEDIATELY PRIOR POSE/,'safe retry does not turn lap-sitting into standing');
assert.doesNotMatch(buildSceneImagePrompt({...academyFollow,label:'Library'}),/CONTINUE THE IMMEDIATELY PRIOR POSE/,'location change clears prior pose');
assert.doesNotMatch(buildSceneImagePrompt({...academyFollow,narrative:'The Classmate stands up and walks away.'}),/CONTINUE THE IMMEDIATELY PRIOR POSE/,'explicit movement cancels prior lap position');
const under18Straddle=buildSceneImagePrompt({...hotelStraddle,storyAge:17});
assert.doesNotMatch(under18Straddle,/ESSENTIAL BODY POSITION/,'minor must not receive adult intimacy cues');
assert.match(under18Straddle,/age-appropriate, non-romantic reaction/,'minor romantic pose becomes age-appropriate');
assert.match(under18Straddle,/Under-18 characters must remain in age-appropriate everyday clothing/,'minor clothing rule is explicit');
assert.doesNotMatch(buildSafeSceneRetryPrompt({...hotelStraddle,storyAge:17}),/ESSENTIAL BODY POSITION/,'fallback also protects minors');
const underwearScene=buildSceneImagePrompt({...hotelStraddle,
 narrative:'Claire changes into a bra and panties while Kolt wears boxers.'});
assert.match(underwearScene,/bra and panties/,'adult underwear specified by the story is kept');
assert.match(underwearScene,/Kolt wears boxers/,'adult underwear continuity is kept');
const server=readFileSync('server.mjs','utf8');
assert.match(server,/buildSceneImagePrompt\(body\)/,'All story genres must use scene-accurate planning');
assert.doesNotMatch(server,/function safeRomanceArtPrompt/,'The hardcoded romance scene mapper must be gone');
console.log('NightFall universal scene-art consistency checks passed');
