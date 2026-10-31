const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// This reproduces the scene where Ana chose to follow her classmate, but the
// next narration only repeated an instruction to follow.
const cinema = fs.readFileSync('tls-v34.js', 'utf8');
const start = cinema.indexOf('function followActionUnresolved(');
const end = cinema.indexOf('function parseLocal(', start);
assert.ok(start > 0 && end > start, 'client follow-resolution guard must exist');
const check = vm.runInNewContext(cinema.slice(start, end) + '\nfollowActionUnresolved');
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

const presentation = fs.readFileSync('tls-v642-choices.js','utf8');
assert.match(presentation,/button\.dataset\.nfActionLabel = source/, 'keep original choice intent');
assert.match(cinema,/button\.dataset\.nfActionLabel\|\|textFromChoice\(button\)/, 'pass canonical choice to story engine');
const legacyArt = fs.readFileSync('tls-v61-story-art.js','utf8');
const exactArt = fs.readFileSync('tls-v35-visuals.js','utf8');
assert.match(legacyArt,/if\(window\.TLSVisuals\?\.paintScene\)/, 'legacy cover must cede to exact art');
assert.match(exactArt,/TLS61StoryArt\?\.refresh\?\.\(\)/, 'exact art must retire old fallback');
console.log('NightFall follow-choice and exact-art regression checks passed');
