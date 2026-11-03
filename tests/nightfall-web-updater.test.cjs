const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const vm = require('node:vm');

// NightFall Android auto-updates require a 16-hex content ID, not "NightFall 8.4.6".
const server = fs.readFileSync('server.mjs', 'utf8');
const client = fs.readFileSync('tls-v32.js', 'utf8');
assert.match(client, /\^\[0-9a-f\]\{16\}\$/);
const start = server.indexOf("app.get('/api/web-manifest'");
const end = server.indexOf("app.get('/downloads/NightFall-latest-update.zip'", start);
assert.ok(start > 0 && end > start, 'web manifest route exists');

let visuals = 'first';
let route;
const fakefs = {
  readdirSync: () => ['tls-v35-visuals.js', 'update-center.js', 'tls-v32.js'],
  statSync: () => ({isFile: () => true}),
  readFileSync: (name) => {
    if (name.endsWith('web-content-version.json')) return '{"version":"8.4.6"}';
    if (name.endsWith('latest.json')) return '{"versionName":"8.4.6"}';
    return Buffer.from(name.endsWith('tls-v35-visuals.js') ? visuals : 'unchanged '+path.basename(name));
  }
};
const scope = {app:{get:(name,handler)=>{assert.equal(name,'/api/web-manifest');route=handler}},
  fs:fakefs, path, __dirname:'/nightfall', tlsHash:createHash, console};
vm.runInNewContext(server.slice(start,end), scope);
assert.equal(typeof route, 'function');
function run() {
  let reply;
  route({}, {
    setHeader: () => {},
    json: body => {reply=body},
    status: code => {throw Error('Unexpected HTTP '+code)}
  });
  return reply;
}
const first=run();
assert.match(first.version,/^[0-9a-f]{16}$/);
assert.equal(first.versionName,'NightFall 8.4.6');
assert.equal(first.version,createHash('sha256').update(JSON.stringify(first.assets)).digest('hex').slice(0,16));
assert.equal(Object.keys(first.assets).length,4);
assert.equal(run().version,first.version,'unchanged content keeps update ID stable');
visuals='changed';
const next=run();
assert.notEqual(next.version,first.version,'modified art controls trigger an Android update');
assert.equal(next.versionName,first.versionName,'release name stays readable');
console.log('NightFall manifest/Android update compatibility: PASS');
