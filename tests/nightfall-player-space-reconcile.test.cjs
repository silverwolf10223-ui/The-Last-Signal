const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

for (const filename of ['server.mjs']) {
  const source = fs.readFileSync(filename, 'utf8');
  const start = source.indexOf('function cleanPlayerSpace(');
  const end = source.indexOf('function namedPlayerMoved(', start);
  assert(start >= 0 && end > start);
  const context = {clean: (value, maximum) => String(value ?? '').slice(0, maximum)};
  vm.runInNewContext(source.slice(start, end) + '\nthis.reconcile = recoverPhysicalDetails;', context);
  const previousState = {
    location: 'Hotel Room', surface: 'bed', posture: 'lying',
    consciousness: 'awake', orientation: 'lying together beside each other',
    companion: 'Claire', contact: 'cuddling closely',
    covering: 'one shared blanket over both people', wardrobe: 'unknown'
  };
  const past = [{action: 'Cuddle', result: 'Kolt and Claire lie under one shared blanket.'}];
  const standing = context.reconcile(previousState, {
    speaker: 'Claire',
    text: 'Claire exhales sharply, standing to position herself firmly between Kolt and the door.'
  }, past);
  assert.equal(standing.surface, 'bed', filename);
  assert.equal(standing.contact, 'none', filename);
  assert.equal(standing.covering, 'blanket over protagonist', filename);
  assert.equal(standing.orientation, 'lying on original surface', filename);
  const stillTogether = context.reconcile(previousState, {
    speaker: 'Claire', text: 'Claire remains curled up beside Kolt under their shared blanket.'
  }, past);
  assert.equal(stillTogether.contact, 'cuddling closely', filename);
  console.log('PASS: latest scene supersedes stale companion contact in ' + filename);
}
