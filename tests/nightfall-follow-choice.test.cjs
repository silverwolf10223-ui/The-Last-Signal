const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// This reproduces the scene where Ana chose to follow her classmate, but the
// next narration only repeated an instruction to follow.
const cinema = fs.readFileSync('tls-v34.js', 'utf8');
const start = cinema.indexOf('function followActionUnresolved(');
const end = cinema.indexOf('function parseLocal(', start);
assert.ok(start > 0 && end > start, 'client follow-resolution guard must exist');
const {check, completeFollow} = vm.runInNewContext(cinema.slice(start, end) +
  '\n({check:followActionUnresolved, completeFollow:completeFollowBeat})');
const source = {character:{name:'Ana'}};
const unresolved = `The monster's heavy claws strike the wall beside Ana and the Classmate.
The corridor shakes, forcing the girls to drop low. The Classmate shouts, "Get through now!"`;
assert.equal(check({narrative:unresolved},'*follows classmate*','Do',source),true,
  'repeating a follow prompt must be rejected');
assert.equal(check({narrative:'Ana follows the Classmate through the gap and reaches the stairwell.'},'*follows classmate*','Do',source),false,
  'completed follow action must pass');
assert.equal(check({narrative:'Ana attempts to follow the Classmate, but the doorway collapses and blocks her.'},'*follows classmate*','Do',source),false,
  'an explicitly blocked physical attempt is a resolved consequence');
assert.equal(check({narrative:'The Classmate tells Ana to follow her as the monster closes in.'},'*follows classmate*','Do',source),true,
  'an NPC instruction is not a completed player action');

assert.equal(check({narrative:'Ana and the Classmate sprint through the gap as the wall crumbles.'},'*follow classmate*','Do',source),false,
  'compound subjects must not be falsely rejected');
assert.equal(check({narrative:'The two scramble through the broken opening together.'},'*follow classmate*','Do',source),false,
  'other natural descriptions of following must count as movement');
assert.equal(check({narrative:'The Classmate crawls ahead and tells Ana to catch up.'},'*follow classmate*','Do',source),true,
  'movement by the NPC alone is not progress for the player');
const oldScene = {label:'Collapsed school corridor',text:
  'The monster strikes the wall beside Ana and the Classmate. The girls duck as rubble rains down; the gap is closing.'};
const rescued = completeFollow({narrative:'The Classmate tells Ana to follow'},'*follow classmate*',source,oldScene);
assert.equal(check(rescued,'*follow classmate*','Do',source),false,
  'the locally completed follow scene must enact the selected action');
assert.match(rescued.narrative,/Ana follows the Classmate through the narrow opening/,
  'the bridge must depict Ana making it through the gap');
assert.match(rescued.visualPrompt,/Both characters are GIRLS/,
  'scene art must preserve that Ana and her classmate are girls');
assert.match(cinema,/data=completeFollowBeat\(data,action,p,previous\)/,
  'a stubborn model cannot leave the player stuck');

const presentation = fs.readFileSync('tls-v642-choices.js','utf8');
assert.match(presentation,/button\.dataset\.nfActionLabel = source/, 'keep original choice intent');
assert.match(cinema,/button\.dataset\.nfActionLabel\|\|textFromChoice\(button\)/, 'pass canonical choice to story engine');
const legacyArt = fs.readFileSync('tls-v61-story-art.js','utf8');
const exactArt = fs.readFileSync('tls-v35-visuals.js','utf8');
assert.match(legacyArt,/if\(window\.TLSVisuals\?\.paintScene\)/, 'legacy cover must cede to exact art');
assert.match(exactArt,/TLS61StoryArt\?\.refresh\?\.\(\)/, 'exact art must retire old fallback');
assert.match(exactArt,/regenerateArtKey=sceneKey/, 'paid scene rerolls must require a user confirmation');
assert.match(exactArt,/if\(forceFresh\)\{const old=await cacheGet\(key\)/,
  'a failed paid reroll must restore the original cached art');
const webPublisher = fs.readFileSync('web-publisher-client.js','utf8');
assert.match(webPublisher,/tlsApiPath\('\/api\/web-manifest'\)/,
  'Android manifest checks must use the configured HTTPS API host');
const updater = fs.readFileSync('update-center.js','utf8');
assert.doesNotMatch(updater,/\/api\/latest-content-manifest/,
  'browser update checks must use the manifest route that exists on Render');
const characters = fs.readFileSync('nightfall-character-creator.js','utf8');
assert.match(characters,/explicitlyFemaleClassmate/, 'the classmate identity must honor explicitly female text');
console.log('NightFall follow-choice and exact-art regression checks passed');
