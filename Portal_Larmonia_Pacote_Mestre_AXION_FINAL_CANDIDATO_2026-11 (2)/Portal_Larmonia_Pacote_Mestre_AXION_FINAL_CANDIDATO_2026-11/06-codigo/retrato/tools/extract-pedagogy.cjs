const fs=require('node:fs');
const harness=fs.readFileSync('tools/verify_connections.cjs','utf8').split('function set(n,v)')[0];
const data=Function('require',harness+'\nreturn JSON.parse(run("JSON.stringify({matrices:APPROVED_MATRICES,im:P_IM,experiences,reportLabels:pReportLabels})"));')(require);
fs.writeFileSync('src/data/pedagogy.json',JSON.stringify(data,null,2)+'\n');
console.log('Referências preservadas, extraídas da versão aprovada.');
