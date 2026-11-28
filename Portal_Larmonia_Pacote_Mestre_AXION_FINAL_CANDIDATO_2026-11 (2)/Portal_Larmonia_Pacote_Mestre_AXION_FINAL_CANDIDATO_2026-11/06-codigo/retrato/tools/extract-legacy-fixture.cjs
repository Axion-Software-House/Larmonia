// One-time baseline extraction. No legacy application code is bundled into Next.js.
const fs = require('node:fs');
const vm = require('node:vm');
const harness = fs.readFileSync('tools/verify_connections.cjs', 'utf8').split('function set(n,v)')[0];
const fixture = Function('require', harness + '\nreturn JSON.parse(run("JSON.stringify({people,occurrences,integrated,supportKinds,MOMENT,calendarOffers})"));')(require);
fs.mkdirSync('src/data', {recursive:true});
fs.writeFileSync('src/data/legacy-v18.json', JSON.stringify(fixture, null, 2) + '\n');
fs.mkdirSync('public', {recursive:true});
fs.copyFileSync('dist/logo-larmonia-branca.png','public/logo-larmonia-branca.png');
console.log('Baseline v18 extracted from the original scripts; no student data accessed.');
